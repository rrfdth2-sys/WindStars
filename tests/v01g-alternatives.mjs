// G13. Offline options survey only. Run in an isolated G10 host copy; never move or hydrate a lot.
import {loadForge} from "../tools/forge-loader.mjs";
import {d,way,sha,save} from "./v01-f-bridge.mjs";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const {sample}=await loadForge("/src/cartography/region.ts");
const {insideRing,edgeDistance}=await loadForge("/src/cartography/exterior.ts");
const src={};
const read=(name,p,expected)=>{
  const raw=readFileSync(p);
  src[name]=createHash("sha256").update(raw).digest("hex");
  assert.equal(src[name],expected);return JSON.parse(raw);
};
const g=process.argv[2]||".";
const {real}=read("G10",g+"/checks/v01g/supply-host.json","8aa5a472a9623f125858c1fc2716e7c23c4a58047a2ceaa9f22501f637a7b1f2");
const garden=read("G6b",g+"/checks/v01g/garden-layout.json","c211da3392445722e4250230c4e89586c6eeaa87ba6fad3dc5b5228dea371c69");
const layout=read("layout","studio/examples/creekwind-layout.json","d1ebfd2dbb71bffa71add4506b6a76af3db48fe61af4ef30d62d139f3e572dac");
const {bodies}=read("native","src/cartography/water/network.json","dca81a69fa45d53a88fb84bbce6f513057aa1eafb0f8aecf7403854f577c8811");
const {ring,tributary:t}=d.exterior;
src.F03=sha([d]);src.tributary=sha(t);src.way=sha(way);
assert.equal(src.F03,"47f1c86bd5605bd794e6134624a39ff098246f1a4c58fb667ef2e914a176e75b");
assert.equal(src.tributary,"9c1a2a5958ae16d94edef1b4f7cbd4432a4f4441c9950f48fad4dc792d32781a");
const hi=b=>Math.max(...b.points.map(p=>p[1]));
const native=bodies.map(b=>({id:b.id,layer:b.layer,maxDatum_m:hi(b),eligibleLayer:b.layer==="L0"}));
const [sx,sy,sz]=t.points[0],[ix,iy,iz]=real.section.inlet.invert_m;
const h=(x,z)=>sample(d.field,x,z,()=>{throw Error("outside sampled field");});
const obs=real.samples[0],head=iy-sy,length=Math.hypot(sx-ix,sz-iz);
assert.equal(sy,hi(t));assert.equal(sy,obs.head_m.highest);
assert(native.filter(x=>x.eligibleLayer).every(x=>x.maxDatum_m<=sy));
assert(real.samples.every(o=>Math.abs(o.deficits.freeSurface_m-head)<1e-6));
assert(head>0 && real.gravity>0);
const reserve=layout.reserves.find(i=>i.id===garden.reserve),r=reserve.radius,[ox,oz]=reserve.center;
const pads=garden.footprints.filter(p=>p.id.includes("plot-"));
assert.equal(pads.length,2);assert.equal(r,3.6);
function profile(x,z) {
  // Integer lattice vertices bound the affine surface over every triangle of an enclosing square.
  const y=[];
  for(let a=Math.floor(x-r);a<=Math.ceil(x+r);a++)
    for(let b=Math.floor(z-r);b<=Math.ceil(z+r);b++)y.push(h(a,b));
  const yaw=Math.atan2(h(x,z+1)-h(x,z-1),h(x-1,z)-h(x+1,z));
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const relief=pads.map(({x1,x2,z1,z2})=>{
    const samples=[[x1,z1],[x1,z2],[x2,z1],[x2,z2],[(x1+x2)/2,(z1+z2)/2]]
      .map(([u,v])=>h(x+c*u+s*v,z-s*u+c*v));
    return Math.max(...samples)-Math.min(...samples);
  });
  return {xz:[x,z],y_m:h(x,z),square_m:[Math.min(...y),Math.max(...y)],
    bed5ptRelief_m:relief,yawDeg:yaw*180/Math.PI,offsetXZ_m:Math.hypot(x-ox,z-oz),
    springXZ_m:Math.hypot(sx-x,sz-z)};
}
const current=profile(ox,oz);
assert(Math.abs(current.yawDeg-garden.yaw)<1e-5);
assert(current.square_m[0]>sy);
const steps=Math.ceil(length/.5),direct=[];
for(let i=0;i<=steps;i++){
  const f=i/steps,x=sx+f*(ix-sx),z=sz+f*(iz-sz);
  assert(insideRing(ring,x,z));
  direct.push({xz:[x,z],chainage_m:f*length,y_m:h(x,z)});
}
const high={native,spring:t.points[0],inlet:real.section.inlet.invert_m,inletDeficit_m:head,
  evenIdealVelocityHeadDeficit_m:obs.deficits.idealSampleHead_m,
  closestObservedStreamXZ_m:obs.nearestSampleXZ_m,
  springToInletXZ_m:length,straightGroundSamples:direct.length,crest:direct.reduce((a,b)=>b.y_m>a.y_m?b:a),
  sensitivityOnly:{grade:real.section.grade,minSourceDatum_m:iy+length*real.section.grade},
  verdict:"HOLD: no sufficiently high same-layer source. Grade extrapolation is not a route or design."};
const seg=(x,z,a,b)=>{
  const dx=b[0]-a[0],dz=b[2]-a[2],len2=dx*dx+dz*dz;
  assert(len2>0);const u=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[2])*dz)/len2));
  return Math.hypot(a[0]+u*dx-x,a[2]+u*dz-z);
};
const clearance=(x,z,line,halfWidth)=>Math.min(...line.slice(1).map((b,k)=>
  seg(x,z,line[k],b)-halfWidth(k)-r));
const wet=(x,z)=>clearance(x,z,t.points,k=>Math.max(t.sections[k][1],t.sections[k+1][1])/2);
const routes=d.ways;
const road=(x,z)=>Math.min(...routes.map(w=>clearance(x,z,w.points,()=>w.width/2)));
const fixed=[
  ...layout.plots.map(p=>{const e=layout.envelopes[p.model];return [...p.center,Math.hypot(e.visibleX,e.visibleZ)];}),
  ...layout.reserves.filter(v=>v!==reserve).map(v=>[...v.center,v.radius]),
  ...d.features.flatMap(f=>f.points.map(p=>[p[0],p[2],0]))
];
const asset=(x,z)=>Math.min(...fixed.map(([a,b,k])=>Math.hypot(a-x,b-z)-k-r));
assert(wet(sx,sz)<0);assert(road(way.nodes[0][0],way.nodes[0][2])<0);
assert(asset(...layout.plots[0].center)<0);
const [x0,z0,x1,z1]=d.field.bounds;
const counts={inside:0,bankClear:0,routeClear:0,anchorsClear:0,centerBelow:0,squareBelow:0,bedWindow:0};
let lower,nearest,best,flattest,optimistic;
counts.centerBelowBedWindow=0;
for(let x=Math.floor(x0+r)+1;x<=x1-r;x++)for(let z=Math.ceil(z0+r);z<=z1-r;z++){
  if(!insideRing(ring,x,z)||edgeDistance(ring,x,z)<=r)continue;
  counts.inside++;
  const bank=wet(x,z);if(bank<=0)continue;counts.bankClear++;
  const street=road(x,z);if(street<=0)continue;counts.routeClear++;
  const obstacles=asset(x,z);if(obstacles<=0)continue;counts.anchorsClear++;
  if(h(x,z)>=sy)continue;counts.centerBelow++;
  const site={...profile(x,z),margin_m:{bank,street,obstacles}};
  if(!lower||site.offsetXZ_m<lower.offsetXZ_m)lower=site;
  if(!optimistic||Math.max(...site.bed5ptRelief_m)<Math.max(...optimistic.bed5ptRelief_m))optimistic=site;
  if(Math.max(...site.bed5ptRelief_m)<=.15-.02)counts.centerBelowBedWindow++;
  if(site.square_m[1]>=sy)continue;counts.squareBelow++;
  if(!nearest||site.offsetXZ_m<nearest.offsetXZ_m)nearest=site;
  const spread=Math.max(...site.bed5ptRelief_m);
  if(!flattest||spread<Math.max(...flattest.bed5ptRelief_m))flattest=site;
  if(spread>.15-.02)continue;counts.bedWindow++;
  if(!best||site.offsetXZ_m<best.offsetXZ_m)best=site;
}
const relocation={reserve,existing:current,search:"1 m integer centres; entire reserve inside ring east of original boundary; bankfull max endpoint half-width, route & deck half-width, plot envelope circle, other reserves, model origins only. Existing two raised plots 5-point burial range <=130 mm.",
  counts,flattestLowerCenter:optimistic??null,closestLowerCenter:lower??null,closestLowerEnclosingSquare:nearest??null,
  flattestLowerEnclosingSquare:flattest??null,closestSurvivor:best??null,
  verdict:"HOLD: conservative prefilter, no construction. No source connection, detailed asset extents, foundation seating, route, available flow or gameplay proof inferred."};
const pump={gravity:real.gravity,minStaticHead_m:head,minJPerKg:real.gravity*head,
  downstreamGaps_m:obs.beds.map(p=>p.horizontalGap_m),
  verdict:"HOLD: minimum static work from highest free surface, no losses, no flow, efficiency, energy source, terminal depth or distributor credited."};
assert(Math.max(...current.bed5ptRelief_m)<=.15-.02 && counts.centerBelow>0 && counts.centerBelowBedWindow<counts.centerBelow);
const out={schema:"v01g-irrigation-options/1",src,high,relocation,pump,
  ownership:"S4 field + interaction; W11 shadow ledger only, no second flow/force; G geometry + dry anchors only.",
  mode:"Read-only offline survey on F03 + archived G10 runtime probes",changed:[],waterTransfer:"NOT RUN",Android:"NOT RUN",admission:"HOLD"};
save("options",out);
console.log(JSON.stringify({counts,first:best?.xz,crest:high.crest,head,pump:pump.minJPerKg}));
