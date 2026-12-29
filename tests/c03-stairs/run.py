from pathlib import Path
import sys,json,hashlib,os,subprocess,gzip
if not __debug__:raise RuntimeError('Run without -O')
q=Path(os.environ['Q']).resolve();m=Path(os.environ['ST']).resolve()
d=Path(os.environ['D']).resolve()
log=q/'look'
route,variant=sys.argv[1:3]
assert len(sys.argv)==3 or sys.argv[3:]==['--plan']
assert variant in ('D','K','CrestLand') and route in ('web','jump','steer')
sources={'D':'701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae'}
root={'D':d}.get(variant,m/variant)
r=root/'coach'
dest=m/(route+'-'+variant+('-plan' if len(sys.argv)==4 else ''))
sha=lambda b:hashlib.sha256(b).hexdigest()
def digest(root):
 paths=sorted((f.relative_to(root).as_posix(),f) for k in root.iterdir() if k.name!='node_modules' for f in ([k] if k.is_file() else k.rglob('*')) if f.is_file())
 assert len(paths)==857 and all(not p.is_symlink() for _,p in paths)
 h=hashlib.sha256()
 for k,p in paths:h.update(k.encode()+b'\0'+p.read_bytes()+b'\0')
 return h.hexdigest()
source=digest(r)
if variant in sources:assert source==sources[variant]
else:
 meta=json.loads((root/'source.json').read_bytes())
 assert meta['parent']==sources['D'] and meta['source']==source and meta['variant']==variant
def load(name,sha256):
 raw=(m/'web'/(name+'.jsonl.gz')).read_bytes()
 assert sha(raw)==sha256
 return [json.loads(z)for z in gzip.decompress(raw).splitlines()]
obs=load('records-007','ddc15a7bd477c44d25f139ad6e963f3c6624fd250b579c9e04eff5bc06551952')
inp=load('touch-002','dc6bfc2f6513b73d3fa02c694397d267e8e19ff0720d8db0fac63a77394ab621')
rows={o['n']:o for o in obs if o['doc']==2}
startN=31285
start=rows[startN]['p'][:]
assert rows[startN]['ground'] and not rows[startN]['busy']
events=[dict(step=e['n'],control=e['button'],type=e['event'],x=e['x'],y=e['y'],id=e['id'])for e in inp if e['doc']==2 and e['k']=='input' and e['device']=='touch' and e['trusted'] and e['event'].startswith('pointer') and startN<=e['n']<31957]
assert len(events)==9 and events[0]['step']==31297 and events[1]['step']==31375
end=31957 if variant=='D' else 31633
def pointer(n,p,control,action,x,y):
 return dict(step=n,control=control,type='pointer'+action,x=x,y=y,id=p)
def jump(t,p):
 return [pointer(t+i,p,'jump',ev,672,290)for i,ev in [(0,'down'),(3,'up')]]
if route=='jump':
 # Tap jump at rest, then after a normal jump has time to land, walk straight ahead.
 end=31699
 events=events[:2]+jump(31513,80)+[{**e,'step':e['step']+114} for e in events[2:4]]+[dict(e,step=31675) for e in events[4:6]]
elif route=='steer':
 # Continue through the crest, reverse onto the slope, jump deliberately while running uphill.
 end=31651
 events=events[:1]+[pointer(t,75,'stick',edge,87,y)for t,edge,y in [(31427,'move',233.95),(31521,'move',312.05),(31563,'up',312.05)]]+jump(31531,81)
elif route!='web':raise ValueError(route)
events.sort(key=lambda e:e['step'])
events=[e for e in events if e['step']<end]
b=(log/'bindings.ts').read_bytes();host=(log/'host.mjs').read_bytes()
assert sha(b)=='f7f958776e8f042a7dede96c17bae515aaaab3c6566cb340825b6fcf8a59b239'
assert sha(host)=='62130c0f8cf55fa5a2a99046d300ec3f621cba5cb0be4916893905bda9d46e36'
s=host.decode().split('const run=async({game:g,io,phys,hero,zone,handle:rail,book,canvas,beforeArm})=>')[0]
assert 'const makeControls' in s and 'const run=' not in s
def adapt(old,new):
 global s
 assert s.count(old)==1,old
 s=s.replace(old,new)
adapt('getBoundingClientRect(){return {width:844,height:390,left:0,top:0}}','getBoundingClientRect(){return this===document.getElementById("stick")?{width:110,height:110,left:32,top:218}:{width:740,height:360,left:0,top:0}}')
adapt('globalThis.innerWidth=844;globalThis.innerHeight=390','globalThis.innerWidth=740;globalThis.innerHeight=360')
adapt('    const copy=tour?',"""    const seedAt=new T.Vector3(...JSON.parse(here('route.json')).start)
    const {underground}=await mod('cartography/cells'),{layout,networkId}=await mod('cartography/layout')
    const cell=underground(seedAt),origin=layout.features.find(f=>f.id===cell.id).points[0]
    const fresh=new saveModule.SaveBook(new Memory())
    fresh.data.prefs.quality=2;fresh.data.prefs.adaptive=false
    fresh.data.position={region:networkId(cell.id),layer:cell.layer,xyz:seedAt.clone().sub(new T.Vector3(...origin.slice(0,3))).toArray(),yaw:0}
    const envelope=await fresh.export()
    new saveModule.SaveBook(localStorage).restore(await saveModule.decodeSave(envelope))
    const copy=tour?""")
adapt('      assert(!book.data.position,"fresh start required");',"""      const position=book.data.position, pos=world.restore(position)
      assert(pos && !(await mod('cartography/water/map')).pool(pos) && pos.distanceTo(seedAt)<.20 && position.yaw===0)
      game.warp(pos.x,pos.y,pos.z,-position.yaw)
      assert(game.p.distanceTo(seedAt)<.2 && book.data.prefs.quality===2 && book.data.prefs.adaptive===false)
      console.log('restore',position.region,position.layer,seedAt.toArray(),pos.toArray(),game.p.toArray())""")
code=Path(__file__).with_name('probe.mjs').read_text().rstrip()+'\n\n'
assert sha(code.encode())=='222f3c9ae42210e965e9e6bc17446676c77bea9a678519420deedbbd566372fa'
dest.mkdir()
(dest/'bindings.ts').write_bytes(b)
(dest/'route.json').write_text(json.dumps(dict(name=route,variant=variant,web='eea698880adf1cdeabe4c0e037df65fb9a73fb3e',source=source,end=end,startN=startN,start=start,events=events,detail=[1,2000])))
(dest/'host.mjs').write_text(s+code)
(dest/'node_modules').symlink_to(r/'node_modules')
if len(sys.argv)==4:
 print('prepared unchanged inputs',route,variant)
 sys.exit(0)
env=dict(HOME=str(dest),LANG='C.UTF-8',NODE_ENV='production',PATH=os.environ['PATH'],GOMAXPROCS='1',UV_THREADPOOL_SIZE='1',RAYON_NUM_THREADS='1',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1')
subprocess.run(['node','--check',dest/'host.mjs'],cwd=r,env=env,check=True)
subprocess.run(['node','--v8-pool-size=1',dest/'host.mjs',dest],cwd=r,env=env,check=True)
assert digest(r)==source
record=json.loads((dest/'record.json').read_bytes())
print('complete',route,variant,record['steps'],sha((dest/'record.json').read_bytes()))
