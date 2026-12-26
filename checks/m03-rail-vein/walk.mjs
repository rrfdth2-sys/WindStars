// Execute from an isolated R20 source with the two verified M03 native host modules.
// One synthetic initial platform spawn. All further motion uses ordinary game controls.
import {m,T,V,R,open,sha,pin} from '../../source/tests/m03-jade-link-host.local.mjs';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import assert from 'node:assert/strict';
const out=process.argv[2];assert(/^\.\.\/private\/[a-z0-9-]+\.json$/.test(out));
const route=JSON.parse(read('studio/examples/m02/tide-ledge.route.json')),earth=JSON.parse(read('studio/examples/m02/tide-ledge.earthwork.json'));
const [west,home]=route.construction.stops;
const apron=earth.approaches.find(a=>a.stopId===home.id),dry=earth.dryGroundLinks.find(s=>s.stopId===west.id);
const goals=[['nose',apron.platformNose],['land',apron.landAt],['turn',[-95.10,-26,-198.24]],['south',[-95.10,-26,-200]],['dry',dry.walk[0]],
 ['S11',dry.endXYZ],['gate',[-106,-26,-200]],['throat',[-113.65,-26,-200]],['approach',[-116.8,-26,-200]],
 ['lookout',[-120.5,-26,-199.55]],['west',[-124.25,-26,-200]]];
assert.equal(home.id,'m02.tide-ledge.b');assert.equal(west.id,'m02.tide-ledge.a');
const f=await open(),{game,phys,rail,world,sync,d,click,scene}=f;
try {
 const p=game.p,radius=phys.capsule.radius(),zero=new V(),dir=new V();
 const recorded=[],snapshots=[],stops=[],air=[],trace=[],faults=[],regions=[];
 const metrics={minRailM:1e3,minOuterM:1e3,minHeadM:1e3,maxFootGapM:0,maxMoveM:0,maxCrossM:0};
 const down=new V(0,-1,0),up=new V(0,1,0),profile=m.MINE_CART_PROFILE,step=m.step;
 const ray=(x,y,z,dir,max)=>phys.world.castRayAndGetNormal(new R.Ray(new V(x,y,z),dir),max,true,R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,phys.capsule);
 const counts=()=>({colliders:phys.world.colliders.len(),bodies:phys.world.bodies.len()});
 const [from,,,to]=route.map.runs[0].edges[0].points;
 const parked=(k)=>{
  sync();const roster=JSON.parse(d.m02DualTrains),mine=roster.find(q=>q[0]==='m02.ridge-tide');
  assert.equal(roster.length,3);assert(mine&&roster.every(q=>q[2]===0&&q[3]===0));
  if(recorded.length)assert.deepEqual(roster,recorded[0]);else recorded.push(roster);
  const shaft=JSON.parse(d.m02TideShaft);
  assert(shaft.noPublicRouting&&shaft.externalCap.id==='m02.ridge-link.saddle.limit'&&shaft.externalCap.hit>0&&shaft.externalCap.hit<1);
  const s={k,s:mine[1],owner:d.m02DualActive,station:d.m02Station,canBoard:d.m02CanBoard,phase:d.m02RidePhase,xyz:p.toArray(),cart:d.m02Cart,grounded:phys.grounded,
   capsule:phys.capsule.isEnabled(),cap:shaft.externalCap.hit,grant:!!JSON.parse(d.m02UnifiedYard).routeGrant};
  assert(!s.grant);snapshots.push(s);return s;
 };
 const operate=key=>{
  const board=key==='board',before=parked(key+'-start');
  assert.equal(before.owner,'m02.ridge-tide');assert.equal(before.station,home.id);
  if(board)assert.equal(before.canBoard,'true');
  click(key);let n=0;while(rail.busy()&&!rail.mounted()){assert(++n<120);assert(rail.tick(step))}
  const after=parked(key+'-end');after.ticks=n;
  assert.equal(rail.mounted(),board);assert.equal(phys.capsule.isEnabled(),!board);
  assert.equal(after.phase,board?'ride':'walk');return after;
 };
 game.warp(...home.platform.center,0);
 for(let i=0;i<16;i++){assert(!rail.tick(step));game.tick(zero,false,false,0)}
 const init=parked('start');assert.equal(init.cart,'-90.02000,-25.93600,-196.22000');
 assert(phys.grounded);const first=operate('board');operate('exit');
 const begin=p.clone(),start=counts();
 const forbid=()=>{throw Error('unexpected warp')};game.warp=forbid;
 let metres=0,heading='out',outM=0;
 function tick(input){
   const old=p.clone();assert(!rail.tick(step));game.tick(input,false,false,0);
   const delta=old.distanceTo(p),[x,y,z]=p.toArray(),tick=trace.length;
   metres+=delta;
   const floor=ray(x,y+.35,z,down,2),top=ray(x,y+.3,z,up,12);
   const gap=floor?floor.timeOfImpact-.35:999;
   const wet=m.waters.sample(p,game.time,.025);
   const railGap=Math.hypot(x-Math.min(to[0],Math.max(from[0],x)),z-from[2])-profile.halfSweepM-radius;
   const span=top?top.timeOfImpact+.30+gap:999;
   metrics.minRailM=Math.min(metrics.minRailM,railGap);metrics.minHeadM=Math.min(metrics.minHeadM,span);
   if(z<=-199.2)metrics.minOuterM=Math.min(metrics.minOuterM,railGap);
   metrics.maxFootGapM=Math.max(metrics.maxFootGapM,Math.abs(gap));metrics.maxMoveM=Math.max(metrics.maxMoveM,delta);
   if(!phys.grounded)air.push({tick,heading,xyz:p.toArray(),gap});
   if(!phys.capsule.isEnabled()||game.climb||game.fly||game.swim||phys.wall||delta>.12||Math.abs(gap)>.32||wet||span<2.23||railGap<0)
     faults.push({tick,heading,xyz:p.toArray(),gap,wall:phys.wall,delta,span,railGap,wet:wet?.body?.id});
   const loc=world.locate(p,0),reg=loc.region+'/'+loc.layer;
   if(regions.at(-1)?.region!==reg)regions.push({tick,region:reg,xyz:p.toArray()});
   trace.push([x,y,z,phys.grounded,gap,span,railGap,heading]);
 }
 const legs=[...goals,...goals.slice(0,-1).reverse(),['S12',home.platform.center]];
 for(const [label,[x,_,z]]of legs){
   let n=0;while(Math.hypot(p.x-x,p.z-z)>.067){
     if(++n>400)throw Error('stuck '+label+' '+p.toArray()+' '+JSON.stringify(faults.slice(0,2)));
     tick(dir.set(x-p.x,0,z-p.z).normalize().multiplyScalar(.78));
   }
   if(['west','lookout','S12'].includes(label))for(let i=0;i<16;i++)tick(zero);
   const floor=ray(p.x,p.y+.35,p.z,down,2),loc=world.locate(p,0);
   const stop={label,heading,tick:trace.length,xyz:p.toArray(),metres,grounded:phys.grounded,canStand:phys.canStand(p),floorY:p.y+.35-floor.timeOfImpact,layer:loc.layer,region:loc.region};
   stops.push(stop);
   if(['lookout','west','S11'].includes(label)){parked(label);assert(!rail.board()&&!rail.busy())}
   if(label==='west'){outM=metres;heading='return'}
 }
 const returned=parked('back'),end=counts(),deltaM=p.distanceTo(begin),last=operate('board');
 assert.deepEqual(first.xyz,last.xyz);assert.deepEqual(start,end);
 const data={scope:'Isolated original R20 native owner, real rail handlers and fixed-step walking. One initial spawn. No driving, input automation, saved game, weather, full assets or FPS.',
  pin,route:route.map.id,base:sha(read('src/main.ts')),step,roster:recorded[0],radius,sweep:profile.halfSweepM,begin:begin.toArray(),end:returned.xyz,deltaM,
  start,endCounts:end,ticks:trace.length,metres,outM,metrics,regions,air,faults,stops,snapshots,trace:sha(JSON.stringify(trace)),sample:trace.filter((_,i)=>i%20===0)};
 write(out,JSON.stringify(data,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ticks:data.ticks,metres,outM,deltaM,metrics,air:air.length,faults:faults.length,regions:regions.map(x=>x.region),bad:stops.filter(s=>!s.canStand||!s.grounded)}));
 assert.equal(faults.length,0);assert.equal(air.length,0);assert(deltaM<.18);assert(stops.every(s=>s.grounded&&s.canStand));
}finally{phys.world.free()}
