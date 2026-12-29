"""Package only the exact tested desktop-save runner with owner instructions.
Run offline. Inputs: unit-sync, its published evidence, the private earlier ZIP,
the original 70 files, and two NEW output directories (archive, extraction).
"""
import json,os,hashlib,sys,zipfile,stat,subprocess
from pathlib import Path,PurePosixPath
if not __debug__:raise RuntimeError('assertions required')
here=Path(__file__).resolve().parent
unit,ref,old,public,out,opened=map(lambda p:Path(p).resolve(),sys.argv[1:])
runner=unit/'build/runner'
label='WindStars-127K-Mirror-K-Saves-Preview'
prior='WindStars-R8-63-127K-Four-Mirror-K-Preview'
fix='e6d14ae996077e52f823250ecfaa22d924ce08e5'
mirror='e21d77a0cf5d27b505a34e89dc82e006e68f7d94'
def sha(b):return hashlib.sha256(b).hexdigest()
def pin(p):return sha(p.read_bytes())
def compact(o):return json.dumps(o,ensure_ascii=False,separators=(',',':')).encode()
def pretty(o):return (json.dumps(o,ensure_ascii=False,indent=2)+'\n').encode()
def tree(p):
 result={}
 for f in p.rglob('*'):
  assert not f.is_symlink()
  n=f.relative_to(p).as_posix()
  if f.is_file():result[n]=f.read_bytes()
 return result
def catalog(d):return [dict(name=k,bytes=len(v),sha256=sha(v))for k,v in sorted(d.items())]
def verify(root,expected):
 result=subprocess.check_output(['node','play.mjs','--verify'],cwd=root,text=True).strip()
 assert result=='OK 101 '+expected
 return result
assert not (out.exists()or opened.exists()or out==opened)
assert all(not p.is_relative_to(q) for p in (out,opened)for q in (unit,ref,old.parent,public,here))
assert pin(old)=='39697d2d3624c8f0bbdd238d9260e4890ea58979e1729708b1086bc9bafdd65f'
earlier=pin(old)
assert pin(ref/'SHA256SUMS')=='eda04a03a44d3cc1f684f15281457a5517fb7635a094189b90b555e0a59f7b64'
subprocess.run(['sha256sum','--quiet','-c','SHA256SUMS'],check=True,cwd=ref)
assert pin(ref/'summary.json')=='7bf9e858a6b20091a1284e0e78c515cc6dd2c33026d04dd28a269544a5d21d96'
assert subprocess.check_output([sys.executable,'-B',ref/'audit.py'])==(ref/'summary.json').read_bytes()
proof=json.loads((ref/'build.json').read_bytes())
saved=json.loads((ref/'summary.json').read_bytes())
assert (unit/'build.json').read_bytes()==(ref/'build.json').read_bytes()
assert proof['base']==mirror and saved['status']=='PASS'and saved['filesDecodedAfterAllExits']==10
assert all(proof[k]==saved[k] for k in ('manifest','source','launcher'))
assert proof['manifest']=='41bd43c07a33c6ba583bd92fac18774ae8a87337bee21f25aa0d3a4fef0cdd16'
assert proof['launcher']=='80bcf02b9efc87f0c4df355cbf7ce5002bdaf1606642bf27347db712ce0dbacf'
assert proof['source']=='976698ee878ac633fc8e02181678453b0cebbad7e6c75cb89012be0c817679d3'
assert proof['pins']==87 and proof['sameSource']==858 and proof['reachable']==29
assert pin(unit/'source/flags.json')=='c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
assert pin(unit/'build/observed.json')==proof['observer']=='1a320b76c2e28127291b2d54c781a04264b173f20fee19446d3a8c51f1907543'
# Re-hash the authenticated input tree, ignoring dependency symlinks.
code=unit/'source/coach'
names=[]
for first in code.iterdir():
 if first.name=='node_modules':continue
 for f in (first.rglob('*') if first.is_dir()else [first]):
  assert not f.is_symlink()
  if f.is_file():names.append(f.relative_to(code).as_posix())
hashes=hashlib.sha256()
for k in sorted(names):hashes.update(k.encode()+b'\0'+(code/k).read_bytes()+b'\0')
assert len(names)==860 and hashes.hexdigest()==proof['source']
verify(runner,proof['manifest'])
files=tree(runner);web=tree(runner/'web');rt=tree(runner/'runtime');assets=tree(public)
assert len(files)==120 and len(web)==101 and len(rt)==17 and len(assets)==70 and assets.items()<=web.items()
assert len({k.casefold()for k in files})==len(files)
assert set(files)=={'play.mjs','Play-High.cmd'}|{'web/'+k for k in web}|{'runtime/'+k for k in rt}
assert sha(compact(catalog(web)))==proof['manifest']and sha(compact(catalog(rt)))==proof['runtime']
assert catalog(web)==json.loads((unit/'build/manifest.json').read_bytes())
assert sha(files['play.mjs'])==proof['launcher']and sha(files['Play-High.cmd'])==proof['cmd']
assert files['Play-High.cmd'].decode().splitlines()==['@echo off','cd /d "%~dp0" || exit /b 1','node play.mjs --high']
assert proof['profile'].encode()in files['play.mjs']and b'R8-63-127K-Four-Mirror-K-Preview'not in files['play.mjs']
with zipfile.ZipFile(old)as z:
 assert len(z.namelist())==127 and z.testzip()is None
 def before(name):return z.read(prior+'/'+name)
 assert before('Play-High.cmd')==files['Play-High.cmd']
 assert sha(before('play.mjs'))==proof['beforeLauncher']and sha(before('web.manifest.json'))==proof['beforeWeb']
 assert all(before('runtime/'+k)==v for k,v in rt.items())
 assert all(before('web/'+k)==v for k,v in assets.items())
 for k in ('M02-66-walk.svg','M02-67-journey.svg'):files[k]=before(k)
 original=before('PLAY.zh-CN.md')
 assert sha(original)=='55068011fe0820ca0d89bb49d0d4cee7f26b162c4b8902d46d29d7edea69ec36'
 routes=original.decode()
 assert routes.count('## 本次预览范围')==1
 routes=routes.split('## 本次预览范围')[0].replace('# 127K Four Mirror K 试玩路线','# 127K Four Mirror K 存档版 · 试玩路线')
files['PLAY.zh-CN.md']=(routes+(here/'route-note.md').read_text()).encode()
for f in ['README.zh-CN.txt','SAVE.zh-CN.txt']:
 text=(here/f).read_text()
 assert '安卓导出尚未就绪'not in text or '若旧版提示'in text
 files[f]=text.replace('\n','\r\n').encode('utf-8-sig')
assert proof['profile'].encode()in files['SAVE.zh-CN.txt']
assert proof['manifest'].encode()in files['README.zh-CN.txt']
files['web.manifest.json']=compact(catalog(web))
info=dict(edition=label,kind='Private unsigned Windows/Web preview',fix=fix,mirrorBase=mirror,
 sourceSHA256=proof['source'],sourceFiles=860,guarded=87,webSHA256=proof['manifest'],webFiles=101,originalAssets=70,
 runtimeSHA256=proof['runtime'],runtimeFiles=17,launcher=proof['launcher'],command=proof['cmd'],highCommand='node play.mjs --high',
 profile='WindStars/'+proof['profile']+'/Profile',saveDirectory='Downloads/WindStars',savedGameIncluded=False,
 previousTest='Offline Linux Chromium with isolated synthetic profiles and identical runtime bytes',
 previousTestSHA256=pin(ref/'summary.json'),hardwareFPS=None,android=None)
files['web.receipt.json']=pretty(info)
files['SHA256SUMS']=''.join(f'{sha(v)}  {k}\n' for k,v in sorted(files.items())).encode()
assert len(files)==128 and len(files)==len({n.casefold() for n in files})
for n in files:
 assert not (PurePosixPath(n).is_absolute()or '..'in PurePosixPath(n).parts or '\\' in n or ':' in n)
 assert not any(x in n.lower()for x in ('node_modules','profile','local.json','.ts','.map','.pem','.env','secret','fixture','savebook','.apk','.exe','windstars-save-','windstars-previous-'))
out.mkdir(mode=0o700);opened.mkdir(mode=0o700)
archive=out/(label+'.zip')
with zipfile.ZipFile(archive,'x')as zipout:
 for name,body in sorted(files.items()):
  item=zipfile.ZipInfo(label+'/'+name,(2026,12,29,0,0,0))
  item.create_system=3;item.external_attr=(stat.S_IFREG|0o600)<<16
  zipout.writestr(item,body,compress_type=zipfile.ZIP_DEFLATED,compresslevel=6)
with zipfile.ZipFile(archive)as z:
 assert len(z.infolist())==len(files)==len(set(z.namelist()))and z.testzip()is None
 assert z.namelist()==[label+'/'+k for k in sorted(files)]
 assert all(stat.S_ISREG(i.external_attr>>16)and not i.flag_bits&1 for i in z.infolist())
 z.extractall(opened)
root=opened/label
assert tree(root)==files
subprocess.run(['sha256sum','--quiet','-c','SHA256SUMS'],cwd=root,check=True)
verdict=verify(root,proof['manifest'])
assert tree(root)==files and pin(old)==earlier
receipt=dict(**info,filename=archive.name,bytes=archive.stat().st_size,sha256=pin(archive),
 earlierArchive=earlier,earlierUnchanged=True,sameRunnerFiles=120,zipFiles=len(files),checksums=len(files)-1,verifyExtracted=verdict,
 guideSHA256={n:sha(files[n])for n in ('README.zh-CN.txt','SAVE.zh-CN.txt','PLAY.zh-CN.md')},zipChecksumFile=sha(files['SHA256SUMS']),
 unchangedFlags=pin(unit/'source/flags.json'),observations=proof['observer'],script=pin(Path(__file__)))
(out/'receipt.json').write_bytes(pretty(receipt))
print('Ready for isolated entry smoke',archive.name,receipt['bytes'],receipt['sha256'],verdict)
