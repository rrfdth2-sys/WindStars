// Run before designing the prop. No scene art is imported by this survey.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {pin} from './m03-creekwind-host.local.mjs';
import {V,T,R,setup,fixture,ground,counts,x,z,xy,yaw,star,radius,points,history,inputs,sha} from './m03-mirror-north-world.local.mjs';
import {drive,envelope,walk,closest} from './m03-mirror-north-route.local.mjs';
const h=Math.hypot;
const data=await setup(),f=fixture(data);
function segment(p,a,b){
  const [u,v]=a,dx=b[0]-u,dz=b[1]-v;
  const s=Math.min(1,Math.max(0,((p[0]-u)*dx+(p[1]-v)*dz)/(dx*dx+dz*dz)));
  return h(p[0]-u-s*dx,p[1]-v-s*dz);
}
function measure(){
  const {a,m,lane,game,phys}=f;
  const dry=ground(f,history.physical.dry[0],history.physical.dry[2]);
  assert(dry.original&&Math.abs(dry.xyz[1]-history.physical.dry[1])<.025);
  const center=ground(f,x,z);
  const hours=[0,6,10.35,14,19.25,23.8];
  let dryPoints=0,minNy=1;
  function sample(X,Z){
    const b=ground(f,X,Z);
    assert(b.original&&b.ny>=.96);
    for(const t of hours)assert.equal(m.waters.surface(X,Z,t),null);
    minNy=Math.min(minNy,b.ny);dryPoints++;return b.xyz;
  }
  const footings=[];
  for(const u of [-.64,.64]){
    const samples=[];
    for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)samples.push(sample(...xy(u+.18*i/4,.19*j/4)));
    const ys=samples.map(p=>p[1]),min=Math.min(...ys),max=Math.max(...ys);
    assert(max-min<.09);
    footings.push({center:samples[40],minY:min,maxY:max,rangeM:max-min,n:samples.length,
      corners:[samples[0],samples[8],samples[72],samples[80]]});
  }
  const plot=JSON.parse(read('src/world/plots.json'));
  const proxies=[...plot.plants.map(([a,b,s])=>[a,b,.34*s]),...plot.stones.map(([a,b,s])=>[a,b,.8*s])];
  const minProxy=Math.min(...proxies.map(([a,b,r])=>h(x-a,z-b)-r-radius));
  assert(minProxy>1);
  const patch=[];
  for(let i=-9;i<=9;i++)for(let j=-4;j<=4;j++)patch.push(sample(...xy(i*.1,j*.1))[1]);
  const high=Math.max(...patch),low=Math.min(...patch);
  const q=new T.Quaternion().setFromAxisAngle(new V(0,1,0),yaw);
  const block=phys.world.intersectionWithShape(new V(x,high+.86,z),q,new R.Cuboid(.87,.85,.22),
    R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,phys.capsule);
  assert.equal(block,null);
  const path=[[game.p.x,game.p.z],...points];
  const axis=Math.min(...path.slice(1).map((p,i)=>segment([x,z],path[i],p)));
  const corridor=1.2,margin=axis-corridor-radius;
  const starGap=h(x-star[0],z-star[1])-radius-1.8;
  const land=read('src/land.ts','utf8');
  for(const l of ['hypot(x, z * 1.06) + 4 * sin(x * 0.08) + 3 * cos(z * 0.12)',
    'abs(dist(x, z) - 91)','1.62 + 0.21 * sin(x * 3.7 + z)'])assert(land.includes(l));
  // For the original painted ring, bound how fast its scalar distance
  // changes. Use the maximum possible half width, including sine variation.
  const ringValue=Math.abs(h(x,1.06*z)+4*Math.sin(x*.08)+3*Math.cos(z*.12)-91);
  const slope=1.06+h(.32,.36),ringMargin=(ringValue-1.83)/slope-radius;
  assert(margin>=.8&&ringMargin>=.8&&starGap>.8);
  const nearest=closest(lane,x,z),step=.025;
  const profiles=[a.MINE_CART_PROFILE,a.SURFACE_PASSENGER_PROFILE];
  const bounds=profiles.map(p=>({id:p.id,lengthM:p.lengthM,halfSweepM:p.halfSweepM,minimumM:Infinity}));
  const n=Math.ceil(lane.lengthM/step);
  for(let i=0;i<=n;i++){
    const s=Math.min(i*step,lane.lengthM);
    for(const [k,p] of profiles.entries()){
      const gap=envelope(a,lane,s,p)-step;
      if(gap<bounds[k].minimumM)Object.assign(bounds[k],{minimumM:gap,s});
    }
  }
  assert(nearest.side>radius&&bounds.every(b=>b.minimumM>.8));
  return {center,footings,headingRadians:yaw,reservedRadiusM:radius,boxEmpty:!block,minPlotProxyGapM:minProxy,
    dryControl:dry,land:{low,high,minNy,dryPoints,hours,waterQueries:hours.length*dryPoints},
    path:{axisM:axis,protectedHalfWidthM:corridor,remainingM:margin,ringValue,ringMaxHalfWidthM:1.83,
      ringLipschitz:slope,conservativeRingMarginM:ringMargin,starTriggerMarginM:starGap},
    rail:{nearest,step,samples:n+1,bounds,scope:'Second vehicle is a sampled geometric envelope only.'}};
}
try {
  const trial=measure();
  const driveProof=drive(f);
  const controls=[walk(f,true).proof];
  const second=fixture(data);
  try{controls.push(walk(second,false).proof)}finally{second.phys.world.free()}
  const files=inputs();
  for(const p of ['tests/m03-mirror-north-route.local.mjs','tests/m03-mirror-north-survey.local.mjs'])files[p]=sha(read(p));
  const report={status:'PASS_NATIVE_MIRROR_DRY_SURVEY',scope:'Before new art. Original Adventure, registered service, steel, earthworks, one cart integrator. Trajectory geometry and star predicate only. No live boarding, star grants, shoreline, browser, device or full-world traffic.',
    history,pin,files,counts:counts(f),service:data.service.order,station:data.station,trial,controls,drive:driveProof,
    browser:'NOT RUN',android:'NOT RUN'};
  if(process.argv[2])write(process.argv[2],JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify({status:report.status,trial,controls:controls.map(c=>[c.mode,c.ticks,c.minSideM,c.minCapsuleToArtM]),
    drive:driveProof.minBoundM}));
}finally{f.phys.world.free()}
