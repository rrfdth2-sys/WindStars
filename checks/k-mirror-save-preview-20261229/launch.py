"""One fresh production command from the extracted ZIP. Never copy or edit a Profile.
Arguments: prior evidence directory, original Mirror code with dependencies, extracted
package folder, Linux browser, generated synthetic station export, new private output.
"""
from pathlib import Path
import sys,subprocess,os,hashlib,json,shutil
if not __debug__:raise RuntimeError('assertions required')
here=Path(__file__).resolve().parent
ref,base,runner,browser,station,work=map(lambda p:Path(p).resolve(),sys.argv[1:])
def pin(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def get(p):return json.loads(p.read_bytes())
def compact(data):return (json.dumps(data,indent=2,ensure_ascii=False)+'\n').encode()
def verify():
 subprocess.run(['sha256sum','--quiet','-c','SHA256SUMS'],check=True,cwd=runner)
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=runner,text=True).strip()==receipt['verifyExtracted']
assert not work.exists()and all(not work.is_relative_to(p)for p in (ref,base,runner,here))
assert pin(ref/'driver.mjs')=='67d84a34bc17df6de636cac0cbe7535b802ba1dc7ec3924c41f523c20e8855ee'
assert pin(ref/'build.json')=='94c0fc21e2f9dfc26bc6da49c20fa62a57935a96fe2ac6aea0d4aa1a419a26f4'
assert pin(ref/'summary.json')=='7bf9e858a6b20091a1284e0e78c515cc6dd2c33026d04dd28a269544a5d21d96'
assert pin(station)==get(ref/'summary.json')['Afile']=='5352230252e643abde802e809c8e4cf5f7283f45b119d62b5b40932d0ddbe6eb'
receipt=get(here/'receipt.json')
assert receipt['sha256']=='ed2b86095ea021384b1e75c39026a236bfa10046b04ba3f6b9865bde0ef1455b'
assert pin(runner/'SHA256SUMS')==receipt['zipChecksumFile']
assert pin(runner/'Play-High.cmd')==receipt['command']and pin(runner/'play.mjs')==receipt['launcher']
assert (runner/'Play-High.cmd').read_text().splitlines()[-1]=='node play.mjs --high'
assert Path('/usr/bin/chromium').is_file()
work.mkdir(mode=0o700)
for f in ['driver.mjs','build.json']:shutil.copyfile(ref/f,work/f)
subprocess.run(['git','apply','--no-index','--whitespace=error',here/'entry.patch'],cwd=work,check=True)
subprocess.run(['node','--check',work/'driver.mjs'],check=True)
verify()
available=int(next(row.split()[1] for row in Path('/proc/meminfo').read_text().splitlines() if row.startswith('MemAvailable:')))*1024
disk=shutil.disk_usage(work).free
r=dict(status='HOLD',bytesFree=disk,memoryAvailable=available,nonblocking=True,launcher=receipt['launcher'],
 manifest=receipt['webSHA256'],zip=receipt['sha256'],driver=pin(work/'driver.mjs'),patch=pin(here/'entry.patch'),script=pin(Path(__file__)),
 syntheticInput=pin(station),entry='node play.mjs --high',windows=False,android=False,softwareGraphics=True,notSameBuildEndToEnd=True)
def save():(work/'run.json').write_bytes(compact(r))
save()
if available<3*1024**3 or disk<700*1024**2:print('INSUFFICIENT RESOURCES');sys.exit(72)
home=work/'home-release'
home.mkdir(mode=0o700);(home/'tmp').mkdir(mode=0o700)
env=dict(PATH=os.environ['PATH'],LANG='C.UTF-8',HOME=str(home),TMPDIR=str(home/'tmp'),
 XDG_CONFIG_HOME=str(home/'.config'),XDG_CACHE_HOME=str(home/'.cache'),XDG_DATA_HOME=str(home/'.local/share'),
 WS_DATA=str(work),WS_MODE='release',WS_SOURCE=str(base),WS_STATION=str(station),WS_BROWSER=str(browser),
 GOMAXPROCS='1',UV_THREADPOOL_SIZE='2')
job=subprocess.run(['node','--import',str(work/'driver.mjs'),'play.mjs','--high'],cwd=runner,env=env)
r['exit']=job.returncode
save()
assert job.returncode==0
proof=get(work/'release.json')
assert proof['status']=='CLOSED'and proof['pageClosed']and proof['contextClosed']and proof['durable']
assert proof['driver']==r['driver']and pin(station)==r['syntheticInput']
assert proof['nav']==[True,True] and proof['pages']==1 and len(proof['exports'])==2
files=sorted((home/'Downloads/WindStars').iterdir())
assert len(files)==2 and all(f.is_file()and not f.is_symlink()for f in files)
assert files[0].read_bytes()==files[1].read_bytes()
assert all(pin(p)==proof['exports'][0]['file']for p in files)
r['afterExit']=[dict(name=hashlib.sha256(p.name.encode()).hexdigest(),file=pin(p))for p in files]
assert proof['filesAtClose']==proof['files']==r['afterExit']
r['evidence']=pin(work/'release.json')
verify()
r.update(status='PASS',verifiedAfterExit=True,archiveEntryIntact=True)
save()
print('Release smoke complete',r['evidence'])
