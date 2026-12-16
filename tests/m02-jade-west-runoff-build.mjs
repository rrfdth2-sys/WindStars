import {runoffLiner,runoffPulse,len,sub,unit,add,mul} from "./m02-forge-runoff-kit.mjs";
import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
const [field,westFile,shortFile,pineFile]=process.argv.slice(2),json=x=>JSON.parse(read(x)),sha=x=>createHash("sha256").update(read(x)).digest("hex");
const districts=json(field);
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:"creekwind",start:districts.find(p=>p.id==="creekwind").start})};
const v=await createServer({configFile:false,define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"},server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]}});
try{
const {compileFixedRailLane}=await v.ssrLoadModule("/src/cartography/rail-line.ts");
const {railFrame}=await v.ssrLoadModule("/src/cartography/rail-volume.ts");
const {height,path,reserved}=await v.ssrLoadModule("/src/land.ts"),{waters}=await v.ssrLoadModule("/src/cartography/water/map.ts"),{withinWorld}=await v.ssrLoadModule("/src/cartography/active.ts");
const west=json(westFile).geometry,short=json(shortFile).rail,pine=json(pineFile).geometry;
const rev=short.edges.slice().reverse().map(p=>({...p,points:p.points.slice().reverse()}));
assert.equal(sha(westFile),"456293af3d12746b853a1378138a65ad88675e7023f0e8acdf53ef32b805c8fd");
assert.equal(sha(shortFile),"f6eac3322525cb91828cd0abdabd5f82b02e2113177e1d1d63d555808a649b02");
assert.equal(sha(pineFile),"d9a93d69e02f5e4486f609c398f7a63462aa12e8495cd06d00dd0f514d1d8de3");
const rootsPushLater=[];
const reversePine=pine.edges.slice().reverse().map(p=>({...p,points:p.points.slice().reverse()}));
const ln=compileFixedRailLane("main",[...west.edges,...rev,...reversePine],.16,6,0);
const {plotsClear}=await v.ssrLoadModule("/src/world/strata.ts");
const plots=json("src/world/plots.json");
for(const [i,[x,z,s]] of plots.plants.entries())if(i!==490&&x>92&&x<132&&z>200&&z<221&&!plotsClear(x,z))
 rootsPushLater.push([i,x,z,s]);
const roots=districts.find(d=>d.id==="jade-valley").features.filter(f=>f.solid&&/Tree|Pine/.test(f.model??"")).map(q=>({id:q.id,x:q.points[0][0],z:q.points[0][2],r:.35*q.scale+.45}));
roots.push({id:"relocation490",x:122.49785,z:216.40826,r:.9168438});
for(const [i,x,z,k] of rootsPushLater)roots.push({id:"plots.plants["+i+"]",x,z,r:.34*k+.45});
for(const [i,[x,z,k]] of plots.stones.entries())if(k>.9&&x>92&&x<132&&z>200&&z<221&&!plotsClear(x,z))
 roots.push({id:"stone."+i,x,z,r:.8*k+.17});
function site(x,z){
 return {x,z,y:height(x,z),block:!withinWorld(x,z)||reserved(x,z,.17)||path(x,z)<2||!!waters.surface(x,z,10.35),root:roots.find(o=>Math.hypot(o.x-x,o.z-z)<o.r)?.id??null};
}
const p=(s,w=0)=>{const f=railFrame(ln.at(s));return f.p.clone().addScaledVector(f.right,w).toArray()};
const parcel=[
 {id:"north",from:37.65,to:18.3,side:-1,knots:[[97.79,10.49,205.91],[98.25,9.37,205.20],[98.47,8.29,204.35]],axis:[.10,-.995],area:132,coefficient:.81},
 {id:"jade",from:40.35,to:65.05,side:1,knots:[[128.69,9.67,216.89],[128.96,8.75,216.16],[129.42,8.47,215.47]],axis:[.99,.25],area:167,coefficient:.82}
];
const R=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await R.init();
const faces=[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0],ID="m02.return.west-runoff.";
const vec=([x,y,z])=>({x,y,z}),q0={x:0,y:0,z:0,w:1},parts=[],stats=[];
function prism(id,role,a,b,pol){return {id:ID+id,role,vertices:[...pol.map(([w,h])=>a(w,h)),...pol.map(([w,h])=>b(w,h))],indices:faces};}
const corners=(a,b,lo,hi)=>[[a,lo],[b,lo],[b,hi],[a,hi]];
const loc=(s,w,h=0)=>{const t=railFrame(ln.at(s));return t.p.clone().addScaledVector(t.right,w).addScaledVector({x:0,y:1,z:0},h).toArray();};
const approvedDry= (x,z)=>{const q=site(x,z);return !q.block&&!q.root;};
function worldAdd(w,q){
 assert(q.vertices.flat().every(Number.isFinite)&&q.indices.every(i=>Number.isInteger(i)&&i>=0&&i<q.vertices.length));
 const c=q.vertices.reduce((r,a)=>r.map((v,i)=>v+a[i]/q.vertices.length),[0,0,0]);
 return w.createCollider(R.ColliderDesc.trimesh(Float32Array.from(q.vertices.flatMap(a=>sub(a,c))),Uint32Array.from(q.indices)).setTranslation(...c));
}
for(const d of parcel){
 const localParts=[],gutter=[],runs=Math.ceil(Math.abs(d.to-d.from)/.43),channelWidth=.238;
 const coord=s=>loc(s,d.side*1.31,.014);
 let minGutter=Infinity;
 for(let i=0;i<=runs;i++){
  const s=d.from+(d.to-d.from)*i/runs,P=coord(s);gutter.push({s,P});
  if(i===0)continue;
  const before=gutter[i-1],g=(before.P[1]-P[1])/Math.hypot(P[0]-before.P[0],P[2]-before.P[2]);
  minGutter=Math.min(minGutter,g);assert(g>.002,JSON.stringify({id:d.id,s,g}));
  const f=s=>(w,h)=>loc(s,d.side*1.31+w,h);
  localParts.push(prism(d.id+".base."+i,"shallow-gutter-invert",f(before.s),f(s),corners(-.142,.142,.001,.014)));
  for(const u of [-.135,.135])localParts.push(prism(d.id+".sides."+i+"."+u,"splash-retaining-gutter-side",f(before.s),f(s),corners(u-.017,u+.017,.003,.130)));
 }
 const transfer=gutter.at(-1).P;
 const tee=railFrame(ln.at(d.to));
 const pStart=loc(d.to,2.12*d.side,.080),openLip=loc(d.to,2.12*d.side,-.012);
 const mouthGapM=Math.hypot(...sub(openLip,pStart).filter((_,i)=>i!==1));assert(mouthGapM<.001);
 // The first pipe ring is beyond the rail deck; the floor chute from the
 // gutter descends onto the pipe invert and never asks to cut stocked rail.
 const transverse=(w,h)=>[transfer[0]+tee.f.x*w,transfer[1]+h,transfer[2]+tee.f.z*w],exitCross=(w,h)=>[openLip[0]+tee.f.x*w,openLip[1]+h,openLip[2]+tee.f.z*w];
 localParts.push(prism(d.id+".transverse-bed","open-chute-to-mouth",transverse,exitCross,corners(-.11,.11,-.014,.0)));
 for(const offset of [-.11,.11])localParts.push(prism(d.id+".transverse-"+offset,"solid-chute-rail",transverse,exitCross,corners(offset-.013,offset+.013,-.012,.11)));
 const liner=runoffLiner(ID+d.id+".sleeve",[pStart,...d.knots]);
 localParts.push(liner);
 const soil=[],structuralWorld=new R.World({x:0,y:0,z:0}), lining=worldAdd(structuralWorld,liner);
 let clearBore=0;
 for(let i=0;i<liner.poly.length-1;i++)for(const f of [.10,.35,.65,.90]){
  const pos=add(liner.poly[i],mul(sub(liner.poly[i+1],liner.poly[i]),f));
  // aperture probe adds each bore ring and asserts the earth does not fill
  // the inside. Original stock land surface remains geometrically intact.
  for(const w of [-.14,0,.14])for(const z of [-.14,0,.14]){
   const x=pos[0]+w,Z=pos[2]+z,q=site(x,Z);soil.push(q);
   assert(!q.block&&!q.root,JSON.stringify({id:d.id,pipeGuard:q}));
   assert(pos[1]-.057>=q.y-.015,JSON.stringify({id:d.id,submergedOrBuriedBore:pos,realGround:q.y}));
  }
 }
 structuralWorld.step();
 for(let i=0;i<liner.poly.length-1;i++)for(const f of [.10,.35,.65,.90]){
  const b=add(liner.poly[i],mul(sub(liner.poly[i+1],liner.poly[i]),f));
  assert(!structuralWorld.intersectionWithShape(vec(b),q0,new R.Ball(.047),undefined,undefined,undefined,undefined,c=>c.handle===lining.handle));
  clearBore++;
 }
 const plugAt=liner.poly[Math.floor(liner.poly.length/2)],plug=structuralWorld.createCollider(R.ColliderDesc.ball(.094).setTranslation(...plugAt));structuralWorld.step();
 assert(structuralWorld.intersectionWithShape(vec(plugAt),q0,new R.Ball(.047),undefined,undefined,undefined,undefined,c=>c.handle===plug.handle));
 structuralWorld.removeCollider(plug,false);
 // Visible cradles genuinely hold the pipe in the dry slope; both pier
 // foundations sample local terrain across a full 0.34m pad.
 const cradles=[];
 for(const [j,index] of [3,Math.floor(liner.poly.length*.56),liner.poly.length-6].entries()){
  const [x,y,z]=liner.poly[index],samples=[-.17,0,.17].flatMap(u=>[-.17,0,.17].map(v=>site(x+u,z+v)));
  const min=Math.min(...samples.map(q=>q.y)),max=Math.max(...samples.map(q=>q.y));
  if(samples.some(q=>q.block||q.root)||y-.12<max+.045)continue;
  const a=(w,h)=>[x-.17,y+h,z+w],b=(w,h)=>[x+.17,y+h,z+w];
  localParts.push(prism(d.id+".cradle."+j,"stone-sleeve-cradle-founded",a,b,corners(-.17,.17,min-y-.16,-.119)));
  cradles.push({point:[x,y,z],samples});
 }
 assert(cradles.length>=2);
 const mouth=d.knots.at(-1),axis=unit([d.axis[0],0,d.axis[1]]),across=[-axis[2],0,axis[0]],apronLen=d.id==="jade"?2.20:2.75,width=1.50;
 const bedY=d.id==="jade"?8.28:8.10, bedDrop=.055, soilCapacityM3=.18;
 const at=(s,w,h=0)=>add(add(mouth,mul(axis,s)),[across[0]*w,bedY-mouth[1]-bedDrop*s/apronLen+h,across[2]*w]);
 const footprint=[];
 for(let s=0;s<=apronLen+.001;s+=apronLen/16)for(const w of [-.81,-.40,0,.40,.81]){
  const [x,y,z]=at(s,w),q=site(x,z);
  assert(!q.block&&!q.root&&y>=q.y-.01&&y<=q.y+.34,JSON.stringify({id:d.id,apronConflict:q,floor:y}));
  footprint.push(q);
 }
 const lowDepth=Math.min(...footprint.map(q=>q.y))-bedY-.14;
 const floor=prism(d.id+".basin-floor","founded-shallow-energy-basin", (w,h)=>at(0,w,h),(w,h)=>at(apronLen,w,h),corners(-.77,.77,lowDepth,0));
 localParts.push(floor);
 for(const w of [-.75,.75])localParts.push(prism(d.id+".basin-border."+w,"water-spread-sidewall",(w,h)=>at(0,w,h),(w,h)=>at(apronLen,w,h),corners(w-.045,w+.045,-.01,.105)));
 localParts.push(prism(d.id+".low-check-dam","solid-shallow-spreader-weir",(w,h)=>at(apronLen-.11,w,h),(w,h)=>at(apronLen,w,h),corners(-.77,.77,-.01,.082)));
 localParts.push(prism(d.id+".inlet-spread","stone-jet-energy-baffle",(w,h)=>at(.57,w,h),(w,h)=>at(.69,w,h),corners(-.31,.31,-.01,.060)));
 const bed=worldAdd(structuralWorld,floor);structuralWorld.step();
 const dr=at(.10,0,.42);
 const drop=structuralWorld.castRay(new R.Ray(vec(dr),{x:0,y:-1,z:0}),.65,true,undefined,undefined,undefined,undefined,c=>c.handle===bed.handle);
 assert(drop);
 const lipUnder=mouth[1]-.14-(dr[1]-drop.timeOfImpact);
 assert(lipUnder>.015&&lipUnder<.12);
 const downstream=[];
 for(const S of [.16,.30,.52,1.0])for(const w of [-.40,0,.40]){
  const [x,y,z]=at(apronLen+S,w);const q=site(x,z);if(S<=.30)assert(!q.block&&!q.root,JSON.stringify({id:d.id,distalFlow:q}));downstream.push({...q,distanceM:S,allowedAsOverflow:false});
 }
 const lowestUsableDepthM=.082-.01; // leave 10mm above stable accounted capacity
 assert(soilCapacityM3<1.40*(apronLen-.1)*lowestUsableDepthM);
 structuralWorld.free();
 const sections=Array.from({length:5},(_,i)=>({capacityM3ps:i===4?.012:.008,poolM3:i===0?.034:.028}));
 const rain={intensityMMH:50,areaM2:d.area,runoffCoefficient:d.coefficient,apronCapacityM3:soilCapacityM3,sections};
 const clear=runoffPulse(rain),clog=runoffPulse({...rain,closedSection:2});
 assert(clear.deliveredM3>0.055&&clear.slabSpillM3===0&&clear.apronSpillM3===0);
 assert(clog.deliveredM3===0&&clog.slabSpillM3>.015);
 stats.push({id:d.id,gutter:{count:gutter.length,channelWidthM:channelWidth,minGrade:minGutter,from:d.from,to:d.to,body:"shallow U at gauge flank"},liner:{rings:liner.poly.length,manifoldEdges:liner.closedManifoldEdges,boreSamples:clearBore,actualPlugBlocks:true,soilChecks:soil.length,cradles,lipUnderM:lipUnder,gutterToBorePlanGapM:mouthGapM,gutterLipM:openLip[1],sleeveStartM:pStart},apron:{id:floor.id,footprintCount:footprint.length,actualReceivingDryGround:true,downstream,noOverflowDischargeAuthorized:true,storageM3:soilCapacityM3,infiltrationAssumed:0,widthM:width,lengthM:apronLen,tailBedY:bedY-bedDrop},design:rain,events:{positive:clear,blocked:clog}});
 parts.push(...localParts);
}

const existing=new R.World({x:0,y:0,z:0}),oldParts=[...west.parts,...json(shortFile).parts,...pine.parts],known=new Map();
for(const p of oldParts){const c=worldAdd(existing,p);known.set(c.handle,p.id);}
existing.step();
let integratedBore=0;
for(const t of parts.filter(p=>p.role==="continuous-gravity-sleeve"))for(let i=0;i<t.poly.length-1;i++)for(const f of [.15,.45,.75]){
 const p=add(t.poly[i],mul(sub(t.poly[i+1],t.poly[i]),f));
 const hit=existing.intersectionWithShape(vec(p),q0,new R.Ball(.047));
 assert(!hit,JSON.stringify({id:t.id,p,existing:known.get(hit?.handle)}));integratedBore++;
}
existing.free();
const room=new R.World({x:0,y:0,z:0}),ids=new Map(),body=new R.Cuboid(1.70,(2.56-.352)/2,1.145),pos=q=>q.p.clone().addScaledVector(q.u,(2.56+.352)/2);
for(const a of parts){const c=worldAdd(room,a);ids.set(c.handle,a.id);}
room.step();
let cleanSweep=0;for(const d of [1,-1])for(let i=0,n=Math.ceil(ln.lengthM/.22);i<n;i++){
 const a=(d===1?i:n-i)*ln.lengthM/n,b=a+d*ln.lengthM/n,F=railFrame(ln.at(a)),G=railFrame(ln.at(b)),P=pos(F),Q=pos(G);
 const h=room.castShape(P,F.q,Q.clone().sub(P),body,.022,1,true)?.collider??room.intersectionWithShape(Q,G.q,body);
 assert(!h,JSON.stringify({a,d,drainClearance:ids.get(h?.handle)}));cleanSweep++;
}
room.free();
console.log(JSON.stringify({schema:"windstars.m02.return.west-runoff.v1",admission:"HOLD wet production, protection state and actual game load; isolated source geometry and finite design storm only",sources:{field:sha(field),westClosure:sha(westFile),shortBoreRev2:sha(shortFile),pine:sha(pineFile)},geometry:{id:"m02.return.west-runoff",revision:1,parts,connectedS4:false,routeGrant:false},proof:{priorRailSleeveIntegratedBoreSamples:integratedBore,gutterPlusAprons:stats,nativeVehicleClearance:{shellHalfLength:1.70,shellHalfWidth:1.145,shellBottom:.352,shellTop:2.56,casts:cleanSweep,onlyNewDrainAssets:true,roadWaterAndTrunkUnchanged:true}},scope:"No soil percolation credited; finite 70-second storm to two local receiving basins. Crests/capture, freeze/action, repeated storm, player feet, artificial rain, actual downstream land performance and S4 integration NOT RUN. Use blocked negative to retain physical closure."}));
}finally{await v.close()}
