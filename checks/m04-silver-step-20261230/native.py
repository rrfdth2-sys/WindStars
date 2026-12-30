"""Derive a CPU route test from the private mobile diagnostic host. No browser or save."""
import os, sys, json, hashlib, re, subprocess
from pathlib import Path
if not __debug__: raise RuntimeError("assertions required")
os.umask(0o077)
mobile,public,inputs,temp=map(lambda a: Path(a).resolve(),sys.argv[1:5])
way=sys.argv[5]
here=Path(__file__).resolve().parent
pin=lambda b:hashlib.sha256(b).hexdigest()
old=mobile/'menu'
src=mobile/'coach'
assert way in ('survey','windward','roost','perch')
assert not temp.exists()
temp.mkdir(parents=True)
tree=temp/'tree'
def files(d):
 return {p.relative_to(d).as_posix():p for p in d.rglob('*') if p.is_file() and 'node_modules' not in p.relative_to(d).parts}
def digest(d):
 h=hashlib.sha256()
 for k,v in sorted(files(d).items()):h.update(k.encode()+b'\0'+v.read_bytes()+b'\0')
 return h.hexdigest()
assert digest(src)=='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
overlay={} if way=='survey' else files(Path(sys.argv[6]).resolve())
assert all(k.startswith('src/preview/m04-tour/') or k=='tools/m04-69.mjs' for k in overlay)
for k,p in (files(src)|overlay).items():
 q=tree/k
 q.parent.mkdir(parents=True,exist_ok=True)
 os.link(p,q)
for d in [temp,tree]:(d/'node_modules').symlink_to(src/'node_modules',target_is_directory=True)
tool=(tree/'tools/m04-69.mjs').read_bytes()
proof=json.loads(tool.split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])
assert all(pin((tree/k).read_bytes())==v for k,v in proof['files'].items())
idx=dict(treeDigest=digest(tree),pins=len(proof['files']),phase=way)
(temp/'id.json').write_text(json.dumps(idx))
host=(old/'host.mjs').read_text()
# Replace only the machine-local paths in the signed-off private CPU adapter.
host=re.sub(r'^  const base=\{"disk".+$','  const base=INPUTS;',host,flags=re.M)
assert pin(host.encode())=='f16315b4b13364fd64761a986f55a309163a7e91a225e99f419320c7bb5cfd32'
menu=(public/'menu.mjs').read_text()
assert pin(menu.encode())=='9129941dba75a15b5a7d4ad29b4b6c8e5d43719131b72d275376c87de2e659d9'
assert host.rstrip().endswith(menu.rstrip())
base={'disk':str(inputs/'field-habitat-v1/districts.json'),'flora':str(inputs/'flora.json'),'web':str(mobile/'web1/runner/web')}
head=host.partition(menu.rstrip())[0].replace('const base=INPUTS;','const base='+json.dumps(base)+',{web,disk,flora}=base;browserAdapter(web);')
binding=(old/'bindings.ts').read_text()
assert pin(binding.encode())=='42e79c3ed5007e8c8ae8a88f96299d83f1afe310aa3cf4ccce28bad3001f9dd6'
# The old CPU menu test placed its view variables in a separate closure. Keep
# the game's exact menu/statements and let WASD consume the same yaw + pitch.
prefix,section=menu.split(' const main=read(',1)
section,rest=section.split(' const transpiled=ts.transpileModule(binding,',1)
mount=' const main=read('+section
mount=mount.replace('export default function({','function mount({').replace('let yaw=0,pitch=.115;','')
mount=mount.replace('const atlas=()=>','const atlas=(...args:any[])=>').replace('c.id="atlas";return c','c.id="atlas";c.pick=args[10];return c')
assert 'function mount(' in mount and 'let yaw=' not in mount
head=head.replace("const code=ts.transpileModule(here('bindings.ts'),",mount+"""
const shared=here('bindings.ts').replace(' return {\\n  simulate,',binding+'\\n return {mount,simulate,')
assert(shared.includes('return {mount,simulate,'))
const code=ts.transpileModule(shared,""")
binding=binding.replace('stickX,stickY,yaw,stickId','stickX,stickY,yaw,pitch,stickId')
assert 'yaw,pitch,stickId' in binding
(temp/'bindings.ts').write_text(binding)
prefix=prefix.replace('land,m04tour})','land,m04tour,m04d,lod,scene,collection,terrain,grass,eco})')
prefix=prefix.replace(' const tick=(n=1)=>',' let post=()=>{};const tick=(n=1)=>').replace('zone.tick(game.time,step)','zone.tick(game.time,step);post(step)')
startup=' UI.prototype.insertBefore='+rest.split(' UI.prototype.insertBefore=',1)[1].split(' el("settings").click()',1)[0]
startup=startup.replace(' install({world',' io.mount({world')
body=head+prefix+startup+(here/'trail.mjs').read_text()
assert 'game.warp(' not in body and 'game.p.set(' not in body
(temp/'host.mjs').write_text(body)
child=subprocess.run(['node',str(temp/'host.mjs'),str(temp)],cwd=tree,env=dict(os.environ,GOMAXPROCS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1'),timeout=155)
assert digest(src)=='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
assert digest(tree)==idx['treeDigest']
sys.exit(child.returncode)
