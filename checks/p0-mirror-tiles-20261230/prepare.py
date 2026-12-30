"""Run the pinned Mirror K CPU host in a fresh private directory. Never modify input trees."""
from pathlib import Path
import hashlib,json,sys,os,subprocess,re
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
mobile,inputs,out=[Path(a).resolve() for a in sys.argv[1:4]]
mode=sys.argv[4]
assert mode in {'source','a','b','guard'}
def sha(b):return hashlib.sha256(b).hexdigest()
def sub(s,x,y):
 assert s.count(x)==1,x[:64]
 return s.replace(x,y,1)
def piece(s,x,y):
 i=s.index(x)
 return s[i:s.index(y,i+len(x))]
root=mobile/'coach'
web=mobile/'web1/runner'
def tree():
 h=hashlib.sha256()
 paths=sorted((f.relative_to(root).as_posix(),f)for k in root.iterdir()if k.name!='node_modules'for f in ([k]if k.is_file()else k.rglob('*'))if f.is_file())
 assert len(paths)==861
 for key,p in paths:
  assert not p.is_symlink()
  h.update(key.encode()+b'\0'+p.read_bytes()+b'\0')
 return h.hexdigest()
src=tree()
assert src=='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
assert sha((web/'play.mjs').read_bytes())=='3aa44ab34fba8fc0d44f95d50dcc6ea535e4b50d3ebc7bfa0a2ce26279bd428a'
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=web,text=True).strip()=='OK 101 9c8b28240bb5d6fd607b879f7bce1aa63c57dcf2f8ad8165c42999d607e255ff'
flags=json.loads((mobile/'web1/observed.json').read_bytes())['effective']
assert len(flags)==57 and sha(json.dumps(flags,sort_keys=True,separators=(',',':')).encode())=='ce58fb639873a53c7ebdc5670906234263a0ed8d9cb401a3faecfc830c25f7a8'
base=dict(disk=str(inputs/'field-habitat-v1/districts.json'),flora=str(inputs/'flora.json'),web=str(web/'web'))
assert sha(Path(base['disk']).read_bytes())=='5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4'
assert sha(Path(base['flora']).read_bytes())=='6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c'
host=(mobile/'menu/host.mjs').read_text().split('// CPU-only. No player warp')[0]
host=re.sub(r'const base=\{.*?\},\{web,disk,flora\}=base;', 'const base=!LOCAL!,{web,disk,flora}=base;',host)
assert sha(host.encode())=='ff7783c9737d90b06e7508cb5624525087a9465e619edf94300ae53063206683'
host=sub(host,'!LOCAL!',json.dumps(base))
assert 'const flags='+json.dumps(flags)+';' in host
binding=(mobile/'menu/bindings.ts').read_text()
assert sha(binding.encode())=='42e79c3ed5007e8c8ae8a88f96299d83f1afe310aa3cf4ccce28bad3001f9dd6'
main=(root/'src/main.ts').read_text()
# Reuse original camera collision probes, touch handlers, stick and fixed-step input.
drag=piece(main,'  let pointers = new Map<number','  let stick = el("stick");')
camera=piece(main,'  const shaftLayer=','  let acc = 0,')
binding=sub(binding,' const pointers=new Map()',' let distance=6.25,t=0;const hypot=Math.hypot,input=el;')
binding=sub(binding,'controls,T})','controls,T,canvas,hero,lod,depthRegion,camera})')
binding=sub(binding,' const tideFoot=',drag+camera.replace('import.meta.env','('+json.dumps(flags)+')')+' const tideFoot=')
binding=sub(binding,'  simulate,releaseControls,tideFoot,','  simulate,releaseControls,tideFoot,advance(dt){t+=dt;follow(dt)},')
host=sub(host,'    controls=makeControls({game,','    const camera=new T.PerspectiveCamera(56,844/390,.07,950);\n    controls=makeControls({canvas,hero,lod,camera,depthRegion:(await mod("world/strata")).depthRegion,game,')
host=sub(host,'return await run({...context,beforeArm','return await run({...context,camera,beforeArm')
host=sub(host,'plugins:[{name:"m04-a-read-only-host"', 'plugins:[probe,{name:"m04-a-read-only-host"')
if mode in ('b','guard'):
 host=sub(host,'define:{__WS_PRIVATE_CREEK__:','define:{"import.meta.env.VITE_WS_PRIVATE_K_ROOTS":JSON.stringify("1"),__WS_PRIVATE_CREEK__:')
host="const phase="+json.dumps(mode)+";\n"+host+(here/'probe.mjs').read_text()
out.mkdir()
(out/'node_modules').symlink_to(root/'node_modules')
(out/'host.mjs').write_text(host)
(out/'bindings.ts').write_text(binding)
if mode in ('b','guard'):
 for k in ['nature.ts','scatter-trial.ts']:
  d=out/'src'/k;d.parent.mkdir(exist_ok=True)
  d.write_bytes((root/'src'/k).read_bytes())
 patch=(here/'candidate.patch').read_bytes()
 subprocess.run(['git','apply','--check','-'],input=patch,cwd=out,check=True)
 subprocess.run(['git','apply','-'],input=patch,cwd=out,check=True)
 subprocess.run(['git','apply','--check','--reverse','-'],input=patch,cwd=out,check=True)
env=dict(HOME=str(out),LANG='C.UTF-8',PATH=os.environ['PATH'],GOMAXPROCS='1',UV_THREADPOOL_SIZE='1',RAYON_NUM_THREADS='1',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1',NODE_ENV='production')
subprocess.run(['gcc','-O2','-Wall','-Wextra','-Werror','-shared','-fPIC',here/'thread.c','-o',out/'clock.node'],check=True,cwd=out,env=env)
print('Verified Mirror K, 861 source files, 57 flags and 101 web files.',flush=True)
result=subprocess.run(['node','--v8-pool-size=1','--expose-gc',out/'host.mjs',out],cwd=root,env=env)
assert tree()==src
result.check_returncode()
