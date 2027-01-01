"""Independent patch-only rebuild. Never import the earlier candidate tree."""
import hashlib,json,os,sys,subprocess,shutil
from pathlib import Path
if not __debug__:raise SystemExit('assertions required')
os.umask(0o077)
stock,kit,public,proof,delta,dest,out=map(lambda v:Path(v).resolve(),sys.argv[1:])
def sha(x):return hashlib.sha256(x).hexdigest()
def read(p):return json.loads(p.read_bytes())
def save(name,d):
 with (out/name).open('x')as f:json.dump(d,f,indent=1,ensure_ascii=False);f.write('\n')
def table(p):return {f.relative_to(p).as_posix():f.read_bytes()for h in p.iterdir()if h.name!='node_modules'for f in ([h]if h.is_file()else h.rglob('*'))if f.is_file()}
def identity(t):
 h=hashlib.sha256()
 for k,v in sorted(t.items()):h.update(k.encode()+b'\0'+v+b'\0')
 return h.hexdigest()
A=stock/'source/coach';B=dest/'source/coach'
def fingerprint():
 return subprocess.check_output([sys.executable,'-B',str(proof/'identity.py'),stock])
assert not dest.exists() and not dest.is_relative_to(stock) and not stock.is_relative_to(dest)
assert fingerprint()==(proof/'identity.json').read_bytes()
s=read(proof/'dock-source.json');t=read(proof/'postflight.json')
assert sha(delta.read_bytes())==s['patch']=='10116cb538a20012d0530961a5e332644dcd4c45935ffbf154fcfc4d19636f40'
assert delta.read_bytes()==(proof/'dock.patch').read_bytes() and delta.stat().st_size==18159
assert sha((kit/'tools/build128.py').read_bytes())=='6e7d609d5973b0c2f2be51ea4a70f2582a4aaf4d53795c57ae3696d3276de224'
assert (A/'node_modules').is_symlink()
a=table(A);assert len(a)==877 and identity(a)==s['stock']==t['stock']
dest.mkdir(mode=0o700)
shutil.copytree(stock/'source',dest/'source',symlinks=True)
assert table(B)==a and (B/'node_modules').resolve()==(A/'node_modules').resolve()
events=[]
def apply(*args,reject=False):
 r=subprocess.run(['git','apply','--no-index','--whitespace=error',*args,delta],cwd=B,capture_output=True)
 assert bool(r.returncode)==reject,r.stderr
 events.append([list(args),r.returncode,identity(table(B))])
apply('--check');apply();b=table(B)
assert identity(b)==s['candidate']==t['candidate'] and len(b)==878
assert {k:[sha(a[k]) if k in a else None,sha(b[k])]for k in sorted(set(a)|set(b))if a.get(k)!=b.get(k)}==s['changed']
apply('--check',reject=True);apply('--reverse','--check');apply('--reverse');assert table(B)==a
apply('--check');apply();assert table(B)==b
guide='src/preview/m04-tour/guide.ts'
assert a[guide]==b[guide] and all(k in b[guide].decode()for k in ['松岭南站','换乘银岭客车','绕车场北端','向北转上东坡'])
assert (stock/'source/flags.json').read_bytes()==(dest/'source/flags.json').read_bytes()
deps=table((B/'node_modules').resolve())
pins=dict(sha256=identity(deps),count=len(deps),bytes=sum(map(len,deps.values())))
del deps
save('apply.json',dict(base=s['stock'],patchSHA256=s['patch'],bytes=delta.stat().st_size,source=identity(b),length=len(b),events=events,guide=sha(b[guide]),guideUnchanged=True,dependencies=pins))
print('patch and reverse verified',pins,flush=True)
cmd=[sys.executable,'-B',kit/'tools/build128.py',kit/'Four',dest/'source',kit/'inputs',public,kit/'ref',kit/'webA/runner',dest/'production']
subprocess.run(cmd,check=True,stdout=subprocess.DEVNULL)
proof2=json.loads(subprocess.check_output([sys.executable,'-B',proof/'after.py',stock,dest,public,kit/'ref/walk.css']))
assert proof2==t
u=read(dest/'production/proof.json')
assert {k:v for k,v in u.items() if k not in ['elapsedS','maxBuildChildKiB']}=={k:v for k,v in read(proof/'dock-build.json').items() if k not in ['elapsedS','maxBuildChildKiB']}
assert table(B)==b and table(A)==a and fingerprint()==(proof/'identity.json').read_bytes()
assert identity(table((B/'node_modules').resolve()))==pins['sha256']
runner=dest/'production/runner'
web=table(runner/'web')
text=''.join(value.decode()for name,value in web.items()if name.endswith('.js'))
assert '松岭南站'in text and '换乘银岭客车'in text
save('rebuilt.json',dict(**proof2,elapsedBuildS=u['elapsedS'],peakChildKiB=u['maxBuildChildKiB'],guideInBuiltJS=True,art=u['identicalAssets'],entries=u['entries'],checks=u['storage'],rejects=u['rejected'],typechecked=u['typecheck'],unchangedFlags=not u['flagsAdded'],pins=u['pins'],unchangedDependencies=True,originalReverified=True))
print('direct build and postflight',proof2['candidateWeb'],u['elapsedS'],flush=True)
