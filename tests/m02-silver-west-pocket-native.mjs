// Live Rapier fixture at the exact surveyed world datum. No game/Android claim.
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import {readFileSync} from 'node:fs';
const field=process.argv[2];
assert(field);
const read=(name)=>JSON.parse(readFileSync(name));
const districts=read(field);
Object.assign(globalThis,{location:{search:"?studio=2"},
 sessionStorage:{getItem:()=>JSON.stringify({districts,id:"creekwind",start:districts.find(x=>x.id==="creekwind").start})}});
const es=join(dirname(createRequire(import.meta.url).resolve('@dimforge/rapier3d-compat')),'rapier.es.js');
const vite=await createServer({configFile:false,resolve:{alias:{'@dimforge/rapier3d-compat':es}},server:{middlewareMode:true},
  define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
try{
 const R=(await vite.ssrLoadModule(es)).default;await R.init();
 const T=await import('three'),world=new R.World({x:0,y:-9.81,z:0}),scene=new T.Scene(),parts=[];
 const {compileFixedRailLane}=await vite.ssrLoadModule('/src/cartography/rail-line.ts');
 const {mountRailTrack}=await vite.ssrLoadModule('/src/cartography/rail-fixed-track.ts');
 const {mountSilverWestPocket}=await vite.ssrLoadModule('/src/cartography/m02-silver-west-pocket.ts');
 const {composeRailServiceAtlas}=await vite.ssrLoadModule('/src/cartography/rail-service-atlas.ts');
 const {compileM02ThroughService}=await vite.ssrLoadModule('/src/cartography/m02-through-service.ts');
 const input=['mirror-lake','north-ring','silver-foothills'].map(n=>read('studio/examples/m02/'+n+'.route.json').map);
 const svc=await compileM02ThroughService(input,input.map(r=>r.id).reverse());
 const old=svc.line.routes.main;
 mountRailTrack(svc.line,[],()=>false,true,null,p=>parts.push(p),scene);
 const w=mountSilverWestPocket(scene,world,old,parts);
 if(process.env.M02_DUAL_END==="1"){
   const {mountMirrorTrunkPocket}=await vite.ssrLoadModule('/src/cartography/m02-mirror-trunk-pocket.ts');
   const {mountMirrorTrunkShore}=await vite.ssrLoadModule('/src/cartography/m02-mirror-trunk-shore.ts');
   const {composeM02ConstructionPockets}=await vite.ssrLoadModule('/src/cartography/m02-combine-pockets.ts');
   const e=mountMirrorTrunkPocket(scene,world,old,parts,mountMirrorTrunkShore);
   const both=composeM02ConstructionPockets(old,w.lane,w.shift,e.lane);
   assert(w.proof(0).proved&&e.proof().proved&&e.trial?.proof().proved);
   assert(w.stop.handle!==e.buffer.handle&&w.stop.isValid()&&e.buffer.isValid());
   for(const stop of svc.berths){
    assert(Math.hypot(...both.at(stop.sM+w.shift).position.map((v,i)=>v-old.at(stop.sM).position[i]))<1e-10);
   }
   for(let s=0;s<=old.lengthM;s+=.005){
    assert(Math.hypot(...both.at(s+w.shift).position.map((v,i)=>v-old.at(s).position[i]))<1e-10);
   }
   assert.throws(()=>composeM02ConstructionPockets(old,w.lane,w.shift+.01,e.lane),/require independent/);
   console.log(JSON.stringify({bothRunsM:both.lengthM,westM:w.shift,oldM:old.lengthM,eastM:e.lane.lengthM-old.lengthM,stops:svc.berths.length,
    separateRealCaps:true,threeNativeJoins:true,oldFiveMillimeterWorldSamplesUnchanged:true,production:'NOT RUN'}));
 }
 assert(w.innerPhysical&&w.farPhysical&&w.bearings===16&&w.proof(0).proved);
 assert.deepEqual(w.lane.at(w.shift).position,old.at(0).position);
 assert.deepEqual(w.lane.at(w.shift+3.6).position,old.at(3.6).position);
 assert.equal(composeRailServiceAtlas(svc.index,svc.order).stops.length,4);
 const witnesses=old.edges.slice(0,-1).map(e=>e.s1).filter(s=>!svc.seams.some(j=>Math.abs(j.railM-s)<=1e-6));
 for(const s of witnesses)for(const q of [s-.04,s,s+.04]){
   const a=old.at(q).position,b=w.lane.at(q+w.shift).position;
   assert(Math.hypot(...a.map((n,i)=>n-b[i]))<1e-10,"old witness world poses must not move");
 }
 const liveFailureM=14.755953903957376;
 const preflightM=witnesses.find(s=>s<liveFailureM+.08&&s>liveFailureM-2.15);
 assert(preflightM<w.shift&&preflightM+w.shift>w.shift,"old numeric ghost crossing reproduced");
 console.log(JSON.stringify({originalWitnesses:witnesses.length,misappliedLocalM:preflightM,actualCumulativeM:preflightM+w.shift,exactWorldProbeUnchanged:true}));

 assert(!scene.getObjectByName('m02.trunk.silver.foothill-west.01.closed-east'));
 assert(scene.getObjectByName('m02.trunk.silver.foothill-west.01.closed-southwest'));
 let samples=0;
 for(let j=Math.ceil(w.cap*500);j<w.shift*500-.01;j++){
   const s=j/500;
   assert(w.wheels(s),'live two-side axle arithmetic at '+s);
   samples++;
 }
 const pier=[];world.forEachCollider(c=>{if(w.name(c)?.endsWith('.pier.0.0'))pier.push(c);});
 assert.equal(pier.length,1);pier[0].setEnabled(false);world.updateSceneQueries();
 assert.equal(w.proof(0).reason,'MISSING_DRY_PIER');
 const head=[];world.forEachCollider(c=>{if(w.name(c)?.endsWith('.continuous-steel.0'))head.push(c);});
 assert.equal(head.length,1);
 world.removeCollider(head[0],false);world.updateSceneQueries();
 assert(!w.wheels(w.shift/2));
 console.log(JSON.stringify({scope:'actual native geometry fixture; no game rider',distanceM:w.shift,join:w.reads[0],
   samples,nativeWheelQueries:w.wheelReads(),bearings:w.bearings,missingPierAndSteelReject:true,innerPhysical:w.innerPhysical,farPhysical:w.farPhysical}));
 world.free();
} finally {await vite.close();}
