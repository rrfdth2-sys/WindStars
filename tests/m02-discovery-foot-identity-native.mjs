import assert from 'node:assert/strict';import {createServer} from 'vite';import * as T from 'three';
import {createRequire} from 'node:module';import {readFileSync} from 'node:fs';import {dirname,join} from 'node:path';
globalThis.document={createElement(){return {getContext(){return {createRadialGradient(){return {addColorStop(){}}}, fillRect(){}}}}}};
globalThis.location={origin:'https://appassets.androidplatform.net',pathname:'/index.html',href:'https://appassets.androidplatform.net/index.html',search:'',hash:''};
const rp=join(dirname(createRequire(import.meta.url).resolve('@dimforge/rapier3d-compat')),'rapier.es.js');
const s=await createServer({configFile:'vite.m02-world.config.ts',mode:'production',resolve:{alias:{'@dimforge/rapier3d-compat':rp}},appType:'custom',logLevel:'error',server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const R=(await s.ssrLoadModule(rp)).default;
 await R.init();const world=new R.World({x:0,y:-9.81,z:0}),scene=new T.Scene(),canvas={dataset:{}};
 const {Physics}=await s.ssrLoadModule('/src/physics.ts'),{excavation}=await s.ssrLoadModule('/src/cartography/excavation.ts');
 const {cellAt}=await s.ssrLoadModule('/src/cartography/cells.ts'),{waters}=await s.ssrLoadModule('/src/cartography/water/map.ts');
 const {atmosphere}=await s.ssrLoadModule('/src/sky.ts');atmosphere(scene);
 const phys=new Physics(),snapshots=[];
 const make=phys.shell.bind(phys);phys.shell=(vertices,indices,x,guard)=>{snapshots.push({vertices,indices,x});make(vertices,indices,x,guard);};
 excavation(scene,phys);phys.shell=make;phys.world.updateSceneQueries();
 const {mountSealedDiscovery}=await s.ssrLoadModule("/src/cartography/m02-discovery-sealed.ts");mountSealedDiscovery({scene,phys,canvas});
 const {createHash}=await import("node:crypto"),sha=b=>createHash("sha256").update(b).digest("hex");
 const rock=scene.getObjectByName("network/rock"),g=rock.geometry,p=g.attributes.position,idx=g.index;
 const fitted=snapshots.find(x=>x.x===0&&x.indices.length===idx.count&&x.vertices.length===p.array.length&&x.vertices.every((v,i)=>Math.fround(v)===p.array[i]));
 assert(fitted&&fitted.indices.every((v,i)=>v===idx.getX(i)),"render Rapier drift");
 const root=scene.getObjectByName("m02.discovery.dry-foot.sealed");
 const {DISCOVERY_FOOT_ANCHOR}=await s.ssrLoadModule('/src/cartography/m02-discovery-foot-shared.ts');
 const {WorldCore}=await s.ssrLoadModule('/src/world/world.ts');
 const {below}=await s.ssrLoadModule('/src/world/strata.ts');
 const host=Object.assign(Object.create(WorldCore.prototype),{phys,places:[],structures:[],origins:new Map()});
 for(const xyz of [[-88,-26,-158],[-89,-26,-159],[-86,-26,-158]]) host.origins.set(host.identify(new T.Vector3(...xyz)),new T.Vector3());
 const walkQa=process.env.WS_M02_DISCOVERY_WALK_TEST==="1";
 assert(root&&root.userData.portOpen===walkQa&&root.userData.newSaveIdentity===DISCOVERY_FOOT_ANCHOR);
 const oldPoints=[[-88,-26,-158],[-89,-26,-159],[-86,-26,-158]].map(xyz=>new T.Vector3(...xyz));
 const oldSaves=oldPoints.map(p=>host.locate(p,1));
 const oldSerialized=JSON.stringify(oldSaves);
 for(const [i,l] of oldSaves.entries()){const r=host.restore(l);assert(l.layer==='L-2'&&l.region!==DISCOVERY_FOOT_ANCHOR.region&&r?.distanceTo(oldPoints[i])<.001,JSON.stringify({l,r}));}
 const native=JSON.parse(readFileSync("checks/m02/discovery-dry-portal-fit.native.json"));
 const a=g.attributes.position.array;
 const old=JSON.parse(readFileSync("checks/m02/discovery-north-dry-original-door.native.json"));
 let n=a.length;
 while(n>0&&sha(Buffer.from(a.buffer,0,n*4))!==native.rockHash)n-=3;
 assert(n>0&&n<a.length&&a.length-n<300);
 const map={oldDryN:0,negativeWall:null};
 for(const v of [[-88,-26,-158],[-89,-26,-159],[-86,-26,-158]]){
  const [x,y,z]=v;const cell=cellAt(x,z);
  assert(cell?.id==="river-balcony"&&cell.layer==="L-2"&&!waters.sample({x,y:y+.6,z},0));
  const hit=phys.world.castRay(new R.Ray({x,y:y+.6,z},{x:0,y:-1,z:0}),2,true,undefined,undefined,phys.capsule);
  assert(hit&&Math.abs(hit.timeOfImpact-.6)<1e-4);map.oldDryN++;
 }
 const Q=T.Quaternion,V=T.Vector3,shape=phys.capsule.shape;
 // Aiming at the matching cut still hits the actual deliberate cap.
 const origin=new V(-87,-25.04,-158),delta=new V(0,0,4);
 const cap=phys.world.castShape(origin,new Q(),delta,shape,.022,1,true,undefined,undefined,phys.capsule);
 if(!walkQa){assert(cap&&cap.time_of_impact>0&&cap.time_of_impact<1);map.negativeWall=cap.time_of_impact;}
 const sealed=[];phys.world.forEachCollider(c=>{const p=c.translation();if(Math.abs(p.z+156)<1e-5&&Math.abs(p.x+87)<1e-5&&Math.abs(p.y+24.825)<.002)sealed.push(c)});
 assert.equal(sealed.length,Number(!walkQa));const removed=sealed[0];
 if(removed)assert(phys.world.castShape(origin,new Q(),delta,shape,.022,1,true,undefined,undefined,phys.capsule,undefined,c=>c.handle===removed.handle));
 // Opening the exact interlock only inside a disposable instance, not in
 // the published variant. Use the unchanged Rapier capsule, normal unfiltered.
 if(removed)phys.world.removeCollider(removed,false);phys.world.updateSceneQueries();
 const gate=new V(-65.48381204973381,-23.36963422987266,-160.5161879502662);
 const hitGate=phys.world.castShape(new V(-66,-23.13,-160),new Q(),new V(1,0,-1),shape,.022,1,true,undefined,undefined,phys.capsule,undefined,c=>new V().copy(c.translation()).distanceTo(gate)<.001);
 assert(hitGate&&hitGate.time_of_impact>0&&hitGate.time_of_impact<1);
 assert.equal(JSON.parse(canvas.dataset.m02Discovery).routeGrant,false);
 const route=JSON.parse(readFileSync("checks/m02/discovery-north-dry-corridor.survey.json")).chosen.chain.map(p=>new V(...p));
 const fittedWalk=[];let head=0;
 for(let i=1;i<route.length;i++)for(let j=0;j<8;j++)fittedWalk.push(route[i-1].clone().lerp(route[i],j/8));
 fittedWalk.push(route.at(-1));
 const actual=fittedWalk.map(p=>{
  const source=p.clone().add(new V(0,.40,0));
  const hit=phys.world.castRay(new R.Ray(source,new V(0,-1,0)),.55,true,undefined,undefined,phys.capsule);
  assert(hit&&Math.abs(hit.timeOfImpact-.4)<.085);
  return p.clone().add(new V(0,.4-hit.timeOfImpact+.95,0));
 });
 for(const seq of [actual,[...actual].reverse()])for(let i=1;i<seq.length;i++){
  const h=phys.world.castShape(seq[i-1],new Q(),seq[i].clone().sub(seq[i-1]),shape,.022,1,true,undefined,undefined,phys.capsule);
  assert(!h,JSON.stringify({i,xyz:seq[i-1].toArray(),hit:h?.time_of_impact}));head++;
 }
 const tested=actual.map(p=>p.clone().add(new V(0,-.95,0)));
 const scoped=tested.filter(p=>host.identify(p)===DISCOVERY_FOOT_ANCHOR.region);
 assert(scoped.length>160);
 for(const p of scoped){
  const at=host.locate(p,.4),restored=host.restore(at);
  assert.equal(at.layer,"L-2");
  assert(restored?.distanceTo(p)<.001,JSON.stringify({at,p,restored}));
  for(const rewrite of [{layer:'L0'},{xyz:[at.xyz[0],at.xyz[1]+.5,at.xyz[2]]},{xyz:[80,0,80]},{yaw:NaN}])
   assert.equal(host.restore({...at,...rewrite}),null);
 }
 assert.equal(JSON.stringify(oldSaves),oldSerialized);
 assert(oldSaves.every((l,i)=>host.restore(l)?.distanceTo(oldPoints[i])<.001));
 const disabled=Object.assign(Object.create(WorldCore.prototype),{phys:new Physics(),places:[],structures:[],origins:new Map()});
 const put=host.locate(scoped.at(-1),0);
 assert.equal(disabled.restore(put),null);
 disabled.phys.world.free();
 if(walkQa){
  const {Adventure}=await s.ssrLoadModule('/src/game.ts');
  const hero=new Adventure(scene,phys,{gate:{position:new V(999,0,999)},unlock(){}},()=>{},()=>{},p=>host.simulationDepth(p));
  const start=new V(-88,-26,-158);
  hero.warp(...start.toArray(),0);
  function runTo(target){
   let stop=false,i=0;
   for(;i<1300;i++){
    const dir=target.clone().sub(hero.p);dir.y=0;const d=dir.length();
    if(d<.19){stop=true;break;}
    dir.multiplyScalar((d<.4?.16:d<.8?.25:d<1.7?.41:.64)/d);
    host.beginDepthFrame();
    hero.tick(dir,false,false,0);
    assert(hero.p.y< -22&&hero.p.y> -27,JSON.stringify({target,step:i,at:hero.p,depth:host.simulationDepth(hero.p)}));
   }
   assert(stop,JSON.stringify({target,at:hero.p,steps:i}));return i;
  }
  let motionTicks=0;for(const p of [...route,...[...route].reverse(),start])motionTicks+=runTo(p);
  assert(motionTicks>100);
  assert.equal(host.simulationDepth(new V(-78,-25.20,-151)),null);
  assert.equal(host.simulationDepth(new V(-78,-13,-154)),null);
  assert.equal(host.simulationDepth(new V(-78,-25.1,-154).add(new V(0,.45,0))),null);
  const invalid=new V(-76,-24.8,-150);
  hero.warp(...invalid.toArray(),0);host.beginDepthFrame();hero.tick(new V(),false,false,0);
  assert(hero.p.distanceTo(invalid)>50,"Off-pavement void guard must still fire");
  console.log(JSON.stringify({realAdventureControlsRoundTrip:true,motionTicks,noGlobalUndergroundExpansion:true,oldVoidWarpPreserved:true}));
 }
 const identityRisk=fittedWalk.filter(p=>!cellAt(p.x,p.z)).length;
 assert(identityRisk>0,"known stable-identity gate vanished");
 console.log(JSON.stringify({runtime:walkQa?'PRIVATE_WALK_BOOT':'CAPPED_ALWAYS',trackGateToi:hitGate.time_of_impact,sameVisualAndCollision:true,originalPositionPrefixFloats:n,oldRockHash:old.rockHash??native.rockHash,
  newPrivateSaveIdentity:DISCOVERY_FOOT_ANCHOR,scopedAnchors:scoped.length,oldReadonlyAnchors:oldSaves.length,disabledRestore:'REJECTED',identityRisk,points:actual.length,capsuleCasts:head,map,reopening:'NOT RUN',fullGameplay:'NOT RUN'}));
 phys.world.free();world.free();
}finally{await s.close();}

