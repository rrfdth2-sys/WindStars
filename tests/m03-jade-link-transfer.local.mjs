// Keep the app's own board and exit handlers. The only injected fault
// is a missing final owned-floor query. No collider or grant is edited.
import assert from 'node:assert/strict';
import {bank,owner,m,V} from './m03-jade-link-host.local.mjs';

export function parking(f){
  const {rail,phys,game,d,sync,click,saves,scene}=f;
  sync();
  const roster=JSON.parse(d.m02DualTrains),cart=d.m02Cart.split(',').map(Number);
  const index=roster.findIndex(([id])=>id===owner);
  assert.equal(roster.length,3);assert(index>=0&&roster.every(q=>q[2]===0&&q[3]===0));
  assert.equal(new Set(roster.map(q=>q[0])).size,3);
  assert.deepEqual(cart,[141.03,8.62,203.62]);
  assert.equal(d.m02Station,bank.id);assert.equal(d.m02DualActive,owner);
  const sign=scene.getObjectByName(bank.id+'.station-sign');
  assert(sign&&sign.position.distanceTo(new V(142.56,9.12,201.11))<.002);
  const c=new V(...cart);c.y+=.63;
  const bodies=[];
  phys.world.forEachCollider(q=>{if(c.distanceTo(q.translation())<.001)bodies.push(q)});
  assert.equal(bodies.length,1);
  const body=bodies[0],ext=body.halfExtents(),pose=body.translation();
  assert(new V(1.20,.36,.65).distanceTo(ext)<.0001);
  const snapshots=[],transfers=[],faults=[];
  const label=()=>JSON.parse(d.m02JadeMirror);
  function audit(name){
    sync();
    const current=JSON.parse(d.m02DualTrains),q=label();
    assert.deepEqual(current,roster);assert.equal(d.m02Station,bank.id);
    assert.equal(d.m02RailMotion,'0,0.00000000');assert.equal(d.m02Cart,cart.map(x=>x.toFixed(5)).join(','));
    assert(body.isValid()&&body.isEnabled()&&!body.isSensor());
    assert.strictEqual(phys.world.getCollider(body.handle),body);
    assert.deepEqual(body.translation(),pose);assert.deepEqual(body.halfExtents(),ext);
    assert(q.held&&!q.ready&&!q.authorized&&!q.handed&&!q.public&&q.retired===0&&q.revision===0);
    assert(!q.firstFault&&q.conflicts===0&&q.device.phase==='closed'&&q.device.readings.length===2);
    assert(q.device.readings.every(s=>s.locked&&s.seated&&s.ready&&!s.steel));
    assert.equal(q.s,roster[index][1]);
    const entry={name,phase:d.m02RidePhase,serial:+d.m02RideRevision,active:d.m02DualActive,station:d.m02Station,
      canBoard:d.m02CanBoard,xyz:game.p.toArray(),grounded:phys.grounded,capsule:phys.capsule.isEnabled(),
      savesRequested:saves(),s:current[index][1],v:current[index][2],held:q.held,revision:q.revision};
    if(rail.busy()||entry.canBoard==='true')assert.equal(d.m02DualActive,owner);
    snapshots.push(entry);return entry;
  }
  function transfer(mode,fail=false){
    const board=mode==='board',before=audit((fail?'fault-':'')+mode+'-start');
    assert.equal(before.phase,board?'walk':'ride');
    if(board)assert.equal(before.canBoard,'true');
    assert.equal(before.active,owner);
    const result=click(mode);
    if(board)assert(result);
    assert(rail.busy()&&!rail.mounted()&&!phys.capsule.isEnabled());
    const w=phys.world,query=w.castRayAndGetNormal;
    let n=0;
    if(fail){
      assert(!board);
      w.castRayAndGetNormal=function(ray,dist,...args){
        const a=ray.origin,t=bank.platform.center;
        if(dist===.72&&ray.dir.y===-1&&Math.hypot(a.x-t[0],a.y-t[1]-.35,a.z-t[2])<.0001){
          const hit=query.call(this,ray,dist,...args);
          assert(hit&&hit.normal.y>.99);
          faults.push({atStep:n,origin:[a.x,a.y,a.z],originalToi:hit.timeOfImpact,normalY:hit.normal.y,
            injection:'return null only on this supported final ray'});
          return null;
        }
        return query.call(this,ray,dist,...args);
      };
    }
    try{
      while(rail.busy()&&!rail.mounted()){
        assert(++n<120);assert(rail.tick(m.step));
      }
    }finally{if(fail)w.castRayAndGetNormal=query}
    const after=audit((fail?'fault-':'')+mode+'-end');
    assert.equal(after.serial,before.serial+1);assert.equal(after.phase,board||fail?'ride':'walk');
    assert.equal(after.capsule,!(board||fail));assert.equal(rail.mounted(),board||fail);
    assert.equal(after.savesRequested,before.savesRequested+(fail?0:1));
    if(fail){assert.equal(faults.length,1);assert.deepEqual(after.xyz,before.xyz)}
    transfers.push({mode,fail,n,from:before.xyz,to:after.xyz,serial:after.serial});
    return after;
  }
  return {audit,transfer,sign:sign.position,body,cart,ext,
    receipt:()=>({roster,owner,station:bank.id,cart,halfExtents:[ext.x,ext.y,ext.z],
      sign:sign.position.toArray(),samePhysicalCollider:true,initialAndFinalS:roster[index][1],
      snapshots,transfers,faults,held:label(),closedForge:JSON.parse(d.m02RecoveredForge)})};
}
