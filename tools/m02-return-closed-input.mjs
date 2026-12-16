// Extend the verified controls/parts normalizer at 7529b4f4 (no alternate
// Forge geometry or engine). Cold construction only. No operating endpoints.
import assert from "node:assert/strict";
import {readdirSync,readFileSync as read,writeFileSync as write,mkdirSync} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
import {createRequire} from "node:module";
import {dirname,join,resolve} from "node:path";
const sha=p=>createHash("sha256").update(read(p)).digest("hex"),J=p=>JSON.parse(read(p));
const [entry,topologyPath,output]=process.argv.slice(2);
assert(entry&&topologyPath&&output,"usage: node tools/m02-return-closed-input.mjs <verified Forge source directory> <topology audit> <new output directory>");
const p=resolve(entry)+"/", files=readdirSync(p).filter(x=>/^m02-.*\.json$/.test(x)).map(x=>p+x);
const table=new Map(files.map(f=>[sha(f),f]));
const W=J(p+"m02-west-chain-rev2-contract.json"), topo=J(topologyPath);
assert.equal(sha(topologyPath),"9a028c43ff9e5bbb08255b1dd4fb92ec993ae460af4f61c3a0695b6c4822c550");
assert.equal(sha(p+"m02-west-chain-rev2-contract.json"),topo.sources.west);
assert.equal(topo.authority.realGlobalClosedLoopCount,0);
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
rows.push({id:"center-ridge-retained-prefix",asset:{edges:[fix.edge],parts:oldNew,cut:old.cut},reverse:false,sha:sha(spliceFile),scope:"center-retained"});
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
const edits=new Map(partEdits.map(q=>[q.id,q]));
assert.equal(edits.size,17);
assert(partEdits.every(q=>elbowOriginal.parts.some(p=>p.id===q.id&&(q.edit==="omit"||q.edit==="replace"&&q.part.id===p.id&&q.part.role===p.role))));
const clippedElbow=elbowOriginal.parts.flatMap(p=>{
 const edit=edits.get(p.id);return !edit?[p]:edit.edit==="omit"?[]:[edit.part];
});
rows.push({id:"east-elbow-exact-crop-prefix",asset:{edges:F.prefix.edges,parts:clippedElbow},scope:"east",reverse:true,sha:sha(p+"m02-s43-farm-bypass.json"),cropProof:{mustReplace:true,retainedArcM:F.prefix.retainedArcM,fullLengthM:elbowOriginal.lengthM,cropPartEdits:partEdits.length}});
pin("east-inner-turn","m02-s43-inner-turn.json","a7154a9c5c9b8e0075c942a1aebbf56350ce9782d5d38b03fcf6865e3292f6af","east",true);
pin("east-s43-dry-approach","m02-s43-next.json","f6bfd3818f3ea17cdb99d99add4af143acc83b577d5aa2bbc4c17303423c93ee","east",true);

const exact=(f,h)=>{assert.equal(sha(f),h);return J(f);};
const root="studio/examples/m02/jade-s43-return-north-cw-main-";
const shaft=exact(root+"inspection.candidate.json","b047b513f3d077bcfe599e070b984d323dd9af43545631cd6f8f467b4e2e4fe7").geometry;
const wall=exact(root+"wall-relief.candidate.json","0e8bac45b75eca3d2decdfae2b43e5f86ceaf7e69ab4888fa8b8a81f5b2147ae").geometry;
const bay=exact(root+"platform-clearance.candidate.json","ac7b0af6be48a6a16913deea1ebf85c5421b3226b877eef6e10235ed06259974").geometry;
const precisePrototype=rows.find(r=>r.id==="north-real-cw-main-tunnel").asset.geometry;
const skipWalls=new Set(shaft.removePartIds), repl=new Map(wall.replacements.map(q=>[q.id,q]));
assert.equal(skipWalls.size,10);assert.equal(repl.size,4);assert.equal(bay.replacements.length,1);
precisePrototype.parts=precisePrototype.parts.flatMap(q=>skipWalls.has(q.id)?[]:[repl.get(q.id)??q])
 .concat(shaft.parts.map(q=>q.id===bay.replacements[0].id?bay.replacements[0]:q));
precisePrototype.terrainDiff=shaft.terrainDiff;
const es=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const vite=await createServer({configFile:false,logLevel:"error",resolve:{alias:{"@dimforge/rapier3d-compat":es}},
 server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]}});
try {
 const {compileFixedRailLane}=await vite.ssrLoadModule("/src/cartography/rail-line.ts");
 const {cropS43NextDecks}=await vite.ssrLoadModule("/src/cartography/m02-s43-next.ts");
 const exactCrop=cropS43NextDecks();
 assert.equal(exactCrop.cuts,6);
 const colors={"running-head":0x81929c,"rail-head":0x81929c,"run-head":0x81929c,"rail-seat":0x6a5141,
  "closed-physical-engineering-stop":0xb56f47,"visible-and-collidable-sealed-bore-stop":0xb56f47,"real-closed-physical-stop":0xb56f47};
 const keys=new Set(),track=new Set(),cuts=[],physicalCaps=[];
 const partsBySource=rows.map((row,i)=>{
  const A=row.asset,B=A.geometry??A.bridge??A.westBridge??A.rail??A,
    controls=B.edges??[{id:B.id+".rail",points:B.controls}];
  const edges=row.reverse?controls.slice().reverse().map(e=>({...e,points:e.points.slice().reverse()})):controls;
  const lane=compileFixedRailLane("main",edges,.16,6,0),signature=topo.orderedAssets[i];
  assert.equal(row.id,signature.id);assert.equal(row.sha,signature.roots);
  assert.equal(lane.at(0).edgeId,signature.first);assert.equal(lane.at(lane.lengthM).edgeId,signature.last);
  assert(Math.abs(lane.lengthM-signature.lengthM)<1e-7);
  for(const e of edges){assert(!track.has(e.id));track.add(e.id);}
  const raw=B.parts??A.parts,ids=new Set(raw.map(p=>p.id));assert.equal(ids.size,raw.length);
  const groups=B.mountGroups?.map(q=>q.partIds)??[...Array(Math.ceil(raw.length/400))].map((_,j)=>raw.slice(j*400,j*400+400).map(q=>q.id));
  assert(groups.every(a=>a.length<=512));assert.equal(groups.flat().length,raw.length);
  assert.deepEqual(new Set(groups.flat()),ids);const byId=new Map(raw.map(q=>[q.id,q]));
  const partGroups=groups.map(group=>group.map(id=>{
   assert(!keys.has(id),"duplicate physical shape identity: "+id);keys.add(id);
   const q=byId.get(id),color=colors[q.role]??0x686157;
   if(/^(closed-physical-engineering-stop|real-closed-physical-stop|visible-and-collidable-sealed-bore-stop)$/.test(q.role))physicalCaps.push(id);
   if(row.id==="east-s43-dry-approach"){
    const q=exactCrop.data.find(r=>r.id===id);assert(q);return {...q,role:byId.get(id).role};
   }
   return {id,positions:q.vertices.flat(),indices:q.indices.flat(),color,role:q.role};
  }));
  const diff=A.cut?.triangles??B.cut?.patch??B.terrainDiff??[];
  if(diff.length)cuts.push({owner:row.id,cuts:diff});
  return {id:row.id,root:row.sha,edges,partGroups};
 });
 const total=compileFixedRailLane("main",partsBySource.flatMap(q=>q.edges),.16,6,0).lengthM;
 assert(Math.abs(total-topo.lengthM)<1e-7&&physicalCaps.length>=16);
 const [west,s43]=Object.values(topo.endpoints);
 const j={schema:"windstars.m02.return.closed-geometry.v1",topologySHA:sha(topologyPath),mode:"CLOSED_NO_VEHICLE",
   geoLengthM:total,endpoints:{west:west.expected,east:s43.expected},routeGrant:false,linkIds:[],physicalCaps,cuts,
   sharedOrigins:weld.sharedRebase,sections:partsBySource};
 mkdirSync(output,{recursive:false});const file=join(output,"return-closed.json");
 write(file,JSON.stringify(j),{flag:"wx"});
 console.log(JSON.stringify({file,sha256:sha(file),topology:j.topologySHA,metres:total,sections:partsBySource.length,
  groups:partsBySource.flatMap(q=>q.partGroups).length,parts:keys.size,authoredCaps:physicalCaps.length,
  cutGroups:cuts.map(x=>[x.owner,x.cuts.length]),operational:false},null,2));
} finally{await vite.close();}
