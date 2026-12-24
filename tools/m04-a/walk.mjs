// Fixed test itinerary only. No new path, travel permission, saved marker or warp between probes.
import assert from "node:assert/strict";
import {field,round,xyz} from "./survey.mjs";
import {wind,blush} from "./sites.mjs";
import {digest} from "./pins.mjs";
export function itinerary(second){
  const a=wind.walk,b=blush.walk;
  return [...a.slice(0,11),...(second?[...b.slice(1),...b.slice(0,3).reverse()]:[]),...a.slice(11),...a.slice(0,5).reverse()];
}
export function walk(base,second=true,observer=()=>{}){
  const {game,phys,world,handle,school,T}=base,{point,wet}=field(base),path=itinerary(second),dt=1/60;
  const pos=game.p,dir=new T.Vector3(),acc=[],trace=[],passed=[],air=[];
  let distance=0,maxMiss=0,dry=0,wall=0;
  assert(Math.hypot(pos.x,pos.z-115)<.15&&phys.world.timestep>0,"Use the initial meadow spawn");
  const tick=(move,heading)=>{
    const prior=pos.clone();
    assert(!handle.tick(dt),"Unexpected rail custody");
    game.tick(move,false,false,heading);world.tick(pos);school.tick(dt,pos,0);
    distance+=prior.distanceTo(pos);
    assert(!(game.swim||game.glide||game.fly||game.climb||handle.busy())&&prior.distanceTo(pos)<.22,"Unrequested movement mode at "+xyz(pos)+" tick "+trace.length);
    assert.equal(world.layer(pos),"L0");
    assert(!wet(pos.x,pos.y,pos.z));dry++;
    if(!phys.grounded)air.push(trace.length);
    if(phys.wall)wall++;
    const ground=point(pos.x,pos.z),delta=pos.y-ground.y;
    assert(delta>-.045&&delta<.18,"Off ground at "+xyz(pos)+" by "+delta);
    maxMiss=Math.max(Math.abs(delta),maxMiss);
    trace.push([...pos.toArray(),phys.grounded,game.action]);
    if(trace.length%12===0)acc.push(xyz(pos));
    observer(pos,trace.length);
  };
  for(let i=0;i<16;i++)tick(dir,0);
  for(const [x,z] of path.slice(1)){
    const length=Math.hypot(x-pos.x,z-pos.z),limit=90+Math.ceil(length*35);
    let n=0;
    for(;Math.hypot(x-pos.x,z-pos.z)>.17;n++){
      assert(n<limit,"Stuck at "+xyz(pos)+" towards "+[x,z]);
      dir.set(x-pos.x,0,z-pos.z);
      dir.setLength(Math.min(1,.65+dir.length()*.49));
      tick(dir,Math.atan2(dir.x,-dir.z));
    }
    passed.push({to:[x,z],xyz:xyz(pos),frame:trace.length});
  }
  for(let i=0;i<20;i++)tick(dir.setScalar(0),0);
  assert(Math.hypot(pos.x,pos.z-115)<.3&&phys.grounded);
  const cold=base.canvas.forgeColdReadOnly?.();
  if(cold)assert(cold.buffersEnabled&&cold.retained===52211);
  return {status:"PASS_NATIVE_ADVENTURE_ROUND_TRIP",path:second?"both":"windcomb",hz:60,
    fixedSteps:trace.length,distanceM:round(distance),maxAbsFeetMinusMeshM:round(maxMiss),dry,wall,
    nonGroundedTicks:air.length,nonGroundedAtStart:air.filter(i=>i<16).length,
    endpoint:xyz(pos),sha256:digest(trace),passed,sampleEveryFrames:12,sampledSHA256:digest(acc),
    forge:cold?{retained:cold.retained,buffersEnabled:cold.buffersEnabled}:null,
    scope:"Real Adventure.tick, Rail.tick, WorldCore.tick, Reef.tick, Rapier.move. Scripted direction, no DOM or render."};
}
