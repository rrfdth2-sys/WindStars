"""Replay a two-file private overlay and its rollback on a verified e9b6591 tree.
Inputs are local to the authorized builder. No source, asset or package export."""
from pathlib import Path
import sys,json,os,subprocess,hashlib,importlib.util,shutil
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
s,f,builder,out=(Path(k).resolve() for k in sys.argv[1:])
h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert h(builder)=='6e7d609d5973b0c2f2be51ea4a70f2582a4aaf4d53795c57ae3696d3276de224'
assert h(s/'build.json')=='b492f86a342057fe74322161f7562b42c873fb1e97d8bb07e7a66b65d0857f5d'
assert h(s/'flags.json')=='c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
spec=importlib.util.spec_from_file_location('four',builder)
b=importlib.util.module_from_spec(spec);spec.loader.exec_module(b)
read,inv,sha,digest=b.read,b.inventory,b.sha,b.digest
base=read(s/'build.json')
p=here/'seat.patch'
service='src/cartography/m02-coach-service.local.ts'
index='tools/m04-69.mjs'
old=inv(s/'coach')
assert len(old)==870 and digest(old)==base['source']=='dae9a1a4217d626758676f0fdbaa089a42fc6f24338bc62cd63bdfc9b588742e'
assert sha(old[service])=='50ce9216aafc33624c726af785ca808b9bda8c1e195c1568fbc77f68ce1ad1cb'
ref=s/'web1'
assert h(ref/'manifest.json')==base['manifestFile'] and h(ref/'runner/play.mjs')==base['launcher']
assert b.manifest(inv(ref/'runner/web'))==base['manifest']=='534901f6afc0e6538972a02b05fb947496c3819838c35da4fef7bb969942d10c'
assert not out.exists() and all(not out.is_relative_to(x) for x in [s,f,here])
assert shutil.disk_usage(out.parent).free>810*1024**2
out.mkdir()
tree=out/'coach';tree.mkdir()
for k,v in old.items():
 path=tree/k;path.parent.mkdir(parents=True,exist_ok=True)
 if k in (service,index):path.write_bytes(v)
 else:os.link(s/'coach'/k,path)
def apply(reverse=False):
 cmd=['git','apply','--no-index','--whitespace=error']+(['-R'] if reverse else [])
 for check in [['--check'],[]]:subprocess.run(cmd+check+[p],cwd=tree,check=True)
apply()
src=inv(tree)
changed=sorted(k for k in src.keys()|old.keys() if src.get(k)!=old.get(k))
assert changed==sorted([service,index])
assert src[index]==old[index].replace(sha(old[service]).encode(),sha(src[service]).encode())
proof=json.loads(src[index].split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])['files']
assert len(proof)==96 and all(sha(src[k])==v for k,v in proof.items())
apply(True)
assert inv(tree)==old
apply()
assert inv(tree)==src and inv(s/'coach')==old
deps=tree/'node_modules';deps.mkdir()
for child in (s/'coach/node_modules').iterdir():
 if not child.name.startswith('.'):(deps/child.name).symlink_to(child.resolve(),target_is_directory=child.is_dir())
(out/'flags.json').write_bytes((s/'flags.json').read_bytes())
dest=out/'web1'
b.build(f/'Four',out,f/'inputs',f/'public',f/'ref',f/'webA/runner',dest)
r=read(dest/'proof.json');q=read(ref/'proof.json')
assert r['source']==digest(src) and r['manifest']!=q['manifest']==base['manifest']
for k in ['sourceFiles','typecheck','pins','entries','storage','rejected','effective','runtime','flagsAdded','identicalAssets']:
 assert q[k]==r[k],k
assert h(dest/'observed.json')==base['observed']==h(ref/'observed.json')
assert r['verified'][-1]=='OK 101 '+r['manifest'] and not r['flagsAdded'] and r['effective']==57
runner=dest/'runner'
assert (runner/'play.mjs').read_bytes()==(ref/'runner/play.mjs').read_bytes().replace(base['manifest'].encode(),r['manifest'].encode())
assert (runner/'Play-High.cmd').read_bytes()==(ref/'runner/Play-High.cmd').read_bytes()
prev=inv(ref/'runner/web');new=inv(runner/'web');art=inv(f/'public')
assert len(art)==70 and art.items()<=prev.items() and art.items()<=new.items()
assert all((runner/'web'/k).samefile(ref/'runner/web'/k) for k in art)
assert len(new)==len(prev)==101 and inv(s/'coach')==old and inv(tree)==src
assert 'm02-coach-occupied' in ''.join(v.decode() for k,v in new.items() if k.endswith('.js'))
assert 'm02-coach-occupied' not in ''.join(v.decode() for k,v in prev.items() if k.endswith('.js'))
info=base.copy()
info.update(base='e9b65919f037bf467573583370b9298df2e876c4',patch=h(p),source=r['source'],delta=changed,baseline=base['manifest'],
 manifest=r['manifest'],manifestFile=h(dest/'manifest.json'),verify=r['verified'][-1],launcher=r['launcher'],index=sha(new['index.html']),
 byPath=sum(v==prev.get(k)for k,v in new.items()))
del info['unchangedApk']
b.save(out/'build.json',info)
receipt=dict(info,check=h(out/'build.json'),rollback=digest(old),unmodifiedSource=len(old)-len(changed),
 modifiedFiles={k:dict(original=sha(old[k]),candidate=sha(src[k]))for k in changed})
b.save(out/'delta.json',receipt)
if (here/'delta.json').exists():assert read(here/'delta.json')==receipt
print(info['verify'],info['source'],receipt['check'])
