"""Apply to a new private directory only. Exact Mirror K Saves and preview Android sources required."""
from pathlib import Path
import hashlib,json,subprocess,sys,os,shutil
assert __debug__
os.umask(0o077)
script=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def inventory(p):
 return {f.relative_to(p).as_posix():f.read_bytes()for k in p.iterdir()if k.name!='node_modules'for f in ([k]if k.is_file()else k.rglob('*'))if f.is_file()}
def digest(xs):
 h=hashlib.sha256()
 for k,v in sorted(xs.items()):h.update(k.encode()+b'\0'+v+b'\0')
 return h.hexdigest()
def check(code):
 src=inventory(code)
 proof=json.loads(src['tools/m04-69.mjs'].split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])
 assert len(proof['files'])==87 and all(sha(src[k])==v for k,v in proof['files'].items())
 return src
def prepare(source,android,builder,work):
 assert not work.exists()
 assert sha(builder.read_bytes())=='6e7d609d5973b0c2f2be51ea4a70f2582a4aaf4d53795c57ae3696d3276de224'
 start=source/'coach';src=check(start)
 assert len(src)==860 and digest(src)=='976698ee878ac633fc8e02181678453b0cebbad7e6c75cb89012be0c817679d3',digest(src)
 flags=(source/'flags.json').read_bytes()
 assert sha(flags)=='c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
 host={k:(android/k).read_bytes() for k in ['Game.java','AndroidManifest.xml','res/drawable/star.xml']}
 assert list(map(sha,host.values()))==['6b887436f3ce1a147ed7f891df4cbe1c18c8a098b754660156494819f70dd973','a23474c5faebf6ccdd0d4e1ec488b61bda4804057a1667cb28f7dd0f9a7611ad','c58748df05b28a2aa5924bbff23beae7ca8e16c7b16b59f64975127181594910']
 work.mkdir()
 for root,files in [('android',host),('coach',src)]:
  for f,b in files.items():
   dst=work/root/f
   dst.parent.mkdir(parents=True,exist_ok=True);dst.write_bytes(b)
 (work/'flags.json').write_bytes(flags)
 target=work/'coach';app=work/'android'
 deps=target/'node_modules';deps.mkdir()
 for p in (start/'node_modules').iterdir():
  if not p.name.startswith('.'):(deps/p.name).symlink_to(p.resolve(),target_is_directory=p.is_dir())
 patch=script/'mobile.patch'
 def apply(*opts,ok=True):
  proc=subprocess.run(['git','apply','--no-index','--whitespace=error',*opts,patch],cwd=work,stderr=subprocess.PIPE)
  assert (proc.returncode==0)==ok,proc.stderr.decode()[:500]
 apply('--check');apply();after=check(target);new=inventory(app)
 apply('--check',ok=False);apply('-R','--check');apply('-R')
 assert check(target)==src and inventory(app)==host
 apply()
 assert check(target)==after and inventory(app)==new
 changed=[k for k in after.keys() | src.keys() if after.get(k)!=src.get(k)]
 assert len(changed)==10 and len(after)==861 and new.keys()==host.keys()and host['res/drawable/star.xml']==new['res/drawable/star.xml']
 info=dict(base=digest(src),mobile=digest(after),modified=sorted(changed),androidIn=digest(host),androidOut=digest(new),patch=sha(patch.read_bytes()),pins=87,reverseExact=True,reapplyExact=True,duplicateRejected=True)
 (work/'applied.json').write_text(json.dumps(info,indent=2)+'\n');print(info)
if __name__=='__main__':prepare(*[Path(k).resolve()for k in sys.argv[1:]])
