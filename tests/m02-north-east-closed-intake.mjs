// Exact engineering bundle, no production route or cap removal.
import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {dirname,join} from "node:path";
import {createRequire} from "node:module";
import {createServer} from "vite";
import {Scene,Vector3} from "three";

const pins=["7d4e6d1b748eeb3f5dd259b583bc3151a6a74b1fc238e35082234608d545f993","d788792442c80b70a3fcc9d65bfc094e47bb5a5b553702a060a427856a461dbd","9765043de15f37da43e58f863a11e9da717d59fc239ad172223574d54fdcb0f0"];
const stems=["rev3-dry-trestle","east-high-trestle","fern-trestle"];
const paths=process.argv.slice(2);
assert(paths.length>=2&&(paths.length<=3||(paths.length===5||paths.length===6)),"westward order from Rev3: dry trestle, high trestle, optional fern trestle");
const readPinned=(path,j)=>{
 const b=read(path);assert.equal(createHash("sha256").update(b).digest("hex"),pins[j]);
 const jx=JSON.parse(b),g=jx.geometry;
 assert.equal(jx.schema,`windstars.m02.north.${stems[j]}.candidate.v1`);
 assert.equal(g.id,`m02.north.${stems[j]}`);
 assert.equal(jx.sources.rev3,"6269ae0a1f6fe97f62c2e3fe63ca0c407310a2807d2cec982eb3832b1b46cc21");
 assert.equal(g.revision,1);assert.equal(g.gaugeM,1.06);
 if(j)assert.equal(jx.sources.exactPriorTrestle,pins[j-1]);
 assert.deepEqual(g.terrainDiff,[]);assert.deepEqual(g.links,[]);
 const ids=new Set(g.parts.map(p=>p.id));
 assert.equal(ids.size,g.parts.length);
 assert.equal(g.ports.length,2);
 for(const p of g.ports)assert(p.lockedClosed&&g.parts.some(q=>q.id===p.cap&&q.role==="closed-physical-engineering-stop"));
 const groups=g.mountGroups?.map(q=>{assert.equal(q.buttSeamRequiresWholeAssembly,true);return q.partIds;})??[[...ids]];
 assert(groups.every(q=>q.length<=512));
 const coverage=new Set(groups.flat());
 assert.equal(groups.flat().length,coverage.size);assert.deepEqual(coverage,ids);
 return {g,groups,input:jx};
};
const stages=paths.slice(0,3).map(readPinned);
function exactInput(path,sha){
 const bytes=read(path);assert.equal(createHash("sha256").update(bytes).digest("hex"),sha);
 return JSON.parse(bytes);
}
const withGap=paths.length>=5;
if(withGap){
 const gapSHA="e7e627f3ce5fb4e03b1b7c2c0cbdf4c68d89217b6413a06ad82375a6d8612f1d",
  pineSHA="de59faea7ca3807e446881b45f65275c492ad406cc42148949ea82394454fae2";
 const gap=exactInput(paths[3],gapSHA),pine=exactInput(paths[4],pineSHA),g=gap.geometry;
 assert.equal(gap.schema,"windstars.m02.north.last-gap.candidate.v1");assert.equal(gap.sources.fern,pins[2]);assert.equal(gap.sources.pine,pineSHA);
 assert.equal(g.terrainDiff.length,199);assert.deepEqual(g.routeLinks,[]);
 const groups=g.mountGroups.map(q=>{assert(q.atomicFullBatch&&q.partIds.length<=512);return q.partIds;});
 assert.deepEqual(new Set(groups.flat()),new Set(g.parts.map(x=>x.id)));assert.equal(groups.flat().length,g.parts.length);
 assert.equal(g.ports[0].peer,"m02.north.return.port.068000");
 assert.equal(g.ports[1].peer,stages[2].g.ports[0].id);
 assert(pine.geometry.heldUntilActualAssemblyAndDrainage);assert.deepEqual(pine.geometry.terrainDiff,[]);assert.deepEqual(pine.geometry.networkLinks,[]);
 stages.push({g:{...g,revision:1},groups});
 for(const q of pine.geometry.segments.slice().reverse())stages.push({g:q,groups:[q.parts.map(x=>x.id)]});
 pins.push(gapSHA,pineSHA,pineSHA);
}
const existingRev3=paths.length===6;
if(existingRev3){
 const digest="6269ae0a1f6fe97f62c2e3fe63ca0c407310a2807d2cec982eb3832b1b46cc21";
 const x=exactInput(paths[5],digest),g=x.geometry;
 assert.equal(x.schema,"windstars.m02.return.cw-ring-span.v1");
 assert.equal(g.revision,3);assert.deepEqual(g.links,[]);
 assert(stages[0].g.ports[1].matchExisting===g.sockets[1].id);
 // Rev3's active blocker belongs to the real S43 host, not this Forge drawing.
 // The first new sealed cap is retained. This detached test never owns the old blocker.
 stages.unshift({g:{...g,ports:g.sockets},groups:[g.parts.map(p=>p.id)],existing:true});
 pins.unshift(digest);
}
const ids=new Set(),scene=new Scene();
const rapier=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const vite=await createServer({configFile:false,resolve:{alias:{"@dimforge/rapier3d-compat":rapier}},server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const {default:R}=await vite.ssrLoadModule(rapier);await R.init();
 const native=new R.World({x:0,y:-9.81,z:0});
 const {compileFixedRailLane}=await vite.ssrLoadModule("/src/cartography/rail-line.ts");
 const {railFrame}=await vite.ssrLoadModule("/src/cartography/rail-volume.ts");
 const {compileReturnFit,auditReturnRunningHeads}=await vite.ssrLoadModule("/src/cartography/m02-return-seam.ts");
 const {prepareReturnMeshes,mountReturnMeshes}=await vite.ssrLoadModule("/src/cartography/m02-return-shared-mesh.ts");
 const xyz=(v)=>new Vector3(...v);
 const runs=stages.map(({g,groups,existing},j)=>{
  const parts=new Map(g.parts.map(p=>[p.id,p])),bodies=new Map();
  const edges=existing?g.edges:g.edges.slice().reverse().map(e=>({...e,points:e.points.slice().reverse()}));
  const lane=compileFixedRailLane("main",edges,.16,6,0);
  assert(Math.abs(lane.lengthM-g.lengthM)<.018);
  for(const group of groups){
   const meshes=prepareReturnMeshes(group.map(id=>{
    const p=parts.get(id);assert(p&&(id.startsWith(g.id+".")||existing&&id.startsWith(g.id+"-rev3."))&&!ids.has(id),id);ids.add(id);
    return {id,positions:p.vertices.flat(),indices:p.indices.flat(),color:p.role==="running-head"?0x81929c:0x6a5141};
   }));
   const m=mountReturnMeshes(scene,native,meshes,true);
   for(const pair of m.colliders)bodies.set(...pair);
  }
  const order=existing?g.ports:g.ports.slice().reverse();
  for(const [k,p] of order.entries()){
   assert(p.lockedClosed&&(existing||parts.get(p.cap)?.role.includes("stop")));
   const x=lane.at(k?lane.lengthM:0),sign=k?1:-1;
   assert(xyz(p.position).distanceTo(xyz(x.position))<.001);
   assert(xyz(p.tangent).dot(xyz(x.tangent))*sign>.99985);
  }
  return {parts,bodies,lane,order,steel:g.parts.filter(p=>p.role==="running-head").map(p=>bodies.get(p.id)),
    run:{id:g.id,revision:g.revision,geometrySha256:pins[j],gaugeM:1.06,mode:"ISOLATED_CONSTRUCTION",
      ends:{start:g.id+".near",end:g.id+".far"},edges,limits:{grade:.16,radiusM:6,bankDeg:0}}};
 });
 assert(runs[existingRev3?1:0].bodies.get("m02.north.rev3-dry-trestle.pier.0")?.isEnabled());
 assert(runs[existingRev3?1:0].bodies.get("m02.north.rev3-dry-trestle.crosshead.0")?.isEnabled());
 native.updateSceneQueries();
 let heads=[];
 for(const lane of runs){
   for(const [k,p] of lane.order.entries()){
    if(!p.cap)continue;
    const c=lane.bodies.get(p.cap),f=railFrame(lane.lane.at(k?lane.lane.lengthM-.9:.9));
    assert(c?.isEnabled()&&!c.isSensor());
    const hit=native.castRay(new R.Ray(f.p.clone().addScaledVector(f.u,.8),f.f.clone().multiplyScalar(k?1:-1)),
      1.4,true,undefined,undefined,undefined,undefined,x=>x.handle===c.handle);
    assert(hit,"the physical sealed end must actually intersect the carriage profile");
   }
 }
 for(let i=1;i<runs.length;i++){
  const a=runs[i-1],b=runs[i];const portA=a.order[1],portB=b.order[0];
  assert(portB.matchExisting===portA.id||portB.peer===portA.id||portA.peer===portB.id||portA.id===portB.id,
   JSON.stringify([portA,portB]));
  const fit=compileReturnFit(a.run,b.run,[{id:a.run.ends.end,revision:a.run.revision,geometrySha256:a.run.geometrySha256},
  {id:b.run.ends.start,revision:b.run.revision,geometrySha256:b.run.geometrySha256}]);
  const read=auditReturnRunningHeads(native,fit,{before:a.steel,after:b.steel});headProof(read);heads.push(read);
  assert.equal(auditReturnRunningHeads(native,fit,{before:a.steel,after:[]}).proved,false);
 }
 function headProof(read){assert(read.proved,JSON.stringify(read));}
 const whole=compileFixedRailLane("main",runs.flatMap(r=>r.run.edges),.16,6,0);
 console.log(JSON.stringify({status:"PASS native sealed east intake; occupied production NOT RUN",pins:pins.slice(0,runs.length),metres:whole.lengthM,
  meshCount:ids.size,caps:runs.flatMap(r=>r.order.flatMap(o=>o.cap?[o.cap]:[])),heads,routeGrant:false,originalActiveRev3Cap:"NOT TOUCHED: no authority or old host installed here",westContinuation:withGap?"Native mesh joins only, 199 terrain cuts not applied here, blocked in host pending exact production assembly":"NOT INSTALLED"},null,2));
 native.free();
}finally{await vite.close();}
