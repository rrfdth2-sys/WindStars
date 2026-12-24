// Local screening only. No boarding, service owner or in-game dispatch here.
// Use the genuine unified service in m03-jade-link-native.local.mjs separately.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {m,V,R,open,bank,sha,pin} from './m03-jade-link-host.local.mjs';
import {goals,pace} from './m03-jade-link-route.local.mjs';
const {game,world,phys,service}=await open({surveyOnly:true}),p=game.p,dir=new V();
assert.equal(bank.title,'栖月西岸');assert.deepEqual(bank.platform.center,[141.03,9.12,201.6]);
const trunk=m.layout.features.find(f=>f.id==='jade-pines-j');
assert(trunk?.solid&&trunk.model==='Pine_2');
const pine={x:trunk.points[0][0],z:trunk.points[0][2],r:.35*trunk.scale};
const berth=service.berths.find(b=>b.id===bank.id),frame=m.railFrame(service.line.routes.main.at(berth.sM));
const at=new V(...bank.platform.center).addScaledVector(frame.f,1.53).addScaledVector(frame.right,-.49);
const sign={x:at.x,z:at.z}; // expected far-side sign on the intertie, checked again live
assert(Math.hypot(sign.x-142.56,sign.z-201.11)<.001);
const cases=[];
for(const u of [141.25,141.32,141.37,141.46,141.52]){
for(const speed of [.52,.62,.70,.75,.80,.84,.93]){
game.warp(...bank.platform.center,0);dir.setScalar(0);for(let i=0;i<8;i++)game.tick(dir,false,false,0);
const points=goals.slice();points[1]=[u,200.28];
let gap=Infinity,maxdist=0,sidegap=Infinity,stuck=false,airseq=0,maxseq=0,mis=0;
let climbs=0,airMax=0;

let tick=0,air=0,walls=0,wet=0,delta=0,tree=999;
outer: for(const [x,z] of [...points,...points.slice(0,-1).reverse(),[141.03,201.6]]){
 let count=0;
 while(Math.hypot(x-p.x,z-p.z)>.075){
  if(++count>405){stuck=true;break outer}
  const a=p.clone();dir.set(x-p.x,0,z-p.z).normalize().multiplyScalar(speed);
  game.tick(dir,false,false,0);tick++;
  const floor=phys.world.castRayAndGetNormal(new R.Ray(new V(p.x,p.y+.35,p.z),new V(0,-1,0)),2,true,R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,phys.capsule);
  if(!floor){stuck=true;break outer}
  gap=Math.min(gap,Math.hypot(Math.max(0,Math.abs(p.x-sign.x)-.07),Math.max(0,Math.abs(p.z-sign.z)-.07))-.30);
  sidegap=Math.min(sidegap,Math.hypot(Math.max(0,Math.abs(p.x-sign.x)-.58),Math.max(0,Math.abs(p.z-sign.z)-.035))-.30);
  let dist=Math.abs(floor.timeOfImpact-.35);
  if(dist>.32){mis++;
    for(let a of [-.09,.09]){
      let q=phys.world.castRayAndGetNormal(new R.Ray(new V(p.x,p.y+.35,p.z+a),new V(0,-1,0)),.9,true,R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,phys.capsule);
      if(q)dist=Math.min(dist,Math.abs(q.timeOfImpact-.35));
    }
  }
  if(!phys.grounded)airseq++;else airseq=0;
  maxseq=Math.max(maxseq,airseq);
  maxdist=Math.max(maxdist,dist);
  tree=Math.min(tree,Math.hypot(p.x-pine.x,p.z-pine.z)-pine.r-.3);
  if(game.climb)climbs++;
  if(!phys.grounded)airMax=Math.max(airMax,Math.abs(floor.timeOfImpact-.35));
  delta=Math.max(delta,p.distanceTo(a));
  if(!phys.grounded)air++;if(phys.wall)walls++;if(m.waters.sample(p,0,.025))wet++;
 }
}
cases.push([u,speed,stuck,air,maxseq,+airMax.toFixed(5),+tree.toFixed(4),+gap.toFixed(3),+sidegap.toFixed(3),+maxdist.toFixed(4),mis,walls,climbs,wet,+delta.toFixed(4),tick]);
}}

const chosen=cases.find(v=>v[0]===goals[1][0]&&v[1]===pace);
assert(chosen&&!chosen[2]&&chosen[6]>.8&&chosen[7]>.8&&chosen[9]<.32&&!chosen[11]&&!chosen[12]&&!chosen[13]);
const hash=Object.fromEntries(['host','survey','route'].map(k=>{
  const f='tests/m03-jade-link-'+k+'.local.mjs';return [f,sha(read(f))];
}));
const result={status:'SURVEY_ONLY',pin,hash,goals,sign,pine,
  terrain:'Original loaded ground, roads, water, cave shell and west approach. Analytical pine and sign bounds. No rail controller.',
  note:'The station board and the reserved moving envelope are below 0.8 m at transfer. Guide excluded. A central ray through the 9 cm joint is retried within the footprint at ±9 cm along Z. Air flags retained.',
  columns:['topX','stick','stuck','ungrounded','maxRun','airCenterDeltaM','pineGapM','postGapM','boardGapM',
    'maxFootprintDeltaM','centerBeyond32cm','walls','climbs','wet','maxMoveM','ticks'],chosen,cases,
  actualBrowser:'NOT RUN'};
phys.world.free();
write(process.argv[2],JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({status:result.status,n:cases.length,chosen}));
