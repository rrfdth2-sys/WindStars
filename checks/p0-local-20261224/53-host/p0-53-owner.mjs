// P0-53 host-owner integration check only. No independent activation script.
// Run on a disposable source copy after applying the host patch and its two dependencies.
import {createRequire} from "node:module";
import {resolve,dirname,relative} from "node:path";
import {readFileSync,existsSync} from "node:fs";
import {fileURLToPath,pathToFileURL} from "node:url";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const root=fileURLToPath(new URL("../",import.meta.url)),deps=process.env.WS_P0_53_DEPS||root;
const nr=createRequire(resolve(deps,"package.json")),ts=nr("typescript"),T=nr("three");
const {default:R}=await import(pathToFileURL(resolve(deps,"node_modules/@dimforge/rapier3d-compat/rapier.es.js")).href);
await R.init();assert.equal(R.version(),"0.17.3");
const sha=v=>createHash("sha256").update(v).digest("hex"),V=T.Vector3;
const used={},output={scope:"P0-53 owner + actual construction chain, injected actor inputs. Not a complete game or FPS result.",version:R.version(),sources:used,runs:[]};
const up=new V(0,1,0),down=new V(0,-1,0);
function run(mode){
 const env={VITE_WS_M02_UNIFIED:"1",VITE_WS_RECOVERY_SEALED_FORGE:"1"};
 for(const k of ["SEALED_CELLS","FINE_SEALED","SOLVER_REGIONS","LOCAL_INDEX","LOCAL_RAYS","DOCK_SWEEP","DOCK_LEAVES","FORGE_51"])
   env["VITE_WS_PRIVATE_P0_"+k]="1";
 if(mode!=="51")env.VITE_WS_PRIVATE_P0_FORGE_52="1";
 let B;
 const cache=new Map();
 function req(file){
   let k=resolve(root,file);if(!existsSync(k))k+=".ts";
   if(cache.has(k))return cache.get(k).exports;
   const rel=relative(root,k).replaceAll("\\","/"),src=readFileSync(k,"utf8").replace(/\r\n/g,"\n");used[rel]=sha(src);
   if(k.endsWith(".json"))return JSON.parse(src);
   const module={exports:{}};cache.set(k,module);
   const r=ts.transpileModule(src.replaceAll("import.meta.env","__flags"),{fileName:k,reportDiagnostics:true,
      compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}});
   assert(!r.diagnostics?.some(x=>x.category===ts.DiagnosticCategory.Error),rel);
   new Function("require","exports","module","__flags",r.outputText)(name=>name==="three"?T:name==="@dimforge/rapier3d-compat"?
     {__esModule:true,default:R}:req(resolve(dirname(k),name)),module.exports,module,env);
   if(rel==="studio/forge/p0-playable-forge.ts"){
     const attach=module.exports.installUndergroundChainOptIn;
     module.exports.installUndergroundChainOptIn=(...a)=>(B=attach(...a));
   }
   return module.exports;
 }
 const {mountRecoveredSealedForge}=req("src/cartography/m02-forge-co-install-recovery.local.ts"),
   {armSealedCells}=req("src/world/sealed-cells.ts"),o=req("src/world/p0-owner53.ts"),
   {railFrame,bogieOffsets}=req("src/cartography/rail-volume.ts"),{createRailCart}=req("src/cartography/rail-cart.ts");
 const w=new R.World({x:0,y:-9.81,z:0}),scene=new T.Scene(),owners=["m02.silver-foothills","m02.jade-mirror.intertie.passage","m02.ridge-tide"];
 const canvas={dataset:{m02Unified:JSON.stringify({owners})}};
 const body=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,98,115)),
  capsule=w.createCollider(R.ColliderDesc.capsule(.56,.3),body),controller=w.createCharacterController(.012),
  phys={world:w,body,capsule,controller};
 controller.enableSnapToGround(.31);controller.enableAutostep(.32,.22,false);
 controller.setMaxSlopeClimbAngle(.88);controller.setMinSlopeSlideAngle(.92);
 const ext=w.createCollider(R.ColliderDesc.cuboid(.5,.5,.5).setTranslation(80,90,120));ext.setEnabled(false);
 const prop=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(2,100,115).setGravityScale(0));
 const dynamic=w.createCollider(R.ColliderDesc.ball(.35),prop);
 const panels=mode==="guarded"?280:2,parked=[];
 for(let i=0;i<panels;i++){
   const rb=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(10+(i%15)*.18,80+Math.floor(i/15)*.06,100));
   w.createCollider(R.ColliderDesc.cuboid(.04,.025,.06),rb);parked.push({body:rb});
 }
 req("src/world/dock-sweep.ts").markSteel(parked);
 const hooks={};
 function inserted(k,token,names,args){
    const file="src/cartography/"+k+".ts",source=readFileSync(resolve(root,file),"utf8").replace(/\r\n/g,"\n");
    const ast=ts.createSourceFile(file,source,ts.ScriptTarget.ES2022,true),matches=[];
    function visit(x){if(ts.isIfStatement(x)&&x.expression.getText(ast)==="useForge52"&&x.getText(ast).includes(token))matches.push(x.getText(ast));ts.forEachChild(x,visit)}
    visit(ast);assert.equal(matches.length,1,file);
    const code=matches[0];hooks[file]=sha(code);
    const exec=ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
    new Function("useForge52","railActor53","liftActor53","expectVehicles53",...names,exec)(o.useForge52,o.railActor53,o.liftActor53,o.expectVehicles53,...args);
 }
 const cartIds=["service-lake","service-jade","service-tide","yard-mine","yard-passenger"];
 const actors=cartIds.map((id,i)=>({id,point:[i,90,108],next:[i,90,108],v:0,extent:3}));
 const lifts=[];
 if(o.useForge52){
   // Run the actual inserted host callbacks with explicit port doubles.
   // This exercises their wiring, not an unmounted passenger service.
   const services=cartIds.slice(0,3).map(id=>({map:()=>({dynamic:{vehicles:[{id}]}})}));
   inserted("m02-jade-mirror-entry","expectVehicles53",["world","services"],[w,services]);
   for(const a of actors.slice(0,3))if(mode!=="missing"||a!==actors[1]){
     const vehicle={view:()=>({v:a.v}),at:(_,delta)=>({position:delta===undefined?a.point:a.next})};
     inserted("m02-world-ride","railActor53",["world","lift","o","spec","obstacle","vehicle"],[w,undefined,{vehicleId:a.id},{},ext,vehicle]);
   }
   const roles=["passenger","mine"],travel={},drives={},site={contract:{vehicles:{}}};
   roles.forEach((role,i)=>{
     const a=actors[i+3];site.contract.vehicles[role]=a.id;
     const c=w.createCollider(R.ColliderDesc.cuboid(.5,.3,.4).setTranslation(...a.point));
     travel[role]={c:[c]};drives[role]={point:()=>({position:a.point}),at:()=>({position:a.next}),cart:{view:()=>({v:a.v,s:0})}};
   });
   inserted("m02-unified-yard.local","expectVehicles53",["host","site","roles","drives","rig"],[{phys},site,roles,drives,{travel}]);
   for(const x of [-12,12]){
     const center=[x,80,120],col=w.createCollider(R.ColliderDesc.cuboid(2.7,.07,1.8).setTranslation(...center));
     lifts.push(col);
     inserted("m02-loaded-lift-device","liftActor53",["world","c","g","datum","moving"],
       [w,{id:"test-lift-"+x,measuredRiseM:20,deckLengthM:5.4,deckWidthM:3.6},{center},()=>Object.values(col.translation()),[{col,size:[5.4,.14,3.6],direction:1}]]);
   }
 }
 mountRecoveredSealedForge({scene,phys,canvas});
 const sealed=JSON.parse(canvas.dataset.m02RecoveredForge);
 assert.equal(sealed.parts,52211);assert.equal(sealed.regions,10);assert.equal(sealed.routable,false);assert.equal(sealed.endBuffers,2);
 assert.equal(B.owned.length,7784);assert.equal(B.meshBounds.size,319);assert.equal(B.registry.cells.size,932);
 const solids=B.owned.map(h=>w.getCollider(h)),stops=B.buffers.map(h=>w.getCollider(h));
 const lane=B.line.routes.main,at=s=>railFrame(lane.at(s)),pt=s=>at(s).p.toArray();
 let visuals=0;scene.traverse(m=>{if(m.isInstancedMesh)visuals+=m.count});assert.equal(visuals,52211);
 const rec={mode,hooks,visuals,registered:solids.length,pins:stops.length,panels,samples:[],drive:[],activationReads:0,fullFallbackReads:0};
 output.runs.push(rec);
 function sample(label){
   const a=canvas.__p0SealedRead(),g=canvas.__p0Guard53?.();
   const count=solids.filter(c=>c.isEnabled()).length;
   assert.equal(a.active,count);assert(stops.every(c=>c.isValid()&&c.isEnabled()&&!c.isSensor()));
   assert(dynamic.isEnabled()&&!ext.isEnabled());
   rec.samples.push({label,active:count,steps:a.steps,reason:a.fallback,planned:g?.selected,halos:g?.halos,guardChecks:g?.checks,guardPlans:g?.plans,guardFallbacks:g?.fallbacks});
   return a;
 }
 function step(){
   w.step();const a=canvas.__p0SealedRead();rec.activationReads++;if(a.fallback)rec.fullFallbackReads++;
   if(mode!=="missing")assert.equal(a.fallback,"",a.fallback);
 }
 armSealedCells(phys,canvas);
 const initial=sample("initial");
 if(mode==="missing"){
   assert.equal(initial.active,7784);assert.equal(initial.fallback,"incomplete-roster");step();sample("missing owner stepped");
   rec.guard=canvas.__p0Guard53();w.free();return;
 }
 assert(!initial.fallback&&initial.active<7784);
 step();step();sample("ready");
 if(mode==="51"){assert(initial.active>=1791);w.free();return}
 const guard=canvas.__p0Guard53();assert(guard.bodies===panels+2&&guard.dynamics===1&&guard.vehicles===5&&guard.lifts===2);
 assert.equal(initial.active,2);
 if(mode==="domain"){
   actors[2].next=[32768,0,0];w.step();
   const a=sample("domain escape");assert(a.active===7784&&a.fallback==="out-of-domain-or-motion");
   rec.guard=canvas.__p0Guard53();w.free();return;
 }
 if(mode==="epoch"){
    const c=solids[0];const z=c.translation();c.setTranslation({x:z.x+.05,y:z.y,z:z.z});
    const a=sample("owned geometry edit");assert(a.active===7784&&a.fallback==="geometry-epoch");
    w.step();rec.guard=canvas.__p0Guard53();w.free();return;
 }
 const a=actors[2];let s=47.064978;
 const bodyShape=new R.Cuboid(1.7,(2.775-.352)/2,1.145),bodyPos=f=>new V(0,(2.775+.352)/2,0).applyQuaternion(f.q).add(f.p);
 const solid=c=>!c.isSensor()&&c.isEnabled()&&c.handle!==capsule.handle;
 function testDrive(s,mark,order,obstacle=false){
   const stats={wheel:0,sweep:0,overlap:0,failures:[]};
   a.point=pt(s);a.next=pt(s+.08);a.v=0;step();sample("approach "+s);
   let obst;if(obstacle){const p=bodyPos(at(50.7));obst=w.createCollider(R.ColliderDesc.cuboid(.35,.38,.35).setTranslation(p.x,p.y,p.z));w.updateSceneQueries()}
 function probe(a,b){const len=Math.abs(b-a),n=Math.max(1,Math.ceil(len/.26));let prev=at(a);const fail=why=>{if(stats.failures.length<8)stats.failures.push([a,b,why]);return {freeM:0,blockerId:why}};
 for(const axle of bogieOffsets)for(const side of [-.53,.53]){const f=at(b+axle),o=f.p.clone().addScaledVector(f.right,side).addScaledVector(up,.38);const h=w.castRayAndGetNormal(new R.Ray(o,down),.29,true,undefined,undefined,undefined,undefined,c=>B.steel.has(c.handle)&&c.isEnabled());stats.wheel++;if(!h||h.normal.y<.92||Math.abs(h.timeOfImpact-.174)>.024)return fail("support")}
 for(let j=1;j<=n;j++){const f=at(a+(b-a)*j/n),p=bodyPos(prev),q=bodyPos(f);stats.sweep++;if(w.castShape(p,prev.q,q.clone().sub(p),bodyShape,.022,1,true,undefined,undefined,undefined,undefined,solid))return fail("sweep");stats.overlap++;if(w.intersectionWithShape(q,f.q,bodyShape,undefined,undefined,undefined,undefined,solid))return fail("overlap");prev=f}
 return {freeM:len,blockerId:null};}

   const cart=createRailCart(B.line,probe,{fixedLane:"main",startM:s});
   assert(!cart.input("siding")&&cart.view().denied==="FIXED_LANE");assert(!cart.input("reverse")&&cart.view().denied==="ONE_WAY");
   assert(cart.input("power"));
   let braking=false,passed=false,peak=0;
   for(let k=0;k<310;k++){
     const prev=cart.view();if(!braking&&prev.s>=mark){braking=true;assert(cart.input(order))}
     cart.step(1/60);const t=cart.view();a.point=pt(t.s);a.next=pt(t.s+t.v/60);a.v=t.v;step();
     peak=Math.max(peak,t.v);if(prev.s<49.095&&t.s>=49.095&&t.v>0)passed=true;
     if(t.blockedBy||t.reason==="QUERY_FAULT"||braking&&t.v===0)break;
   }
   const t=cart.view();rec.drive.push({s,mark,order,obstacle,peak,passed,stats,final:[t.tick,t.s,t.v,t.reason,t.blockedBy]});
   if(obstacle){assert(t.blockedBy&&["sweep","overlap"].includes(t.blockedBy)&&t.s<50.7&&obst.isEnabled());w.removeCollider(obst,false);w.updateSceneQueries()}
   else{assert(braking&&t.v===0&&!t.blockedBy&&stats.failures.length===0);if(s<49)assert(passed)}
 }
 testDrive(s,49.6,"brake");testDrive(756.5,759,"emergency");testDrive(s,51,"brake",true);sample("cart");
 // Dispatch two distant vehicle inputs toward different ends, before the
 // character moves. Use no registry wake(), setMask() or direct owner writes.
 actors[0].point=pt(24);actors[0].next=pt(23.99);actors[0].v=-1;
 actors[1].point=pt(lane.lengthM-24);actors[1].next=pt(lane.lengthM-23.99);actors[1].v=1;
 step();sample("both end approaches");assert.deepEqual(canvas.__p0Guard53().halos,[true,true]);
 const rays=stops.map(c=>{const p=c.translation(),ray=new R.Ray({x:p.x,y:p.y+5,z:p.z},down);
   const h=w.castRay(ray,10,true,undefined,undefined,undefined,undefined,q=>q.handle===c.handle);assert.equal(h?.collider.handle,c.handle);return h.timeOfImpact});
 rec.bufferRays=rays;
 const f=at(454.186),p=f.p.clone().addScaledVector(f.right,1.5),dir=f.f.clone().setY(0).normalize();
 const origin=p.clone().addScaledVector(up,2),h=w.castRay(new R.Ray(origin,down),4,true,undefined,undefined,capsule,undefined,solid);
 assert(h);p.y=origin.y-h.timeOfImpact+.87;body.setTranslation(p,true);body.setNextKinematicTranslation(p);
 w.propagateModifiedBodyPositionsToColliders();w.updateSceneQueries();const p0=p.clone();
 let grounded=0;
 for(let i=0;i<40;i++){
    const d=dir.clone().multiplyScalar(i<34?.05:0).addScaledVector(down,.018);
    controller.computeColliderMovement(capsule,d);if(controller.computedGrounded())grounded++;
    p.add(controller.computedMovement());body.setNextKinematicTranslation(p);step();
 }
 rec.walk={grounded,steps:40,travel:p.clone().sub(p0).dot(dir),dy:p.y-p0.y};
 assert(grounded===40&&rec.walk.travel>1.3&&Math.abs(rec.walk.dy)<.45,JSON.stringify(rec.walk));sample("controller");
 rec.dock=canvas.__p0DockSweepRead();assert(rec.dock.reused>=panels*450);
 rec.guard=canvas.__p0Guard53();rec.solver=canvas.__p0SolverRead();rec.index=canvas.__p0LocalRead();
 assert(rec.solver.steps===rec.solver.restored&&rec.solver.bypass===0&&rec.guard.fallbacks===0);
 w.free();
}
try{for(const mode of ["51","missing","domain","epoch","guarded"])run(mode);output.status="PASS"}
catch(e){output.status="HOLD";output.error=String(e);console.error(e.stack?.split("\n").slice(0,5).join("\n"));process.exitCode=1}
console.log(JSON.stringify(output,null,2));
