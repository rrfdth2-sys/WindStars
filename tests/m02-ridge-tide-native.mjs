import assert from "node:assert/strict";
import {shaftCivil,fitShaftAdit} from "../studio/forge/m02-shaft-civil.mjs";
export async function mountMineProbe({tool,mod,T,es,scene,old,pair,shells,pillars,boxes,height,water,path,reserved,loaded=false,connected=false,crossover=false}){
const {prepareReturnTerrainParts}=await mod("m02-return-cut-contract");
const site=shaftCivil(pair,{height,shells,wallZ:-191,rockFloor:-26,closedToeM:5,prepareReturnTerrainParts});
const {prepareReturnMeshes,mountReturnMeshes}=await mod("m02-return-shared-mesh");
const {mountM02Earthwork}=await mod("m02-earthwork-mount");
const {mountM02LoadedLiftDevice}=await mod("m02-loaded-lift-device");
const {mountRailTrack}=await mod("rail-fixed-track");
const {mountMeasuredRunningHeads}=await mod("m02-measured-heads");
const {railFrame}=await mod("rail-volume");
const {bottom,surface,g,c,plan}=pair;
const R=(await tool.ssrLoadModule(es)).default;await R.init();
const world=new R.World({x:0,y:-9.81,z:0}),dt=1/60;world.timestep=dt;
for(const [key] of site.gradedNodes){
 const [x,z]=key.split(",").map(Number);
 assert(path(x,z)>=2&&!reserved(x,z,.15)&&!water.surface(x,z,10.35),"grade crossed protected ground");
}
const V=T.Vector3,Q=T.Quaternion,Y=new V(0,1,0),rotation=new Q().setFromAxisAngle(Y,-Math.atan2(g.forward[2],g.forward[0]));
const parts=new Map(),own=(c,id)=>{parts.set(c.handle,id);return c};
const name=hit=>parts.get(hit.collider?.handle??hit.handle)??"device";
const mounted=mountReturnMeshes(scene,world,prepareReturnMeshes(site.mounted),true);

const original=scene.getObjectByName("network/rock");assert(original);
const wallRay=()=>{
 const p=new T.Vector3(site.counts.mouthX,g.center[1]+1,-192.1);
 const q=new T.Vector3(0,0,1);
 original.updateWorldMatrix(true,false);
 return [1,-1].some(sign=>new T.Raycaster(sign===1?p:p.clone().addScaledVector(q,2.2),q.clone().multiplyScalar(sign),0,2.2)
   .intersectObject(original,false).length>0);
};
assert(wallRay());
const previous=original.geometry;
const fitted=fitShaftAdit(T,original,site.galleryPatch);
assert(!wallRay()&&fitted.removed===site.counts.sourceFacesCut&&fitted.appended===site.counts.wallRemainderFaces);
const duplicate=mounted.root.getObjectByName("m02.ridge-tide.hall-retained");assert(duplicate);
duplicate.removeFromParent(); // Original donor material now renders these exact faces once.

for(const [k,c] of mounted.colliders)own(c,k);
for(const [x,y,z,r,h] of pillars)own(world.createCollider(R.ColliderDesc.cylinder(h,r).setTranslation(x,y,z)),"pier."+x+"."+z);
for(const [x,y,z,u,v,w] of boxes)own(world.createCollider(R.ColliderDesc.cuboid(u/2,v/2,w/2).setTranslation(x,y,z)),"box."+x+"."+z);
function solid(id,position,q,size,color){
 const m=new T.Mesh(new T.BoxGeometry(...size),new T.MeshLambertMaterial({color}));
 m.name=id;m.position.set(...position);m.quaternion.copy(q);scene.add(m);
 return own(world.createCollider(R.ColliderDesc.cuboid(...size.map(x=>x/2)).setTranslation(...position).setRotation(q)),id);
}
const floor=solid("shaft.base",site.footing.center,rotation,site.footing.size,0x67645d);
const bank=mountM02Earthwork(scene,{world},site.strips,[],true);
for(const p of bank.supports)own(p,"new-formation");
const registration=crossover?await (await import("./m02-shaft-host.mjs")).stage({mod,pair,old,height,path,water}):null;
const beds=new Set([...bank.supports].map(c=>c.handle));
let spreads;
const {readFileSync}=await import("node:fs");
for(const [name,key] of [["tide-ledge","tide"],["silver-ridge","ridge"]]){
 const works=JSON.parse(readFileSync("studio/examples/m02/"+name+".earthwork.json"));
 const platforms=old[key].construction.stops.map(({id,title,sM,platform})=>({id,title,sM,side:platform.side,center:platform.center}));
 if(registration&&key==="ridge"){
   for(const x of registration.wset){
      works.strips.push(...x.strips);
      const stop=x.stop;
      platforms.push({id:stop.id,title:stop.title,sM:stop.sM+x.oldM,
          side:stop.platform.side,center:stop.platform.center});
   }
 }
 const rack=mountM02Earthwork(scene,{world},works.strips,platforms);
 for(const p of rack.supports){own(p,name+".old-platform");beds.add(p.handle)}
 if(registration&&key==="ridge"){
  const {mountSpreadReturns,readSpreadSupport,mountOuterLimit}=await mod("m02-spread-install");
  const prep=readSpreadSupport(world,works.strips,rack.supports);
  assert.equal(prep.length,2);
  const closure=mountSpreadReturns(scene,world,works.strips);
  spreads={prep,closure:closure.evidence,mountOuterLimit};
 }
}
// Keep a real five-metre S43 toe reservation; the donor steel is NOT
// deleted or doubled at the turnout, and the gap is not counted as built.
function trim(lane,start,end=lane.lengthM){
 const at=s=>lane.at(s+start);
 const edges=lane.edges.filter(e=>e.s1>start&&e.s0<end).map(e=>{
  const d=Math.max(0,start-e.s0);
  return {...e,s0:Math.max(0,e.s0-start),s1:Math.min(e.s1,end)-start,lengthM:Math.min(e.s1,end)-Math.max(e.s0,start),at:s=>e.at(s+d)};
 });
 return {...lane,at,edges,lengthM:end-start,berthM:end-start};
}
const steel=[];
function lay(lane,id){
 const line={routes:{main:lane},gaugeM:1.06},parts=[];
 mountRailTrack(line,[],()=>false,true,null,p=>{if(p.kind==="steel"||p.kind==="tie")parts.push(p)},scene);
 // Both rendered endpoints and measured head mesh receive the same 7 mm
 // trim against the pivoting carrier. Controlled joint, no masked queries.
 if(id==="lead.low"||id==="lead.high"){
   const low=id==="lead.low",f=new V(...g.forward),port=new V(...g[low?"low":"high"].position),side=low?-1:1;
   const ends=parts.filter(p=>p.kind==="steel"&&Math.abs(p.position.clone().sub(port).dot(f)-side*p.size[0]/2)<.01);
   assert.equal(ends.length,6);
   for(const p of ends){p.position.addScaledVector(f,side*.0035);p.size[0]-=.007;}
 }
 if(connected&&id==="lead.low"){
   const f=railFrame(lane.at(0));
   const face=parts.filter(p=>p.kind==="steel"&&Math.abs(p.position.clone().sub(f.p).dot(f.f)-p.size[0]/2)<.008);
   assert.equal(face.length,6);
   for(const p of face){
     p.position.addScaledVector(new V(1,0,0).applyQuaternion(p.rotation),.0035);p.size[0]-=.007;
   }
 }
 const bucket=new Map();
 for(const p of parts){
   if(!bucket.has(p.color))bucket.set(p.color,[]);
   bucket.get(p.color).push(p);
 }
 for(const [color,data] of bucket){
   const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshLambertMaterial({color}),data.length);
   mesh.name=id+"."+color;
   data.forEach((r,i)=>mesh.setMatrixAt(i,new T.Matrix4().compose(r.position,r.rotation,new V(...r.size))));
   scene.add(mesh);
 }
 const prior=new Set();world.forEachCollider(c=>prior.add(c.handle));
 const lifted=mountMeasuredRunningHeads(world,line,parts),heads=new Set();
 world.forEachCollider(c=>{if(!prior.has(c.handle)){own(c,id+".head");heads.add(c.handle)}});
 assert.equal(heads.size,lane.edges.length);
 steel.push({id,lane,lifted,heads});
 return steel.at(-1);
}
const oldHigh=lay(registration?.corridor.high.line.routes.main??pair.upperSource,"old.ridge");
if(registration){
 const limit=spreads.mountOuterLimit(scene,world,registration.corridor.high.line,registration.receipt.externalClosed);
 registration.receipt.cap=limit.evidence;
 registration.receipt.prep=spreads.prep;registration.receipt.returnCount=spreads.closure.length;
}
let oldLow=null,junction=null,oldLanes=null;
if(connected){
 const {mountSideShaftTurnout}=await mod("m02-shaft-turnout");
 const t=pair.takeoffM;
 const left=lay(trim(pair.lowerSource,0,t-5-.007),"old.ledge.west");
 const right=lay(trim(pair.lowerSource,t+.007),"old.ledge.east");
 oldLanes=[left,right];
 junction=mountSideShaftTurnout({world,scene,id:pair.map.id+".switch",vehicleId:pair.map.id+".loaded",
   old:pair.lowerSource,branch:bottom.lane,takeoffM:t});
 for(const row of junction.assembly.rows)own(row.c,"s43.carrier");
 own(junction.assembly.pin,"s43.pin");
 // Found each extended switch sleeper individually on the old bench or
 // the unchanged dry gallery floor. No replacement floor under the train.
 world.updateSceneQueries();
 for(let j=0;j<9;j++){
   const s=.17+j*.55,ref=railFrame(junction.stock.at(junction.join+s));
   const wing=railFrame(bottom.lane.at(s)),outer=wing.p.clone().addScaledVector(wing.right,-.85);
   const width=Math.max(1.72,.86-ref.right.dot(outer.clone().sub(ref.p)));
   const p=ref.p.clone().addScaledVector(ref.right,.86-width/2);
   const ties=solid("s43.base."+j,[p.x,p.y+.034,p.z],ref.q,[.24,.142,width],0x684632);
   assert(width<4);
   for(let n=-1;n<=1;n++){
    const origin=p.clone().addScaledVector(ref.right,n*(width/2-.07));
    const rock=world.castRay(new R.Ray(origin,new V(0,-1,0)),.087,true,undefined,undefined,undefined,undefined,
      c=>name(c)==="tide-ledge.old-platform"||name(c).endsWith(".hall-retained"));
    assert(rock&&rock.timeOfImpact<=.065,"missing bearing "+j+"/"+n);
   }
 }
}else oldLow=lay(pair.lowerSource,"old.ledge");
const low=lay(trim(bottom.lane,5),"lead.low"),high=lay(surface.lane,"lead.high");
const device=mountM02LoadedLiftDevice(scene,world,c,g,plan);
world.updateSceneQueries();
const report={civil:site.counts,assembly:device.labSupportSurvey(),audit:device.auditExternalStroke()};
report.hitNames=report.audit.hits.map(h=>parts.get(h.at(-2)));


const stock=new R.Cuboid(1.7,(2.56-.352)/2,1.145),alpha=(.352+2.56)/2;
function at(lane,s){
 const f=railFrame(lane.at(s));return {pos:f.p.clone().addScaledVector(f.u,alpha),q:f.q};
}
function cast(lane,a,b){
 const p=at(lane,a),q=at(lane,b);
 return world.castShape(p.pos,p.q,q.pos.clone().sub(p.pos),stock,.022,1,true)||
   world.intersectionWithShape(q.pos,q.q,stock);
}
function check(item,from,to){
 const {id,lane,lifted}=item;
 let n=0,hits=[],count=0;
 const steps=Math.ceil((to-from)/.06);
 for(const dir of [-1,1])for(let k=0;k<=steps;k++){
  const a=from+(to-from)*k/steps;assert(lifted.supports(a),"missing running steel "+id+" at "+a);
  for(const span of [.06,.13,.19,.26]){
   const b=Math.min(to,Math.max(from,a+dir*span));
   if(Math.abs(b-a)<1e-6)continue;
   const r=cast(lane,a,b);n++;
   if(r){count++;if(hits.length<4)hits.push([a,b,name(r)])}
  }
 }
 return {id,from,to,lookaheads:n,hits,count,measured:lifted.measurements()};
}
if(registration)report.registered=registration.receipt;
else {
report.scans=[...oldLow?[check(oldLow,1.8,12.2)]:oldLanes.map(o=>check(o,.9,o.lane.lengthM-.9)),check(oldHigh,3.6,26.4),
 check(low,1.84,low.lane.lengthM-1.99),check(high,2.16,high.lane.lengthM-1.88)];

// Reinstall the original rocks only as negative controls in this disposable
// candidate. Every real collider remains enabled throughout all travel tests.
assert(report.scans.every(q=>q.count===0),"rail stock infringes a protected old asset");
assert(report.assembly.positive&&report.audit.hits.length===0);
const negative=mountReturnMeshes(scene,world,prepareReturnMeshes(site.negative),true);
for(const [k,c] of negative.colliders)own(c,k);
world.updateSceneQueries();
const a=site.counts.mouthS-5;
const rock=cast(low.lane,a-2.1,a-.30),roof=device.auditExternalStroke();
report.uncutCounterfactual={oldWall:rock&&name(rock),roof:roof.hits.length,names:[...new Set(roof.hits.map(h=>parts.get(h.at(-2))))]};
assert(rock&&name(rock).endsWith("south-wall-patch")&&roof.hits.length&&
 report.uncutCounterfactual.names.some(k=>k?.endsWith("surface-before-well")));
for(const p of negative.colliders.values())world.removeCollider(p,false);
scene.remove(negative.root);world.updateSceneQueries();
assert(!cast(low.lane,a-2.1,a-.30)&&!device.auditExternalStroke().hits.length);
}
report.fixedLeadM=low.lane.lengthM+high.lane.lengthM;
report.reservedTurnoutM=bottom.lane.lengthM-low.lane.lengthM;
if(loaded){
 const {drivePair}=await import("./m02-ridge-tide-drive.mjs");
 await drivePair({mod,pair,R,T,dt,world,device,low,high,oldHigh,old,railFrame,stock,alpha,report,name,junction,oldLanes,registration,beds,water});
}
fitted.undo();assert(original.geometry===previous&&wallRay());
report.renderGeometry={originalWallRemoved:fitted.removed,appended:fitted.appended,retained:fitted.retainedTriangles,
 duplicateRemoved:true,wallRayBlockedBefore:true,wallRayClearedAfter:true,undoRestored:true};
if(connected){report.reservedTurnoutM=0;report.turnoutM=junction.windowM;}
world.free();return report;}
