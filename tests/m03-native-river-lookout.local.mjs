// Native Rapier + actual production-source terrain, shell, rail and map mount.
// Canvas stand-in uses @napi-rs/canvas (validation-only dependency).
// No Chrome/WebGL, i/o touch, real user saves, replay or field driving.
// Usage: node tests/m03-native-river-lookout.local.mjs DISTRICTS_JSON UNIFIED_WEB OUTPUT_JSON PRIOR_SURVEY_JSON
import {createHash} from "node:crypto";
import {readFileSync as read,writeFileSync as write} from "node:fs";
import {dirname,join,resolve} from "node:path";
import {createRequire} from "node:module";
import assert from "node:assert/strict";
import {createServer} from "vite";
import * as T from "three";
const [disk,web,out,surveyPath]=process.argv.slice(2).map(x=>resolve(x));assert(disk&&web&&out&&surveyPath);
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
 await mountM02Landscape();
 assert([...cuts,...site.halves].every(([x,z,k])=>localOpenTriangle(x,z,k)));
 assert(site.ground.every(([x,z,,y],i)=>Math.abs(y-height(x,z))<1e-8&&before[i]-y>0));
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
 const R=(await v.ssrLoadModule(es)).default;
 const ow=JSON.parse(read("studio/examples/m02/bluedepth-west-trunk.candidate.json")),
    nw=JSON.parse(read("studio/examples/m02/bluedepth-northwest-arc.candidate.json"));
 const lanterns=[],lampCounts={baseColliders:0};
 phys.world.forEachCollider(()=>lampCounts.baseColliders++);
 assert.equal(lampCounts.baseColliders,9758,"presentation must preserve the prior exact world collider count");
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
 const rail=stage.line.routes.main,Rap=R;
 const V=T.Vector3,down=new V(0,-1,0),up=new V(0,1,0);
 const sealedHandles=new Set();phys.world.forEachCollider(c=>{if(!oldScene.has(c.handle))sealedHandles.add(c.handle);});
 const eligible=c=>!sealedHandles.has(c.handle)&&c.isEnabled()&&!c.isSensor()&&c.handle!==phys.capsule.handle;
 const shape=phys.capsule.shape, rot=new T.Quaternion();
 const controls=JSON.parse(read("studio/examples/m02/tide-ledge.route.json")).construction.stops.at(-1).platform.center;
 function foot(p,upM=.62,downM=1.05){
   const r=p.clone().addScaledVector(up,upM);
   return phys.world.castRayAndGetNormal(new Rap.Ray(r,down),upM+downM,true,undefined,undefined,undefined,undefined,eligible);
 }
 phys.stream(new V(...controls));phys.world.updateSceneQueries();
 const pos=foot(new V(...controls));assert(pos&&Math.abs(.62-pos.timeOfImpact)<.10,"real old berth must have floor");
 const {planGroundLookout}=await v.ssrLoadModule("/studio/forge/m03-ground-lookout.ts");
 const prior=JSON.parse(read(surveyPath)),source=JSON.parse(read(web+".receipt.json")).result;
 assert.deepEqual(prior.source,source);
 const unitY=new V(0,1,0),solid=c=>c.isEnabled()&&!c.isSensor()&&c.handle!==phys.capsule.handle;
 const seed=prior.shortlist.filter(x=>x.id==="river-balcony"&&x.layer==="L-2");
 assert(seed.length);
 const candidates=[],attempts=[];
 // Use real prior survey cells, remeasure them in the actual scene, and
 // keep the landward opening oriented toward existing nearby footing.
 for(const s of seed){
   for(const [u,w] of [[0,0],[-.5,0],[.5,0],[0,-.5],[0,.5],[-1,0],[1,0],[0,-1],[0,1]]){
     const p=new V(...s.xyz).add(new V(u,0,w));
     phys.stream(p);phys.world.updateSceneQueries();
     const base=foot(p,.45,.50);
     if(!base||base.normal.y<.97)continue;
     p.y+=.45-base.timeOfImpact;
     for(const angle of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
       const q=new T.Quaternion().setFromAxisAngle(unitY,angle);
       const at=(x,z,y=0)=>new V(x,y,z).applyQuaternion(q).add(p);
       let samples=0;
       function probe(x,z){
         samples++;
         const pos=at(x,z),support=foot(pos,.36,.38);
         if(!support||support.normal.y<.96)return null;
         const y=pos.y+.36-support.timeOfImpact;
         const wet=[.035,.16,.50].some(dY=>!!waters.sample(new V(pos.x,y+dY,pos.z),10.35,.04));
         const bodyPos=new V(pos.x,y+1.11,pos.z);
         const probeBody=new R.Capsule(.72,.30);
         const block=phys.world.intersectionWithShape(bodyPos,rot,probeBody,undefined,undefined,undefined,undefined,solid);
         return {y,wet,clearM:block?0:2.05};
       }
       try{
         const parts=planGroundLookout([0,p.y,0],probe);
         assert.equal(samples,81);
         const railPoint=new V(...s.p);
         const gap=p.distanceTo(railPoint);
         candidates.push({s,p,q,at,parts,samples,angle,gap});
       }catch(e){assert.match(String(e),/bearing floor/);}
       attempts.push({xyz:p.toArray(),angle,samples});
     }
   }
   if(candidates.length>=4)break;
 }
 if(!candidates.length){
   write(out,JSON.stringify({status:"HOLD_NO_FLOOR_FOOTPRINT",source,attempts,notRun:["mount","walk","Android"]},null,2)+"\n",{flag:"wx"});
   throw Error("No trustworthy full-footprint river-bank location");
 }
 candidates.sort((a,b)=>a.gap-b.gap||a.angle-b.angle);
 const {s,p,q,at,parts,samples,angle,gap}=candidates[0];
 const floorSolids=new Set(),barriers=new Set();
 const group=new T.Group();group.name="m03.river-lookout.native-pilot";scene.add(group);
 const tint={stone:0x655e55,deck:0x825839,post:0x68472f,rail:0x754c30};
 for(const [i,part] of parts.entries()){
   const xyz=at(part.center[0],part.center[2],part.center[1]-p.y);
   const mesh=new T.Mesh(new T.BoxGeometry(...part.size),new T.MeshLambertMaterial({color:tint[part.kind]}));
   mesh.name=group.name+"."+part.kind+"."+i;mesh.position.copy(xyz);mesh.quaternion.copy(q);group.add(mesh);
   const collision=new R.Cuboid(...part.size.map(x=>x*.5));
   if(part.kind==="post"||part.kind==="rail"){
     assert(!phys.world.intersectionWithShape(xyz,q,collision,undefined,undefined,undefined,undefined,solid),
       "lookout guard collides with previously installed old world");
   }
   const c=phys.world.createCollider(R.ColliderDesc.cuboid(...part.size.map(x=>x*.5))
     .setTranslation(xyz.x,xyz.y,xyz.z).setRotation(q));
   assert(c.isValid()&&c.isEnabled()&&!c.isSensor());
   (part.kind==="stone"||part.kind==="deck"?floorSolids:barriers).add(c.handle);
 }
 phys.world.updateSceneQueries();
 const deck=parts.find(q=>q.kind==="deck"),areaM2=deck.size[0]*deck.size[2];
 const back=at(0,1.14,.023),actor=back.clone(),velocity=new V(),forward=at(0,-1).sub(p),actorHandle=phys.capsule.handle;
 assert(phys.canStand(actor));
 phys.warp(actor);
 const tape=[];let tick=0;
 function walk(sign,m,maxTicks){
   const start=actor.clone();
   for(let i=0;i<maxTicks;i++){
     velocity.x=forward.x*sign*.8;velocity.z=forward.z*sign*.8;velocity.y=Math.max(-4,velocity.y-9.81/60);
     const step=phys.move(actor,velocity,++tick/60);
     assert(step.length()<.082&&phys.capsule.handle===actorHandle);
     const advance=actor.clone().sub(start).dot(forward)*sign;
     if(i%10===0||advance>=m)tape.push({sign,xyz:actor.toArray(),grounded:phys.grounded,advance});
     if(advance>=m)return advance;
   }
   return actor.clone().sub(start).dot(forward)*sign;
 }
 const inbound=walk(1,1.14,160),atLookout=actor.clone();
 assert(inbound>=1.14&&phys.grounded);
 const held=phys.world.castRayAndGetNormal(new R.Ray(actor.clone().addScaledVector(up,.35),down),
   .52,true,undefined,undefined,undefined,undefined,c=>floorSolids.has(c.handle));
 assert(held&&held.normal.y>.98&&Math.abs(actor.y-.083-p.y)<.05,"actual capsule must be supported by the new deck");
 const ahead=walk(1,1.1,180),stop=actor.clone();
 assert(ahead<.57&&phys.grounded,"protective guard must physically stop the capsule");
 const outbound=walk(-1,inbound+ahead-.04,220);
 assert(outbound>1.03&&phys.grounded&&actor.distanceTo(back)<.14);
 assert.equal(canvas.dataset.m02Unified,beforeOwner);
 assert(stage.buffers.every(n=>phys.world.getCollider(n)?.isEnabled()));
 assert.deepEqual([...old.data].slice(0,saved.length),saved);
 const result={status:"PASS_NATIVE_RIVER_LOOKOUT_WALK_AND_GUARD",source,surveySHA:hash(read(surveyPath)),
   scope:"Actual co-installed map geometry and one native Rapier foot capsule; local river-bank attraction, no rail access grant or public placement.",
   region:s.id,layer:s.layer,xyz:p.toArray(),angle,shortlistReferenceRailM:s.m,straightDistanceToReferenceRailM:gap,
   attempts,samples,parts:parts.map(k=>({...k,realWorldCenter:at(k.center[0],k.center[2],k.center[1]-p.y).toArray()})),
   areaM2,walking:{inbound,atLookout:atLookout.toArray(),guardStop:stop.toArray(),attemptedBeyondGuardM:1.1,actualGuardApproachM:ahead,outbound,tape},
   android:"NOT RUN",webTouch:"NOT RUN",routeGrant:false,addedRailM:0};
 write(out,JSON.stringify(result,null,2)+"\n",{flag:"wx"});
}finally{await v.close();}
