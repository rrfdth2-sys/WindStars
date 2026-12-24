// Drive the game's fixed step from the original station. The only warp is the
// initial station spawn. The reverse path, threshold and door swing use the
// same Adventure, Rapier controller, native prompt and WorldCore hooks.
import assert from 'node:assert/strict';
import {T,R,round,sha} from './host.mjs';
const vec=p=>p.toArray().map(round);
const V=T.Vector3,dist=(p,x,z)=>Math.hypot(p.x-x,p.z-z);
export function itinerary({station,cw,strips,homes},id){
  const h=homes.find(row=>row.plot.id===id),lane=w=>cw.ways.find(x=>x.id===w).points;
  const ramp=strips.find(r=>r.id==='m02.creekwind-sw.apron').rows.filter((_,i)=>i%4===0)
    .map(({left:a,right:b})=>a.map((n,i)=>(n+b[i])/2));
  const main=lane('cw-main'),west=lane('cw-west'),ring=lane('cw-ring');
  assert.deepEqual(main[80],west[0]);
  assert.deepEqual(main.at(-1),ring[0]);
  const knots=(pts,a,b,delta)=>Array.from({length:1+Math.floor((b-a)/delta)},(_,j)=>pts[a+j*delta]);
  const [x,z]=h.plot.laneXZ;
  const orig=h.probe.entry,at=d=>h.probe.toWorld(new V(orig.x,orig.y,orig.z+d)).toArray();
  const points=[...ramp,...(id==='cw-home'?[main[87],main[84],main[80],...knots(west,4,28,4)]:
    [...knots(main,87,119,4),main.at(-1),...knots(ring,142,126,-4)]),
    [x,null,z],at(1.95),at(h.stopM+.06)];
  return {points,h,inside:at(-1.12),back:[...points.slice(0,-1).reverse(),station.center]};
}
export function walk(f,id,observe=()=>{}){
  const {m,phys,game,world,station}=f,{points,h,inside,back}=itinerary(f,id);
  const origin=game.p.clone(),dir=new V(),trace=[],waypoints=[],events=[];
  assert(origin.distanceTo(new V(...station.center))<.22);
  const door=h.probe,zeros=new V(),a=door.anchors.door_anchors[0];
  let distance=0,maxTick=0,walls=0,wet=0,air=0,maxGap=0,maxError=0,deltaAngle=0;
  let swingTicks=0,insideTicks=0,through=0,maxLateral=0;
  const clearance={widthM:round(a.opening_bounds_max[0]-a.opening_bounds_min[0]),
    heightM:round(a.opening_bounds_max[1]-a.opening_bounds_min[1]),
    capsuleRadiusM:round(phys.capsule.radius()),bodyHeightM:round(2*(phys.capsule.halfHeight()+phys.capsule.radius()))};
  function step(v){
    const before=game.p.clone();
    game.tick(v,false,false,0);world.tick(game.p);
    const p=game.p,delta=before.distanceTo(p),local=door.toLocal(p),s=door.state();
    const inRoom=door.inside(p);
    if(inRoom)insideTicks++;
    if(s.phase>0&&s.phase<1)swingTicks++;
    distance+=delta;maxTick=Math.max(maxTick,delta);
    assert(!game.fly&&!game.climb&&!game.swim&&phys.capsule.isEnabled()&&delta<.22);
    if(!phys.grounded){
      const hit=phys.world.castRay(new R.Ray({x:p.x,y:p.y+.33,z:p.z},{x:0,y:-1,z:0}),1,true,
        R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,phys.capsule);
      assert(hit,'air without supporting terrain');
      air++;maxGap=Math.max(maxGap,Math.abs(hit.timeOfImpact-.33));
    }
    if(phys.wall)walls++;
    if(m.waters.sample({x:p.x,y:p.y+.08,z:p.z},10.35,.04))wet++;
    maxError=Math.max(maxError,s.posErrorM);deltaAngle=Math.max(deltaAngle,s.rotErrorRad);
    if(local.z>=a.opening_bounds_min[2]&&local.z<=a.opening_bounds_max[2]&&
       Math.abs(local.x-door.entry.x)<clearance.widthM/2){
      assert.equal(s.phase,1,'door must be fully open');
      through++;maxLateral=Math.max(maxLateral,Math.abs(local.x-door.entry.x));
    }
    observe(p,s);
    trace.push([...p.toArray(),phys.grounded,phys.wall,game.action,inRoom,s.phase,s.goal,s.toggles]);
  }
  function go(pt){
    const [x,,z]=pt;let n=0;
    while(dist(game.p,x,z)>.075){
      assert(++n<=340,'blocked '+id+' at '+JSON.stringify([vec(game.p),pt,trace.length,door.state()]));
      dir.set(x-game.p.x,0,z-game.p.z).normalize().multiplyScalar(.54);
      step(dir);
    }
    assert(phys.canStand(game.p),'invalid stop '+vec(game.p));
    waypoints.push({tick:trace.length,at:vec(game.p)});
  }
  function act(prompt,phase){
    for(let i=0;i<8;i++)step(zeros);
    const use=world.interact(game.p);
    assert.equal(use?.prompt,prompt,JSON.stringify({id,at:vec(game.p),local:vec(door.toLocal(game.p)),prompt:use?.prompt}));
    use.action();
    for(let i=0;i<29;i++)step(zeros);
    assert.equal(door.state().phase,phase);
    events.push({tick:trace.length,action:prompt,at:vec(game.p),phase});
  }
  points.forEach(go);
  act('开门',1);
  go(inside);
  assert(door.inside(game.p)&&world.inside(game.p)&&phys.grounded);
  events.push({tick:trace.length,action:'inside',at:vec(game.p),local:vec(door.toLocal(game.p))});
  go(points.at(-1));
  act('关门',0);
  back.forEach(go);
  for(let i=0;i<20;i++)step(zeros);
  assert.equal(door.state().toggles,2);
  assert.equal(door.state().openingBlocked,0);
  assert.equal(door.state().closedGuard,0);
  assert(phys.grounded&&origin.distanceTo(game.p)<.22&&through>2&&insideTicks>4&&swingTicks>30);
  assert(maxError<.0001&&deltaAngle<.0005&&wet===0&&walls===0,JSON.stringify({maxError,deltaAngle,wet,walls}));
  const edge=clearance.widthM/2-clearance.capsuleRadiusM-maxLateral;
  assert(edge>.04&&maxGap<.17);
  return {id,start:vec(origin),end:vec(game.p),ticks:trace.length,distanceM:round(distance),returnErrorM:round(origin.distanceTo(game.p)),
    maxTickM:round(maxTick),walls,wet,airTicks:air,maxAirGapM:round(maxGap),insideTicks,swingTicks,
    thresholdTicks:through,minSideClearanceM:round(edge),clearance,maxDoorPoseErrorM:round(maxError),maxDoorAngleErrorRad:round(deltaAngle),
    events,waypoints,trajectorySHA256:sha(JSON.stringify(trace))};
}
