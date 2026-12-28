"""Use the original retained raw-method probe against two actual consumers.
No solver, controller, permission, clock or geometry is supplied by the probe.
The old tree is only a witness. No result from it is delivered to the game."""
import driver
from pathlib import Path
from run import sub,sha
from verify import j,digest
import sys,json
assert __debug__
def prepare(template,base,game,d,kind):
 meta=driver.configure(template,base,game,d,kind)
 src=(d/'yard.mjs').read_text()
 src=sub(src,"if(!trace121)return;", """if(id.endsWith('/world/sealed-cells.ts')){
          once('  const total = byHandle.size;', '  const total = byHandle.size;globalThis.__registered127=byHandle;');return s;
        }
        if(!trace121)return;""")
 src=src[:src.index('  tick(264,6);')]+r'''
  {
  tick(31,6);
  assert.equal(report.ticks,79);
  const R=globalThis.__r121,raw=w.colliders.raw,prior=raw.coSetTranslation,
    origin=new V(...st.center).addScaledVector(up,1.205),oldQ=new R.QueryPipeline();
  oldQ.update(w.colliders);
  const start=prev121(),out={close:{},cold:{},source:report.source,controls:report.reads.clicks};
  const pose=plug121.translation();
  assert(lift().permit&&car()[2]>0&&recalling()&&phys.grounded);
  const query=w.intersectionWithShape;
  let probe=null;
  w.intersectionWithShape=function(...a){
    const [at,rot,sh,fl,groups,skip,body,test]=a;
    const matches=sh instanceof R.Cuboid&&sh.halfExtents.x===1.2&&sh.halfExtents.y===1.195&&sh.halfExtents.z===.62&&
      new V().copy(at).distanceTo(origin)<.001;
    if(!matches||probe)return query.apply(this,a);
    const direct=plug121.intersectsShape(sh,at,rot)&&test(plug121);
    const stale=oldQ.intersectionWithShape(w.bodies,w.colliders,at,rot,sh,fl,groups,skip?.handle,body?.handle,w.colliders.castClosure(test));
    const before=prev121();
    const x=query.apply(this,a);
    probe={direct,oldMiss:stale==null,actual:x===plug121,before:before[0],after:prev121()[0]};
    return x;
  }
  earlier121.call(raw,plug121.handle,origin.x,origin.y,origin.z);
  assert.equal(prior,raw.coSetTranslation);assert.deepEqual(start,prev121());
  tick(1,6);
  assert(probe?.direct&&probe.oldMiss&&probe.actual&&!lift().permit&&phys.grounded);
  assert(probe.before>start[0]&&probe.after===probe.before);
  const fail=car().slice(1,3);
  earlier121.call(raw,plug121.handle,pose.x,pose.y,pose.z);
  tick(1,6);
  assert(lift().permit&&phys.grounded&&recalling()&&report.ticks===81);
  out.close={start:start[0],probe,denied:80,restored:81,car:fail,live:call().live,grounded:phys.grounded};
  oldQ.free();w.intersectionWithShape=query;
  const register=globalThis.__registered127;
  assert.equal(register.size,canvas.__p0SealedRead().total);
  const solid=roster123.find(c=>register.get(c.handle)?.live===false&&c.isValid()&&!c.isEnabled()&&!c.parent()&&!c.isSensor()&&c.shapeType()===R.ShapeType.Cuboid&&
   c.halfExtents().x>.04&&c.halfExtents().y>.04&&c.halfExtents().z>.04);
  assert(solid&&phys.canStand(game.p));
  const p=solid.translation(),at=game.p.clone().addScaledVector(up,.92);
  const shape=new R.Capsule(.545,.289),rotation={x:0,y:0,z:0,w:1};
  const cold=()=>{let n=0;w.intersectionsWithShape(at,rotation,shape,c=>{if(c===solid)n++;return true},undefined,undefined,phys.capsule);return n};
  assert(!cold());
  earlier121.call(raw,solid.handle,at.x,at.y,at.z);
  assert(!solid.isEnabled()&&solid.intersectsShape(shape,at,rotation));
  const before=cold();w.updateSceneQueries();
  const now=cold(),safe=phys.canStand(game.p);
  console.log("Registered obstacle",before,now,safe,solid.isEnabled());
  assert(!before&&now===1&&!safe&&!solid.isEnabled());
  earlier121.call(raw,solid.handle,p.x,p.y,p.z);w.updateSceneQueries();
  const restored=phys.canStand(game.p);
  assert(restored&&!cold()&&!solid.isEnabled()&&raw.coSetTranslation===prior);
  const ee=canvas.__p0SealedRead();assert(!ee.fallback&&ee.active===106&&ee.buffers.every(Boolean));
  assert.deepEqual(solid.translation(),p);assert(register.get(solid.handle).live===false);
  out.cold={registered:register.has(solid.handle),prior:before,hits:now,safe,restored,enabled:solid.isEnabled(),active:ee.active,
    total:ee.total,guards:ee.buffers,solves:worldSteps,keys:keysOK()};
  assert(out.cold.keys===8&&worldSteps===81);
  report.state='LIVE_DENIAL_RESTORED';flush('witness.json',out);
  checkpoint();assert.equal(reads.checked,report.ticks);
  }
''' + src[src.rindex('\n}\n\n} catch (e) {'):]
 (d/'yard.mjs').write_text(src);meta['driver']=sha(src.encode())
 return meta
def verify(dest,*ds):
 runs=[]
 for d in ds:
  r=j(d/'witness.json');m=j(d/'meta.json')
  assert j(d/'complete.local.json')['state']=='LIVE_DENIAL_RESTORED' and m['code']==0
  assert m['source']==r['source']and m['driver']==sha((d/'yard.mjs').read_bytes())
  assert r['controls']==[[48,'call',False],[48,'call',False],[48,'call',True]]
  assert r['cold']['solves']==81 and not r['cold']['safe'] and r['cold']['restored']
  assert r['close']['probe']['oldMiss']and r['close']['probe']['actual'] and r['close']['probe']['direct']
  r['driver']=m['driver'];runs.append(r)
  print(d.name,r['close'],r['cold'])
 assert all(r['close']['car']==runs[0]['close']['car']for r in runs)
 dest.write_text(json.dumps(dict(runs=runs),indent=1)+'\n')
driver.run.make=prepare
if __name__=='__main__':
 if sys.argv[1]=='check':verify(*map(Path,sys.argv[2:]))
 else:driver.run.run(*map(Path,sys.argv[1:]))

