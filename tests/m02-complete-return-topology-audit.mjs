import assert from "node:assert/strict";
import {readdirSync,readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
const sha=p=>createHash("sha256").update(read(p)).digest("hex"),J=p=>JSON.parse(read(p));
const p="/tmp/", field=process.argv[2], host=process.argv[3], files=readdirSync(p).filter(x=>/^m02-.*\.json$/.test(x)).map(x=>p+x);
const table=new Map(files.map(f=>[sha(f),f]));
const W=J(p+"m02-west-chain-rev2-contract.json"), source=J(host);
const rows= W.readOrder.map(a=>{const f=table.get(a.sha256);assert(f,a.id);return {id:a.id,asset:J(f),reverse:a.reverse,sha:a.sha256,scope:"west"};});
const pin=(id,file,native,scope="north",rev=false,select=a=>a)=>{const path=p+file;
 assert.equal(sha(path),native,id);rows.push({id,asset:select(J(path)),reverse:rev,sha:native,scope});};
pin("center-dry-outlet","m02-mid-east-outlet.json","0b858ce7f60ed88144c60a4feebc1c6bf04421472843733a0af6cc69c4524d32","center");
const spliceFile=p+"m02-north-first-batch-assembly.json", oldFile=p+"m02-mid-east-ridge.json",rootFile=p+"m02-north-root-phase-construction.json",step1=p+"m02-north-first-batch-construction.json";
assert.equal(sha(spliceFile),"5e70841957b272c2a191ffabfc5bca8f6ae98b054458065c30365a70b8138a93");
assert.equal(sha(oldFile),"6bddb54e1feefca8ebd6c7bc1d77f8cdcf2c82f8d8491fee76c01a95077cdc45");
const P=J(spliceFile),old=J(oldFile).geometry,fix=P.geometry.predecessorReplacement;
const change=new Map(fix.parts.map(p=>[p.id,p.replacement??null]));
const oldNew=old.parts.flatMap(p=>change.has(p.id)?(change.get(p.id)?[change.get(p.id)]:[]):[p]);
rows.push({id:"center-ridge-retained-prefix",asset:{edges:[fix.edge],parts:oldNew},reverse:false,sha:sha(spliceFile),scope:"center-retained"});
const weldFile=p+"m02-north-ridge-prefix-head-weld.json",weld=J(weldFile).geometry;
assert.equal(sha(weldFile),"97497b3e65de73a3797a95454e6a8037ae0c842bdd87454da9b9ae785a50e0dd");
const skip=new Set(weld.omitSourcePartIds);
for(const i of [0,1]){
 const path="m02-north-first-batch-construction.json";
 pin("north-first-batch-"+i,path,"d2ccd83c79ebecd6df6f59ccd29c0961bd2102e0391c7f603a66bf2f463ea495","north",false,a=>{const G=a.geometry.segments[i];return i===0?{...G,parts:G.parts.filter(c=>!skip.has(c.id)).concat(weld.addParts)}:G;});
}
pin("north-real-cw-main-tunnel","m02-north-cw-main-underpass-prototype.json","67bce9df85788f83d8b9683dc9ccfe59c17e25ef262c529c6c387c96fcd55795");
for(const i of [2,3])pin("north-first-batch-"+i,"m02-north-first-batch-construction.json","d2ccd83c79ebecd6df6f59ccd29c0961bd2102e0391c7f603a66bf2f463ea495","north",false,a=>a.geometry.segments[i]);
for(const i of [0,1])pin("north-pine-"+i,"m02-north-root-phase-construction.json","de59faea7ca3807e446881b45f65275c492ad406cc42148949ea82394454fae2","north",false,a=>a.geometry.segments[i]);
pin("north-s68-100-real-gap","m02-north-gap-68-100-build.json","e7e627f3ce5fb4e03b1b7c2c0cbdf4c68d89217b6413a06ad82375a6d8612f1d");
pin("north-fern-bridge","m02-north-fern-belt-trestle-build.json","9765043de15f37da43e58f863a11e9da717d59fc239ad172223574d54fdcb0f0");
pin("north-high-bridge","m02-north-east-high-trestle-build.json","d788792442c80b70a3fcc9d65bfc094e47bb5a5b553702a060a427856a461dbd");
pin("north-rev3-trestle","m02-north-east-return-viaduct.json","7d4e6d1b748eeb3f5dd259b583bc3151a6a74b1fc238e35082234608d545f993");
pin("rev3-true-shape","m02-s43-cw-ring-side-tail.json","6269ae0a1f6fe97f62c2e3fe63ca0c407310a2807d2cec982eb3832b1b46cc21","east",true);
const F=J(p+"m02-s43-farm-bypass.json").geometry;
pin("east-farm-curve","m02-s43-farm-bypass.json","6db213e41fac57d7c1597ab0b6c0f91e8495435cec546f80acd4a19509d9cb13","east",true);
const elbowOriginal=J(p+"m02-s43-north-elbow.json").geometry;
const partEdits=F.prefix.partEdits;
assert(F.prefix.retainedArcM===6);
const measuredLength=F.prefix.joinedLengthM-F.lengthM;
rows.push({id:"east-elbow-exact-crop-prefix",asset:{edges:F.prefix.edges,parts:elbowOriginal.parts},scope:"east",reverse:true,sha:sha(p+"m02-s43-farm-bypass.json"),cropProof:{mustReplace:true,retainedArcM:F.prefix.retainedArcM,fullLengthM:elbowOriginal.lengthM,cropPartEdits:partEdits.length}});
pin("east-inner-turn","m02-s43-inner-turn.json","a7154a9c5c9b8e0075c942a1aebbf56350ce9782d5d38b03fcf6865e3292f6af","east",true);
pin("east-s43-dry-approach","m02-s43-next.json","f6bfd3818f3ea17cdb99d99add4af143acc83b577d5aa2bbc4c17303423c93ee","east",true);
const districts=J(field);assert.equal(sha(field),"5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4");
globalThis.location={search:"?studio=2"};globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:"creekwind",start:districts.find(p=>p.id==="creekwind").start})};
const vite=await createServer({configFile:false,logLevel:"error",server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
try{
const {compileFixedRailLane}=await vite.ssrLoadModule("/src/cartography/rail-line.ts");
const {railFrame}=await vite.ssrLoadModule("/src/cartography/rail-volume.ts");
const flip=x=>x.slice().reverse().map(e=>({...e,points:e.points.slice().reverse()}));
const len=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const assets=rows.map(row=>{
 const A=row.asset,scope=row.scope,B=A.geometry??A.bridge??A.westBridge??A.rail??A,controls=B.edges??[{id:B.id+".rail",points:B.controls}],e=row.reverse?flip(controls):controls;
 const line=compileFixedRailLane("main",e,.16,6,0);
 const [a,b]=[line.at(0),line.at(line.lengthM)],port=B.sockets??B.ports;
 const parts=B.parts??A.parts??[];
 return {...row,e,line,a,b,lengthM:line.lengthM,portA:port?.[row.reverse?1:0],portB:port?.[row.reverse?0:1],headParts:parts.filter(q=>["running-head","rail-head","run-head"].includes(q.role))};
});
const summary={},joints=[];
let so=0;
for(const [i,a] of assets.entries()){
 summary[a.scope]=(summary[a.scope]??0)+a.lengthM;
 if(i>0){
 const b=assets[i-1],gap=len(b.b.position,a.a.position),tangent=dot(b.b.tangent,a.a.tangent);
 joints.push({from:b.id,to:a.id,arcM:so,ownerLeft:b.b.edgeId,ownerRight:a.a.edgeId,leftPort:b.portB?.id??null,rightPort:a.portA?.id??null,xyzA:b.b.position,xyzB:a.a.position,gapM:gap,tangentDot:tangent,canLoadDryGeometrically:gap<.001&&tangent>.99985});
 }
 so+=a.lengthM;
}
const line=compileFixedRailLane("main",assets.flatMap(a=>a.e),.16,6,0),R=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await R.init();
let failedHeads=0;
for(let i=1;i<assets.length;i++){
 const a=assets[i-1],b=assets[i],join=joints[i-1],d=join.arcM;
 const w=new R.World({x:0,y:0,z:0}), col=new Map(); const xyz=join.xyzA;
 for(const part of [...a.headParts,...b.headParts].filter(h=>h.vertices.some(p=>len(p,xyz)<3))){
  if(col.has(part.id))continue;
  const f=Float32Array.from(part.vertices.flat()),o=[0,0,0];for(let j=0;j<f.length;j++)o[j%3]+=f[j]/(f.length/3);
  if(weld.sharedRebase.partIds.includes(part.id))o.splice(0,3,...weld.sharedRebase.origin);
  const t=w.createCollider(R.ColliderDesc.trimesh(f.map((x,i)=>x-o[i%3]),Uint32Array.from(part.indices),R.TriMeshFlags.FIX_INTERNAL_EDGES).setTranslation(...o));
  col.set(part.id,t.handle);
 }
 w.step();
 const heads=new Set(),missing=[];let n=0,err=0;
 for(const off of [-.075,-.040,-.018,.018,.040,.075])for(const side of [-.53,.53]){
  const f=railFrame(line.at(d+off)),p=f.p.clone().addScaledVector(f.right,side);p.y+=.38;
  const h=w.castRayAndGetNormal(new R.Ray(p,{x:0,y:-1,z:0}),.29,true);
  n++;
  if(!h||h.normal.y<.92||Math.abs(h.timeOfImpact-.174)>.024)missing.push([off,side,h?.timeOfImpact??null,h?.normal.y??null]);
  else{err=Math.max(err,Math.abs(h.timeOfImpact-.174));heads.add([...col.entries()].find(q=>q[1]===h.collider.handle)?.[0]);}
 }
 if(missing.length)failedHeads++;
 join.steel={checks:n,missing,err,owningIDs:[...heads],scope:"Production-source physical steel only. No shape/path confers traffic authority."};
 w.free();
}
console.log(JSON.stringify({schema:"windstars.m02.full-return-topology-audit.v1",status:"Actual candidate topology only. Existing way authority, weather and global operating loop deliberately held.",
 cuts:{oldRidgeTailExcludedM:8.60,oldRidgeRetainedM:assets.find(p=>p.scope==="center-retained").lengthM,elbowFullOverlapPreventedM:elbowOriginal.lengthM-6,s43FirstOverlapStillNeedsExactHostCrop:"Dry approach source shares first ~4.85m formation with existing MAIN; no duplicate steel assumed and no existing road changed."},
 scopeLength:summary,lengthM:so,verifiedByCompilationM:line.lengthM,
 endpoints:{jade:{actualNew:assets[0].a.position,identifyingPort:"m02.return.jade-bank-west.old-post",existing:"m02.jade-west-return.future-west",expected:[136,8.62,203.62],releases:false},eastGrassland:{actual:assets.at(-1).b.position,identifyingPort:"m02.return.s43-next.stock-in",existing:"S43 route West throat actual end arc9.0",expected:[288.40019431749704,22.266965608559214,133.37198457276608],releases:false}},
 authority:{blockedAtJadeOriginalBuffer:W.stops.keepInstalledJadeFront,trialStopsNotRailGaps:true,doNotAddMonitoringTrackAfterTrialCap:true,westExistingEngineScope:source.source.westProbe?.chain,weatherGate:"North 42m gravity article currently only a route/basin design. South actual rain still not approved. No no-rain public release.",androidRun:false,realGlobalClosedLoopCount:0},
 holds:{seamGapJoints:joints.filter(j=>!j.canLoadDryGeometrically),headFailureCount:failedHeads,physicalS43BranchLockAndSwitchRevalidationRequired:true,currentCandidatesAreNotOneProductionBuild:true},
 sources:{base:sha(field),west:sha(p+"m02-west-chain-rev2-contract.json"),westCurrentClosedEngine:sha(host),northP72:sha(spliceFile),northSteelWeld:sha(weldFile)},
 orderedAssets:assets.map(a=>({id:a.id,roots:a.sha,lengthM:a.lengthM,first:a.a.edgeId,last:a.b.edgeId,backwards:a.reverse,scope:a.scope,cropProof:a.cropProof??null})),joints},null,2));
}finally{await vite.close();}
