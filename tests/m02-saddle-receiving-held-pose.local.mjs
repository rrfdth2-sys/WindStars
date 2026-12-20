// Native Rapier + actual production-source terrain, shell, rail and map mount.
// Canvas stand-in uses @napi-rs/canvas (validation-only dependency).
// No Chrome/WebGL, i/o touch, real user saves, replay or field driving.
// Usage: node tests/m02-saddle-receiving-held-pose.local.mjs DISTRICTS_JSON UNIFIED_WEB OUTPUT_JSON PRIOR_TOUCH_JSON
// WS_M02_SADDLE_LIVE_RECEIVER=1 adds a native-only live drive/disembark probe.
import {createHash} from "node:crypto";
import {readFileSync as read,writeFileSync as write} from "node:fs";
import {dirname,join,resolve} from "node:path";
import {createRequire} from "node:module";
import assert from "node:assert/strict";
import {createServer} from "vite";
import * as T from "three";
const [disk,web,out,parkReceipt]=process.argv.slice(2).map(x=>resolve(x));assert(disk&&web&&out&&parkReceipt);
const liveReceiver=process.env.WS_M02_SADDLE_LIVE_RECEIVER==="1";
const holdReceiver=liveReceiver&&process.env.WS_M02_SADDLE_HOLD_RECEIVER==="1";
const meet=holdReceiver&&process.env.WS_M02_SADDLE_SOUTH_APPROACH==="1";
const nodes=[];
const hash=b=>createHash("sha256").update(b).digest("hex"),docs=JSON.parse(read(disk));
assert.equal(hash(read(disk)),"5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4");
const cold=read(join(web,"v01f/return-closed.json")),civil=read(join(web,"v01f/ridge-tide-site.json"));
const returnSHA="33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868";
const shaftSHA="4677cfc2ae3910c69fa8c5bbf40c958051edca38982b0aa26a8a67cb614abd40";
assert.equal(hash(cold),returnSHA);assert.equal(hash(civil),shaftSHA);
const cuts=JSON.parse(cold).cuts.flatMap(q=>q.cuts.map(({cell,triangleIndex})=>[...cell,triangleIndex]));
const site=JSON.parse(civil).site,minGap=(a,b)=>Math.min(...a.flatMap(([x,z])=>b.map(([u,v])=>Math.hypot(x-u,z-v))));
assert.equal(new Set([...cuts,...site.halves].map(row=>row.join(","))).size,529);
assert(minGap(cuts,site.ground)>390);
const donor=resolve("../ws-m02-saddle-donor"),dir=join(donor,"studio/examples/m02");
const pCivil=join(donor,"recovery/pinned.geometry.json"),pSteel=join(dir,"saddle-silver-intertie-steel.candidate.json");
const civilRaw=read(pCivil),steelRaw=read(pSteel),pin=hash(civilRaw);
assert.equal(pin,"5d8f631dd74b1c8e2cc9dc75cd6946565e6582fe6f1ba1cdfd0d74589fac64cd");
const cf=JSON.parse(civilRaw),steel=JSON.parse(steelRaw);
const oldRows=[...cuts,...site.halves],saddleRows=cf.cuts.map(({cell:[x,z],triangleIndex:k})=>[x,z,k]);
assert.equal(new Set([...oldRows,...saddleRows].map(x=>x.join(","))).size,765);
const renderer=createRequire(import.meta.url)("@napi-rs/canvas");
class Node{
 constructor(){nodes.push(this);}
 click(){this.onclick?.();}
 surface=renderer.createCanvas(512,512);
 dataset={};style={};hidden=false;classList={toggle(){},add(){},remove(){}};
 children=new Map();
 removeAttribute(k){delete this[k];} setAttribute(){} addEventListener(){}
 append(...nodes){for(const n of nodes)if(n instanceof Node)n.parentNode=this;}
 prepend(...nodes){this.append(...nodes);}
 before(){} after(){} replaceChildren(...nodes){this.append(...nodes);}
 querySelector(k){if(!this.children.has(k))this.children.set(k,new Node());return this.children.get(k);}
 getContext(){return this.surface.getContext("2d");}
}
class Mem {
 data=new Map();get length(){return this.data.size;}
 key(n){return Array.from(this.data.keys())[n]??null;}
 getItem(k){return this.data.get(k)??null;}
 setItem(k,v){this.data.set(k,String(v));}
 removeItem(k){this.data.delete(k);}
 clear(){this.data.clear();}
}
const url="https://appassets.androidplatform.net/index.html";
globalThis.location=new URL(url);
globalThis.document=Object.assign(new Node(),{createElement(){return new Node();},getElementById(k){return this.querySelector(k);},body:new Node()});
globalThis.Path2D=renderer.Path2D;
globalThis.sessionStorage=new Mem();
globalThis.localStorage=new Mem();
globalThis.window=new EventTarget();
globalThis.fetch=async u=>{
 const n=String(u);
 assert(["./v01f/return-closed.json","./v01f/ridge-tide-site.json"].includes(n),n);
 return new Response(read(join(web,n)));
};
process.env.NODE_ENV="production";
const upperWindowDrive=process.env.WS_M02_SADDLE_PROBE_MAIN_WINDOW_DRIVE==="1";
const flags={
 ...(upperWindowDrive?{WS_M02_SHAFT_CLOSED_WINDOW_NATIVE:"1",WS_M02_SHAFT_CLOSED_WINDOW_DRIVE_NATIVE:"1"}:{}),
 WS_M02_SADDLE_COMMISSION:pin,WS_M02_UNIFIED:"1",WS_M02_WORLD:"1",WS_M02_DUAL:"1",WS_M02_THROUGH:"1",WS_U01_JOINT:"1",
 WS_U01_G:"1",WS_U01_REGIONAL:"1",WS_U01_NORTH:"1",WS_U01_SIGHT:"1",WS_U01_V2_COPY:"1",
 WS_U01_G_MANUAL_LIFT:"1",WS_U01_G_S43:"1",WS_U01_RETURN_MOUTH_PILOT:"lap",WS_U01_RETURN_COLD:returnSHA,WS_M02_SHAFT_PIN:shaftSHA,
 WS_M02_JADE_RETURN:"1",WS_M02_UPLAND:"1"
};
const es=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const v=await createServer({configFile:false,mode:"production",logLevel:"error",resolve:{alias:{"@dimforge/rapier3d-compat":es}},
 plugins:[{name:"pinned-original-candidate",enforce:"pre",resolveId(id,src){
   return id==="./districts.json"&&src?.endsWith("/cartography/active.ts")?disk:null;
 }}],
 server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},
 define:{__WS_PRIVATE_CREEK__:"true",__WS_PRIVATE_FACADES__:"true",
 ...Object.fromEntries(Object.entries(flags).map(([k,value])=>["import.meta.env.VITE_"+k,JSON.stringify(value)]))}
});
try{
 const mod=n=>v.ssrLoadModule("/src/"+n+".ts");
 const {Physics,initPhysics}=await mod("physics"),{excavation}=await mod("cartography/excavation"),
 {galleries}=await mod("cartography/galleries"),{patchMineRock,recordMineRock}=await mod("cartography/m02-shaft-landscape"),
 {mountM02Landscape,openM02WorldRail}=await mod("cartography/m02-dual-entry");
 const {height,localOpenTriangle,mountUnifiedSaddleCivilOpenings}=await mod("land");
 const before=site.ground.map(([x,z])=>height(x,z));
 await mountM02Landscape();
 assert([...cuts,...site.halves].every(([x,z,k])=>localOpenTriangle(x,z,k)));
 assert(site.ground.every(([x,z,,y],i)=>Math.abs(y-height(x,z))<1e-8&&before[i]-y>0));
 assert(saddleRows.every(([x,z,k])=>!localOpenTriangle(x,z,k)));
 assert.throws(()=>mountUnifiedSaddleCivilOpenings(saddleRows,"wrong"),/exact unmodified/);
 assert(saddleRows.every(([x,z,k])=>!localOpenTriangle(x,z,k)));
 mountUnifiedSaddleCivilOpenings(saddleRows,pin);
 assert([...oldRows,...saddleRows].every(([x,z,k])=>localOpenTriangle(x,z,k)));
 assert.throws(()=>mountUnifiedSaddleCivilOpenings(saddleRows,pin),/exact unmodified/);
 assert(site.ground.every(([x,z,,y])=>Math.abs(y-height(x,z))<1e-8));
 await initPhysics();
 const scene=new T.Scene(),phys=new Physics();
 (await mod("sky")).atmosphere(scene);
 (await mod("nature")).meadow(scene);
 phys.fitNextMineShell(()=>({...patchMineRock(scene.getObjectByName("network/rock")),bound:recordMineRock}));
 excavation(scene,phys);galleries(scene,phys);
 const canvas=new Node(),game={p:new T.Vector3(0,32,0),prev:new T.Vector3(),v:new T.Vector3(),queue:[],time:0};
 const hero={root:new T.Group(),bone:(()=>{const bones=new Map();return name=>{if(!bones.has(name))bones.set(name,new T.Object3D());return bones.get(name);};})()};
 const stores=await mod("core/save"),scope=await mod("core/u01-v2-copy"),old=new Mem();
 new stores.SaveBook(old);
 for(const key of [stores.OLD,stores.ORIGINAL,stores.RESTORE,"windstars.u01-g-ridge-tide-shaft-copy-v2."+stores.SLOT,
   "windstars.u01-g-jade-mirror-copy-v2."+stores.SLOT])old.setItem(key,"retained/"+key);
 const saved=[...old.data],copy=scope.prepareV2Copy(old,url);
 assert.equal(scope.copyPrefix,"windstars.u01-g-m02-unified-copy-v2.");assert.deepEqual([...old.data],saved);
 let parkPort=null;
 const h=await openM02WorldRail({scene,phys,canvas,game,hero,...(holdReceiver?{saddleReceivingHold:p=>{assert(!parkPort);parkPort=p;}}:{}),save(){},clearFootInput(){},seatedPhysics:(p,t)=>phys.tickSeatedRail(p,t),releasePhysics:p=>phys.finishSeatedRail(p),
  uiAvailable:()=>liveReceiver,dryRail:()=>true,toast(){}});
 assert(!h.busy()&&!h.mounted()&&!h.board()&&h.liveLayer()===null);
 h.draw(1);h.updateUI();phys.world.updateSceneQueries();
 const registry=JSON.parse(canvas.dataset.m02Unified),mine=JSON.parse(canvas.dataset.m02TideShaft),
    jade=JSON.parse(canvas.dataset.m02JadeMirror),shared=JSON.parse(canvas.dataset.m02SharedBerths);
 assert.equal(registry.owners.length,3);
 assert.equal(Number(canvas.dataset.u01RailVehicleOwners),3);
 assert.equal(jade.ready,false);assert.equal(jade.authorized,false);assert.equal(jade.handed,false);
 assert(jade.held&&jade.device.phase==="closed"&&jade.device.readings.length===2&&jade.device.readings.every(s=>s.seated&&s.locked&&!s.steel));
 assert.equal(mine.stroke,52);assert(mine.noPublicRouting&&mine.closedPort==="m02.ridge-link.run.end"&&mine.seams.length===3);
 assert.equal(registry.markersByLayer.L0.length,9);assert.equal(registry.markersByLayer["L-2"].length,2);
 assert(shared.berths.length===2&&shared.berths.every(b=>!b.transferGranted));
 copy.confirm(true,[],null);
 assert.deepEqual([...old.data].slice(0,saved.length),saved);
 assert.equal([...old.data].at(-1)[0],scope.copyPrefix+stores.SLOT);
 assert.throws(()=>scope.prepareV2Copy(old,url+"?arbitrary=1"),/存档保护/);
 const {prepareReturnMeshes,mountReturnMeshes}=await mod("cartography/m02-return-shared-mesh");
 const oldHandles=new Map();phys.world.forEachCollider(c=>oldHandles.set(c.handle,{p:c.translation(),q:c.rotation(),enabled:c.isEnabled()}));
 const cover=mountReturnMeshes(scene,phys.world,prepareReturnMeshes(cf.meshes),true);
 assert.equal(cover.colliders.size,109);
 const added=new Set([...cover.colliders.values()].map(c=>c.handle));
 assert([...added].every(h=>!oldHandles.has(h)));
 for(const [h,old] of oldHandles){const c=phys.world.getCollider(h);assert(c&&c.isEnabled()===old.enabled);
   assert.deepEqual(c.translation(),old.p);assert.deepEqual(c.rotation(),old.q);}
 assert.equal(Number(canvas.dataset.u01RailVehicleOwners),3);
 const sealedCap=JSON.parse(canvas.dataset.m02TideShaft).closedPort;
 assert.equal(sealedCap,"m02.ridge-link.run.end");
 for(const f of ["ridge-link.candidate.json","silver-foothills.route.json","silver-foothill-west-trunk-01.candidate.json"])
   assert.deepEqual(read(join(dir,f)),read("studio/examples/m02/"+f),"same geometry and old berth originals");
 const {compileFixedRailLane}=await mod("cartography/rail-line"),{railFrame}=await mod("cartography/rail-volume");
 const {waters}=await mod("cartography/water/map"),R=(await v.ssrLoadModule(es)).default,V=T.Vector3;
 const A=JSON.parse(read(join(dir,"ridge-link.candidate.json"))),
 E=JSON.parse(read(join(dir,"silver-foothills.route.json"))),
 B=JSON.parse(read(join(dir,"silver-saddle-early-west.candidate.json"))),
 D=JSON.parse(read(join(dir,"silver-foothill-west-trunk-01.candidate.json")));
 assert.equal(cf.cuts.length,236); assert.equal(A.externalPort.id,steel.from);
 const orig=new Set([...cuts,...site.halves].map(x=>x.join(",")));
 const origXY=new Set([...cuts,...site.halves].map(([x,z])=>x+","+z));
 const mapped=cf.cuts.map(({cell:[x,z],triangleIndex:k})=>[x,z,k]);
 const overlaps=mapped.filter(row=>orig.has(row.join(",")));
 const planarOverlap=mapped.filter(([x,z])=>origXY.has(x+","+z));
 const shaftVertices=new Set(site.ground.map(([x,z])=>x+","+z));
 const vertices=new Set(),differences=[];
 let maxError=0,pointTests=0;
 for(const cut of cf.cuts){
   const [x,z]=cut.cell,g=cut.triangleIndex;const [p,q,r,s]=[height(x,z),height(x+1,z),height(x,z+1),height(x+1,z+1)];
   for(const [a,b] of [[x,z],[x+1,z],[x,z+1],[x+1,z+1]])vertices.add(a+","+b);
   for(const tri of cut.replaceWith)for(const [xx,y,zz] of tri){
     const u=xx-x,w=zz-z;
     const h=g===0?p+(q-p)*u+(r-p)*w:s+(r-s)*(1-u)+(q-s)*(1-w);
     const delta=h-y;maxError=Math.max(maxError,Math.abs(delta));pointTests++;
     if(Math.abs(delta)>1e-6&&differences.length<25)differences.push({cell:[x,z],xyz:[xx,y,zz],deltaM:delta});
   }
 }
 const lane=x=>compileFixedRailLane("main",x,.16,6,0);
 const reverse=x=>x.slice().reverse().map(e=>({...e,points:e.points.slice().reverse(),
     bankDeg:e.bankDeg===undefined?undefined:-e.bankDeg,
     bankWindow:e.bankWindow?[1-e.bankWindow[1],1-e.bankWindow[0]]:undefined,
     undulationWindow:e.undulationWindow?[1-e.undulationWindow[1],1-e.undulationWindow[0]]:undefined}));
 const routes=[['ridge-shared',lane(A.map.runs[0].edges.slice(-2))],['unmounted-core',lane(steel.edges)],
   ['unmounted-early-arc',lane(reverse(B.edges))],['unmounted-west-trunk',lane(reverse(D.edges))],
   ['silver-shared',lane(E.map.runs[0].edges.slice(0,2))]];
 const seams=[];
 for(let j=1;j<routes.length;j++){
   const [id,a]=routes[j-1],[next,b]=routes[j],end=a.at(a.lengthM),start=b.at(0);
   const gap=new V(...end.position).distanceTo(new V(...start.position));
   seams.push({from:id,to:next,gapM:gap,dot:new V(...end.tangent).dot(new V(...start.tangent)),at:end.position});
 }
 // Physical assembly of only the missing donor span. Both old joint
 // caps, maps, stations and existing wagon owners stay untouched.
 const span=lane([...steel.edges,...reverse(B.edges),...reverse(D.edges)]);
 const expected=124.99805949175386+50.20208959397781+15.11778284595409;
 assert(Math.abs(span.lengthM-expected)<1e-7);
 const {mountRailTrack}=await mod("cartography/rail-fixed-track");
 const {railHeadTopM,railSteels}=await mod("cartography/rail-volume");
 const {mountMeasuredRunningHeads}=await mod("cartography/m02-measured-heads");
 const {continuousHeadAtEdge}=await v.ssrLoadModule("/studio/forge/m02-continuous-head.ts");
 const support=mountReturnMeshes(scene,phys.world,prepareReturnMeshes(B.meshes),true);
 const dParts=D.parts.filter(p=>p.role!=="closed-physical-engineering-stop").map(p=>({...p,color:p.role==="running-head"?0x9eacb3:0x6d6257}));
 const oldWest=mountReturnMeshes(scene,phys.world,prepareReturnMeshes(dParts),true);
 const westHeads=new Set(dParts.filter(p=>p.role==="running-head").map(p=>oldWest.colliders.get(p.id).handle));
 const spec={schema:"windstars.rail.gameplay.v1",id:"m02.saddle-silver.closed-steel-span",gaugeM:1.06,maxGrade:.16,switchM:span.lengthM,homeM:0,routes:{main:span,siding:span}};
 const oldEdges=new Set(D.edges.map(r=>r.id)),weldId="m02.saddle.silver.join.e12";
 const root=new T.Group(),parts=[],colors=new Map();root.name=spec.id;scene.add(root);
 const top=railSteels.at(-1).color;
 mountRailTrack(spec,[],()=>false,true,null,p=>{
    parts.push(p);
    if(p.kind==="support"||p.kind==="bed"||(p.kind==="steel"&&p.color===top&&(oldEdges.has(p.id)||p.id===weldId)))return;
    const v=colors.get(p.color)??[];v.push(p);colors.set(p.color,v);
 },root);
 const renderBox=new T.BoxGeometry(1,1,1);
 for(const [color,parts] of colors){
   const mesh=new T.InstancedMesh(renderBox,new T.MeshLambertMaterial({color}),parts.length);const transform=new T.Matrix4();
   parts.forEach((p,k)=>mesh.setMatrixAt(k,transform.compose(p.position,p.rotation,new V(...p.size))));
   mesh.computeBoundingSphere();root.add(mesh);
 }
 const beforeHeads=new Set();phys.world.forEachCollider(c=>beforeHeads.add(c.handle));
 const proof=mountMeasuredRunningHeads(phys.world,spec,parts);
 const newRaw=[];phys.world.forEachCollider(c=>{if(!beforeHeads.has(c.handle))newRaw.push(c);});
 assert.equal(newRaw.length,span.edges.length);
 const kept=new Set(newRaw.filter((c,i)=>{
   const e=span.edges[i];if(oldEdges.has(e.id)||e.id===weldId){phys.world.removeCollider(c,false);return false;}return true;
 }).map(c=>c.handle));
 const weld=span.edges.find(e=>e.id===weldId);
 const weldMount=mountReturnMeshes(scene,phys.world,prepareReturnMeshes(continuousHeadAtEdge(weld,1.06,"m02.intertie.commission.e12")),true);
 for(const h of weldMount.colliders.values())kept.add(h.handle);
 for(const h of westHeads)kept.add(h);
 phys.world.updateSceneQueries();
 let headReads=0,maxHeadError=0;
 const faults=[];
 const rayHead=(at,side)=>{
    const f=railFrame(span.at(at)),p=f.p.clone().addScaledVector(f.right,side*.53).addScaledVector(f.u,.38);
    const h=phys.world.castRayAndGetNormal(new R.Ray(p,f.u.clone().negate()),.29,true,undefined,undefined,undefined,undefined,c=>kept.has(c.handle)&&c.isEnabled());
    headReads++;
    const error=h?Math.abs(h.timeOfImpact-.38+railHeadTopM):null;
    if(error!==null)maxHeadError=Math.max(maxHeadError,error);
    if(!h||f.u.dot(h.normal)<.92||error>.024){if(faults.length<30)faults.push({at,side,xyz:f.p.toArray(),error,normal:h?f.u.dot(h.normal):null});}
 };
 for(let at=.02;at<span.lengthM-.02;at+=.075)for(const side of [-1,1])rayHead(at,side);
 for(const at of [routes[1][1].lengthM,routes[1][1].lengthM+routes[2][1].lengthM,weld.s0,weld.s1])
  for(let u=-64;u<=64;u++)for(const side of [-1,1])rayHead(at+u*.005,side);
 assert.equal(Number(canvas.dataset.u01RailVehicleOwners),3);
 assert.equal(JSON.parse(canvas.dataset.m02TideShaft).closedPort,sealedCap);
 // Collect actual stop-side bodies after consuming the real runtime draw and
 // report the service roster. The following is read-only: no locks requested.
 function boxDims(c){if(c.shapeType()!==R.ShapeType.Cuboid)return null;
   const v=c.halfExtents();return [2*v.x,2*v.y,2*v.z];}
 function describe(c){const at=c.translation();return {stageHull:kept.has(c.handle),xyz:[at.x,at.y,at.z],dims:boxDims(c),sensor:c.isSensor()};}
 const nativeRoster=JSON.parse(canvas.dataset.m02DualTrains);
 assert.equal(nativeRoster.length,3);assert(nativeRoster.every(q=>q[2]===0&&q[3]===0));
 const cartBodies=[];phys.world.forEachCollider(c=>{
   const d=boxDims(c);
   if(d&&d.every((x,i)=>Math.abs(x-[2.4,.72,1.30][i])<1e-5)&&c.isEnabled()&&!c.isSensor())
      cartBodies.push({handle:c.handle,...describe(c)});
 });
 assert.equal(cartBodies.length,3);
 const capView=scene.getObjectByName(A.externalPort.cap+".crossbar");
 assert(capView);
 const capBody=phys.world.intersectionWithShape(capView.position,capView.quaternion,new R.Cuboid(.03,.03,.03),
   undefined,undefined,undefined,undefined,c=>{const d=boxDims(c);return d&&d.every((x,i)=>Math.abs(x-[.28,.32,1.70][i])<1e-5)&&c.isEnabled()&&!c.isSensor();});
 assert(capBody,"actual South Saddle cap must still be installed");
 const occupancyShape=new R.Cuboid(1.70,1.104,1.145);
 const origin=id=>{const [nm,l]=routes.find(x=>x[0]===id);return l;};
 const beforeS=origin("ridge-shared"),afterE=origin("silver-shared");
 const q0=span.at(0),q1=span.at(span.lengthM),saddleCapHits=[],surveyArrival=[];
 for(let m=3;m>=0;m-=.05){
   const f=railFrame(beforeS.at(beforeS.lengthM-m));
   const c=phys.world.intersectionWithShape(f.p.clone().addScaledVector(f.u,1.456),f.q,occupancyShape,
       undefined,undefined,undefined,undefined,c=>c.handle===capBody.handle);
   if(c)saddleCapHits.push(m);
 }
 assert(saddleCapHits.length>0);
 for(let m=-4;m<=6;m+=.05){
   const f=railFrame(m<0?span.at(span.lengthM+m):afterE.at(m)),center=f.p.clone().addScaledVector(f.u,1.115);
   const h=phys.world.intersectionWithShape(center,f.q,occupancyShape,undefined,undefined,undefined,undefined,
     c=>cartBodies.some(b=>b.handle===c.handle));
   if(h)surveyArrival.push({m,cart:describe(h),distanceToPortM:new V(...describe(h).xyz).distanceTo(new V(...q1.position))});
 }
 assert(surveyArrival.length>0,"arrival envelope must be checked against actual retained service at home");
 // Reconstruct the independently observed parked footprint off-world;
 // never move, cut, filter or grant authority to any existing body.
 const evidence=JSON.parse(read(parkReceipt)),actual=evidence.checks.at(-1);
 const north=JSON.parse(read("studio/examples/m02/north-ring.route.json")),stop=north.construction.stop;
 assert.equal(evidence.status,"PASS_SILVER_STOCK_CLEARING_TOUCH_ONLY");
 assert.deepEqual(evidence.source,JSON.parse(read(web+".receipt.json")).result);
 assert.equal(evidence.checks.find(x=>x.target)?.target,stop.id);
 assert.equal(actual.routeGrant,false);assert.equal(actual.serial,1);
 assert.equal(stop.id,"m02.north-ring.pine");
 const northern=lane(north.map.runs[0].edges);
 assert(Math.abs(lane(E.map.runs[0].edges).lengthM+stop.sM-actual.stop)<1e-5);
 const stationary=railFrame(northern.at(stop.sM));
 assert(stationary.p.distanceTo(new V(...actual.stoppedXYZ))<1e-5);
 const bodyAtHome=surveyArrival[0].cart,homeCenter=new V(...bodyAtHome.xyz);
 const homeObs=evidence.checks.find(x=>x.label==="same cart boarded");
 assert(homeCenter.clone().sub(new V(...homeObs.cart)).distanceTo(new V(0,.63,0))<1e-5);
 const hypothetical=stationary.p.clone().addScaledVector(stationary.u,.63);
 const stockShape=new R.Cuboid(...bodyAtHome.dims.map(m=>m*.5));
 const beforeE=lane(E.map.runs[0].edges),predictions=[];
 for(let i=-80;i<=120;i++){
   const m=i*.05,f=railFrame(m<0?span.at(span.lengthM+m):beforeE.at(m)),center=f.p.clone().addScaledVector(f.u,1.115);
   const hit=occupancyShape.contactShape(center,f.q,stockShape,hypothetical,stationary.q,80);
   assert(hit&&Number.isFinite(hit.distance));
   predictions.push({m,separationM:hit.distance});
 }
 assert(predictions.every(x=>x.separationM>1));
 assert.deepEqual(JSON.parse(canvas.dataset.m02DualTrains),nativeRoster);
 assert.equal(phys.world.getCollider(capBody.handle)?.isEnabled(),true);
 // Re-read the very same collider after it moves under the original service.
 // This is distinct from the prior predicted pose and produces no authority.
 let live=null;
 if(liveReceiver){
   const body=phys.world.getCollider(cartBodies.find(b=>b.xyz.every((x,i)=>x===bodyAtHome.xyz[i])).handle);
   assert(body?.isValid());
   if(holdReceiver)assert(parkPort&&parkPort.acquire(body,()=>true,()=>true)===null,"home position must deny hold");
   const silver=e=>e.find(q=>q[0]==="m02.silver-foothills");
   const stock=()=>JSON.parse(canvas.dataset.m02DualTrains);
   const other=e=>e.filter(q=>q[0]!=="m02.silver-foothills");
   const title="m02.silver-foothills",home=E.construction.stop;
   game.p.set(...home.platform.center).y+=.015;
   phys.warp(game.p); h.updateUI(); assert.equal(canvas.dataset.m02DualActive,title);
   assert(h.board()&&h.busy()&&!phys.capsule.isEnabled());
   const dt=1/60;
   const step=()=>{assert(h.tick(dt));h.updateUI();};
   for(let i=0;i<120&&!h.mounted();i++)step();
   assert(h.mounted());
   const controls=nodes.find(q=>q.id==="m02-rail-controls"&&!q.hidden);
   assert(controls);
   const button=controls.querySelector('[data-m02="auto"]');assert(button.onclick);button.click();
   const settings=nodes.filter(q=>q.dataset.m02Mode==="AUTO"&&q.onclick&&q.parentNode?.parentNode===controls);assert.equal(settings.length,1);settings[0].click();
   const dst=nodes.filter(q=>q.dataset.m02Destination===stop.id&&q.onclick&&q.parentNode?.parentNode===controls);
   assert.equal(dst.length,1);dst[0].click();h.updateUI();
   assert.equal(canvas.dataset.m02Target,stop.id);
   let ticks=0;
   for(;ticks<18000;ticks++){
     step();
     if(canvas.dataset.m02Station===stop.id&&Number(canvas.dataset.m02Speed)===0)break;
     if(canvas.dataset.m02Blocker)throw Error("original service hard stop "+canvas.dataset.m02Blocker);
   }
   assert(ticks<18000,JSON.stringify({stock:stock(),target:canvas.dataset.m02Target}));
   h.draw(1);h.restoreHero();phys.world.updateSceneQueries();h.updateUI();
   assert.equal(silver(stock())[2],0);
   assert(Math.abs(silver(stock())[1]-actual.stop)<.015);
   const railCenter=new V(...actual.stoppedXYZ);
   let minLiveM=Infinity;
   const observations=[];
   const verify=stage=>{
     assert(body.isEnabled()&&body.isValid());
     const pos=body.translation(),rot=body.rotation();
     assert(new V(pos.x,pos.y,pos.z).distanceTo(railCenter.clone().addScaledVector(stationary.u,.63))<.02);
     assert.deepEqual(other(stock()),other(nativeRoster));
     assert(capBody.isValid()&&capBody.isEnabled());
     const gates=JSON.parse(canvas.dataset.m02JadeMirror);
     assert(gates.held&&!gates.authorized&&!gates.handed);
     for(const {m} of predictions){
       const f=railFrame(m<0?span.at(span.lengthM+m):beforeE.at(m));
       const p=f.p.clone().addScaledVector(f.u,1.115);
       const hit=occupancyShape.contactShape(p,f.q,stockShape,pos,rot,80);
       assert(hit&&Number.isFinite(hit.distance)&&hit.distance>1);
       assert(!phys.world.intersectionWithShape(p,f.q,occupancyShape,undefined,undefined,undefined,undefined,
         c=>c.handle===body.handle));
       minLiveM=Math.min(minLiveM,hit.distance);
     }
     observations.push({stage,service:silver(stock()),colliderCenter:[pos.x,pos.y,pos.z],realWorldOverlapQueries:predictions.length});
   };
   verify("rider-seated-at-zero");
   if(holdReceiver)assert.equal(parkPort.acquire(body,()=>true,()=>true),null,"seated rider must deny hold");
   controls.querySelector('[data-m02="exit"]').click();
   for(let i=0;i<120&&h.busy();i++)step();
   assert(!h.busy()&&!h.mounted()&&phys.capsule.isEnabled(),JSON.stringify({busy:h.busy(),mounted:h.mounted(),enabled:phys.capsule.isEnabled(),phase:canvas.dataset.m02RidePhase,note:controls.querySelector("output").textContent}));
   h.draw(1);h.updateUI();phys.world.updateSceneQueries();
   assert.deepEqual([...old.data].slice(0,saved.length),saved);
   verify("same-live-body-after-physical-alighting");
   live={status:"PASS_NATIVE_LIVE_RECEIVER_CLEAR_CAPS_RETAINED",ticks,
     sourceService:title,arrivedAt:stop.id,travelM:silver(stock())[1]-silver(nativeRoster)[1],
     minLiveM,observations,unloadedPlayerXYZ:game.p.toArray(),capsuleEnabled:phys.capsule.isEnabled(),
     routeGrant:false,physicalCapRetained:true,custodyLocked:false};
   if(holdReceiver){
     const closures=()=>{
       const j=JSON.parse(canvas.dataset.m02JadeMirror);
       return capBody.isValid()&&capBody.isEnabled()&&j.held&&!j.authorized&&!j.handed;
     };
     let simulatedClear=true,validationReads=0;
     const witness=()=>{
       validationReads++;
       if(!simulatedClear)return false;
       return predictions.every(({m})=>{
         const f=railFrame(m<0?span.at(span.lengthM+m):beforeE.at(m));
         return !phys.world.intersectionWithShape(f.p.clone().addScaledVector(f.u,1.115),f.q,occupancyShape,
           undefined,undefined,undefined,undefined,c=>c.handle===body.handle);
       });
     };
     assert.equal(parkPort.acquire(capBody,witness,closures),null);
     assert.equal(parkPort.acquire(body,()=>false,closures),null);
     assert.equal(parkPort.acquire(body,witness,()=>false),null);
     assert.equal(canvas.dataset.m02DualActive,title,"positive board eligibility before parking hold");
     let closureReading=true;
     const held=parkPort.acquire(body,witness,()=>closureReading&&closures());
     assert(held&&held.valid());
     assert.equal(parkPort.acquire(body,witness,closures),null);
     const atHold=stock(),heldBody=body.translation();
     for(let k=0;k<30;k++){
       phys.tickSeatedRail(game.p,k/60);h.draw(1);h.updateUI();phys.world.updateSceneQueries();
       assert(held.valid()&&!h.board()&&!h.keyEvent({code:"ArrowUp",repeat:false},true));
       assert.deepEqual(stock(),atHold);assert.deepEqual(body.translation(),heldBody);
     }
     closureReading=false;assert(!held.release());closureReading=true;
     simulatedClear=false;assert(!held.valid()&&!h.board(),"failed witness invalidates eligibility, not the parking lock");
     simulatedClear=true;
     if(meet){
       const tide=JSON.parse(read("studio/examples/m02/tide-ledge.route.json")).construction.stops.find(p=>p.id==="m02.tide-ledge.b");
       assert(tide,"original Tide Hall fixture");
       // Test-only pedestrian starting stance. The two trains never move except
       // through their original drivers. This is not a player transfer claim.
       game.p.set(...tide.platform.center).y+=.058;phys.warp(game.p);h.updateUI();
       assert.equal(canvas.dataset.m02DualActive,"m02.ridge-tide");
       assert(h.board());
       for(let i=0;i<120&&!h.mounted();i++)step();
       const info=()=>({
         s:+canvas.dataset.m02RailS,v:+canvas.dataset.m02Speed,phase:canvas.dataset.m02RidePhase,
         station:canvas.dataset.m02Station,blocker:canvas.dataset.m02Blocker,
         lift:JSON.parse(canvas.dataset.m02LiftRide??"null"),points:JSON.parse(canvas.dataset.m02TideSwitch??"null"),
         proof:JSON.parse(canvas.dataset.m02TideProofs??"null"),xyz:canvas.dataset.m02Cart?.split(",").map(Number)
       });
       let allTicks=0;
       const proofHold=()=>{
         assert(closures()&&held.valid());
         assert.deepEqual(silver(stock()),silver(atHold));
         assert.deepEqual(body.translation(),heldBody);
       };
       const until=(label,done,limit=26000)=>{
         for(let j=0;j<=limit;j++){
           const state=info();
           if(done(state)){proofHold();console.log(label,JSON.stringify({s:state.s,v:state.v,ticks:allTicks}));return state;}
           assert(!state.blocker,label+" "+JSON.stringify(state));
           if(j%120===0)proofHold();
           assert(j<limit,label+" "+JSON.stringify(state));
           assert(h.tick(dt));h.draw(1);h.restoreHero();h.updateUI();allTicks++;
         }
         throw Error("unreachable");
       };
       const close=(a,b)=>Math.abs(a-b)<.00002;
       const forward=(label,done,limit)=>{
         assert(h.keyEvent({code:"ArrowUp",repeat:false},true));
         try{return until(label,done,limit);}finally{h.keyEvent({code:"ArrowUp",repeat:false},false);}
       };
       const signal=forward("retained lower signal",q=>close(q.s,mine.signal)&&q.v===0);
       for(let i=0;i<12;i++){assert(h.tick(dt));h.draw(1);h.restoreHero();h.updateUI();allTicks++;}
       const west=nodes.find(n=>n.dataset.m02Shaft==="west"&&!n.hidden);assert(west);west.click();h.updateUI();console.log("west request",JSON.stringify(info().points));
       assert(info().points?.pending==="west"||info().points?.selected==="west","west command did not arm on the first real brake-held frame");
       const westLock=until("west tongue locked",q=>q.points?.authorized&&q.points.real.locked==="west"&&q.points.real.proved,720);
         assert(westLock.points.real.seated==="west"&&westLock.points.real.locked==="west"&&
           !westLock.points.real.occupied&&!westLock.points.real.moving);
         assert.equal(westLock.v,0);
         assert.deepEqual(stock().find(row=>row[0]==="m02.jade-mirror.intertie.passage"),
           atHold.find(row=>row[0]==="m02.jade-mirror.intertie.passage"));
         live.south={status:"PASS_NATIVE_TIDE_TURNOUT_WITH_SILVER_HELD",sameVehicle:mine.id,
           signal:signal.s,travelM:signal.s-mine.home,westProof:westLock.points.real,allTicks,
           speedMps:westLock.v,retainedSouthCap:true,silverStayedParked:true,routeGrant:false,
           notRun:["same-session loaded ascent","Saddle berth approach","crossover","Android"]};
       if(process.env.WS_M02_SADDLE_PROBE_DEPARTURE==="1"){
         const start=info(), samples=[];
         assert(h.mounted()&&h.keyEvent({code:"ArrowUp",repeat:false},true));
         try{
           for(let j=0;j<=360;j++){
             const q=info();
             if(j%30===0||q.blocker||j===360||q.s>=start.s+5){
               const sample={tick:j,s:q.s,v:q.v,phase:q.phase,blocker:q.blocker??null,lift:q.lift,points:q.points,fixed:q.proof?.fixed};
               samples.push(sample);console.log("departure",JSON.stringify(sample));proofHold();
             }
             if(q.blocker||q.s>=start.s+5||j===360)break;
             assert(h.tick(dt));h.draw(1);h.restoreHero();h.updateUI();allTicks++;
           }
         }finally{h.keyEvent({code:"ArrowUp",repeat:false},false);}
         const end=info();
         h.pauseManual();
         let brakeTicks=0;
         while(info().v!==0&&brakeTicks<360){assert(h.tick(dt));h.draw(1);h.restoreHero();h.updateUI();brakeTicks++;}
         const stopped=info();proofHold();
         console.log("departure stop",JSON.stringify({s:stopped.s,v:stopped.v,brakeTicks}));
         live.south.departure={status:end.s>=start.s+5&&stopped.v===0?"PASS_NATIVE_FIRST_LOWER_WEST_APPROACH":"HOLD_NATIVE_FIRST_LOWER_WEST_APPROACH",
           from:start.s,to:end.s,afterBrake:stopped.s,brakeTicks,finalSpeed:stopped.v,samples};
       }
       if(process.env.WS_M02_SADDLE_PROBE_LOWER_DECK==="1"){
         assert(process.env.WS_M02_SADDLE_PROBE_DEPARTURE!=="1");
         const start=info(),samples=[];
         let exitWitness=null,entered=false,ticks=0,staleTicks=0,lastS=start.s;
         const sample=(q,tick,phase)=>{
           const r={tick,phase,s:q.s,v:q.v,blocker:q.blocker??null,lift:q.lift,points:q.points,fixed:q.proof?.fixed};
           samples.push(r);console.log("lower deck",JSON.stringify(r));proofHold();
           return r;
         };
         const stepActual=()=>{assert(h.tick(dt));h.draw(1);h.restoreHero();h.updateUI();ticks++;};
         assert(h.mounted()&&h.keyEvent({code:"ArrowUp",repeat:false},true));
         try{
           for(;ticks<=3300;){
             const q=info(),real=q.points.real;
             if(real.occupied)entered=true;
             if(entered&&!exitWitness&&!real.occupied&&q.s>mine.signal+7&&real.locked==="west"&&real.proved)
               exitWitness=sample(q,ticks,"tail-cleared-locked-west");
             if(ticks%120===0||q.blocker||close(q.s,mine.deck)&&q.v===0||ticks===3300)
               sample(q,ticks,"drive");
             if(q.blocker||close(q.s,mine.deck)&&q.v===0||ticks===3300)break;
             staleTicks=q.s>lastS+1e-8?0:staleTicks+1;lastS=q.s;
             if(staleTicks>=180){sample(q,ticks,"no-progress-for-180-ticks");break;}
             stepActual();
           }
         }finally{h.keyEvent({code:"ArrowUp",repeat:false},false);}
         h.pauseManual();
         const commandedEnd=info();
         const waitStart=ticks;
         while(ticks-waitStart<180){
           const q=info();
           if(q.v===0&&(q.lift?.ready||!close(q.s,mine.deck)))break;
           stepActual();
         }
         const final=info(),last=sample(final,ticks,"brake-and-deck-readback");
         const crest=final.lift;
         const fitted=close(final.s,mine.deck)&&final.v===0&&!final.blocker&&
           crest?.id===mine.id&&crest.side==="low"&&crest.phase==="dock"&&crest.brake==="brake"&&
           crest.ready===true&&crest.permit===true&&crest.deckFit===true&&crest.rider===true;
         live.south.lowerDeck={status:fitted&&exitWitness?"PASS_NATIVE_TIDE_LOWER_DECK_READY_WITH_SILVER_HELD":
            final.v===0&&exitWitness?"HOLD_NATIVE_LOWER_DECK_AFTER_WEST_EXIT":"HOLD_NATIVE_LOWER_WEST_EXIT",
           from:start.s,to:final.s,target:mine.deck,observedTravelM:final.s-start.s,vehicle:mine.id,
           fullTurnoutExit:exitWitness!==null,exitWitness,commandedEndS:commandedEnd.s,decelerationTicks:ticks-waitStart,
           final:last,rawObservedTicks:ticks,alignmentReached:fitted===true,samples,liftMoved:false};
         if(process.env.WS_M02_SADDLE_PROBE_LOADED_ASCENT==="1"){
           assert(fitted&&exitWitness);
           const low=info(), trace=[];
           const liftBtn=nodes.find(n=>n.dataset.m02==="lift"&&!n.hidden&&n.onclick);
           assert(liftBtn,"real enabled lift control at fitted lower deck");
           const riseStart=ticks;
           liftBtn.click();
           let moved=0,maxSeatedGap=0,violation=null,arrived=null;
           for(let j=0;j<=3300;j++){
             const z=info(),l=z.lift,gap=Math.abs(z.xyz[1]-(low.xyz[1]+l.y-low.lift.y));
             maxSeatedGap=Math.max(maxSeatedGap,gap);
             if(l.movingSteps>0)moved=l.movingSteps;
             if(!(z.v===0&&close(z.s,mine.deck)&&l.id===mine.id&&l.rider&&l.movingWithPin===0&&gap<.00004&&h.mounted()))
               violation="loaded rider, original position envelope or bolt invariant";
             if(Math.abs(l.dy)>1e-9&&(l.owner!==mine.id||l.custody!=="deck"||l.brake!=="brake"))
               violation="moving with wrong custody";
             const top=moved>0&&l.phase==="dock"&&l.side==="high"&&l.permit&&l.align[1]&&l.gate[1]&&l.pins[1]&&l.deckFit;
             if(j%120===0||top||violation||j===3300){
               const row={tick:j,phase:z.phase,s:z.s,v:z.v,dyM:z.xyz[1]-low.xyz[1],gap,lift:l,blocker:z.blocker??null};
               trace.push(row);console.log("loaded ascent",JSON.stringify(row));proofHold();
               if(top)arrived=row;
             }
             if(violation||arrived||z.blocker||j===3300)break;
             stepActual();
           }
           const heightOK=arrived&&Math.abs(arrived.dyM-mine.rise)<.00004;
           let highExit=null;
           if(heightOK&&!violation){
             assert(h.keyEvent({code:"ArrowUp",repeat:false},true));
             try{
               for(let j=0;j<=580;j++){
                 const z=info();
                 if(j%120===0||z.s>=mine.highPort+2.20||z.blocker||j===580)
                   sample(z,j,"upper-port-exit");
                 if(z.s>=mine.highPort+2.20||z.blocker||j===580){highExit={target:mine.highPort+2.20,s:z.s,blocker:z.blocker??null};break;}
                 stepActual();
               }
             }finally{h.keyEvent({code:"ArrowUp",repeat:false},false);}
             h.pauseManual();
             for(let j=0;j<180&&info().v!==0;j++)stepActual();
             const stopped=info();
             sample(stopped,ticks,"upper-stop");
             Object.assign(highExit,{stoppedS:stopped.s,v:stopped.v,stoppedBlocker:stopped.blocker??null});
           }
           live.south.loadedAscent={status:heightOK&&!violation?
              highExit?.s>=highExit?.target&&!highExit.blocker&&!highExit.stoppedBlocker&&highExit.v===0?
                "PASS_NATIVE_LOADED_ASCENT_AND_UPPER_EXIT_WITH_SILVER_HELD":"PASS_NATIVE_LOADED_ASCENT_UPPER_EXIT_HOLD":
              "HOLD_NATIVE_LOADED_ASCENT",
             originalVehicle:mine.id,targetRiseM:mine.rise,observedRiseM:arrived?.dyM??trace.at(-1)?.dyM,moved,
             maxSeatedGap,violation,arrived,highExit,trace,riseStart,totalTicks:ticks};
           if(upperWindowDrive){
             assert.equal(live.south.loadedAscent.status,"PASS_NATIVE_LOADED_ASCENT_AND_UPPER_EXIT_WITH_SILVER_HELD");
             const win=mine.upperReceiverNative,from=info();
             assert(win?.mainOnly&&win.pinLive&&win.pinLossDenied&&win.noBranchGrant);
             const a=mine.highPort+win.startM,b=mine.highPort+win.endM;
             assert(from.s<a-3&&from.v===0&&from.proof.upperWindow.mainLocked);
             const traverse=(key,target,sign,budget)=>{
               const initial=info();
               assert(h.keyEvent({code:key,repeat:false},true));
               let reached=null;
               try{
                 for(let j=0;j<=budget;j++){
                   const z=info();
                   if(j%180===0||z.blocker||sign*(z.s-target)>=0||j===budget)sample(z,ticks,"upper main-only "+key);
                   assert(!z.blocker&&h.mounted()&&z.lift.id===mine.id&&z.lift.rider&&z.proof.upperWindow.mainLocked,
                     JSON.stringify({j,key,z}));
                   if(sign*(z.s-target)>=0){reached=z;break;}
                   if(j<budget)stepActual();
                 }
               }finally{h.keyEvent({code:key,repeat:false},false);}
               assert(reached,"main-only drive exceeded fixed-step budget");
               h.pauseManual();
               for(let i=0;i<180&&info().v!==0;i++)stepActual();
               const z=info();
               sample(z,ticks,"upper main-only parked "+key);
               assert(z.v===0&&!z.blocker&&z.lift.rider&&z.proof.upperWindow.mainLocked);
               assert(z.proof.upperWindow.treadReads>initial.proof.upperWindow.treadReads&&
                 z.proof.upperWindow.maxErrorM<.012);
               return {startS:initial.s,stopS:z.s,treadReads:z.proof.upperWindow.treadReads-initial.proof.upperWindow.treadReads,
                 maxErrorM:z.proof.upperWindow.maxErrorM,speedMps:z.v};
             };
             const outbound=traverse("ArrowUp",b+2.60,1,5100);
             const inbound=traverse("ArrowDown",a-2.60,-1,1300);
             proofHold();
             live.south.upperWindowDrive={status:"PASS_NATIVE_LOADED_MAIN_UPPER_TURNOUT_BIDIRECTIONAL",originalVehicle:mine.id,
               window:win,firstRunningEdgeM:a,lastRunningEdgeM:b,outbound,inbound,branchOpened:false,silverStayedParked:true,routeGrant:false};
           }
           if(process.env.WS_M02_SADDLE_PROBE_LOADED_RETURN==="1"){
             assert.equal(live.south.loadedAscent.status,"PASS_NATIVE_LOADED_ASCENT_AND_UPPER_EXIT_WITH_SILVER_HELD");
             const fromUpper=info(), returnStart=ticks;
             assert(fromUpper.v===0&&fromUpper.s>mine.highPort+2.20);
             const reverse=(label,done,limit)=>{
               let reached=null;
               assert(h.keyEvent({code:"ArrowDown",repeat:false},true));
               try{
                 for(let i=0;i<=limit;i++){
                   const q=info();
                   if(i%120===0||q.blocker||done(q)||i===limit){
                     sample(q,ticks,label);
                   }
                   assert(h.mounted()&&q.lift.id===mine.id&&q.lift.rider&&q.v<=0&&q.s<=fromUpper.s+1e-6);
                   assert(!q.blocker,label+" "+JSON.stringify(q));
                   if(done(q)){reached=q;break;}
                   if(i<limit)stepActual();
                 }
               }finally{h.keyEvent({code:"ArrowDown",repeat:false},false);}
               assert(reached,label+" did not reach its physical stop in budget");
               return reached;
             };
             reverse("upper fixed rail reverse and recapture",q=>close(q.s,mine.deck)&&q.v===0,950);
             h.pauseManual();
             let top=info();
             for(let i=0;i<60&&!top.lift?.ready;i++){stepActual();top=info();}
             const topProof=sample(top,ticks,"physical upper re-dock before down request");
             assert(close(top.s,mine.deck)&&top.v===0&&top.lift.ready&&top.lift.permit&&top.lift.side==="high"&&
               top.lift.phase==="dock"&&top.lift.deckFit&&top.lift.pins[1]&&top.lift.align[1]&&top.lift.gate[1]);
             const downBtn=nodes.find(n=>n.dataset.m02==="lift"&&!n.hidden&&n.onclick);
             assert(downBtn,"real loaded descent control");
             downBtn.click();
             const downTrace=[];
             let reachedLow=null,downMaxGap=0;
             for(let i=0;i<=3300;i++){
               const q=info(),l=q.lift,gap=Math.abs(q.xyz[1]-(top.xyz[1]+l.y-top.lift.y));
               downMaxGap=Math.max(downMaxGap,gap);
               assert(h.mounted()&&q.v===0&&close(q.s,mine.deck)&&l.id===mine.id&&l.rider&&
                 l.movingWithPin===0&&gap<.00004&&!q.blocker,JSON.stringify({i,q,gap}));
               if(Math.abs(l.dy)>1e-9)assert(l.dy<0&&l.owner===mine.id&&l.custody==="deck"&&l.brake==="brake");
               const lowDock=l.movingSteps>top.lift.movingSteps&&l.phase==="dock"&&l.side==="low"&&l.permit&&l.ready&&
                 l.align[0]&&l.pins[0]&&l.gate[0]&&l.deckFit;
               if(i%120===0||lowDock||i===3300){
                 const row={tick:i,s:q.s,v:q.v,lift:l,dropM:top.xyz[1]-q.xyz[1],gap};
                 downTrace.push(row);console.log("loaded descent",JSON.stringify(row));proofHold();
                 if(lowDock){reachedLow=row;break;}
               }
               if(i<3300)stepActual();
             }
             assert(reachedLow&&Math.abs(reachedLow.dropM-mine.rise)<.00004);
             const lowerTarget=mine.lowPort-2.20;
             const gone=reverse("lower port exit",q=>q.s<=lowerTarget,900);
             h.pauseManual();
             for(let i=0;i<180&&info().v!==0;i++)stepActual();
             const finish=info(),lowerStop=sample(finish,ticks,"lower fixed rail zero-speed stop");
             assert(finish.s<=lowerTarget&&finish.v===0&&!finish.blocker&&h.mounted()&&finish.lift.rider);
             live.south.loadedReturn={status:"PASS_NATIVE_LOADED_ASCENT_DESCENT_AND_BOTH_FIXED_EXITS_WITH_SILVER_HELD",
               originalVehicle:mine.id,upperFixedReturnM:fromUpper.s-mine.highPort,upperDocket:topProof,
               dropM:reachedLow.dropM,downMaxGap,downMovingSteps:reachedLow.lift.movingSteps-top.lift.movingSteps,
               downTrace,reachedLow,lowerFirstS:gone.s,lowerStop,lowerFixedExitM:mine.lowPort-finish.s,
               returnTicks:ticks-returnStart,silverStayedParked:true,southCapRetained:true,routeGrant:false};
           }
         }
       }
       assert.deepEqual([...old.data].slice(0,saved.length),saved);
       assert(held.release()&&!held.valid()&&!held.release());
       live.custody={status:"PASS_NATIVE_ORIGINAL_RECEIVER_HELD_DURING_SOUTH_APPROACH",validationReads,sameCollider:true,routeGrant:false,capsOpened:false};
     }else{
     assert(held.release()&&!held.valid()&&!held.release());
     h.updateUI();
     assert.equal(canvas.dataset.m02DualActive,title);
     assert(h.board(),"normal service controls are restored only after explicit safe release");
     assert(closures()&&capBody.isEnabled());
     live.custody={status:"PASS_NATIVE_ORIGINAL_RECEIVER_PARKING_LOCK",validationReads,
       heldPhysicsTicks:30,heldArclengthM:atHold.find(s=>s[0]===title)[1],heldSpeedMps:0,
       sameCollider:true,boardingAndDriveDenied:true,releaseAfterClosedWitness:true,normalBoardingRestored:true,
       routeGrant:false,capsOpened:false};
     }
   }
 }
 const stationGeometry={status:"MEASURED_PARKED_POSE_CLEAR_GEOMETRY_ONLY",parkReceiptSHA:hash(read(parkReceipt)),
   station:stop.id,reportedArclengthM:actual.stop,measuredRailXYZ:actual.stoppedXYZ,predictedQueries:predictions.length,
   minSeparationM:Math.min(...predictions.map(x=>x.separationM)),nativeLiveHomeStillBlocked:true,
   nativeBodiesMoved:0,capsOpened:false,routeGrant:false};
 const boundary={registeredServices:nativeRoster,parkedBodies:cartBodies.map(({handle,...x})=>x),saddleCap:describe(capBody),
  saddleFirstObstructionBeforeEndM:saddleCapHits[0],
  silverArrivalBlockedByParkedCart:true,silverFirstCollisionAtM:surveyArrival[0].m,silverParkedBody:surveyArrival[0].cart,
  candidateEnds:[q0.position,q1.position],capsOpened:false,routeGrant:false,firstBlockPositiveControl:true};
 const steelProof={lengthM:span.lengthM,isolatedClosedInUnifiedHost:true,headReads,maxHeadError,faults,proofBeforeHeadWeld:proof.measurements(),runningHeads:kept.size,
    supportB:support.colliders.size,supportAndOriginalHeadsD:oldWest.colliders.size,routeGrant:false,notRun:["interlock release","crossover","riding","Android"]};
 const envelope=new R.Cuboid(1.70,1.104,1.145),screen=[];
 for(const [id,l] of routes.slice(1,4)){
   const n=Math.ceil((l.lengthM-4)/.22),pts=[];
   for(let k=0;k<=n;k++){
     const s=2+(l.lengthM-4)*k/n,f=railFrame(l.at(s));
     if(k%8===0) {phys.stream(f.p);phys.world.updateSceneQueries();}
     const q=phys.world.intersectionWithShape(f.p.clone().addScaledVector(f.u,1.456),f.q,envelope,
       undefined,undefined,undefined,undefined,c=>c.isEnabled()&&!c.isSensor()&&c.handle!==phys.capsule.handle);
     const wet=[-.45,.22,1.25,2.55].some(y=>[-.9,0,.9].some(w=>waters.sample(f.p.clone().addScaledVector(f.u,y).addScaledVector(f.right,w),10.35,.04)));
     pts.push({s,xyz:f.p.toArray(),occupied:!!q,shape:q?.shapeType()??null,wet});
   }
   screen.push({id,lengthM:l.lengthM,positions:pts,occupied:pts.filter(p=>p.occupied).length,water:pts.filter(p=>p.wet).length});
 }
 const result={status:overlaps.length||differences.length||faults.length?"HOLD":"NATIVE_PARKED_POSE_GEOMETRY_WITH_LIVE_GATES_CLOSED",
  scope:"Exact donor rails mounted only in the isolated gap of unified native C6, never changing the caps, cart owners, route grants or save scope.",
  originalBuild:JSON.parse(read(web+".receipt.json")).result,
  donorCivil:hash(civilRaw),donorSteel:hash(steelRaw),existingHalfCuts:orig.size,donorHalfCuts:mapped.length,overlaps,planarOverlap,vertexOverlapWithShaft:[...vertices].filter(v=>shaftVertices.has(v)),
  pointTests,maxError,differences,seams,screen,steelProof,boundary,stationGeometry,...(live?{live}:{}),installedCivilColliders:cover.colliders.size,retainedBeforeMount:oldHandles.size,registeredHalves:765,wrongPinNoWrite:true,duplicateWriteRejected:true,duplicateOwners:[A.stop.id,E.construction.stop.id],retainedPhysicalCap:A.externalPort.cap,routeGrant:false,addedOperationalTrackM:0,android:"NOT RUN"};
 write(out,JSON.stringify(result,null,2)+"\n",{flag:"wx"});
}finally{await v.close();}
