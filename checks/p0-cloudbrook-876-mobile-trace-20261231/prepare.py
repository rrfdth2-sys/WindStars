"""Isolate the three authorized Android sources. This script never packages a binary."""
import sys,hashlib,os,subprocess,json,shutil
from pathlib import Path
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
BASE='6cb0f7bc4e5572b7f2e6db7a79e3273d5d090f42071393450a36493bbd9a9ccf'
OLD='ced98f2d49716476d4f7ef31eceffb50ccbc3b112aa63c212d111b3cf005edcb'
OLDPATCH='6bbee0ec5485d657d9703e21628aa0630473513524e7636ba4c5e1f846b5a5c5'
names=['Game.java','AndroidManifest.xml','res/drawable/star.xml']
def select(p):
 return {k:(p/k).read_bytes()for k in names}
def snap(p):
 return {f.relative_to(p).as_posix():f.read_bytes() for f in p.rglob('*') if f.is_file()}
def digest(items):
 h=hashlib.sha256()
 for k,v in sorted(items.items()):h.update(k.encode()+b'\0'+v+b'\0')
 return h.hexdigest()
def emit(dst,data):
 dst.parent.mkdir(exist_ok=True,parents=True)
 with dst.open('xb')as f:f.write(data)
def apply(work,patch,*opts,ok=True):
 r=subprocess.run(['git','apply','--no-index','--whitespace=error',*opts,'-'],input=patch,cwd=work,capture_output=True)
 assert (r.returncode==0)==ok,r.stderr.decode()[:260]
def legacy(host,patch,work):
 base=select(host)
 assert digest(base)==BASE
 raw=patch.read_bytes()
 assert sha(raw)==OLDPATCH and raw.count(b'--- a/coach/src/cartography/atlas-host.ts\n')==1
 first=raw.split(b'--- a/coach/')[0]
 assert first.count(b'+++ ')==2
 work.mkdir()
 app=work/'android'
 for k,v in base.items():emit(app/k,v)
 apply(work,first,'--check');apply(work,first);old=snap(app)
 assert digest(old)==OLD and old[names[2]]==base[names[2]]
 apply(work,first,'--check',ok=False);apply(work,first,'-R')
 assert snap(app)==base
 apply(work,first)
 assert snap(app)==old and select(host)==base
 return first,old
def prepare(host,patch,work):
 first,old=legacy(host,patch,work)
 delta=(here/'android.patch').read_bytes()
 app=work/'android'
 apply(work,delta,'--check');apply(work,delta);after=snap(app)
 assert set(after)==set(names+['FrameTransfer.java'])
 assert old[names[2]]==after[names[2]]
 apply(work,delta,'--check',ok=False);apply(work,delta,'-R','--check');apply(work,delta,'-R')
 assert snap(app)==old
 apply(work,first,'-R')
 assert digest(snap(app))==BASE and snap(app)==select(host)
 apply(work,first);apply(work,delta)
 assert snap(app)==after
 proof=dict(original=BASE,oldHost=OLD,oldPatch=OLDPATCH,androidSection=sha(first),delta=sha(delta),candidate=digest(after),files={k:sha(v)for k,v in sorted(after.items())},duplicateRejected=True,reverseBoth=True,reapplyBoth=True)
 emit(work/'restore.json',(json.dumps(proof,indent=1)+'\n').encode())
 print(json.dumps(proof))
if __name__=='__main__':prepare(*(Path(f).resolve()for f in sys.argv[1:]))
