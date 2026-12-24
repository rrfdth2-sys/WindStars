// Follow existing road samples from the southwest platform, visit one
// permanently boarded frontage and return without jumping or teleporting.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {R,T,round,sha,json,source} from './host.mjs';
import {itinerary} from './walk.mjs';
import {metrics,fmt,bearing,verifyPartition} from './survey.mjs';
const V=T.Vector3, Q=T.Quaternion;
function front(f,id){
  const row=json(join(source,'studio/forge/rustic-fronts.json')).rows.find(r=>r.plot===id);
  const plot=json(join(source,'checks/v01-f/e/layout.json')).plots.find(p=>p.id===id);
  const root=f.scene.getObjectByName('facade:'+id);
  assert(root&&root.userData.windstars_v01b.asset_id===row.asset&&plot.to==='cw-ring');
  const live=f.m.liveFoundations(f.world,f.cw).find(r=>r.id===id);
  assert(live&&Math.hypot(live.x-plot.x,live.z-plot.z)<1e-4);
  return {root,plot,row};
}
export function checkFront(f,id){
  const {root,row}=front(f,id),{phys}=f;
  const {local,objects}=metrics(root);
  const archive=verifyPartition(root,objects.filter(x=>x.material.name!=='M04C_CedarSlate'));
  const toWorld=p=>p.clone().applyMatrix4(root.matrixWorld);
  const boxes=[{tag:'foundation_plinth',...row.foundation},{tag:'entry_step_0',...row.step}];
  if(row.annex)boxes.push({tag:'lean_base',min:row.annex.min.slice(),
    max:[row.annex.max[0],row.foundation.max[1],row.annex.max[2]]});
  for(const b of boxes)b.min[1]=local.min.y;
  const colliders=boxes.map(b=>{
    const p=new V(...b.min),q=new V(...b.max),half=q.clone().sub(p).multiplyScalar(.5);
    const target=toWorld(p.lerp(q,.5)),hits=[];
    phys.world.forEachCollider(c=>{
      if(c.shapeType()!==R.ShapeType.Cuboid||!c.isEnabled()||c.isSensor())return;
      if(target.distanceTo(c.translation())>.00005||half.distanceTo(c.halfExtents())>.00005)return;
      if(root.quaternion.angleTo(new Q().copy(c.rotation()).normalize())>.00001)return;
      hits.push(c);
    });
    assert.equal(hits.length,1,id+' / '+b.tag+' actual support');
    return hits[0];
  });
  const foundations=bearing(f,{probe:{root,toWorld,anchors:{collision_boxes:boxes},colliders}},boxes.map(b=>b.tag));
  return {archive,foundations,source:row.asset,lod:1,sha256:row.visual.sha256,pivot:[0,0,0],scale:root.scale.toArray(),
    collisionOwner:'mountDecorativeFronts / original static foundation, tread, closed wall, roof and optional annex',
    sourceMatrixColumnMajor:root.matrixWorld.elements,closed:true,addedColliders:0};
}

export function walkFront(f,id,observe=()=>{}){
  const {root,row,plot}=front(f,id),{phys,game,world,cw,m}=f;
  const main=cw.ways.find(w=>w.id==='cw-main').points;
  const ring=cw.ways.find(w=>w.id===plot.to).points;
  const stem=itinerary(f,'cw-loft').points;
  const last=stem.findIndex(pt=>pt===main.at(-1));assert(last>0);
  const [laneX,laneZ]=plot.laneXZ;
  const snap=ring.map(([x,,z],i)=>({i,gap:Math.hypot(x-laneX,z-laneZ)})).sort((a,b)=>a.gap-b.gap)[0];
  assert(snap.gap<.42);
  const pts=stem.slice(0,last+1);
  if(snap.i<=ring.length/2){
    for(let j=4;j<snap.i-1;j+=4)pts.push(ring[j]);
  }else{
    for(let j=ring.length-5;j>snap.i+1;j-=4)pts.push(ring[j]);
  }
  const dx=(row.step.min[0]+row.step.max[0])/2;
  const local=z=>root.localToWorld(new V(dx,0,z)).toArray();
  pts.push([laneX,0,laneZ],local(row.step.max[2]+1.07),local(row.step.max[2]+.39));
  const origin=game.p.clone(),direction=new V(),trace=[],waypoints=[];
  assert(origin.distanceTo(new V(...f.station.center))<.22);
  let distance=0,maxTick=0,wet=0,walls=0,air=0,gap=0;
  function step(v){
    const prev=game.p.clone();
    game.tick(v,false,false,0);world.tick(game.p);
    const p=game.p,d=prev.distanceTo(p);distance+=d;maxTick=Math.max(maxTick,d);
    assert(!game.climb&&!game.fly&&!game.swim&&phys.capsule.isEnabled()&&d<.22);
    if(!phys.grounded){
      const hit=phys.world.castRay(new R.Ray({x:p.x,y:p.y+.33,z:p.z},{x:0,y:-1,z:0}),1,true,
        R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,phys.capsule);
      assert(hit);air++;gap=Math.max(gap,Math.abs(hit.timeOfImpact-.33));
    }
    wet+=Number(!!m.waters.sample({x:p.x,y:p.y+.08,z:p.z},10.35,.04));
    walls+=Number(!!phys.wall);
    observe(p);
    trace.push([...p.toArray(),phys.grounded,!!phys.wall,game.action,world.inside(p)]);
  }
  function go([x,,z]){
    let steps=0;
    while(Math.hypot(x-game.p.x,z-game.p.z)>.075){
      assert(++steps<=340,'blocked '+id+' at '+JSON.stringify([fmt(game.p),[x,z],trace.length]));
      step(direction.set(x-game.p.x,0,z-game.p.z).normalize().multiplyScalar(.54));
    }
    assert(phys.canStand(game.p),'invalid stop '+fmt(game.p));
    waypoints.push({tick:trace.length,at:fmt(game.p)});
  }
  pts.forEach(go);
  const idle=new V();
  for(let j=0;j<12;j++)step(idle);
  const at=fmt(game.p),offset=fmt(root.worldToLocal(game.p.clone()));
  const prompt=world.interact(game.p)?.prompt??null;
  assert(phys.grounded&&!world.inside(game.p)&&prompt===null,JSON.stringify({id,at,prompt}));
  assert(Math.abs(offset[0]-dx)<.11&&offset[2]-row.step.max[2]>.29);
  pts.slice(0,-1).reverse().forEach(go);go(f.station.center);
  for(let j=0;j<20;j++)step(idle);
  assert(phys.grounded&&origin.distanceTo(game.p)<.22&&wet===0&&walls===0&&gap<.17,
    JSON.stringify({id,wet,walls,gap,at,end:fmt(game.p)}));
  return {id,route:['m02.creekwind-sw.apron','cw-main',plot.to],laneXZ:plot.laneXZ,
    start:fmt(origin),end:fmt(game.p),ticks:trace.length,distanceM:round(distance),at,offset,prompt,
    wallTicks:walls,wetTicks:wet,airTicks:air,maxGapM:round(gap),maxStepM:round(maxTick),
    returnErrorM:round(origin.distanceTo(game.p)),trajectorySHA256:sha(JSON.stringify(trace)),waypoints};
}
