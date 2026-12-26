// Exercise both edges of the existing S14 joint. Record failures even if the walk finishes.
import assert from "node:assert/strict";
export function walkLanding(s,path,report){
  const {T,phys,game,r,world,canvas,d,pos,step}=s;
  const p=game.p,start=p.clone(),dir=new T.Vector3(),up=new T.Vector3(0,1,0);
  const car=canvas.dataset.m02Cart,events=[],points=[],contacts=[],trace=[];
  const fleet=()=>JSON.parse(canvas.dataset.m02DualTrains);
  const parked=fleet(),owner="m02.ridge-tide";
  assert.equal(canvas.dataset.m02DualActive,owner);
  assert.equal(parked.filter(t=>t[0]===owner&&Math.abs(t[1]-Number(canvas.dataset.m02RailS))<.0001).length,1);
  assert(parked.length===3&&parked.every(t=>t[2]===0));
  const status=()=>d.visit.snapshot().phase;
  assert.equal(status(),"walking");
  assert(start.distanceTo(new T.Vector3(-112.6071592,29.0568,-208.8988776))<.24);
  let minHead=Infinity,maxFoot=0,stepMax=0,invalid=0,distance=0;
  const initial=pos(),stops=[1,2,18,19];
  function advance(n,hold){
    const last=p.clone();
    step(dir);assert(!r.busy()&&phys.capsule.isEnabled());
    const delta=p.distanceTo(last),foot=p.y-phys.surface(p.x,p.y,p.z);
    const head=.24+phys.ray(p.clone().addScaledVector(up,.24),up,2.16);
    const stand=phys.canStand(p);
    const onFoot=phys.grounded&&!game.air&&!game.fly&&!game.swim&&!game.climb&&!game.glide;
    const xyz=()=>p.toArray().map(v=>+v.toFixed(6));
    assert.equal(world.layer(p),"L0");
    assert.equal(game.health,initial.hp);
    // The away HUD lists a different default line when no service is selectable.
    assert.deepEqual(fleet(),parked);
    if(canvas.dataset.m02DualActive===owner)assert.equal(canvas.dataset.m02Cart,car);
    if(!onFoot||!stand||head<2||Math.abs(foot)>=.25||delta>=.33){
      invalid++;
      if(contacts.length<20)contacts.push({n,hold,tick:pos().tick,xyz:xyz(),head,foot,delta,stand,ground:phys.grounded,anim:game.anim});
    }
    if(stops.includes(n)&&hold)events.push([n,+onFoot,+stand]);
    trace.push([...p.toArray(),+onFoot,+stand]);
    stepMax=Math.max(stepMax,delta);maxFoot=Math.max(maxFoot,Math.abs(foot));
    distance+=delta;minHead=Math.min(minHead,head);
  }
  for(const [n,[x,z]] of path.entries()){
    const gap=()=>Math.hypot(p.x-x,p.z-z);
    const ramp=n<=5||n>=15;
    let age=0,best=Infinity;
    while(gap()>.115){
      if(best-gap()>.009){best=gap();age=0}
      assert(++age<100&&trace.length<3000,"stuck at "+n);
      dir.set(x-p.x,0,z-p.z).normalize().multiplyScalar(Math.min(ramp ? .78 : 1,gap()*1.6));
      advance(n,false);
    }
    dir.setScalar(0);
    for(let k=0;k<(stops.includes(n)||n===8?30:n===20?18:0);k++)advance(n,true);
    points.push({n,tick:pos().tick,p:pos().p,phase:status(),ground:phys.grounded});
  }
  r.updateUI();
  const result={status:invalid?"HOLD":"PASS",steps:trace.length,distance,minHead,maxFoot,stepMax,invalid,contacts,points,
    edgePauses:stops.map(n=>({n,ticks:events.filter(e=>e[0]===n).length,
      groundedAndClear:events.filter(e=>e[0]===n&&e[1]&&e[2]).length})),
    parked,stationErrorM:start.distanceTo(p),sameCar:canvas.dataset.m02DualActive===owner&&canvas.dataset.m02Cart===car,phase:status(),canBoard:canvas.dataset.m02CanBoard==="true"};
  report(result,trace);
  assert.equal(status(),"back");assert(result.sameCar&&result.canBoard&&result.stationErrorM<.22);
  assert.equal(invalid,0,"walkable but contact HOLD");
  return result;
}
