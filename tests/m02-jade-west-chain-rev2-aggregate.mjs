import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
const hash=x=>createHash("sha256").update(x).digest("hex"), parse=p=>JSON.parse(read(p)), H=p=>hash(read(p));
const [terrain,receipt,terminalReceipt,...files]=process.argv.slice(2);
assert.equal(files.length,12,"pinned districts, old collision receipt, front-buffer receipt, then 12 ordered sources");
assert.equal(H(terrain),"5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4");
const lock=[
["jade-bank-south","jade-s43-return-jade-bank-south","973125e0921918c828f572253148304c1bcbcc791b6598ca8748b0334278057b",false],
["jade-bank-south-outer","jade-s43-return-jade-bank-south-outer","8ddd77b2f59972033a7395616715042383df590a420a33aa88e92ee919df613b",false],
["jade-bank-pine-gap","jade-s43-return-jade-pine-bypass","d9a93d69e02f5e4486f609c398f7a63462aa12e8495cd06d00dd0f514d1d8de3",false],
["jade-buffer-bore","jade-s43-return-jade-short-bore-rev2","f6eac3322525cb91828cd0abdabd5f82b02e2113177e1d1d63d555808a649b02",false],
["subgap-closure","jade-s43-return-final-west-closure","456293af3d12746b853a1378138a65ad88675e7023f0e8acdf53ef32b805c8fd",true],
["deep-hollow","jade-s43-return-jade-fold-hollow","5d2ac9750353252394c6491db01612e0c9365bcd70340aada1b689078edb9443",true],
["supported-fold","jade-s43-return-jade-fold-bend","c895efb3ba51def42318c00c0075527e114dc427a64844cbb873948174283792",true],
["dry-approach","jade-s43-return-jade-fold-approach","3d6bcd6d1a586b0c0892aa45b0259549151b4500e6b7c15e535a0e0c0eec0723",true],
["stone.311-span","jade-s43-return-middle-jade-rock-span-rev2","5499301be09f8ab80419e9bd742ad25a73b58596dd817805c3c600ca2a50ea8e",true],
["west-valley","jade-s43-return-west-valley","5facea3abb9ea64946a540da6fd9d4b7fe66306dc7f3f2965092069c7c8c50d7",false],
["west-bridge","jade-s43-return-west-bridge-and-runoff","3eae08026808b9051e1f5ad8a617ed39e56a3f3ac4c806d2cc7f747117fd05dd",false],
["original-dock-portal","jade-s43-return-bridge-portal","4b0e43ec6f89c0cf0a7637ae661b09fb0becfd253231770b3aca33bf2a5341da",false],
];
files.forEach((p,i)=>assert.equal(H(p),lock[i][2],lock[i][0]));
const rows=files.map(parse),districts=parse(terrain);
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:"creekwind",start:districts.find(p=>p.id==="creekwind").start})};
const vite=await createServer({configFile:false,logLevel:"error",appType:"custom",server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
try{
const {compileFixedRailLane}=await vite.ssrLoadModule("/src/cartography/rail-line.ts");
const {railFrame}=await vite.ssrLoadModule("/src/cartography/rail-volume.ts");
const {height,riverPass}=await vite.ssrLoadModule("/src/land.ts");
const {waters}=await vite.ssrLoadModule("/src/cartography/water/map.ts");
const plotFile="src/world/plots.json",plot=parse(plotFile);
const {dist,vec}= {dist:(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i])),vec:(x,y,z)=>({x,y,z})};
const R=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await R.init();
const site=rows.map((r,i)=>{
 const g=r.geometry??r.bridge??r.westBridge??r.rail, rvs=lock[i][3];
 const er=g.edges??[{id:g.id+".rail",points:g.controls}];
 const edges=rvs?[...er].reverse().map(t=>({...t,points:[...t.points].reverse()})):er;
 const lane=compileFixedRailLane("main",edges,.16,6,0),a=lane.at(0),b=lane.at(lane.lengthM),ends=g.sockets??g.ports;
 return {scope:lock[i][0],sourcePath:"studio/examples/m02/"+lock[i][1]+".candidate.json",sha:lock[i][2],reverse:rvs,edges,lane,a,b,ends,parts:g.parts??r.parts,patch:g.cut?.patch??r.cut?.triangles??[],partsId:g.id,pads:g.pads??r.pads??r.foundations??[],moves:r.cut?.sceneryMove??g.cut?.sceneryMove??[]};
});
const lane=compileFixedRailLane("main",site.flatMap(o=>o.edges),.16,6,0);
const unique=new Map(),patch=new Map(),namedEdges=new Set(),seams=[];
let harmonized=0,arc=0;
for(let i=0;i<site.length;i++){
 const q=site[i];q.start=arc;q.end=arc+=q.lane.lengthM;
 for(const e of q.edges){assert(!namedEdges.has(e.id));namedEdges.add(e.id);}
 for(const p of q.parts){
  assert(typeof p.id==="string"&&typeof p.role==="string"&&Array.isArray(p.vertices)&&p.vertices.flat().every(Number.isFinite)&&p.indices.length%3===0);
  assert(p.indices.every(i=>Number.isInteger(i)&&i>=0&&i<p.vertices.length),p.id);
  const key=q.scope+":"+p.id;assert(!unique.has(key));unique.set(key,p);
 }
 for(const t of q.patch){
  const key=t.cell.join(",")+":"+t.triangleIndex,v=JSON.stringify(t.replaceWith);
  assert(t.replaceWith.flat(3).every(Number.isFinite),"patch nan "+key);
  if(patch.has(key)){assert.equal(patch.get(key).v,v,"overlapping inconsistent cuts: "+key);harmonized++;}
  else patch.set(key,{v,t,by:q.scope});
 }
 if(i){
  const l=site[i-1],gap=dist(l.b.position,q.a.position),dot=l.b.tangent.reduce((dot,v,i)=>dot+v*q.a.tangent[i],0);
  assert(gap<.001&&dot>.99985);
  seams.push({before:l.scope,after:q.scope,oldPort:l.ends?.[l.reverse?0:1]?.id??null,nextPort:q.ends?.[q.reverse?1:0]?.id??null,stationArcM:q.start,xyz:q.a.position,seamGapM:gap,tangentDot:dot,operatingState:"LOCKED_PENDING_PHYSICAL_RELEASE"});
 }
}
assert(Math.abs(lane.lengthM-arc)<1e-8);
const xy=(s,w,h=0)=>railFrame(lane.at(s)).p.clone().addScaledVector(railFrame(lane.at(s)).right,w).addScaledVector({x:0,y:1,z:0},h);
const world=new R.World({x:0,y:0,z:0}),heads=new Set(),owned=new Map();
for(const [id,p] of unique.entries()){
 const C=p.vertices.reduce((r,q)=>r.map((x,i)=>x+q[i]/p.vertices.length),[0,0,0]);
 const col=world.createCollider(R.ColliderDesc.trimesh(Float32Array.from(p.vertices.flatMap(p=>p.map((x,i)=>x-C[i]))),Uint32Array.from(p.indices)).setTranslation(...C));
 owned.set(col.handle,id);
 if(["rail-head","running-head","run-head"].includes(p.role))heads.add(col.handle);
}
world.step();
let failSeams=0;
for(const seam of seams){
 let worst=0,missing=0,checks=0;
 for(const d of [-.045,-.018,.018,.045])for(const w of [-.541,-.519,.519,.541]){
  const ray=world.castRayAndGetNormal(new R.Ray(xy(seam.stationArcM+d,w,.38),{x:0,y:-1,z:0}),.38,true,undefined,undefined,undefined,undefined,c=>heads.has(c.handle));checks++;
  if(ray)worst=Math.max(worst,Math.abs(.174-ray.timeOfImpact));else missing++;
 }
 seam.nativeSteel={checks,missing,maxErrorM:worst,passed:missing===0&&worst<.024};if(!seam.nativeSteel.passed)failSeams++;
}
world.free();
const protectedLabels=plot.plants.findIndex(v=>Math.hypot(v[0]-124.89785,v[1]-216.80826)<.00001);
assert.equal(protectedLabels,490);
const [x,z,scale]=plot.plants[protectedLabels],y=height(x,z),h=2.5*scale,r=.34*scale, real=[x,y+h,z];
assert(!riverPass?.clear(x,z,2.4*scale)&&!riverPass?.cliff(x,z));
const old=JSON.parse(parse(receipt).error.split("Error: actual native obstruction ")[1].split(String.fromCharCode(10))[0]), measured=old.next.contact;
assert.equal(measured.name,"legacy.nature.3,6");assert(dist(real,measured.at)<.00001);
const hostStart=measured.lookahead[0],hostEnd=measured.lookahead[1],pine=site[2].lane;
const W=new R.World({x:0,y:0,z:0}),c=W.createCollider(R.ColliderDesc.cylinder(h,r).setTranslation(...real));
const hostBodyBottom=.44-.14/2-.018, hostBodyCenter=(2.56+hostBodyBottom)/2, shape=new R.Cuboid(1.70,(2.56-hostBodyBottom)/2,1.145);
W.step();
function sweepStockTree(point,a,b){
 const n=Math.ceil(Math.abs(b-a)/.26);let f=railFrame(point(a));
 for(let i=1;i<=n;i++){
  const next=railFrame(point(a+(b-a)*i/n)),start=f.p.clone().addScaledVector(f.u,hostBodyCenter),dest=next.p.clone().addScaledVector(next.u,hostBodyCenter);
  const hit=W.castShape(start,f.q,dest.sub(start),shape,.022,1,true);
  if(hit&&hit.collider.handle===c.handle)return {s:a+(b-a)*(i-1+hit.time_of_impact)/n,toi:hit.time_of_impact};
  f=next;
 }
 return null;
}
const throatPoint=s=>{
 const f=pine.at(pine.lengthM-s);
 // Production Jade service uses a direction with s decreasing into the
 // bank. Occupied cuboid is symmetric; use the same reverse frame pose.
 return {...f,tangent:f.tangent.map(x=>-x)};
};
const test=sweepStockTree(throatPoint,hostStart,hostEnd);assert(test,"true archived stock tree must stop the full native car");
const oldGate=parse(terminalReceipt);assert(JSON.stringify(oldGate).includes("3.658"));
const walkObjects=(q)=>q&&typeof q==="object"?[q,...Object.values(q).flatMap(walkObjects)]:[];
const actualStop=walkObjects(oldGate).find(q=>q.nativeObstruction==="m02.jade-bank.physical-buffer"&&Array.isArray(q.nativeStop));
assert(actualStop&&dist(actualStop.nativeStop,[125.84867753614482,10.504799891076235,215.83577614803022])<.001);
const installedFrontBox={xyz:actualStop.nativeStop,sizeM:[.18,.95,1.58],localFrame:"jade old sampler reverse tip at s1.72, rail up offset+.65"};
const archivedOriginalBox={immutableFormerTail:[136,8.62,203.62],chooser:"stock old.at(.19) plus rail-up 0.65m when bank mount withheld",notRemovedFromOldPackage:true};
const farCapNotInstalled={xyz:site.at(-1).b.position,proposalOnly:true,doNotInventPermission:true};
const policyHold={id:"cw-loft",asset:"ws_v01b_cottage_loft_s101_col.glb",boxPart0Based:36,nativeXYZ:[326.16723633,22.82746696,108.59123230],extentM:[3.9554,.14,5.4],yawDeg:-84,stopS:260.06826,move:false,productScope:"EAST SEPARATE; record only, no geometry written"};

const stops={keepInstalledJadeFront:{sourceReceiptSha256:H(terminalReceipt),currentProductionChainArcM:3.658004,preservedBox:installedFrontBox,closedOriginalFallback:archivedOriginalBox,colliderPolicy:"DO NOT REMOVE; original port green only in later isolated proven mount",retainsNativeTree:true},middleExperiment:{dockProof:"e563c7d195879f977c90d0d01a6acf793589ca77",eastOperationalStop:"existing physical portal end, unchanged",westExistingGateNeverRemoved:true},eastExterior:farCapNotInstalled};
const blockedClearance={ordinaryRecordId:"world.plots.plants[490]",productionCollider:"legacy.nature.3,6",center:real,expectedCenter:measured.at,halfHeightM:h,radiusM:r,prodSavedStopArcM:hostStart,prodLookaheadM:measured.lookahead,nativeFirstInSameLookahead:test,pineGeometryArcAtFirstHitM:pine.lengthM-test.s,fullHostShell:{halfLengthM:1.70,halfWidthM:1.145,bottomM:hostBodyBottom,topM:2.56,marginM:.022},sourceReceiptSha256:H(receipt),state:"HOLD. Do not remove stock trunk or safety stop."};
let wv=[];
for(const o of site){
 for(let u=0;u<=1;u+=.25){
  const [x,y,z]=o.lane.at(u*o.lane.lengthM).position,w=waters.surface(x,z,10.35);
  wv.push({s:o.start+u*o.lane.lengthM,x,z,w:!!w});
 }
}
const oldPossibleMoves=site.flatMap(o=>o.moves);
// The original test portal fixture has its own already-declared ordinary
// scenery relocation; carry it explicitly but quarantine it from default map.
console.log(JSON.stringify({schema:"windstars.m02.return.west-chain-batch.v2",admission:"HOLD",world:"windstars",layer:"L0",units:"m",gaugeM:1.06,readOrder:site.map(o=>({id:o.scope,sourcePath:o.sourcePath,sha256:o.sha,reverse:o.reverse,from:o.start,to:o.end,lengthM:o.lane.lengthM,meshCount:o.parts.length,padsCount:o.pads.length,open:false})),lengthM:arc,structuralJoins:seams.length,support:{seams,failed:failSeams,meshUnique:unique.size},cut:{uniqueIndexCount:patch.size,identicalDeduplicated:harmonized,keyPolicy:"tileX,tileZ,triangle index; conflicting byte-distinct patches refuse build",manifest:[...patch.entries()].map(([k,o])=>[k,o.by])},baseline:{terrainSha256:H(terrain),stockPlotSha256:H(plotFile),districtSurfaceInProduction:parse(receipt).manifest.source.world,originalWaterWitnessInReceipt:old.water,routeSamplesWaterDigest:hash(JSON.stringify(wv)),frozenStockTree:true,isolatedPriorSceneryMoves:oldPossibleMoves,originalProductionMapsNotWritten:true},stops,blockedClearance,externalProtectedObject:policyHold,rev2DetachedHostRepaired:{fixtureReceipt:"890540da7904860e3d82aedeb80cb389f22c2ae6",firstNegativeStillInvoked:"stock plots.plants[490] unless individually authorized scenery mount is proven",originalRailcase:["vertical-rock-span-seam","jade-short-bore-sidewall"],remainingScope:"detached main meshes PASS, geometric corrections included in this dry chain only; no production authority"},proposedOrdinaryTreeCandidate:{commit:"49b4ac511cb527d023d5bc395e9d44155060f110",assetSha:"0425681f2604d0ab80f721f551bf8891db3e5be9ffb96c09406677d2088fdda2",state:"independent source fixture, this contract does not move the tree or allow play"},runoffCandidate:{commit:"5ae24c4b5593c72350aa01f552ba3dc0aae03aa4",asset:"5be6f4de3936bf80bcde938f60964fd7723f57e8c402b53473caaea4227d530d",state:"independent dry egress structures, positive finite storm and real blocked negative authored; production rain/soil/outfalls remain HOLD"},nativeIndexPolicy:"one candidate per original triangle, exact replaceWith hash; never register new path from this input",authorization:{closedSockets:true,enableDispatch:false,links:[],loopCount:0,defaultMutation:false,android:"NOT RUN",browserAggregate:"NOT RUN"}},null,2));
}finally{await vite.close()}
