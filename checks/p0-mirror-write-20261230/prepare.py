"""Assemble an isolated Mirror K CPU host. Read only the old 70 keys and baseline input records."""
from pathlib import Path
import hashlib,json,sys,os,subprocess,re
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
mobile,inputs,prior,records,out=[Path(a).resolve() for a in sys.argv[1:6]]
mode=sys.argv[6]
assert mode in {'guard','A','B','unit'}
assert not out.exists()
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
assert sha((prior/'thread.c').read_bytes())=='fe85fb10e22e1b240d909778c0b11a9677df8c29000dc3d1c1ea21ba58a71cf0'
assert sha((prior/'probe.mjs').read_bytes())=='28e86f40d7e3cfb9460fd175ac0d3907a7930821b6760a0d4649b3df63fb3eda'
assert sha((prior/'steps.csv').read_bytes())=='c588e89ebfb92aafc0d9f4c79c7dc99a5c38c05f019d563a6004b6087822fa56'
assert sha((records/'camera-private.json').read_bytes())=='e0f31be143a0b5cca6d75a3f597927f1dd3e3fc366bdaee44037d43e0cd2de9d'
assert sha((records/'raw.json').read_bytes())=='ffd3e7dc8e19f1beedb94c9adf93988d026d3769997451604fb6d75f60a5f5c4'
# Positions are private. Only the list of keys is needed. Never read any offline packets.
index=(records/'staged/index.json').read_bytes()
assert sha(index)=='5cfeb79a3e1c800e6af112e2025e539fcf5360afc3e34ca666eb6deedd205f0a'
keys=list(json.loads(index)['cells'])
assert len(keys)==70
if mode!='A':
 host=sub(host,'define:{__WS_PRIVATE_CREEK__:','define:{"import.meta.env.VITE_WS_PRIVATE_K_POINT":JSON.stringify("1"),__WS_PRIVATE_CREEK__:')
out.mkdir()
(out/'node_modules').symlink_to(root/'node_modules')
(out/'keys-private.json').write_text(json.dumps(keys))
(out/'bindings.ts').write_text(binding)
patch=(here/'candidate.patch').read_bytes()
assert sha(patch)=='52766214e3c699f674245fc4a82807f3b8848490fd7c5483f70f92a8c24fe8d2'
if mode!='A':
 d=out/'src/nature.ts';d.parent.mkdir()
 d.write_bytes((root/'src/nature.ts').read_bytes())
 def apply(*args):
  return subprocess.run(['git','apply',*args,'-'],input=patch,cwd=out,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
 assert apply('--check').returncode==apply().returncode==0
 exact=d.read_bytes()
 assert sha(exact)=='3412598b492b8588c24946b343554cb9034d1af32e7efbb8d210b91a2ce8fe4a'
 assert apply('--check').returncode!=0 and apply('--reverse').returncode==0
 assert d.read_bytes()==(root/'src/nature.ts').read_bytes()
 assert apply().returncode==0 and d.read_bytes()==exact
if mode in ('A','B'):
 gate=json.loads((out.parent/'guard/guard.json').read_text())
 assert gate['comparisons']==140 and gate['passed'] and gate['patch']==sha(patch)
 # Use exactly the prior inspection logic and recorded finger sequence. Never include the old candidate.
 ref=(prior/'probe.mjs').read_text()
 funcs=piece(ref,'const digestCache=','async function run(')
 events=piece(ref,'async function run(','// Offline correctness only.')
 events=sub(events,' if(enabled){assert(slots);enableStage()}','')
 events=events[:events.index(' const path=[]')]+''' const path=baseline.frames.map(r=>[r.name,r.px,r.stick])
'''+events[events.index(' const ms='):]
 events=sub(events,'   period=i\n   const current={...ledger}','')
 events=sub(events,'   tally()','')
 events=sub(events,"   if(phase!=='source')snap(i,scene,camera,game,t)",'')
 events=sub(events,events[events.index('   row.staging='):events.index('   frames.push(row)')],'''   const ref=baseline.frames[i]
   assert.equal(JSON.stringify(row.delta),JSON.stringify(ref.delta)) // JSON records encode -0 as 0
   for(const key of ['i','name','px','stick','n','solved','active','state','walk','geo'])assert.deepEqual(row[key],ref[key],i+' '+key)
   for(const layer of ['g','u'])for(const key of ['make','drop','bytes'])assert.equal(row.times[layer][key],ref.times[layer][key])
   row.direct=stats.direct;row.masked=stats.masked;row.alloc=stats.alloc
   assert(row.alloc<=1&&(!row.direct||row.alloc===1))
''')
 events=sub(events,' output.ledger=ledger\n output.records=records',' output.highWaterKiB=process.resourceUsage().maxRSS')
 events=events[:events.index(" if(phase!=='source')savePixels()")]+'''
 assert.equal(sha(JSON.stringify(cameraOrigin)+'\\n'),cameraPin)
 assert.equal(output.inputs,baseline.inputs);assert.equal(output.solved,600)
}
await withHost(null,null,run,'tour')
'''
 assert not any(k in events for k in ('enableStage','bake(','fs.readFile','new Worker','fetch('))
 payload='const baseline=JSON.parse(read('+json.dumps(str(records/'raw.json'))+'));\n'+(here/'route.mjs').read_text()+'\n'+funcs+events
else:
 payload=(here/('guard.mjs' if mode=='guard' else 'unit.mjs')).read_text()
host="const phase="+json.dumps(mode)+";\n"+host+payload
assert not any(k in host for k in ('game.warp(','game.p.set(','game.p.copy(','setTranslation(','setNextKinematic','privateKRoots','VITE_WS_PRIVATE_K_ROOTS','/k-roots/','spare.has('))
(out/'host.mjs').write_text(host)
env=dict(HOME=str(out),LANG='C.UTF-8',PATH=os.environ['PATH'],GOMAXPROCS='1',UV_THREADPOOL_SIZE='1',RAYON_NUM_THREADS='1',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1',NODE_ENV='production')
subprocess.run(['gcc','-O2','-Wall','-Wextra','-Werror','-shared','-fPIC',prior/'thread.c','-o',out/'clock.node'],check=True,cwd=out,env=env)
subprocess.run(['node','--check',out/'host.mjs'],cwd=root,env=env,check=True)
print('Verified 861 files and 57 flags. Isolated CPU measurement only.',mode,flush=True)
result=subprocess.run(['node','--v8-pool-size=1','--expose-gc',*(['--trace-gc-nvp'] if mode=='unit'else []),out/'host.mjs',out],cwd=root,env=env)
assert tree()==src
result.check_returncode()
