// Native Rapier + actual production-source terrain, shell, rail and map mount.
// Canvas stand-in uses @napi-rs/canvas (validation-only dependency).
// No Chrome/WebGL, i/o touch, real user saves, replay or field driving.
// Usage: node tests/m02-unified-registration.mjs DISTRICTS_JSON UNIFIED_WEB OUTPUT_JSON
import {createHash} from "node:crypto";
import {readFileSync as read,writeFileSync as write} from "node:fs";
import {dirname,join,resolve} from "node:path";
import {createRequire} from "node:module";
import assert from "node:assert/strict";
import {createServer} from "vite";
import * as T from "three";
const auditContacts=process.env.WS_M02_YARD_SHAFT_5M8_CONTACT_AUDIT_NATIVE==="1";
const exact5m8=process.env.WS_M02_YARD_SHAFT_5M8_FEASIBILITY_NATIVE==="1";
const yardBoundary=process.env.WS_M02_YARD_SHAFT_BRANCH_BOUNDARY_NATIVE==="1";
const upperNativeWindow=process.env.WS_M02_YARD_SHAFT_CLOSED_WINDOW_NATIVE_PROBE==="1";
assert(!yardBoundary||upperNativeWindow,"branch boundary requires the closed original upper window");
const closedReceiverProbe=upperNativeWindow||process.env.WS_M02_YARD_SHAFT_CLOSED_RECEIVER_PROBE==="1";
const rollingPinLossProbe=process.env.WS_M02_CABIN_RAIL_PIN_LOSS_PROBE==="1";
const railRollProbe=rollingPinLossProbe||process.env.WS_M02_CABIN_RAIL_ROLL_PROBE==="1";
const tetherProbe=process.env.WS_M02_CABIN_TETHER_PROBE==="1";
const dockSealProbe=railRollProbe||tetherProbe||process.env.WS_M02_CABIN_SEAL_PROBE==="1";
const cabinPoseProbe=process.env.WS_M02_CABIN_LOCAL_POSE_PROBE==="1";
const localDiagnostic=process.env.WS_STATIONARY_DOOR_DEBUG==="1";
const [disk,web,out]=process.argv.slice(2).map(x=>resolve(x));assert(disk&&web&&out);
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
const renderer=createRequire(import.meta.url)("@napi-rs/canvas");
class Node{
 surface=renderer.createCanvas(512,512);
 dataset={};style={};hidden=false;classList={toggle(){},add(){},remove(){}};
 children=new Map();
 removeAttribute(){} setAttribute(){} addEventListener(){} append(){} prepend(){} before(){} after(){} replaceChildren(){}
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
const flags={
 ...(upperNativeWindow?{WS_M02_SHAFT_CLOSED_WINDOW_NATIVE:"1"}:{}),
 WS_M02_UNIFIED:"1",WS_M02_WORLD:"1",WS_M02_DUAL:"1",WS_M02_THROUGH:"1",WS_U01_JOINT:"1",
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
 const {height,localOpenTriangle}=await mod("land");
 const before=site.ground.map(([x,z])=>height(x,z));
 const transferRef="cd1d8167297d3c839923eea059e80a2d50bf326b";
 const {buildTransferSite}=await v.ssrLoadModule("/studio/forge/m02-transfer-site.ts");
 const {forgeTransferCivils}=await v.ssrLoadModule("/studio/forge/m02-transfer-civils.ts");
 const {privateTransferGround}=await mod("cartography/m02-transfer-ground");
 const {path,reserved}=await mod("land"),{waters:realWater}=await mod("cartography/water/map"),{withinWorld:inside}=await mod("cartography/active");
 const recipe=JSON.parse(read("studio/examples/m02/ridge-transfer.candidate.json"));
 const donor=JSON.parse(read("studio/examples/m02/ridge-tide-link.candidate.json")).map.runs.find(q=>q.id===recipe.source.mineLead);
 const dep=buildTransferSite(recipe,donor,"2b89badf33f4f38dc165e7f09c6733f5a3566af595e674db9384129279876090");
 const normalProtect=(x,z)=>!inside(x,z)||reserved(x,z,.15)||path(x,z)<3.2||!!realWater.surface(x,z,10.35);
 const shaftRelief=new Set(site.ground.map(([x,z])=>x+","+z));
 const protectedVertices=new Set([...cuts,...site.halves].flatMap(([x,z])=>[x+","+z,(x+1)+","+z,x+","+(z+1),(x+1)+","+(z+1)]));
 const protection=(x,z)=>normalProtect(x,z)||protectedVertices.has(x+","+z)||shaftRelief.has(x+","+z);
 let transferGround,transferWorks;
 await mountM02Landscape(retained=>{
   const original=privateTransferGround(forgeTransferCivils(dep,recipe,retained,normalProtect),normalProtect)(retained);
   const conflicts=site.ground.flatMap(([x,z])=>Math.abs(original(x,z)-retained(x,z))>1e-7?[{x,z,depthM:retained(x,z)-original(x,z)}]:[]);
   assert(conflicts.length>0,"old proposal must preserve the actual overlap negative example");
   console.log("Original transfer would overwrite exact shaft relief",JSON.stringify(conflicts));
   let work;
   try {work=forgeTransferCivils(dep,recipe,retained,protection);}
   catch(e){write(out,JSON.stringify({status:"HOLD_PROTECTED_TERRAIN",conflicts,error:String(e),transferRef,scope:"No change applied; existing pinned shaft and protected cut corners kept."},null,2)+"\n",{flag:"wx"});throw e;}
   transferWorks=work;
   const baked=privateTransferGround(work,protection)(retained);
   const {a,b,c,d}=work.bounds,changed=[];
   for(let x=a;x<=b;x++)for(let z=c;z<=d;z++){
      const previous=retained(x,z),after=baked(x,z);
      if(Math.abs(previous-after)<1e-7)continue;
      assert(!protectedVertices.has(x+","+z)&&!shaftRelief.has(x+","+z),"depot must not touch existing civil vertices");
      assert(!protection(x,z)&&after<previous&&previous-after<=1.75);
      changed.push({x,z,previous,after});
   }
   assert(changed.length>0&&changed.length<180,"only strictly fewer protected-depot samples may be added");
   transferGround={changed,conflicts,bounds:work.bounds,changes:work.changes,transferRef};
   return baked;
 });
 assert(transferGround);
 assert([...cuts,...site.halves].every(([x,z,k])=>localOpenTriangle(x,z,k)));
 assert(site.ground.every(([x,z,,y],i)=>Math.abs(y-height(x,z))<1e-8&&before[i]-y>0));
 const R=(await v.ssrLoadModule(es)).default;
 const sourceByHandle=new Map();
 const directCreate=R.World.prototype.createCollider;
 if(auditContacts){
   assert(exact5m8,"attribution requires the exact field baseline");
   R.World.prototype.createCollider=function(...args){
     const out=directCreate.apply(this,args);
     const frames=(new Error().stack??"").split("\n").slice(2).map(x=>x.trim()).filter(x=>x.includes("/src/")||x.includes("/studio/")).slice(0,7);
     sourceByHandle.set(out.handle,frames.map(f=>f.replaceAll(process.cwd()+"/","")));
     return out;
   };
 }
 await initPhysics();
 const scene=new T.Scene(),phys=new Physics();
 (await mod("sky")).atmosphere(scene);
 (await mod("nature")).meadow(scene);
 phys.fitNextMineShell(()=>({...patchMineRock(scene.getObjectByName("network/rock")),bound:recordMineRock}));
 excavation(scene,phys);galleries(scene,phys);
 const canvas=new Node(),game={p:new T.Vector3(0,32,0)};
 const stores=await mod("core/save"),scope=await mod("core/u01-v2-copy"),old=new Mem();
 new stores.SaveBook(old);
 for(const key of [stores.OLD,stores.ORIGINAL,stores.RESTORE,"windstars.u01-g-ridge-tide-shaft-copy-v2."+stores.SLOT,
   "windstars.u01-g-jade-mirror-copy-v2."+stores.SLOT])old.setItem(key,"retained/"+key);
 const saved=[...old.data],copy=scope.prepareV2Copy(old,url);
 assert.equal(scope.copyPrefix,"windstars.u01-g-m02-unified-copy-v2.");assert.deepEqual([...old.data],saved);
 const h=await openM02WorldRail({scene,phys,canvas,game,hero:{},save(){},
  uiAvailable:()=>false,dryRail:()=>true,toast(){}});
 assert(!h.busy()&&!h.mounted()&&!h.board()&&h.liveLayer()===null);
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
 const {installUndergroundChain}=await v.ssrLoadModule("/studio/forge/m02-underground-batch.ts");
 const {railFrame}=await mod("cartography/rail-volume"),{height:terrainY}=await mod("land"),
    {waters}=await mod("cartography/water/map"),{withinWorld}=await mod("cartography/active");
 const ow=JSON.parse(read("studio/examples/m02/bluedepth-west-trunk.candidate.json")),
    nw=JSON.parse(read("studio/examples/m02/bluedepth-northwest-arc.candidate.json"));
 const lanterns=[],lampCounts={baseColliders:0};
 phys.world.forEachCollider(()=>lampCounts.baseColliders++);
 if(!upperNativeWindow)assert.equal(lampCounts.baseColliders,9758,"presentation must preserve the prior exact world collider count");
 else {
   const check=mine.upperReceiverNative;
   assert(check?.mainOnly&&check?.pinLive&&check?.pinLossDenied&&check?.noBranchGrant&&check.endM-check.startM===5&&check.checks===214&&check.bearers===9);
 }
 scene.traverse(n=>{if(n.name.startsWith("mine-lanterns/"))lanterns.push(n);});
 assert(lanterns.length>0&&lanterns.every(g=>g.children.length===4&&g.children.every(m=>m.isInstancedMesh&&!m.isLight)));
 const lensCount=lanterns.flatMap(x=>x.children).filter(x=>x.name==="glass-lens").reduce((n,x)=>n+x.count,0);
 const mounts=scene.userData.m02LanternMounts;
 assert(mounts.length===2&&mounts.every(a=>a.total===a.wall+a.floor&&a.maxStemM<=2.65&&a.maxWallGapM<=.93));
 assert.equal(mounts.reduce((n,x)=>n+x.total,0),lensCount);
 assert(lensCount>60&&mounts.some(x=>x.floor>0)&&mounts.some(x=>x.wall>0));
 const oldScene=new Map();
 phys.world.forEachCollider(c=>oldScene.set(c.handle,{pos:{...c.translation()},rot:{...c.rotation()},enabled:c.isEnabled(),sensor:c.isSensor()}));
 assert(oldScene.size>100);
 const beforeOwner=canvas.dataset.m02Unified,stage=installUndergroundChain("m02.forge.recovered.closed-survey",[ow,nw],phys,scene);
 let retained=0;phys.world.forEachCollider(c=>{const base=oldScene.get(c.handle);if(base){assert.deepEqual({...c.translation()},base.pos);assert.deepEqual({...c.rotation()},base.rot);assert.equal(c.isEnabled(),base.enabled);assert.equal(c.isSensor(),base.sensor);retained++;}});
 assert.equal(retained,oldScene.size);assert.equal(canvas.dataset.m02Unified,beforeOwner);
 assert(stage.buffers.every(n=>{const c=phys.world.getCollider(n);return c.isValid()&&c.isEnabled()&&!c.isSensor();}));
 const rail=stage.line.routes.main,distance=rail.lengthM,counts={profile:0,newCollider:0,oldCollider:0,rail:0,support:0,water:0};
 const faults=[],bad=(kind,m,p,extra=null)=>{if(faults.length<18)faults.push({kind,m,xyz:p.toArray(),extra});};
 const box=new R.Cuboid(1.70,(2.775-.352)/2,1.145);
 const V=T.Vector3,down=new V(0,-1,0);
 let worstOverburden=Infinity;
 const sample=Math.ceil((distance-12)/.09);
 for(let i=0;!localDiagnostic&&i<=sample;i++){
  const m=6+(distance-12)*i/sample,f=railFrame(rail.at(m)),p=f.p.clone().addScaledVector(f.u,(2.775+.352)/2);
  const accept=c=>c.isEnabled()&&!c.isSensor()&&c.handle!==phys.capsule.handle;
  const overlap=phys.world.intersectionWithShape(p,f.q,box,undefined,undefined,undefined,undefined,accept);
  counts.profile++;
  if(overlap){
   const tag=oldScene.has(overlap.handle)?"oldCollider":"newCollider";counts[tag]++;bad(tag,m,p,overlap.translation());
  }
  const hit=(org,orient,limit,bag)=>phys.world.castRayAndGetNormal(new R.Ray(org,orient),limit,true,undefined,undefined,undefined,undefined,c=>bag.has(c.handle)&&c.isEnabled());
  for(const x of [-.53,.53]){
   const base=f.p.clone().addScaledVector(f.right,x),n=f.u.clone().negate(),q=base.clone().addScaledVector(f.u,.38);
   const steel=hit(q,n,.29,stage.steel);counts.rail++;
   if(!steel||f.u.dot(steel.normal)<.89)bad("rail",m,q);
   const bed=hit(base.clone().addScaledVector(f.u,.10),n,1.35,stage.roadbed), rock=hit(base.clone().addScaledVector(f.u,.10),n,2.15,stage.footing);
   counts.support++;
   if(!bed||!rock||rock.timeOfImpact<=bed.timeOfImpact)bad("support",m,base);
  }
  for(const x of [-2.9,0,2.9]){
   const a=f.p.clone().addScaledVector(f.right,x);
   if(!withinWorld(a.x,a.z))bad("off world",m,a);
   worstOverburden=Math.min(worstOverburden,terrainY(a.x,a.z)-a.y-4.05);
   for(const y of [-1.7,0,2,4.05]){
    const b=a.clone().addScaledVector(f.u,y);if(waters.sample(b,0))bad("water",m,b);counts.water++;
   }
  }
 }
 assert(Math.abs(distance-1040.450733282509)<1e-7);
 const survey={status:localDiagnostic?"NOT_RUN_STATIONARY_DIAGNOSTIC":faults.length?"HOLD":"PASS_SEALED_PHYSICAL_CO_INSTALLATION",scope:"The existing three-service physical host and sealed ten-region construction in one actual native world. No fourth enabled service, boarding, route transfer or Web admission.",registeredOwners:registry.owners,oldCollidersRetained:retained,newParts:stage.partCount,distance,regions:stage.regions.map(x=>x.id),endBuffers:stage.buffers.length,samples:{from:6,to:distance-6,count:sample+1},counts,faults,worstOverburden,routeGrants:0,android:"NOT RUN"};
 console.log(JSON.stringify(survey,null,2));
 const {mountIsolatedTransfer}=await mod("cartography/m02-transfer-native-fixture");
 phys.stream(new T.Vector3(...dep.deck.center));phys.world.updateSceneQueries();
 const rig=mountIsolatedTransfer(scene,phys.world,dep,recipe,transferWorks,undefined,true,true,cabinPoseProbe||dockSealProbe,dockSealProbe,closedReceiverProbe);
 assert.equal(rig.soil,null,"cannot duplicate world terrain");
 if(closedReceiverProbe||process.env.WS_M02_YARD_SHAFT_RECEIVER_SURVEY==="1"){
   // Keep both real owner installations unchanged; ownership is distinguished
   // by collider identity, not by which overlapping face Rapier returns first.
   phys.world.updateSceneQueries();
   const {railHeadTopM}=await mod("cartography/rail-volume");
   const receiver=dep.contract.berths.mine.find(b=>b.zone==="shaft");
   assert(receiver&&receiver.runId===recipe.source.mineLead&&receiver.sM<dep.donorToeM);
   const ownerRead=(s,lat,filter)=>{
     const f=railFrame(dep.old.at(s)),a=f.p.clone().addScaledVector(f.right,lat).addScaledVector(f.u,.42);
     const r=phys.world.castRayAndGetNormal(new R.Ray(a,f.u.clone().negate()),.51,true,undefined,undefined,undefined,undefined,
       c=>filter(c)&&c.handle!==phys.capsule.handle&&c.isEnabled()&&!c.isSensor());
     if((!r||Math.abs(.42-r.timeOfImpact-railHeadTopM)>.008||f.u.dot(r.normal)<.92)&&upperNativeWindow&&Math.abs(lat)>.5){
       // Real tread, bounded to the unmodified wheel contact budget. A
       // missing center ray on a carrier box seam is not inferred contact.
       const touch=phys.world.castShape(a,f.q,f.u.clone().negate(),new R.Cuboid(.021,.004,.022),0,.27,true,
         undefined,undefined,undefined,undefined,c=>filter(c)&&c.handle!==phys.capsule.handle&&c.isEnabled()&&!c.isSensor());
       if(!touch)return null;
       const heightM=.42-.004-touch.time_of_impact;
       const normal=Math.abs(f.u.dot(touch.normal1));
       return {heightM,normal,proved:Math.abs(heightM-railHeadTopM)<=.008&&normal>=.92,
          collider:touch.collider.handle,shape:touch.collider.shapeType(),footprint:true};
     }
     if(!r)return null;
     const heightM=.42-r.timeOfImpact,normal=f.u.dot(r.normal);
     return {heightM,normal,proved:Math.abs(heightM-railHeadTopM)<=.008&&normal>=.92,
             collider:r.collider.handle,shape:r.collider.shapeType()};
   };
   const oldHead=c=>oldScene.has(c.handle),newHead=c=>rig.physical.get(c.handle)?.group==="steel";
   const samples=[];
   const record=(s,interval)=>{
     const f=dep.old.at(s),wheels=[-.53,.53].map(x=>{
       const old=ownerRead(s,x,oldHead),yard=ownerRead(s,x,newHead),center=ownerRead(s,0,oldHead);
       return {x,old,yard,center};
     });
     samples.push({s,interval,xyz:f.position,wheels});
   };
   // Fixed receiver approach ends before the mechanism. Examine the common
   // toe separately: pointing to the same metre does not make a route valid.
   for(let i=0;i<52;i++)record(receiver.sM-1.50+i*.10,"upper-shaft-receiver-approach");
   for(let i=0;i<15;i++)record(dep.donorToeM+.13+i*.30,"turnout-main-window");
   const counts=Object.fromEntries([...new Set(samples.map(a=>a.interval))].map(k=>{
     const rows=samples.filter(a=>a.interval===k);
     const on=(name,r)=>r.wheels.every(x=>x[name]?.proved);
     return [k,{frames:rows.length,oldTwoHeads:rows.filter(r=>on("old",r)).length,
       yardTwoHeads:rows.filter(r=>on("yard",r)).length,centerOldControl:rows.filter(r=>r.wheels[0].center?.proved).length,
       twoSteelOwners:rows.filter(r=>on("old",r)&&on("yard",r)&&r.wheels.every(w=>w.old.collider!==w.yard.collider)).length,
       maxVerticalMismatchM:Math.max(0,...rows.flatMap(r=>r.wheels.filter(w=>w.old?.proved&&w.yard?.proved).map(w=>Math.abs(w.old.heightM-w.yard.heightM))))}];
   }));
   const approach=counts["upper-shaft-receiver-approach"],throat=rig.feedback("donor");
   const common=dep.lanes.common.lane.at(dep.lengths.common/2+.097);
   const commonYardControl=[-1,1].every(hand=>!!rig.head(common,hand));
   assert(approach.oldTwoHeads>=44&&approach.centerOldControl===0&&commonYardControl,
     JSON.stringify({counts,throat}));
   let bufferApproachTOI=null;
   if(closedReceiverProbe){
     assert(!throat.valid&&!throat.runningHeadProved&&!rig.points.donor&&!rig.request("donor","through")&&!rig.request("donor","store"));
     assert(Object.values(counts).every(r=>r.oldTwoHeads===r.frames&&r.yardTwoHeads===0&&r.twoSteelOwners===0&&r.centerOldControl===0),JSON.stringify({counts,negative:samples.filter(row=>row.wheels.some(w=>!w.old?.proved))}));
     assert(["west","east"].every(k=>{const q=rig.feedback(k);return q.valid&&q.runningHeadProved&&q.pin===q.blade&&q.pin!==null;}));
     const buffer=rig.receiverBuffer;
     assert(buffer?.isValid()&&buffer.isEnabled()&&!buffer.isSensor()&&buffer.parent()===null);
     const start=railFrame(dep.lanes.lead.lane.at(7.38));
     const hit=phys.world.castShape(start.p.clone().addScaledVector(start.u,1.20),start.q,start.f.clone().negate(),
       new R.Cuboid(1.20,.91,.67),.01,1.2,true,undefined,undefined,undefined,undefined,c=>c.handle===buffer.handle);
     assert(hit&&hit.time_of_impact>0&&hit.time_of_impact<1.2,"closed lead must physically stop a minecart");
     bufferApproachTOI=hit.time_of_impact;
   }else{
     assert(throat.valid&&!throat.moving&&throat.pin==="through"&&throat.blade==="through");
     assert.equal(rig.feedback("donor").pin,"through");
   }
   assert(!h.mounted()&&!h.busy()&&canvas.dataset.m02Unified===beforeOwner&&mine.noPublicRouting);
   assert(stage.buffers.every(n=>phys.world.getCollider(n)?.isEnabled()));
   assert.deepEqual([...old.data].slice(0,saved.length),saved);
   let boundary=null;
   if(yardBoundary){
     const {MINE_CART_PROFILE:p}=await mod("cartography/m02-vehicle-profile"),lane=dep.lanes.lead.lane;
     const buffer=rig.receiverBuffer;
     assert(buffer?.isEnabled()&&!buffer.isSensor());
     assert.equal(p.motion.lengthM,2.40);
     assert.equal(p.gaugeM,1.06);
     const bogies=p.cells[0].bogies.map(b=>b.centerM);
     const rows=[];
     for(let i=0;i<=220;i++){
       const s=i*.05,f=railFrame(lane.at(s)), up=f.p.clone().addScaledVector(f.u,railHeadTopM+p.topSweepAboveRailM/2);
       const stock=new R.Cuboid(p.halfLongM,p.topSweepAboveRailM/2,p.halfSweepM);
       const contacts=[];
       phys.world.intersectionsWithShape(up,f.q,stock,c=>{
         if(c.isEnabled()&&!c.isSensor()&&c.handle!==phys.capsule.handle)contacts.push({
           owner:oldScene.has(c.handle)?"original":rig.physical.has(c.handle)?"yard":"other",
           group:rig.physical.get(c.handle)?.group??null, cap:c.handle===buffer.handle
         });
         return true;
       });
       const axles=bogies.map(ds=>{
         if(s+ds<0||s+ds>lane.lengthM)return null;
         const f0=lane.at(s+ds),g=railFrame(f0);
         const oldPair=[-.53,.53].every(lat=>{
           const x=g.p.clone().addScaledVector(g.right,lat).addScaledVector(g.u,.42);
           const hit=phys.world.castShape(x,g.q,g.u.clone().negate(),new R.Cuboid(.021,.004,.022),0,.27,true,
             undefined,undefined,undefined,undefined,c=>oldScene.has(c.handle)&&c.isEnabled()&&!c.isSensor()&&c.handle!==phys.capsule.handle);
           return hit&&Math.abs(.42-.004-hit.timeOfImpact-railHeadTopM)<=.008&&Math.abs(g.u.dot(hit.normal1))>=.92;
         });
         const yardPair=[-1,1].every(side=>!!rig.head(f0,side));
         return {oldPair,yardPair};
       });
       rows.push({s,xyz:lane.at(s).position,axles,contacts});
     }
     const both=(row,k)=>row.axles.every(a=>a?.[k]===true);
     const bothOld=rows.filter(row=>both(row,"oldPair")),bothYard=rows.filter(row=>both(row,"yardPair"));
     const bothAny=rows.filter(row=>row.axles.every(a=>a?.oldPair||a?.yardPair));
     const caps=rows.filter(row=>row.contacts.some(c=>c.cap));
     assert(bothYard.length>0&&caps.length>0&&bothAny.length<rows.length);
     assert(bothAny.every(row=>!row.axles.some(a=>a?.oldPair&&a?.yardPair)),"unexpected simultaneous old and yard tread support");
     const extent=a=>a.length?[a[0].s,a.at(-1).s]:null;
     boundary={scope:"Read-only pose/sweep intersections, no vehicle moved, no authority, no claim that proposed centerline is steel",
       profile:{gaugeM:p.gaugeM,wheelRadiusM:p.motion.wheelRadiusM,bogieOffsetsM:bogies,halfLongM:p.halfLongM,halfSweepM:p.halfSweepM,topSweepAboveRailM:p.topSweepAboveRailM},
       intervalM:[0,11],samples:rows.length,fullFourWheelSupport:{original:{count:bothOld.length,extent:extent(bothOld)},yard:{count:bothYard.length,extent:extent(bothYard)},anyOwner:{count:bothAny.length,extent:extent(bothAny)}},
       capIntersections:{count:caps.length,extent:extent(caps)},rows};
   }
   let contactAudit=null;
   if(auditContacts){
     // Native collider factory callsite capture is diagnostic-only. Restore
     // identical factory before queries; do not change shape/mass/transforms.
     R.World.prototype.createCollider=directCreate;
     const {MINE_CART_PROFILE:p}=await mod("cartography/m02-vehicle-profile"),lane=dep.lanes.lead.lane;
     const {railHeadTopM,railSteels}=await mod("cartography/rail-volume");
     const rigContacts=new Map(), terrainByHandle=new Map();
     for(const [key,list] of phys.chunks)for(const [i,c] of list.entries())terrainByHandle.set(c.handle,{key,index:i});
     const propsByCollider=new Map();
     for(const o of phys.props)for(let i=0;i<o.body.numColliders();i++)propsByCollider.set(o.body.collider(i).handle,{name:o.mesh.name||null,kind:o.kind});
     const arr=v=>[v.x,v.y,v.z],V=T.Vector3;
     function extrema(c){
       const translation=new V(...arr(c.translation())),q=new T.Quaternion(...[...arr(c.rotation()),c.rotation().w]);
       const out=new T.Box3(),add=v=>out.expandByPoint(v.applyQuaternion(q).add(translation));
       const sh=c.shape,k=c.shapeType();
       if(k===R.ShapeType.Cuboid||k===R.ShapeType.RoundCuboid){
         const h=sh.halfExtents;
         for(const x of [-h.x,h.x])for(const y of [-h.y,h.y])for(const z of [-h.z,h.z])add(new V(x,y,z));
         if(k===R.ShapeType.RoundCuboid)out.expandByScalar(sh.borderRadius);
         return {method:"transformed-eight-box-corners",aabb:[out.min.toArray(),out.max.toArray()]};
       }
       if(k===R.ShapeType.TriMesh||k===R.ShapeType.ConvexPolyhedron||k===R.ShapeType.Polyline||k===R.ShapeType.RoundConvexPolyhedron){
         for(let i=0;i<sh.vertices.length;i+=3)add(new V(sh.vertices[i],sh.vertices[i+1],sh.vertices[i+2]));
         if(k===R.ShapeType.RoundConvexPolyhedron)out.expandByScalar(sh.borderRadius);
         return {method:"transformed-all-local-vertices",aabb:[out.min.toArray(),out.max.toArray()]};
       }
       if(k===R.ShapeType.HeightField){
         for(let c0=0;c0<sh.ncols+1;c0++)for(let r=0;r<sh.nrows+1;r++){
           const y=sh.heights[c0*(sh.nrows+1)+r]*sh.scale.y;
           add(new V((c0/sh.ncols-.5)*sh.scale.x,y,(r/sh.nrows-.5)*sh.scale.z));
         }
         return {method:"transformed-heightfield-grid",aabb:[out.min.toArray(),out.max.toArray()]};
       }
       if(k===R.ShapeType.Ball||k===R.ShapeType.Capsule||k===R.ShapeType.Cylinder||k===R.ShapeType.RoundCylinder){
         const h=sh.halfHeight??0, rad=sh.radius,axis=new V(0,1,0).applyQuaternion(q);
         const extent=arr(axis).map(a=>h*Math.abs(a)+(k===R.ShapeType.Ball||k===R.ShapeType.Capsule?rad:rad*Math.sqrt(Math.max(0,1-a*a)))+(sh.borderRadius??0));
         return {method:"analytic-rotated-shape-extents",aabb:[arr(translation).map((x,i)=>x-extent[i]),arr(translation).map((x,i)=>x+extent[i])]};
       }
       return {method:"unsupported-shape",aabb:null};
     }
     function attribute(c){
       const fixture=rig.physical.get(c.handle), chunk=terrainByHandle.get(c.handle), prop=propsByCollider.get(c.handle);
       const src=sourceByHandle.get(c.handle)??[], parent=c.parent(), type=R.ShapeType[c.shapeType()];
       const loc=arr(c.translation()), rot=[...arr(c.rotation()),c.rotation().w], bounds=extrema(c);
       let owner=oldScene.has(c.handle)?"original-world":"later-world",kind="unattributed",name=null,proof=null;
       if(fixture){
         owner="yard-fixture";name=fixture.id;kind=fixture.group;
         proof="exact rig.physical map for this native collider handle";
         if(kind==="steel"&&type==="Cuboid"){
           const h=c.halfExtents(),model=railSteels.find(x=>Math.abs(2*h.y-x.height)<1e-6&&Math.abs(2*h.z-x.width)<1e-6);
           kind=model===railSteels.at(-1)?"yard-running-head":model?"yard-steel-profile":"yard-other-steel";
         }
       }else if(chunk){
         name="Physics.stream:"+chunk.key+":"+(chunk.index===0?"terrain":"blocker-"+chunk.index);
         kind=chunk.index===0?"world-streamed-terrain":"world-chunk-blocker";
         proof="exact current Physics.chunks key/array identity";
       }else if(prop){
         name=prop.name;kind="world-physics-prop";proof="exact Physics.props rigid-body collider list";
       }else if(src.some(x=>x.includes("mountMeasuredRunningHeads"))){
         kind="original-measured-running-head";
         proof="collider factory call chain reaches mountMeasuredRunningHeads; exact individual authored ID not exported";
       }else if(src.some(x=>x.includes("m02-s43-carrier"))&&type==="Cuboid"){
         const h=c.halfExtents(),model=railSteels.find(x=>Math.abs(2*h.y-x.height)<1e-6&&Math.abs(2*h.z-x.width)<1e-6);
         kind=model===railSteels.at(-1)?"original-turnout-running-head":model?"original-turnout-steel-profile":"original-turnout-other-piece";
         proof="exact carrier factory callsite plus measured shape dimensions";
       }
       const body=parent?{kind:parent.isFixed()?"fixed":parent.isKinematic()?"kinematic":parent.isDynamic()?"dynamic":"unknown",userData:typeof parent.userData==="string"?parent.userData:null}:null;
       const fingerprint=hash(JSON.stringify({owner,kind,name,src,bounds,loc,rot}));
       return {fingerprint,owner,kind,name,proof,src,type,translation:loc,rotation:rot,...bounds,parent:body,
         knownIndependentVehicle:fixture?.group==="vehicle"?fixture.id:null};
     }
     const stock=new R.Cuboid(p.halfLongM,p.topSweepAboveRailM/2,p.halfSweepM),rows=[];
     // Match the closed stock body boxes instantiated in
     // mountIsolatedTransfer.initial(), separately from the occupancy box.
     const aBody=p.cells[0],bodyHeight=aBody.topAboveRailM-aBody.bottomAboveRailM,
       body=new R.Cuboid(aBody.lengthM/2,bodyHeight/2,aBody.widthM/2);
     assert(aBody.lengthM/2<=p.halfLongM&&aBody.widthM/2<=p.halfSweepM&&aBody.bottomAboveRailM>=0&&aBody.topAboveRailM<=p.topSweepAboveRailM);
     for(let i=0;i<=116;i++){
       const s=i*.05, f=railFrame(lane.at(s)), stockCenter=f.p.clone().addScaledVector(f.u,railHeadTopM+p.topSweepAboveRailM/2),keys=[], closedBodyKeys=[];
       const closedBodyCenter=f.p.clone().addScaledVector(f.u,railHeadTopM+(aBody.bottomAboveRailM+aBody.topAboveRailM)/2);
       assert(Math.abs(f.bankRad)<1e-12,"closed body model here assumes the exact unbanked yard frames");
       phys.world.intersectionsWithShape(stockCenter,f.q,stock,c=>{
         if(c.handle===phys.capsule.handle||!c.isEnabled()||c.isSensor())return true;
         if(!rigContacts.has(c.handle))rigContacts.set(c.handle,attribute(c));
         const d=rigContacts.get(c.handle);
         const overlap=stock.contactShape(stockCenter,f.q,c.shape,c.translation(),c.rotation(),.003);
         const bodyNear=body.contactShape(closedBodyCenter,f.q,c.shape,c.translation(),c.rotation(),.75);
         keys.push({fingerprint:d.fingerprint,shapeSignedM:overlap?.distance??null,closedBodySignedM:bodyNear?.distance??null});
         return true;
       });
       phys.world.intersectionsWithShape(closedBodyCenter,f.q,body,c=>{
         if(c.handle===phys.capsule.handle||!c.isEnabled()||c.isSensor())return true;
         assert(rigContacts.has(c.handle),"closed authored body is within occupied box");
         closedBodyKeys.push(rigContacts.get(c.handle).fingerprint);return true;
       });
       rows.push({s,centerLine:f.p.toArray(),stockCenter:stockCenter.toArray(),keys,closedBodyCenter:closedBodyCenter.toArray(),closedBodyKeys});
     }
     const stockStats={halfLongM:p.halfLongM,bodyLengthM:p.cells[0].lengthM,halfSweepM:p.halfSweepM,heightAboveRailM:p.topSweepAboveRailM,
       perEndModelVsOccupiedEnvelopeM:p.halfLongM-p.cells[0].lengthM/2,railHeadTopM,stationToleranceM:p.motion.stationToleranceM};
     contactAudit={status:"READ_ONLY_CONTACT_ATTRIBUTION_NOT_RUNNING_AUTHORITY",source:"Physics.chunks, Physics.props, exact fixture handles, or captured collider factory callsite; unknown names not guessed",
       stockStats,authoredClosedBody:{widthM:aBody.widthM,lengthM:aBody.lengthM,bottomAboveRailM:aBody.bottomAboveRailM,topAboveRailM:aBody.topAboveRailM},exactAssemblyReadOnly:true,rows,colliders:[...rigContacts.values()]};
   }
   let exactGap=null;
   if(exact5m8){
     assert(yardBoundary&&upperNativeWindow&&closedReceiverProbe&&boundary,"exact gap requires established capped branch survey");
     const {MINE_CART_PROFILE:p}=await mod("cartography/m02-vehicle-profile"),lane=dep.lanes.lead.lane;
     const cap=rig.receiverBuffer;
     const span=5.8, step=.01;
     const V=T.Vector3, noSensors=c=>c.handle!==phys.capsule.handle&&c.isEnabled()&&!c.isSensor();
     const frame=s=>railFrame(lane.at(s)), points=[];
     const radii=[], grades=[];
     for(let i=0;i<=580;i++){
       const s=i*step,f=frame(s), xyz=f.p.toArray(), slope=f.f.y/Math.hypot(f.f.x,f.f.z);
       let radius=null,minRadius3D=null;
       if(i>0&&i<580){
         const a=frame(s-step),b=frame(s+step),
            u=new V(a.f.x,0,a.f.z).normalize(),v0=new V(b.f.x,0,b.f.z).normalize(),
            d=Math.atan2(u.clone().cross(v0).length(),u.dot(v0)),
            d3=Math.atan2(a.f.clone().cross(b.f).length(),a.f.dot(b.f));
         if(d>1e-10)radius=Math.hypot(b.p.x-a.p.x,b.p.z-a.p.z)/d;
         if(d3>1e-10)minRadius3D=b.p.distanceTo(a.p)/d3;
       }
       if(radius!==null)radii.push({s,radius,minRadius3D});
       grades.push({s,slope});
       points.push({s,xyz,tangent:f.f.toArray(),cartUp:f.u.toArray(),slope,radius,minRadius3D});
     }
     const top=p.topSweepAboveRailM,bogie=p.cells[0].bogies.map(x=>x.centerM);
     const car=new R.Cuboid(p.halfLongM,top/2,p.halfSweepM);
     const castWheel=(f,side,filter)=>{
       const o=f.p.clone().addScaledVector(f.right,side*.53).addScaledVector(f.u,.42);
       const h=phys.world.castShape(o,f.q,f.u.clone().negate(),new R.Cuboid(.021,.004,.022),0,.27,true,
            undefined,undefined,undefined,undefined,c=>noSensors(c)&&filter(c));
       if(!h)return null;
       const errorM=Math.abs(.42-.004-h.time_of_impact-railHeadTopM),normal=Math.abs(f.u.dot(h.normal1));
       assert(Number.isFinite(errorM)&&Number.isFinite(normal),"invalid isolated tread measurement");
       return {errorM,normal,proved:errorM<=.008&&normal>=.92};
     };
     const matrix=[];
     const shaftSceneNames=[];
     scene.traverse(n=>{if(n.name.startsWith("m02.shaft")&&n.name.match(/lift|port|deck|gate|shaft-high-before/))shaftSceneNames.push(n.name);});
     // Existing non-operational field step fixture in branch 4191d95 is not
     // mounted by this exact test. Report collision only for geometry baked
     // into this admitted world, never infer step clearance or lift travel.
     const nearStep=[];
     for(const b of transferWorks.solids)
       if(/step|tread|stair/i.test(b.id))nearStep.push(b.id);
     const partHit=(c,center,q)=>car.contactShape(center,q,c.shape,c.translation(),c.rotation(),1.0)?.distance??null;
     const staticNames=c=>rig.physical.get(c.handle)?.group??(oldScene.has(c.handle)?"original-fixed-or-stock":"other");
     const housing=rig.physical;
     for(let i=0;i<=116;i++){
       const s=i*.05,f=frame(s),center=f.p.clone().addScaledVector(f.u,railHeadTopM+top/2);
       const treads=bogie.flatMap((d,iAxle)=>[-1,1].map(side=>{
         const ss=s+d,off=ss<0;
         const sample=off?railFrame(dep.old.at(dep.donorToeM+ss)):frame(ss);
         return {iAxle,side,ss,useOriginalBeforeToe:off,
           old:castWheel(sample,side,c=>oldScene.has(c.handle)),yard:off?null:castWheel(sample,side,c=>housing.get(c.handle)?.group==="steel")};
       }));
       const overlaps=[];
       phys.world.intersectionsWithShape(center,f.q,car,c=>{
         if(noSensors(c))overlaps.push({group:staticNames(c),crossbar:c.handle===cap.handle,
            label:housing.get(c.handle)?.id??null});
         return true;
       });
       matrix.push({s,xyz:f.p.toArray(),treads,capSignedM:partHit(cap,center,f.q),overlaps});
     }
     const both=(row,k)=>row.treads.every(x=>!x.useOriginalBeforeToe&&x[k]?.proved===true);
     const fourYard=matrix.filter(row=>both(row,"yard")).map(row=>row.s);
     const fourOriginal=matrix.filter(row=>both(row,"old")).map(row=>row.s);
     const previousRows=boundary.rows.filter(row=>row.s<=span+1e-8);
     assert.equal(previousRows.length,matrix.length);
     // Do not equate the earlier yard head-ray/seam-assisted proof with an
     // individual flat 42 mm tread shape and the stricter 8 mm/normal gate.
     const prior4Yard=previousRows.filter(row=>row.axles.every(a=>a?.yardPair)).map(row=>row.s);
     assert.equal(prior4Yard.length,1);assert(Math.abs(prior4Yard[0]-5.8)<1e-8);
     assert(fourYard.every(s=>s>=5.8-1e-8));assert.equal(fourOriginal.length,0);
     assert(matrix.at(-1).overlaps.some(h=>h.crossbar));
     const shaftData=JSON.parse(civil), spec0=JSON.parse(read("studio/examples/m02/ridge-tide-link.candidate.json"));
     const shaft=Object.values(spec0).find(o=>o&&o.deckLengthM===5.55);
     assert(shaft&&shaft.deckWidthM===2.5);
     // Align the earlier native foot fixture using its exact pinned raw
     // receipt (same private map). Only a virtual Rapier comparator is
     // constructed here; it never becomes a live world collider.
     const stepPath=process.argv[5];
     assert(stepPath,"exact tower/yard geometry requires the admitted independent step receipt");
     const stepRaw=read(stepPath);
     assert.equal(hash(stepRaw),"d90e211aabbdbb399c02fff6f7c6e9f0916b00d0bfe4d83cf0697349eac32ac3");
     const prior=JSON.parse(stepRaw),step0=prior.lastGapTread;
     assert(prior.shaftCapRetained&&prior.originalVehiclesAndLegacyKeysUnchanged&&step0.noRailConflict&&step0.sweptRailSamples===905);
     const up=new V(0,1,0),treads=prior.exitTreads;
     assert(treads.length===7);
     const axis=new V(...treads[6].top).sub(new V(...treads[5].top)).setY(0).normalize(),side=new V(-axis.z,0,axis.x);
     const stepTop=new V(...step0.centre),stepH=stepTop.y-step0.bottomY,stepCenter=stepTop.clone().setY((stepTop.y+step0.bottomY)/2);
     const stepQ=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(axis,up,side));
     const stepShape=new R.Cuboid(.20,stepH/2,.525);
     const comparisons=points.map(r=>{
       const f0=frame(r.s),carCenter=f0.p.clone().addScaledVector(f0.u,railHeadTopM+top/2);
       const hit=car.contactShape(carCenter,f0.q,stepShape,stepCenter,stepQ,100);
       assert(hit&&Number.isFinite(hit.distance)&&hit.distance>0&&!car.intersectsShape(carCenter,f0.q,stepShape,stepCenter,stepQ));
       return {s:r.s,distance:hit.distance};
     });
     const tightStep=comparisons.reduce((a,b)=>b.distance<a.distance?b:a);
     const minimumStepContinuousLowerBoundM=tightStep.distance-.01;
     const {liftLimits}=await mod("cartography/rail-lift");
     const comparePorts=[0,5.8].map(s=>{
       const f0=frame(s),high=spec0.g.high;
       return {s,distanceM:f0.p.distanceTo(new V(...high.position)),dyM:f0.p.y-high.position[1],
         dot:new V(...high.tangent).dot(f0.f), verticalTangent:f0.f.y, gaugeDifferenceM:Math.abs(p.gaugeM-high.gaugeM)};
     });
     const originalToe=railFrame(dep.old.at(dep.donorToeM));
     assert(originalToe.p.distanceTo(frame(0).p)<1e-7);
     exactGap={status:"HOLD_CAP_SUPPORT_AND_NO_SHARED_CUSTODY",stationM:[0,span],points,
        bearings:"Only independent published baseline foot casts; this trial adds no ground/rail/support.",
        minHorizontalRadius:radii.reduce((a,b)=>b.radius<a.radius?b:a),maxAbsGrade:grades.reduce((a,b)=>Math.abs(b.slope)>Math.abs(a.slope)?b:a),
        gradeMin:grades.reduce((a,b)=>a.slope<b.slope?a:b),gradeMax:grades.reduce((a,b)=>a.slope>b.slope?a:b),
        matrix,fourYard,fourOriginal,prior4Yard,shaft:{center:mine.center,rise:mine.rise,lowPort:mine.lowPort,deck:mine.deck,highPort:mine.highPort,measuredStroke:mine.stroke,shaftDataKeys:Object.keys(shaftData),deckLengthM:shaft.deckLengthM,deckWidthM:shaft.deckWidthM,originalHostId:mine.id,shaftSceneNames},
        nearStep, virtualStep:{samples:comparisons.length, closest:tightStep, lowerBoundEstimate:minimumStepContinuousLowerBoundM, center:stepCenter.toArray(), widthM:1.05,lengthM:.40,heightM:stepH, historicalFixtureMountedInSameRun:false}, comparePorts, liftLimits, step4191d95Mounted:false, loadedBrakeProof:"NOT RUN; cap cast is static, no yard rider, no motion or custody",routeGrant:false};
   }
   write(out,JSON.stringify({
     status:upperNativeWindow?"PASS_NATIVE_MAIN_ONLY_SHARED_UPPER_TURNOUT_WINDOW":closedReceiverProbe?"PASS_NATIVE_CLOSED_RECEIVER_SINGLE_RUNNING_HEAD_OWNER":"SURVEY_VERIFIED_YARD_SHAFT_RECEIVER_WITHOUT_HANDOFF",
     scope:"Read-only receiver approach and donor turnout in the actual closed joint native world. Separate original and yard collider readbacks, with positive platform and original approach controls. No route or actual shaft custody added.",
     base:JSON.parse(read(web+".receipt.json")).result,vehicleIds:[mine.id,dep.contract.vehicles.mine],receiver,donorToeM:dep.donorToeM,
     counts,throat,commonYardControl,bufferApproachTOI,...(upperNativeWindow?{upperReceiverNative:mine.upperReceiverNative}:{}),originalOwners:registry.owners,closedOriginalCap:mine.externalCap,samples,...(boundary?{boundary}:{}),...(exactGap?{exactGap}:{}),...(contactAudit?{contactAudit}:{}),routeGrant:false,
     waivedColliders:0,newOperationalRailM:0,riding:"NOT RUN",webTouch:"NOT RUN",android:"NOT RUN"
   },null,2)+"\n",{flag:"wx"});
 }else{
 const first=role=>dep.contract.berths[role].find(x=>x.zone==="platform"&&localDiagnostic&&role==="mine")??dep.contract.berths[role][0];
 const parked=[];
 for(const role of ["passenger","mine"]){
   const park=first(role),run=Object.values(dep.lanes).find(q=>q.run.id===park.runId);
   assert(run);
   rig.initial(role,run.lane.at(park.sM),park.facing);
   phys.world.updateSceneQueries();
   parked.push({role,id:dep.contract.vehicles[role],berth:park.id,position:run.lane.at(park.sM).position});
 }
 const footprint=new Set(parked.map(x=>x.id));assert.equal(footprint.size,2);
 const legacyVehicleMarkers=JSON.parse(canvas.dataset.m02Unified).owners;assert.deepEqual(legacyVehicleMarkers,registry.owners);
 const Rm=(await v.ssrLoadModule(es)).default;
 const parkObstructions=[];
 const crossObstructions=[];
 const mineBodies=new Set(rig.travel.mine.c.map(c=>c.handle));
 for(const c of rig.travel.passenger.c){
   const q=phys.world.intersectionWithShape(c.translation(),c.rotation(),c.shape,undefined,undefined,undefined,undefined,k=>mineBodies.has(k.handle)&&k.isEnabled());
   if(q)crossObstructions.push({passengerPart:c.translation(),minePart:q.translation()});
 }
 for(const role of ["passenger","mine"]){
   for(const c of rig.travel[role].c){
    assert(c.isEnabled()&&!c.isSensor());
    const p=c.translation(),q=c.rotation();
    const intersections=[];
    phys.world.intersectionsWithShape(p,q,c.shape,hit=>{intersections.push({pos:hit.translation(),shape:hit.shapeType()});return intersections.length<8;},
      undefined,undefined,undefined,undefined,hit=>hit.handle!==phys.capsule.handle&&!rig.physical.has(hit.handle)&&hit.isEnabled()&&!hit.isSensor());
    if(intersections.length)parkObstructions.push({role,origin:p,intersections});
   }
 }
 const transferMount={status:(parkObstructions.length||crossObstructions.length)?"HOLD_PARKED_ENVELOPE":"PASS_STATIONARY_NATIVE_ONLY",parked,railAndStructureFixtures:rig.physical.size,parkObstructions,crossObstructions,registeredLegacyOwners:legacyVehicleMarkers,routeGrant:false,operatorInput:false,boarding:false};
 console.log(JSON.stringify(transferMount));
 const driveReceipt={status:"HOLD",scope:"Real native same-cart mine dispatch in the unified guarded field; scripted station request, no user/player attached, no seat assignment, no shaft grant, no browser or Android.",base:JSON.parse(read(web+".receipt.json")).result,events:[],faults:[]};
 const saveDrive=()=>write(out,JSON.stringify(driveReceipt,null,2)+"\n",{mode:0o600});
 saveDrive();
 nativeTest: try{
 const {makeNativeTransferTravel}=await mod("cartography/m02-transfer-travel");
 const {bindNativeTransferDesk}=await mod("cartography/m02-transfer-desk");
 const {checkpointTransferParking,readTransferParking}=await mod("cartography/m02-transfer-parking");
 assert.equal(transferMount.status,"PASS_STATIONARY_NATIVE_ONLY");
 const dt=1/60,cars={};
 for(const role of ["passenger","mine"]){
  const initial=first(role);
  cars[role]=makeNativeTransferTravel(dep,phys.world,rig,role,initial);
 }
 const fixedPassenger=cars.passenger.point().position;
 const handles=rig.travel.mine.c.map(q=>q.handle),mineId=dep.contract.vehicles.mine;
 const floorRead=()=>{
   const pt=new T.Vector3(...dep.deck.center);pt.y=dep.deck.deckY+.18;
   return !!phys.world.castRayAndGetNormal(new Rm.Ray(pt,{x:0,y:-1,z:0}),.22,true,undefined,undefined,undefined,undefined,c=>rig.physical.get(c.handle)?.group==="deck"&&c.isEnabled());
 };
 const absent={valid:false,landedUpper:false,aligned:false,pin:false,deckFree:false,authorisedVehicle:null};
 const desk=bindNativeTransferDesk(dep,rig,phys.world,cars,{observePlayer:()=>({on:null,safePlatform:floorRead()}),observeShaft:()=>absent});
 const keep=(name,detail={})=>{driveReceipt.events.push({name,tick:rig.tick,...detail});saveDrive();};
 function next(){
   rig.fixed(dt);
   const cmd=desk.step(rig.tick);
   assert.deepEqual(cars.passenger.point().position,fixedPassenger);
   assert.equal(cars.passenger.cart.view().v,0);
   return cmd;
 }
 const sameCart=()=>assert.deepEqual(rig.travel.mine.c.map(c=>c.handle),handles);
 let authorized=false;
 function leg(direction,terminal){
   assert(desk.startMineYard(direction));
   let started=false,totalSec=0;
   const before=cars.mine.evidence.totalM,trace=[cars.mine.point().position];
   for(let t=0;t<2300;t++){
     const cmd=next();
     authorized=cmd.kind==="run"&&cmd.vehicle===mineId&&cmd.expiresAtTick===rig.tick;
     if(cmd.kind==="request-point"){
       assert(!cars.mine.target()&&cmd.throat==="east");assert(rig.request(cmd.throat,cmd.side));
     }
     if(cmd.kind==="brake-both")throw Error("held "+JSON.stringify({cmd,view:cars.mine.cart.view(),motion:cars.mine.evidence}));
     if(authorized&&!cars.mine.target()){
       assert(!started);started=true;cars.mine.begin(cmd.to,()=>authorized);
     }
     if(cars.mine.target())cars.mine.step(dt);
     if(t%30===0)trace.push(cars.mine.point().position);
     if(t%180===0){driveReceipt.live={direction,t,s:cars.mine.cart.view().s,v:cars.mine.cart.view().v};saveDrive();}
     totalSec+=dt;
     if(cmd.kind===terminal){
       assert(started&&cars.mine.cart.view().v===0);sameCart();
       keep(direction,{terminal,zone:cars.mine.current().zone,position:cars.mine.point().position,metres:cars.mine.evidence.totalM-before,trace:[...trace,cars.mine.point().position],totalSec,feedback:rig.feedback("east")});
       return cmd;
     }
   }
   throw Error("motion budget exhausted "+JSON.stringify(cars.mine.evidence));
 }
 function cancelAndReset(){desk.cancel();const cmd=next();assert.equal(cmd.kind,"brake-both");assert.equal(cmd.manualEligible,null);rig.fixed(dt);assert(desk.reset(rig.tick));}
 phys.world.updateSceneQueries();assert(floorRead());
 if(!localDiagnostic){
 const request=leg("mine-to-platform","rider-confirmation");
 assert.equal(desk.confirm(request.token),false,"cannot acknowledge absent player or unopened boarding plate");
 keep("unoccupied arrival preserved confirmation gate",{boardDenied:true});
 }
 assert.equal(cars.mine.current().zone,"platform");

 // Survey, do not appoint a rider or turn off any real collider.
 const parkedMine=cars.mine.point(),berth=cars.mine.current();
 const hull=rig.travel.mine.c[0],shapeClosed=hull.shapeType(),pos0=hull.translation();
 const plate=rig.openBoarding("mine",parkedMine,berth.facing);
 assert.notEqual(hull.shapeType(),shapeClosed);
 const body=rig.travel.mine.group[0], key=body.handle;
 assert.equal(body.bodyType(),Rm.RigidBodyType.Fixed);
 assert.equal(desk.snapshot(rig.tick).vehicles.mine.berth,"platform");
 assert.equal(rig.request("east","store"),false);
 assert.throws(()=>cars.mine.begin(dep.contract.berths.mine[0],()=>true),/open carriage|dispatch tried/);
 if(cabinPoseProbe){
   const V=T.Vector3,Q=T.Quaternion;
   const vec=p=>new V(p.x,p.y,p.z),quat=p=>new Q(p.x,p.y,p.z,p.w);
   const pose={p:vec(body.translation()),q:quat(body.rotation())};
   const platePose=vec(plate.c.translation());assert.equal(plate.c.parent(),null);
   const parts=[...rig.physical.entries()].flatMap(([k,o])=>
     o.group==="mine-cabin-railing"||o.group==="mine-cabin-bench"?[phys.world.getCollider(k)]:[]);
   assert.equal(parts.length,8);
   assert(parts.every(k=>k.isEnabled()&&!k.isSensor()&&k.parent()?.handle===key));
   const local=p=>p.clone().sub(pose.p).applyQuaternion(pose.q.clone().invert());
   const offsets=parts.map(p=>local(vec(p.translation())));
   const shelfBefore=rig.mineBenchReadback(phys.capsule);assert(shelfBefore?.benchSupported&&shelfBefore?.standSupported);
   const checks=[];
   try{
     // Geometry-only transform on the fixed docked body while unoccupied.
     // This is not track motion, a dispatch grant, or passenger travel.
     for(const [offset,angle] of [[[.37,.22,-.15],.23],[[-.20,.12,.09],-.17]]){
       const to=pose.p.clone().add(new V(...offset)),rot=new Q().setFromAxisAngle(new V(0,1,0),angle).multiply(pose.q);
       body.setTranslation(to,true);body.setRotation(rot,true);
       phys.world.propagateModifiedBodyPositionsToColliders();phys.world.updateSceneQueries();
       const errors=parts.map((k,i)=>offsets[i].clone().applyQuaternion(rot).add(to).distanceTo(vec(k.translation())));
       const bench=rig.mineBenchReadback(phys.capsule);
       const seatGap=local(new V(...shelfBefore.surface)).applyQuaternion(rot).add(to).distanceTo(new V(...bench.surface));
       const plateDriftM=platePose.distanceTo(vec(plate.c.translation()));
       const maxColliderGapM=Math.max(...errors);
       assert(maxColliderGapM<.00003&&seatGap<.00003&&plateDriftM===0);
       assert(bench.benchSupported&&bench.standSupported);
       assert.equal(rig.openBoardingRole,"mine");assert.equal(rig.request("east","store"),false);
       assert.throws(()=>cars.mine.begin(dep.contract.berths.mine[0],()=>true),/dispatch tried/);
       checks.push({maxColliderGapM,seatGap,plateDriftM,benchSupported:bench.benchSupported,standingFloorSupported:bench.standSupported});
     }
   }finally{
     body.setTranslation(pose.p,true);body.setRotation(pose.q,true);
     phys.world.propagateModifiedBodyPositionsToColliders();phys.world.updateSceneQueries();
   }
   const restored=rig.mineBenchReadback(phys.capsule);
   assert(new V(...restored.surface).distanceTo(new V(...shelfBefore.surface))<.00003);
   keep("native local cabin rigid pose and ground-mounted plate",{colliders:parts.length,checks,fixedDockingStillRequired:true,liveTrip:false});
 }
 const axis=plate.sill.clone().sub(plate.edge).normalize();axis.y=0;axis.normalize();
 const step=plate.sill.clone().sub(plate.edge),rows=[];
 const quat={x:0,y:0,z:0,w:1},shape=new Rm.Capsule(.56,.3);
 for(let i=-4;i<=28;i++){
   const along=i/20,feet=plate.edge.clone().addScaledVector(step,Math.min(1,Math.max(0,along)));
   if(along<0)feet.addScaledVector(axis,along*plate.length);
   if(along>1)feet.addScaledVector(axis,(along-1)*plate.length);
   const solid=c=>c.handle!==phys.capsule.handle&&c.isEnabled()&&!c.isSensor();
   const f=phys.world.castRayAndGetNormal(new Rm.Ray(feet.clone().add(new T.Vector3(0,.28,0)),{x:0,y:-1,z:0}),.56,true,
      undefined,undefined,undefined,undefined,solid);
   const contacts=[];
   const cap=feet.clone().add(new T.Vector3(0,.92,0));
   phys.world.intersectionsWithShape(cap,quat,shape,c=>{contacts.push(rig.physical.get(c.handle)?.id??"world");return true},
      undefined,undefined,undefined,undefined,solid);
   rows.push({along,feet:feet.toArray(),support:f?{id:rig.physical.get(f.collider.handle)?.id??"world",offsetM:.28-f.timeOfImpact,normalY:f.normal.y}:null,contacts});
 }
 const actor=plate.edge.clone().addScaledVector(axis,-.42),velocity=new T.Vector3();
 // Spawn once on the actual platform in this native test. Every later coordinate
 // comes from the production character controller; no warps or actor replacement.
 assert(phys.canStand(actor));phys.warp(actor);
 const actorKey=phys.capsule.handle,tape=[];
 let tick=0;
 const drive=(axisSign,metres,maxTicks)=>{
   const from=actor.clone();
   for(let i=0;i<maxTicks;i++){
     velocity.x=axis.x*axisSign*.85;velocity.z=axis.z*axisSign*.85;
     velocity.y=Math.max(-4,velocity.y-9.81*dt);
     const before=actor.clone(),d=phys.move(actor,velocity,++tick*dt);
     assert.equal(phys.capsule.handle,actorKey);
     assert(d.length()<.085);
     const m=actor.clone().sub(from).dot(axis)*axisSign;
     const ct=d.length()<.001?[...Array(phys.controller.numComputedCollisions()).keys()].map(i=>{const h=phys.controller.computedCollision(i);return h?{id:rig.physical.get(h.collider?.handle)?.id??"world",normal:[h.normal1.x,h.normal1.y,h.normal1.z],witness:[h.witness1.x,h.witness1.y,h.witness1.z]}:null}):[];
     if(i%5===0||m>=metres)tape.push({ct,phase:axisSign,xyz:actor.toArray(),grounded:phys.grounded,m,step:actor.distanceTo(before)});
     if(m>=metres)return m;
   }
   return actor.clone().sub(from).dot(axis)*axisSign;
 };
 const inbound=drive(1,.42+Math.hypot(step.x,step.z)+.25,185);
 keep("actual native capsule inbound", {inbound,actor:actor.toArray(),tape:tape.slice()});
 assert(inbound>1.40&&Math.abs(actor.y-plate.sill.y)<.10&&phys.grounded,"capsule did not walk onto mine floor");
 assert.equal(rig.closeBoarding(new Set([actorKey])),false,"the actual character capsule must block closure from inside");
 if(dockSealProbe){
   const {dockedPassenger}=await mod("cartography/m02-docked-passenger.local");
   const seatedGame={p:actor,prev:actor.clone(),v:velocity,time:0};
   const readBench=()=>rig.mineBenchReadback(phys.capsule);
   const passenger=dockedPassenger({phys,game:seatedGame,hero:{},
     clearFootInput(){},save(){},toast(){},
     seatedPhysics:(p,t)=>phys.tickSeatedRail(p,t),releasePhysics:p=>phys.finishSeatedRail(p)},
     readBench,()=>0,()=>rig.mineCabinFooting(actor,phys.capsule));
   // Use the actual character controller to approach the measured seat.
   // Merely entering through the door does not yet reach the sit radius.
   const provenDoorApproach=actor.clone(),standTarget=new T.Vector3(...readBench().stand);
   let approachTicks=0;
   for(;approachTicks<65;approachTicks++){
     const d=standTarget.clone().sub(actor);d.y=0;
     if(d.length()<=.12)break;
     d.normalize().multiplyScalar(.61);
     velocity.x=d.x;velocity.z=d.z;velocity.y=Math.max(-4,velocity.y-9.81*dt);
     phys.move(actor,velocity,++tick*dt);
   }
   assert(approachTicks<65&&phys.grounded&&rig.mineCabinFooting(actor,phys.capsule),"walking approach to measured seat failed");
   const proof=()=>({...passenger.view(),actor:phys.capsule,feet:actor});
   assert.equal(rig.setMineDockSeal(proof(),true),false,"standing actor cannot seal");
   assert(passenger.sit(),"real host could not take existing bench: "+JSON.stringify({foot:actor.toArray(),b:readBench()}));
   assert.equal(rig.setMineDockSeal(proof(),true),false,"transition is not a seat witness");
   for(let j=0;j<36;j++){seatedGame.time+=dt;passenger.tick(dt);}
   assert.equal(passenger.view().phase,"seated");
   assert.equal(passenger.view().revision,1);assert(!phys.capsule.isEnabled());
   const solid=phys.world.createCollider(Rm.ColliderDesc.capsule(.35,.20).setTranslation(plate.at.x,plate.at.y+.74,plate.at.z));
   phys.world.updateSceneQueries();
   assert.equal(rig.setMineDockSeal(proof(),true),false,"physical foreign capsule blocks independent plate");
   phys.world.removeCollider(solid,true);phys.world.updateSceneQueries();
   assert.equal(rig.setMineDockSeal({...proof(),feet:actor.clone().add(new T.Vector3(0,.1,0))},true),false);
   const before=actor.clone();
   assert(rig.setMineDockSeal(proof(),true),"seated proof did not release plate interlock");
   const door=[...rig.physical.entries()].find(([k,row])=>row.group==="mine-cabin-threshold");
   assert(door);
   const gate=phys.world.getCollider(door[0]);
   assert(gate.isEnabled()&&!gate.isSensor()&&gate.parent().handle===key);
   assert(!plate.c.isEnabled()&&rig.openBoardingRole==="mine"&&body.bodyType()===Rm.RigidBodyType.Fixed);
   assert.equal(rig.closeBoarding(new Set([actorKey])),false,"generic closure must not swallow seated actor");
   assert.equal(rig.request("east","store"),false,"sealing must not release turnout motion");
   assert.throws(()=>cars.mine.begin(dep.contract.berths.mine[0],()=>true),/dispatch tried/);
   assert.equal(rig.setMineDockSeal({...proof(),revision:2},false),false,"stale or wrong seat witness must not reopen");
   for(let j=0;j<32;j++){seatedGame.time+=dt;passenger.tick(dt);assert(actor.distanceTo(before)<1e-8);}
   if(tetherProbe){
     const locked=n=>rig.sealedMineRider(phys.capsule,n),docked=n=>rig.sealedMineRider(phys.capsule,n,true);
     assert(!passenger.followLockedBench(2,locked)&&!passenger.followLockedBench(1,()=>null));
     const V=T.Vector3,Q=T.Quaternion,p0=body.translation(),q0=body.rotation();
     const start=new V(p0.x,p0.y,p0.z),rot=new Q(q0.x,q0.y,q0.z,q0.w),dir=new V(1,0,0).applyQuaternion(rot);
     const steps=64,samples=[];let largestSeatErrorM=0,largestFootStepM=0;
     function setPose(m){
       const f=start.clone().addScaledVector(dir,m),q=new Q().setFromAxisAngle(new V(0,1,0),m*.10).multiply(rot);
       body.setTranslation(f,true);body.setRotation(q,true);
       phys.world.propagateModifiedBodyPositionsToColliders();phys.world.updateSceneQueries();
     }
     try{
       // Controlled fixed-body pose jig, no rail traction, no visit/handoff.
       // First demonstrate refusal of a discontinuity without moving avatar.
       setPose(.20);
       assert(!passenger.followLockedBench(1,locked)&&actor.distanceTo(before)<1e-8);
       setPose(0);
       for(let i=0;i<=steps;i++){
         const metres=.58*(i<=steps/2?i:steps-i)/(steps/2);
         setPose(metres);
         const prior=actor.clone();
         assert(passenger.followLockedBench(1,locked),"live sealed seat witness refused at "+i);
         seatedGame.time+=dt;passenger.tick(dt);
         const w=locked(1),expected=new V(...w.surface).add(new V(0,-.448,0));
         largestSeatErrorM=Math.max(largestSeatErrorM,actor.distanceTo(expected));
         largestFootStepM=Math.max(largestFootStepM,actor.distanceTo(prior));
         assert.equal(phys.capsule.handle,actorKey);assert.equal(body.handle,key);assert(!phys.capsule.isEnabled());
         if(i===16){
           assert(!passenger.stand()&&!passenger.releaseBenchFollower(1,docked));
           assert(!passenger.followLockedBench(1,()=>null),"stale lease refused while moving");
           assert(!rig.request("east","store"));
         }
         if(i%8===0)samples.push({i,metres,avatarDeltaM:actor.distanceTo(before)});
       }
     }finally{setPose(0);}
     assert(actor.distanceTo(before)<.00003&&largestSeatErrorM<.00003&&largestFootStepM<.03);
     assert(!passenger.releaseBenchFollower(2,docked));
     assert(passenger.releaseBenchFollower(1,docked));
     keep("same seated avatar follows sealed cabin pose",{
       nativeBodyPoseJig:true,sameAvatar:true,sameCabin:true,largestSeatErrorM,largestFootStepM,samples,
       discontinuityDenied:true,lostWitnessDenied:true,wrongRevisionDenied:true,awayFromDockReleaseDenied:true,
       dispatchStillDenied:true,returnedToPhysicalDock:true,realTrackTrip:false});
   }
   if(railRollProbe){
     const locked=n=>rig.sealedMineRider(phys.capsule,n),docked=n=>rig.sealedMineRider(phys.capsule,n,true);
     const lease=()=>["west","east"].every(k=>{
       const q=rollingPinLossProbe?desk.snapshot(rig.tick).points[k]:rig.feedback(k);
       return q.valid&&!q.moving&&q.pin===q.blade&&q.pin!==null&&q.runningHeadProved&&q.occupied.length===0;
     });
     const history=[],stats0={...cars.mine.evidence};let maxSeatGapM=0;
     assert(lease(),"two physical throats were not held");
     assert(!cars.mine.beginDockRoll(phys.capsule,1,()=>false),"refuse unleased start");
     assert(!cars.mine.beginDockRoll(phys.capsule,2,lease),"refuse wrong seat revision");
     if(rollingPinLossProbe){
       assert(!localDiagnostic,"rolling fault test requires the real dispatch path to the platform");
       const startS=cars.mine.cart.view().s;
       assert(cars.mine.beginDockRoll(phys.capsule,1,lease));
       const advance=()=>{
         cars.mine.step(dt);rig.fixed(dt);
         assert(passenger.followLockedBench(1,locked),"original sealed seat must keep tracking");
         seatedGame.time+=dt;passenger.tick(dt);
         const bench=locked(1),gap=actor.distanceTo(new T.Vector3(...bench.surface).add(new T.Vector3(0,-.448,0)));
         maxSeatGapM=Math.max(maxSeatGapM,gap);
         assert(gap<.00003&&!phys.capsule.isEnabled()&&phys.capsule.handle===actorKey&&body.handle===key);
         assert(!plate.c.isEnabled()&&gate.isEnabled()&&cars.mine.dockRollActive()&&!cars.mine.target());
         sameCart();
         assert.equal(cars.passenger.cart.view().v,0);
         assert.deepEqual(cars.passenger.point().position,fixedPassenger);
       };
       let approachSteps=0;
       for(;approachSteps<100&&cars.mine.cart.view().s-startS<.10;approachSteps++){
         assert(lease());advance();
       }
       const moving=cars.mine.cart.view();
       assert(moving.s-startS>=.10&&moving.s-startS<.18&&moving.v>.10&&moving.v<=.52);
       const pin=rig.points.west.pin;
       assert(pin.isEnabled()&&!pin.isSensor()&&lease());
       const pose=body.translation();
       let stopped;
       try{
         pin.setEnabled(false);
         assert(!desk.snapshot(rig.tick).points.west.valid&&!lease(),"native desk must reject missing physical pin");
         for(let i=0;i<12;i++){
           advance();
           stopped=cars.mine.cart.view();
           assert(stopped.s===moving.s&&stopped.v===0&&stopped.blockedBy==="unlocked"&&stopped.arm==="brake",
             JSON.stringify({i,moving,stopped}));
           assert.deepEqual(body.translation(),pose);
         }
       }finally{pin.setEnabled(true);}
       assert(lease(),"physical witness must really recover before latch is checked");
       assert(!cars.mine.beginDockRoll(phys.capsule,1,lease)&&!cars.mine.beginDockRoll(phys.capsule,1,lease,true));
       assert(!cars.mine.finishDockRoll(phys.capsule,1)&&!passenger.stand()&&!rig.request("east","store"));
       for(let i=0;i<60;i++){
         assert(lease());advance();
         const q=cars.mine.cart.view();
         assert(q.s===moving.s&&q.v===0&&q.blockedBy==="unlocked"&&q.arm==="brake");
         assert.deepEqual(body.translation(),pose);
       }
       assert(!cars.mine.finishDockRoll(phys.capsule,1)&&!passenger.stand());
       keep("moving seated minecart holds after a physical turnout pin witness is lost and restored",{
         approachSteps,approachM:moving.s-startS,speedBeforeMps:moving.v,
         firstStoppedSpeedMps:stopped.v,physicalDriftM:0,maxSeatGapM,
         pinLossSteps:12,restoredPinHoldSteps:60,restoredPinWitness:true,
         restartAndStandDenied:true,dispatchStillClosed:true,sameMineAndAvatar:true,
         originalPassengerStatic:true,trackAddedM:0,betweenServices:false});
       driveReceipt.status="PASS_NATIVE_LOADED_PLATFORM_PIN_LOSS_LATCH";
       driveReceipt.scope="Controlled loss and restoration of the west pin collider on the private native common platform travel; hold in place with door closed. No reset, outbound authority, empty return, Web touch or Android.";
       delete driveReceipt.live;saveDrive();break nativeTest;
     }
     for(const returning of [false,true]){
       const startS=cars.mine.cart.view().s;
       assert(cars.mine.beginDockRoll(phys.capsule,1,lease,returning),"physical roll did not admit; "+JSON.stringify(cars.mine.evidence));
       let steps=0,previousS=startS;
       for(;steps<600&&cars.mine.dockRollActive();steps++){
         cars.mine.step(dt);rig.fixed(dt);
         assert(passenger.followLockedBench(1,locked),"seat refused live native body frame");
         seatedGame.time+=dt;passenger.tick(dt);
         const v=cars.mine.cart.view(),b=locked(1);
         const gap=actor.distanceTo(new T.Vector3(...b.surface).add(new T.Vector3(0,-.448,0)));
         maxSeatGapM=Math.max(gap,maxSeatGapM);
         assert(v.s>=previousS-1e-8&&v.s<=startS+.58001&&Math.abs(v.v)<=.52&&gap<.00003,
           JSON.stringify({returning,steps,v,previousS,startS,gap}));
         assert(phys.capsule.handle===actorKey&&body.handle===key&&!phys.capsule.isEnabled());
         assert(!plate.c.isEnabled()&&lease());
         assert.equal(cars.passenger.cart.view().v,0);
         assert.deepEqual(cars.passenger.point().position,fixedPassenger);
         previousS=v.s;
         if(steps===30)assert(!cars.mine.finishDockRoll(phys.capsule,1)&&!passenger.stand());
       }
       const v=cars.mine.cart.view();
       assert(steps<600&&Math.abs(v.s-startS-.58)<.00002&&v.v===0&&v.arm==="brake"&&!v.blockedBy);
       history.push({returning,physicalRailM:v.s-startS,steps,v:v.v});
     }
     assert(cars.mine.finishDockRoll(phys.capsule,1)&&passenger.releaseBenchFollower(1,docked));
     assert(actor.distanceTo(before)<.00003&&body.bodyType()===Rm.RigidBodyType.Fixed);
     const delta=Object.fromEntries(["continuousSteps","headChecks","shapeChecks","totalM"].map(k=>[k,cars.mine.evidence[k]-stats0[k]]));
     keep("native seated rail roll and return in original platform envelope",{history,delta,maxSeatGapM,
       rejectedWrongSeat:true,rejectedMissingAuthority:true,sameMineAndAvatar:true,originalPassengerStatic:true,dispatchStillClosed:true,
       trackAddedM:0,betweenServices:false});
   }
   assert(rig.setMineDockSeal(proof(),false));
   assert(plate.c.isEnabled()&&!phys.world.getCollider(gate.handle));
   assert(passenger.stand(),"same real host did not stand after safe reopen");
   for(let j=0;j<36;j++){seatedGame.time+=dt;passenger.tick(dt);}
   assert(phys.capsule.isEnabled()&&phys.capsule.handle===actorKey&&passenger.view().revision===2);
   // Return to the already proven centre line before crossing the narrow plate.
   let alignTicks=0;
   for(;alignTicks<90;alignTicks++){
     const d=provenDoorApproach.clone().sub(actor);d.y=0;
     if(d.length()<=.024)break;
     d.normalize().multiplyScalar(.58);
     velocity.x=d.x;velocity.z=d.z;velocity.y=Math.max(-4,velocity.y-9.81*dt);
     phys.move(actor,velocity,++tick*dt);
   }
   assert(alignTicks<90&&phys.grounded,"walking alignment to the plate from seat failed");
   keep("seated plate isolated by physical threshold",{standingDenied:true,transitionDenied:true,physicalObstructionDenied:true,
     wrongSeatDenied:true,sameBodyFixed:true,thresholdPhysical:true,seatHeldTicks:32,dispatchStillDenied:true,reopened:true,sameCapsuleRestored:true});
 }
 const outbound=drive(-1,inbound-.02,185);
 keep("same actual capsule returned", {outbound,actor:actor.toArray(),tape:tape.slice()});
 assert(outbound>1.35&&Math.abs(actor.y-plate.edge.y)<.10&&phys.grounded,"capsule failed to return to platform");
 const near=rig.closeBoarding(new Set([actorKey]));
 if(!near){
   const away=drive(-1,.26,60);
   keep("real capsule walked clear of guarded doorway",{away,actor:actor.toArray()});
   assert(away>.245&&phys.grounded);
   assert(rig.closeBoarding(new Set([actorKey])));
 }
 assert.equal(body.handle,key);assert.equal(body.bodyType(),Rm.RigidBodyType.KinematicPositionBased);
 assert.equal(hull.shapeType(),shapeClosed);assert.deepEqual(hull.translation(),pos0);
 assert(!phys.world.getCollider(plate.c.handle));
 assert.equal(cars.mine.cart.view().v,0);sameCart();
 keep("measured live doorway opening, avatar-shaped clearance only",{plateM:plate.length,edge:plate.edge.toArray(),sill:plate.sill.toArray(),
   rows,sameBodyAndTypeRestored:true,solidMineBodyContact:rows.filter(r=>r.contacts.some(id=>id.startsWith(mineId+".body."))).length,retracted:true});
 assert.equal(rows.length,33);
 assert.deepEqual(rows.filter(x=>!x.support||x.support.normalY<.9||Math.abs(x.support.offsetM)>.04||x.contacts.length),[]);
 if(!localDiagnostic){
   cancelAndReset();
   const tail=leg("mine-to-store","yard-complete");
   assert.equal(tail.kind,"yard-complete");
   assert.equal(cars.mine.current().zone,"mine-store");
   assert.equal(body.handle,key);sameCart();
   assert.equal(cars.mine.cart.view().v,0);
   assert.equal(body.bodyType(),Rm.RigidBodyType.KinematicPositionBased);
   assert.equal(phys.capsule.handle,actorKey);assert.deepEqual(JSON.parse(canvas.dataset.m02Unified).owners,registry.owners);
   driveReceipt.motion=cars.mine.evidence;
 }
 driveReceipt.status=railRollProbe&&!localDiagnostic?"PASS_NATIVE_SEATED_PLATFORM_RAIL_ROLL_AND_RETURN":tetherProbe&&!localDiagnostic?"PASS_NATIVE_SEATED_CABIN_POSE_TETHER":dockSealProbe&&!localDiagnostic?"PASS_NATIVE_DOCK_SEATED_THRESHOLD_AND_PLATE":cabinPoseProbe&&!localDiagnostic?"PASS_NATIVE_LOCAL_CABIN_POSE_AND_DOCK_REGRESSION":localDiagnostic?"PASS_STATIONARY_LOCAL_WALK_DIAGNOSTIC":"PASS_NATIVE_REAL_CAPSULE_FOOTPLATE_AND_EMPTY_RETURN";
 driveReceipt.scope="Real native Physics.move controlled one capsule from deck onto the stationary mine floor and back. Full mode also dispatches the same empty cart back to storage after successful retraction. No rider seat, loaded movement, production Web, or Android.";
 delete driveReceipt.live;saveDrive();
 }catch(e){driveReceipt.error=String(e.stack??e);saveDrive();throw e;}

 }
}finally{await v.close();}
