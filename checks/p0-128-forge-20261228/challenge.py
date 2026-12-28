"""Additional collider negatives before enabling new delegation in the game."""
from pathlib import Path
import json,sys
import driver
from run import sha,sub,j
from verify import digest
assert __debug__
HERE=Path(__file__).resolve().parent
def probe(template,base,game,d,kind):
 meta=driver.configure(template,base,game,d,kind)
 src=(d/'yard.mjs').read_text()
 src=sub(src,"        if(id.endsWith('/src/physics.ts')){","""        if(id.endsWith('/cartography/m02-s43-carrier.ts')){
          once(' const {world}=o,paths=', ' if(o.bothArms&&globalThis.__mounts127)globalThis.__mounts127.push({id:o.id,make:(world:any,scene:any)=>createS43Carrier({...o,world,scene})}); const {world}=o,paths=');return s;
        }
        if(id.endsWith('/cartography/m02-transfer-desk.ts')){
          once(' return {start:(direction:TransferDirection)=>d.start(direction)',
           ' if(site.contract.hub==="m02.ridge-tide.exchange"&&native.receiverBuffer){'+
           ' if(globalThis.__desk134)throw Error("duplicate exchange");globalThis.__desk134={world,sections:sections83,read:()=>snapshot(native.tick).obstacle}; }'+
           ' return {start:(direction:TransferDirection)=>d.start(direction)');return s;
        }
        if(id.endsWith('/src/physics.ts')){""")
 src=sub(src,"const trace121=false;","globalThis.__mounts127=[];const trace121=false;")
 cut=src.index('  // Gather handles only before')
 tail=src.index('} catch (e) {\n  console.error(e.stack?.slice(0, 1200));')
 src=src[:cut]+"""  const mounts=globalThis.__mounts127;delete globalThis.__mounts127;
  await (await import('./carrier.mjs')).carrier({R:globalThis.__r121,T,scene,mounts,write:flush});
  const desk=globalThis.__desk134;
  assert(desk&&desk.world===phys.world);
  const before=phys.world.colliders.len();
  const checks=(await import('./challenge.mjs')).deskCases({R:globalThis.__r121,T,desk});
  assert.equal(phys.world.colliders.len(),before);flush('desk.json',checks);
  report.state='PHYSICAL_PROBES';
"""+src[tail:]
 path=Path(driver.__file__).resolve().parent.parent/'p0-127-motion-20261228'/'carrier.mjs'
 carrier=path.read_text()
 carrier=sub(carrier,'   const hardware=[],states=[],poses=[],hits=[];','''   const {nativeHeadCases}=await import('./challenge.mjs');
   const checks=[],hardware=[],states=[],poses=[],hits=[];''')
 carrier=sub(carrier,'    shifts.push([goal,ticks,pause]);','''    checks.push(nativeHeadCases({R,T,part,a,goal,w,steel}));
    shifts.push([goal,ticks,pause]);''')
 carrier=sub(carrier,'    shifts,removedPinRejected:2','    checks,shifts,removedPinRejected:2')
 (d/'yard.mjs').write_text(src);meta.update(driver=sha(src.encode()))
 (d/'challenge.mjs').write_bytes(HERE.joinpath('challenge.mjs').read_bytes())
 (d/'carrier.mjs').write_text(carrier)
 return meta
def compare(dest,a,b):
 out=[]
 for d in (a,b):
  m=j(d/'meta.json')
  assert not m['code']and m['driver']==sha((d/'yard.mjs').read_bytes())
  assert j(d/'complete.local.json')['state']=='PHYSICAL_PROBES'
  assert (d/'challenge.mjs').read_bytes()==HERE.joinpath('challenge.mjs').read_bytes()
  x=j(d/'carrier.json')
  assert x['matrices']==sha((d/'matrices.local.bin').read_bytes())
  assert sum(t['heads']for t in x['result'])==394
  assert len(x['result'])==3
  for t in x['result']:
   assert [k['goal']for k in t['checks']]==['west','main']
   assert all(k['stats']['probes']==6 and k['stats']['oversized']==6 and k['stats']['checked']==49 for k in t['checks'])
  q=j(d/'desk.json')
  assert q['stat']['falseFirst']>0 and q['stat']['obstacles']==q['stat']['sections']*2
  out.append(dict(source=m['source'],driver=m['driver'],challenge=sha((d/'challenge.mjs').read_bytes()),probe=sha((d/'carrier.mjs').read_bytes()),sha=digest([x,q]),actuators=x,desk=q))
 assert out[0]['sha']==out[1]['sha']and out[0]['source']!=out[1]['source']
 print(out[0]['desk'])
 dest.write_text(json.dumps(out,indent=1)+'\n')
if __name__=='__main__':
 if sys.argv[1]=='check':compare(*map(Path,sys.argv[2:]))
 else:
  driver.run.make=probe
  driver.run.run(*map(Path,sys.argv[1:]))
