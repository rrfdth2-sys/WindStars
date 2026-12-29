"""One packaged Play-High run. No writes to the installation or previous Profiles."""
import sys,os,json,hashlib,shutil,subprocess,zipfile,datetime
from pathlib import Path
if not __debug__:raise RuntimeError("enable asserts")
here=Path(__file__).resolve().parent
archive,runner,browser,station,out=map(lambda n:Path(n).resolve(),sys.argv[1:])
def h(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def now():return datetime.datetime.now(datetime.timezone.utc).isoformat()
def verify():
 assert h(archive)=='ed2b86095ea021384b1e75c39026a236bfa10046b04ba3f6b9865bde0ef1455b'
 assert h(runner/'SHA256SUMS')=='8749a804870cc37ed12dc49165919cc26ef6fa1aebf671668098d287cdb87c85'
 assert h(runner/'Play-High.cmd')=='b167ded1f322e20495853313f5f96ff5bcc02f341b4d65d6847e310fa33dcc62'
 assert (runner/'Play-High.cmd').read_text().splitlines()[-1]=='node play.mjs --high'
 assert h(runner/'play.mjs')=='80bcf02b9efc87f0c4df355cbf7ce5002bdaf1606642bf27347db712ce0dbacf'
 assert h(station)=='5352230252e643abde802e809c8e4cf5f7283f45b119d62b5b40932d0ddbe6eb'
 assert h(browser)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
 with zipfile.ZipFile(archive)as z:
  files={runner.name+'/'+p.relative_to(runner).as_posix():p for p in runner.rglob('*')if p.is_file()}
  assert len(z.namelist())==len(files)==128 and set(z.namelist())==set(files)
  assert all(not p.is_symlink()and p.read_bytes()==z.read(key)for key,p in files.items())
 subprocess.run(['sha256sum','--quiet','-c','SHA256SUMS'],cwd=runner,check=True)
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=runner,text=True).strip()=='OK 101 41bd43c07a33c6ba583bd92fac18774ae8a87337bee21f25aa0d3a4fef0cdd16'
verify()
assert not out.exists()and not out.is_relative_to(runner)and not out.is_relative_to(here)
assert Path('/usr/bin/chromium').is_file()
disk=shutil.disk_usage(out.parent).free
avail=int(next(row.split()[1]for row in Path('/proc/meminfo').read_text().splitlines()if row.startswith('MemAvailable:')))*1024
if disk<700*1024**2 or avail<3*1024**3:print("insufficient cloud resources");sys.exit(72)
scripts=sorted(here.glob("*.mjs"))
for p in scripts:subprocess.run(['node','--check',p],check=True)
out.mkdir(mode=0o700)
home=out/'home';home.mkdir(mode=0o700);(home/'tmp').mkdir(mode=0o700)
r=dict(status='running',start=now(),commit='bcba724f03f2086ca8ba4e57c21dbc6bdd364c98',
       archive=h(archive),size=archive.stat().st_size,web=h(runner/'web.manifest.json'),launcher=h(runner/'play.mjs'),
       browser=h(browser),input=h(station),args='node play.mjs --high',driver={p.name:h(p)for p in [*scripts,Path(__file__)]},
       mem=avail,disk=disk,entries=128,files=101,softwareGraphics=True,preload=True,synthetic=True,
       injectedState=False,priorJourneyReused=False,testArgument=False,windows=False,android=False)
def save():(out/'run.json').write_text(json.dumps(r,indent=2,ensure_ascii=False)+'\n')
save()
(out/'orders.jsonl').write_bytes((here/'coach.jsonl').read_bytes())
env=dict(PATH=os.environ['PATH'],LANG='C.UTF-8',HOME=str(home),TMPDIR=str(home/'tmp'),XDG_CONFIG_HOME=str(home/'.config'),
 XDG_CACHE_HOME=str(home/'.cache'),XDG_DATA_HOME=str(home/'.local/share'),WS_OUT=str(out),WS_STATION=str(station),CHROMIUM_BIN=str(browser),
 GOMAXPROCS='1',UV_THREADPOOL_SIZE='2')
job=subprocess.run(['node','--import',here/'pilot.mjs','play.mjs','--high'],cwd=runner,env=env)
r.update(exit=job.returncode,stop=now(),status='HOLD')
save()
verify()
assert all(h(here/k)==v for k,v in r['driver'].items())
r.update(afterExitIntact=True,raw={k:h(out/k)for k in ['events.jsonl','frames.jsonl','orders.jsonl']if(out/k).exists()})
if not job.returncode:r.update(status="closed")
save()
sys.exit(job.returncode)
