// Isolated real terrain, pinned prior meshes and Rapier / RailCart. No scene
// registration or save writes. The gameplay switches are deliberately not granted.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {dirname,join} from 'node:path';
import {createRequire} from 'node:module';
import {createServer} from 'vite';
import * as T from 'three';
const [field,closed]=process.argv.slice(2),file=n=>'studio/examples/m02/'+n+'.json';
const hex=data=>createHash('sha256').update(data).digest('hex');
const sha=p=>hex(read(p)),J=p=>JSON.parse(read(p));
const config=file('jade-mirror-intertie.candidate'),plan=J(config);
const files={field,ring:closed,lake:file('mirror-lake.route'),earth:file('mirror-lake.earthwork'),lowLakeExtension:file('mirror-east-world-trunk-02-shore-span.candidate')};
assert.deepEqual(Object.fromEntries(Object.entries(files).map(([k,v])=>[k,sha(v)])),plan.sources);
assert.equal(sha('src/world/plots.json'),'668bf91d20cbac07bb8be8f83ac0a1e66d007adf24ed2c02a142b152d8b793fe');
assert.equal(plan.scope,'ISOLATED_CONSTRUCTION');assert.equal(plan.autoAdmit,false);
const D=J(field),src=J(closed),m=J(files.lake),earth=J(files.earth),plots=J("src/world/plots.json");
const payload=JSON.stringify({districts:D,id:"creekwind",start:D.find(p=>p.id==="creekwind").start});
globalThis.location={search:"?studio=2"};globalThis.sessionStorage={getItem:()=>payload};
const engine=join(dirname(createRequire(import.meta.url).resolve('@dimforge/rapier3d-compat')),'rapier.es.js');
const app=await createServer({configFile:false,resolve:{alias:{'@dimforge/rapier3d-compat':engine}},
 logLevel:'error',appType:'custom',server:{middlewareMode:true,watch:null,hmr:false},
 optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
try{
 const load=p=>app.ssrLoadModule('/src/cartography/'+p+'.ts');
 const {height,path,reserved}=await app.ssrLoadModule('/src/land.ts'),{withinWorld}=await load('active');
 const {waters}=await load("water/map"),{compileFixedRailLane}=await load("rail-line");
 const {compileIntertie,buildIntertie}=await app.ssrLoadModule('/studio/forge/m02-intertie.ts');
 const {railFrame}=await load("rail-volume");
 const run=m.map.runs.find(r=>r.id===plan.start.runId),stage=src.sections.find(s=>s.id===plan.end.sectionId);
 const fixed=edges=>compileFixedRailLane("main",edges,.16,6,0);
 const lake=fixed(run.edges),west=fixed(stage.edges);
 assert.equal(run.gaugeM,1.06);assert.equal(src.geoLengthM,482.18048337040034);
 const voxel=new Map(),ground=(x,z)=>{
   const k=x+100000*z;
   if(!voxel.has(k))voxel.set(k,height(x,z));
   return voxel.get(k);
 };
 function face(x,z){
  const a=Math.floor(x),b=Math.floor(z),i=x-a,j=z-b;
  return i+j<1?(1-i-j)*ground(a,b)+i*ground(a+1,b)+j*ground(a,b+1):
   (i+j-1)*ground(a+1,b+1)+(1-i)*ground(a,b+1)+(1-j)*ground(a+1,b);
 }
 const trees=plots.plants.filter(([x,z])=>x>30&&x<120&&z>-75&&z<200);
 const stones=plots.stones.filter(([x,z])=>x>30&&x<120&&z>-75&&z<200);
 const objects=[...trees.map(([x,z,r])=>[x,z,.34*r,0,5*r]),...stones.filter(v=>v[2]>.9).map(([x,z,r])=>[x,z,r*.8,-1,r*.78])];
 const site=(x,z)=>{
  const groundM=face(x,z),wet=waters.surface(x,z,groundM);
  return {groundM,waterM:wet?.surfaceY??null,roadM:path(x,z),protected:!withinWorld(x,z)||reserved(x,z,.18),
   occupied:objects.some(([a,b,r])=>(a-x)**2+(b-z)**2<(r+.33)**2)};
 };
 const works=buildIntertie(plan,lake,west,site),{lane,geometry}=works;
 const summary={config:sha(config),generatedSHA:hex(JSON.stringify(geometry)),m:lane.lengthM,
  grade:Math.max(...lane.edges.map(e=>e.grade)),minRadiusM:Math.min(...lane.edges.map(e=>e.radius??Infinity)),
  fit:works.fits,piers:works.seats.length,bridges:works.spans.filter(s=>s.type!=="short"),survey:works.stats,
  parts:geometry.length,triangles:geometry.reduce((n,p)=>n+p.indices.length/3,0)};
 const R=(await app.ssrLoadModule(engine)).default;await R.init();
 const {prepareReturnMeshes,mountReturnMeshes}=await load("m02-return-shared-mesh");
 const {mountM02Earthwork}=await load("m02-earthwork-mount");
 const {mountRailTrack}=await load("rail-fixed-track");
 const {mountMeasuredRunningHeads}=await load("m02-measured-heads");
 const {auditReturnRunningHeads}=await load("m02-return-seam");
 const world=new R.World({x:0,y:-9.81,z:0}),scene=new T.Scene(),names=new Map();
 const stageHeads=[],oldHeads=[],newHeads=[];
 const label=(p,t)=>{names.set(p.handle,t);return p;};
 const register=(objects,prefix)=>{for(const [id,c] of objects.colliders)label(c,prefix+id);};
 const own=mountReturnMeshes(scene,world,prepareReturnMeshes(geometry),true);
 register(own,"");
 for(const [id,c]of own.colliders)if(id.includes(".head."))newHeads.push(c);
 assert.equal(newHeads.length,2);
 const roles=new Set(['rail-head','running-head','run-head']);
 const rootIndex=src.sections.indexOf(stage);
 for(const section of src.sections.slice(rootIndex-1,rootIndex+2)){
  for(const parts of section.partGroups){
   const heads=parts.filter(p=>roles.has(p.role)).map(p=>p.id);
   const refs=new Map(heads.map(id=>[id,[192,16,192]]));
   const mount=mountReturnMeshes(scene,world,prepareReturnMeshes(parts),true,refs,true);
   register(mount,"west.");
   if(section===stage)stageHeads.push(...heads.map(id=>mount.colliders.get(id)));
  }
 }
 const beds=mountM02Earthwork(scene,{world},earth.strips,m.map.stops);
 for(const c of beds.supports)label(c,"lake.existing-footing");
 const stock={id:m.map.id,gaugeM:1.06,homeM:3.6,routes:{main:lake,siding:lake},switchM:lake.lengthM};
 const tracks=[];
 mountRailTrack(stock,[],()=>false,true,null,p=>{if(p.kind!=="support")tracks.push(p);},scene);
 const original=mountMeasuredRunningHeads(world,stock,tracks);
 world.forEachCollider(c=>{if(!names.has(c.handle))oldHeads.push(label(c,"lake.existing-head"))});
 assert.equal(oldHeads.length,lake.edges.length);
 for(const [x,z,r,b,t] of objects){
  const y=height(x,z);
  label(world.createCollider(R.ColliderDesc.cylinder((t-b)/2,r).setTranslation(x,y+(b+t)/2,z)),"legacy-object."+x+"."+z);
 }
 // This whole corridor is on untouched terrain. Pinned cells are not borrowed
 // from a tunnel cut or an unrelated closed section.
 const cells=new Set(),positions=[],indices=[];
 for(let s=0;s<lane.lengthM+.5;s+=.5){
  const [x,,z]=lane.at(s).position;
  for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
   const a=Math.floor(x)+i,b=Math.floor(z)+j,key=a+","+b;
   if(cells.has(key))continue;
   cells.add(key);
   const k=positions.length/3;
   for(const [x0,z0]of [[a,b],[a+1,b],[a,b+1],[a+1,b+1]])positions.push(x0,ground(x0,z0),z0);
   indices.push(k,k+2,k+1,k+1,k+2,k+3);
  }
 }
 const terrain=label(world.createCollider(R.ColliderDesc.trimesh(Float32Array.from(positions),Uint32Array.from(indices),
  R.TriMeshFlags.FIX_INTERNAL_EDGES)),"existing-ground");
 const east=m.map.stops.find(s=>s.id==="m02.mirror-lake.east-bank"),f=railFrame(lake.at(east.sM));
 const cartPose=f=>f.p.clone().addScaledVector(f.u,(.352+2.56)/2);
 const parked=label(world.createCollider(R.ColliderDesc.cuboid(1.70,(2.56-.352)/2,1.145)
   .setRotation(f.q).setTranslation(...cartPose(f).toArray())),"occupied.float-bay");
 world.updateSceneQueries();
 const slice=(src,origin,len,sign)=>({...src,lengthM:len,at:s=>{
  const q=src.at(origin+sign*s);
  return sign===1?q:{...q,tangent:q.tangent.map(x=>-x),bankRad:-q.bankRad};
 }});
 const start=plan.start.chainM,end=plan.end.chainM;
 const westArrival=slice(west,end,end,-1);
 const ports=[
  [{before:slice(lake,0,start,1),after:lane},{before:oldHeads,after:newHeads}],
  [{before:lane,after:westArrival},{before:newHeads,after:stageHeads}]
 ];
 const seams=ports.map(([fit,h])=>auditReturnRunningHeads(world,fit,h));
 for(const s of seams)assert(s.proved,JSON.stringify(s));
 const bearingRays=[];
 for(const [i,q]of works.seats.entries()){
  const f=railFrame(lane.at(q.s)),key=own.colliders.get(plan.id+".pier."+i),down={x:0,y:-1,z:0};
  for(const x of [-.68,.68]){
   const point=f.p.clone().addScaledVector(f.right,x);
   const cast=c=>world.castRay(new R.Ray(point,down),18,true,undefined,undefined,undefined,undefined,h=>h.handle===c.handle)?.timeOfImpact;
   const a=cast(key),b=cast(terrain),beam=cast(own.colliders.get(plan.id+".stringer."+(x===.68?"east":"west")));
   assert(a>=0&&b>=0&&beam>=0&&beam<a&&a<b&&point.y-b>=q.base+.1,"unsupported "+JSON.stringify({i,x,a,b,beam}));
   bearingRays.push(b-a);
  }
 }
 const ordered={...lane,lengthM:start+lane.lengthM+end,berthM:start+lane.lengthM+end-3.6,at:s=>
  s<start?lake.at(s):s<=start+lane.lengthM?lane.at(s-start):westArrival.at(s-start-lane.lengthM)};
 const shape=new R.Cuboid(1.70,(2.56-.352)/2,1.145);
 let probes=0,headRays=0,maxErrorM=0;
 function sweep(route,a,b){
  const p=railFrame(route.at(a)),q=railFrame(route.at(b)),x=cartPose(p),y=cartPose(q);
  const hit=world.castShape(x,p.q,y.clone().sub(x),shape,.022,1,true)?.collider??world.intersectionWithShape(y,q.q,shape);
  probes++;
  return hit&&names.get(hit.handle)||hit?.handle?.toString()||null;
 }
 function witness(s){
  const f=railFrame(ordered.at(s));
  const owners=s<start?oldHeads:s<=start+lane.lengthM?newHeads:stageHeads;
  for(const side of [-.53,.53]){
   const p=f.p.clone().addScaledVector(f.right,side).addScaledVector(f.u,.38);
   const ray=new R.Ray(p,f.u.clone().negate());
   const hit=world.castRayAndGetNormal(ray,.29,true,undefined,undefined,undefined,undefined,
    c=>owners.includes(c)&&c.isValid()&&c.isEnabled()&&!c.isSensor());
   headRays++;
   if(!hit||f.u.dot(hit.normal)<.92)return false;
   const err=Math.abs(hit.timeOfImpact-.174);
   maxErrorM=Math.max(maxErrorM,err);
   if(err>.024)return false;
  }
  return true;
 }
 const supports=s=>witness(s-.78)&&witness(s+.78);
 function proveEnvelope(route,lo,hi,steel=false){
  const n=Math.ceil((hi-lo)/.06);
  for(let i=0;i<=n;i++){
   const a=lo+(hi-lo)*i/n;
   if(steel)assert(supports(a),"support at "+a);
   for(const d of [.06,-.06,.13,-.13,.19,-.19,.26,-.26]){
    const end=Math.min(hi,Math.max(lo,a+d));
    if(Math.abs(end-a)<1e-5)continue;
    const block=sweep(route,a,end);
    assert(!block,"passenger envelope "+a+" -> "+end+" hit "+block);
   }
  }
 }
 proveEnvelope(ordered,3.6,ordered.berthM,true);
 // Do not count unmodified host metres. Only revisit the switch conflict ranges.
 proveEnvelope(lake,6.6,east.sM-4);
 proveEnvelope(west,3.6,west.lengthM-1.8);
 const negatives=[];
 function refused(name,fn,expected){
  assert.throws(fn,expected); negatives.push(name);
 }
 refused("wrong host gauge",()=>compileIntertie({...plan,gaugeM:1.435},lake,west),/gauge/);
 refused("shifted socket",()=>compileIntertie({...plan,start:{...plan.start,chainM:34}},lake,west),/host moved/);
 refused("span beyond contract",()=>compileIntertie({...plan,bridges:plan.bridges.map((b,i)=>i?b:{...b,limitM:12})},lake,west),/unbacked span/);
 const toe=lane.at(works.seats[0].s).position;
 refused("wet footing",()=>buildIntertie(plan,lake,west,(x,z)=>{const v=site(x,z);
  if(Math.hypot(x-toe[0],z-toe[2])<.4)v.waterM=0;return v;}),/no dry/);
 const gap=newHeads[0];gap.setEnabled(false);world.updateSceneQueries();
 assert(!supports(start+45));assert(!auditReturnRunningHeads(world,...ports[0]).proved);negatives.push("missing actual steel");
 gap.setEnabled(true);world.updateSceneQueries();assert(supports(start+45));
 const at=start+45,ff=railFrame(ordered.at(at)),center=cartPose(ff);
 const barrier=label(world.createCollider(R.ColliderDesc.cuboid(.35,.45,.35).setTranslation(...center.toArray())),"test.obstruction");
 world.updateSceneQueries();
 assert.equal(sweep(ordered,at-2.5,at-.2),"test.obstruction");
 negatives.push("obstacle");
 world.removeCollider(barrier,false);world.updateSceneQueries();
 assert.equal(sweep(ordered,at-2.5,at-.2),null);
 // This is a bench test of a preselected fixed branch. No simulated switch
 // release. Propulsion and braking are the production RailCart's alone.
 const {createRailCart}=await load('rail-cart');
 const line={...stock,id:plan.id,homeM:3.6,routes:{main:ordered,siding:ordered},switchM:ordered.lengthM};
 let firstFault=null;
 const query=(a,b)=>{
   const n=Math.ceil(Math.abs(b-a)/.26);
   for(let i=0;i<n;i++){
    const s=a+(b-a)*i/n,t=a+(b-a)*(i+1)/n;
    const block=sweep(ordered,s,t)??(!supports(t)?"steel":null);
    if(block){firstFault??={s,t,block};return {freeM:Math.abs(s-a),blockerId:block};}
   }
   return {freeM:Math.abs(b-a),blockerId:null};
 };
 const cart=createRailCart(line,query,{fixedLane:"main",startM:line.homeM,speedLimitMps:1.15,
   localReverse:{minimum:()=>line.homeM,maxMps:1.15}});
 const trip=[];
 for(const sign of [1,-1]){
  if(sign===-1){assert(cart.input("brake"));assert(cart.input("reverse"));}
  const from=cart.view(),to=sign===1?ordered.berthM:line.homeM;
  let worst=0,steps=0;
  assert(cart.input("power"));
  do{
   const prev=cart.view();cart.step(1/60);const v=cart.view();steps++;
   worst=Math.max(worst,Math.abs(v.s-prev.s));
   assert(!firstFault&&!v.safetyInterventions&&v.reason!=="QUERY_FAULT"&&steps<30000,
    JSON.stringify({firstFault,steps,s:v.s,reason:v.reason}));
  }while(cart.view().v!==0||Math.abs(cart.view().s-to)>.1);
  cart.input("brake");
  const v=cart.view();assert(v.parked&&worst<=1.15/60+.000001);
  trip.push({sign,steps,startM:from.s,endM:v.s,travelM:Math.abs(v.s-from.s),maxStepM:worst,v:v.v});
 }
 assert.equal(world.getCollider(parked.handle),parked);
 const report={status:'PASS_ISOLATED_NATIVE_FIXED_BRANCH',scope:'Preselected single physical lane. Existing north berth to deep-hollow engineering hold, and reverse. No live points control or traffic admission.',
  ...summary,source:plan.sources,producer:sha('studio/forge/m02-intertie.ts'),
  sampleEnvironment:{runtime:process.version,rapier:R.version(),surfaceGridM:1,datum:'existing WindStars L0 metres'},
  seams,bearingRays:bearingRays.length,probes,headRays,maxErrorM,negatives,trip,
  acceptedNewTrafficM:0,stationsAdded:0,publicLinksAdded:0,liveTurnouts:'HOLD',productionWeb:'NOT RUN',android:'NOT RUN'};
 console.log(JSON.stringify(report,null,2));world.free();
}finally{await app.close()}
