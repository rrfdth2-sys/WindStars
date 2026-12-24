// Offline test adapters. Use existing M02 Forge construction and M03 measured builders.
// No file in either parallel tree is written. Do not turn on any live runtime feature.
import {join,resolve} from 'node:path';
import {freemem} from 'node:os';
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {base,source,work,lib,verify,save,json,sha,hash} from './prepare.mjs';
import {withForge} from './forge-host.mjs';
import {recordCanvas} from './canvas-record.mjs';
import {installTap} from './runtime-tap.mjs';
import {T} from './three-loader.mjs';
import assert from 'node:assert/strict';

const section=process.argv[2];
assert(['m02','m03'].includes(section));
const root=join(base,'Codex-Parallel-20261224-0245',section==='m02'?'M02-Train-UX':'M03-Exploration-Art');
const inputs=join(base,'inputs'),fp=join(inputs,'field-habitat-v1','districts.json');
const pin={'field-habitat-v1/districts.json':'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4',
 'return.json':'33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868',
 'shaft.json':'4677cfc2ae3910c69fa8c5bbf40c958051edca38982b0aa26a8a67cb614abd40',
 'flora.json':'6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c'};
const files=section==='m02'?
 ['src/cartography/m02-yard-mine-preview.local.ts','src/cartography/m02-passenger-preview.ts','src/cartography/m02-vehicle-profile.ts',
  'src/cartography/m02-transfer-native-fixture.ts','src/cartography/m02-transfer-travel.ts','src/cartography/m02-transfer-ground.ts',
  'studio/forge/m02-transfer-site.ts','studio/forge/m02-transfer-civils.ts','studio/examples/m02/ridge-transfer.candidate.json',
  'studio/examples/m02/ridge-tide-link.candidate.json','tests/m02-yard-mine-presentation-native.local.mjs']:
 ['src/cartography/m03-creekwind-fork.local.ts','src/cartography/m03-mirror-north.local.ts','src/cartography/miner-lanterns.ts',
  'src/cartography/m03-river-lookout.local.ts','studio/forge/m03-ground-lookout.ts','tests/m03-creekwind-host.local.mjs',
  'tests/m03-creekwind-fork-native.local.mjs','tests/m03-mirror-north-native.local.mjs'];
const snapshot=()=>Object.fromEntries(files.map(k=>[k,sha(join(root,k))]));
const before=snapshot(),baseline=verify(),out=join(work,'private',section);
assert(!existsSync(join(out,'receipt.json')),'keep verified local capture');
assert(freemem()>1850*1048576,'HOLD low memory');
for(const [k,h] of Object.entries(pin))assert.equal(sha(join(inputs,k)),h,k);
const abs=(p)=>join(root,p);
const file=p=>readFileSync(abs(p),'utf8');
const binary=x=>hash(Buffer.from(JSON.stringify(x)));
const manifests=[],proof={};
let finalVisualScene;
installTap();const tap=globalThis.__ws;
function retain(name,node,info){
  assert(node&&node.isObject3D,name);
  node.updateWorldMatrix(true,true);
  const scene=new T.Scene(),copy=node.clone(true);
  node.matrixWorld.decompose(copy.position,copy.quaternion,copy.scale);
  copy.visible=true;scene.add(copy);scene.updateMatrixWorld(true);
  let meshCount=0;
  copy.traverse(o=>{if(o.isMesh){meshCount++;assert(o.visible&&!o.isSkinnedMesh&&!o.material.map,'select ordinary visual meshes only '+o.name);}});
  assert(meshCount>0);
  const b=new T.Box3().setFromObject(copy,true);
  assert(Number.isFinite(b.min.x+b.max.y+b.max.z));
  tap.tag(scene,name);tap.remember(scene);finalVisualScene=scene;
  manifests.push({id:name,originalName:node.name,source:info.source,version:before[info.source],...info,
    meshCount,gameAABB:[b.min.toArray(),b.max.toArray()],anchor:info.anchor??node.matrixWorld.elements.slice(12,15),
    worldMatrix:node.matrixWorld.toArray(),allowed:'isolated candidate only',routeGrant:false});
}
function offline(){
  recordCanvas();
  globalThis.Path2D=class {lineTo(){} moveTo(){} closePath(){} rect(){}};
  const make=globalThis.document.createElement;
  document.createElement=t=>Object.assign(make(t),{style:{},dataset:{},addEventListener(){}});
  document.addEventListener=()=>{};document.getElementById=()=>document.createElement('canvas');
  globalThis.window=new EventTarget();globalThis.location=new URL('https://appassets.androidplatform.net/index.html');
  globalThis.fetch=async k=>{
    const name={'./v01f/return-closed.json':'return.json','./v01f/ridge-tide-site.json':'shaft.json'}[k];
    assert(name,'offline lookup denied: '+k);
    return new Response(readFileSync(join(inputs,name)));
  };
  const flags=Object.fromEntries(['M02_UNIFIED','M02_WORLD','M02_DUAL','M02_THROUGH','U01_JOINT','U01_G','U01_REGIONAL','U01_NORTH',
    'U01_SIGHT','U01_V2_COPY','U01_G_MANUAL_LIFT','U01_G_S43','M02_JADE_RETURN','M02_UPLAND'].map(k=>[k,'1']));
  if(section==='m02')flags.PRIVATE_YARD_PRESENTATION='1';
  else for(const k of ['RECOVERY_SEALED_FORGE','M02_UNIFIED_YARD','M02_UNIFIED_YARD_DOCK','M02_UNIFIED_YARD_BENCH','M02_UNIFIED_YARD_SEAT','M02_YARD_SHAFT_CLOSED_RECEIVER','M02_YARD_SAFE_RELOAD'])flags[k]='1';
  flags.U01_RETURN_MOUTH_PILOT='lap';flags.U01_RETURN_COLD=pin['return.json'];flags.M02_SHAFT_PIN=pin['shaft.json'];
  const defined=Object.fromEntries(Object.entries(flags).map(([k,v])=>['import.meta.env.VITE_WS_'+k,JSON.stringify(v)]));
  return {root,mode:'production',define:{__WS_PRIVATE_CREEK__:'true',__WS_PRIVATE_FACADES__:'true',...defined},
    plugins:[{name:'ws-locked-offline-districts',enforce:'pre',resolveId(id,src){
      if(!src?.endsWith('/cartography/active.ts'))return null;
      if(id==='./districts.json')return fp;
      return id==='./surface-flora-compiled.json'?join(inputs,'flora.json'):null;
    }}]};
}
async function yard(load){
  const mod=n=>load('/src/'+n+'.ts');
  const R=(await load(join(source,'node_modules/@dimforge/rapier3d-compat/rapier.es.js').replaceAll('\\','/'))).default;
  await R.init();
  const {buildTransferSite}=await load('/studio/forge/m02-transfer-site.ts');
  const {forgeTransferCivils}=await load('/studio/forge/m02-transfer-civils.ts');
  const {privateTransferGround}=await mod('cartography/m02-transfer-ground');
  const {path,reserved}=await mod('land'),{waters}=await mod('cartography/water/map'),{withinWorld}=await mod('cartography/active');
  const recipe=json(abs('studio/examples/m02/ridge-transfer.candidate.json'));
  const pair=json(abs('studio/examples/m02/ridge-tide-link.candidate.json'));
  const donor=pair.map.runs.find(r=>r.id===recipe.source.mineLead);
  const topology='2b89badf33f4f38dc165e7f09c6733f5a3566af595e674db9384129279876090';
  const dep=buildTransferSite(recipe,donor,topology);
  const cold=json(join(inputs,'return.json')),shaft=json(join(inputs,'shaft.json')).site;
  const locked=new Set();
  for(const [x,z] of [...cold.cuts.flatMap(q=>q.cuts.map(v=>v.cell)),...shaft.halves])
    for(const i of [0,1])for(const j of [0,1])locked.add((x+i)+','+(z+j));
  for(const [x,z] of shaft.ground)locked.add(x+','+z);
  const guard=(x,z)=>locked.has(x+','+z)||!withinWorld(x,z)||reserved(x,z,.15)||path(x,z)<3.2||!!waters.surface(x,z,10.35);
  const {mountM02Landscape}=await mod('cartography/m02-dual-entry');
  let works,changed=0;
  await mountM02Landscape(retained=>{
    works=forgeTransferCivils(dep,recipe,retained,guard);
    const patched=privateTransferGround(works,guard)(retained);
    const {a,b,c,d}=works.bounds;
    for(let x=a;x<=b;x++)for(let z=c;z<=d;z++)if(Math.abs(retained(x,z)-patched(x,z))>1e-7){assert(!guard(x,z));changed++;}
    assert.equal(changed,165);
    return patched;
  });
  const {mountIsolatedTransfer,transferVehicleProfiles}=await mod('cartography/m02-transfer-native-fixture');
  const {makeNativeTransferTravel}=await mod('cartography/m02-transfer-travel');
  const scene=new T.Scene(),world=new R.World({x:0,y:-9.81,z:0});
  try{
    const rig=mountIsolatedTransfer(scene,world,dep,recipe,works,undefined,true,true,true,false,true);
    assert(!rig.soil&&!rig.points.donor&&rig.receiverBuffer?.isEnabled()&&!rig.receiverBuffer?.isSensor());
    const berths={};
    for(const role of ['passenger','mine']){
      const berth=role==='mine'?dep.contract.berths.mine.find(b=>b.zone==='platform'):dep.contract.berths.passenger[0];
      const lane=Object.values(dep.lanes).find(q=>q.run.id===berth.runId).lane;
      const sample=lane.at(berth.sM);
      rig.initial(role,sample,berth.facing);
      makeNativeTransferTravel(dep,world,rig,role,berth);
      berths[role]={run:berth.runId,point:sample.position,sM:berth.sM,facing:berth.facing};
    }
    world.updateSceneQueries();scene.updateMatrixWorld(true);
    const view=rig.mineVisual.view(),body=rig.travel.mine.c[0],p=body.translation();
    const posDelta=Math.hypot(...view.body.map((v,i)=>v-[p.x,p.y,p.z][i]));
    assert(posDelta<.002&&view.wheels===4&&view.gaugeM===1.06&&view.door===0&&view.bench&&!rig.travel.mine.shell[0].visible);
    assert.equal(view.bogies.length,2);
    let axleError=0;
    for(const b of view.bogies){
      const delta=b.center.map((v,i)=>v-b.rail[i]-b.normal[i]*(view.wheelRadiusM+view.headTopM));
      axleError=Math.max(axleError,Math.hypot(...delta));
    }
    assert(axleError<.00001);
    const physical=()=>binary([...rig.physical].map(([handle,tag])=>{
      const c=world.getCollider(handle);
      return [tag.id,c.translation(),c.rotation(),c.shapeType(),c.isEnabled(),c.isSensor()];
    }));
    const lockedHash=physical();
    const common={recipe:recipe.id,collision:'Existing native fixture owns collision. Visual export only.',unit:'m',lod:'native closed vehicle',
      gaugeM:1.06,terrain:'frozen transfer platform recipe',boundaries:'original profile, sill and native berth only'};
    for(const role of ['mine','passenger']){
      const profile=transferVehicleProfiles[role];
      assert.equal(profile.gaugeM,1.06);
      const obj=role==='mine'?rig.mineVisual.root:scene.getObjectByName(profile.id);
      retain('m02.'+role,obj,{...common,source:files[role==='mine'?0:1],profile,anchor:berths[role].point,berth:berths[role]});
    }
    const actor=world.createCollider(R.ColliderDesc.capsule(.56,.30).setTranslation(dep.deck.center[0],dep.deck.center[1]+.86,dep.deck.center[2]));
    world.updateSceneQueries();
    const berth=berths.mine;
    const line=Object.values(dep.lanes).find(q=>q.run.id===berth.run);
    const plate=rig.openBoarding('mine',line.lane.at(berth.sM),berth.facing);
    world.updateSceneQueries();const bench=rig.mineBenchReadback(actor);
    assert(bench?.benchSupported&&bench.standSupported&&bench.standingClear&&bench.torsoClear);
    assert(rig.closeBoarding(new Set([actor.handle])));world.removeCollider(actor,true);world.updateSceneQueries();
    assert.equal(lockedHash,physical());
    proof.yard={topology,sourceRecipeSHA256:before[files[8]],guardedVertices:locked.size,temporaryFixtureChanges:changed,
      profileGaugeM:view.gaugeM,wheels:view.wheels,maxBodyDeltaM:posDelta,maxAxleDatumDeltaM:axleError,benchSupported:true,
      torsoAndStandingClear:true,closedReceiver:true,doorRestored:true,physicalDigest:lockedHash,boardingPlateM:plate.length,colliders:world.colliders.len()};
    console.log('YARD',JSON.stringify(proof.yard));
  }finally{world.free();}
}

async function art(load){
  const mod=n=>load('/src/'+n+'.ts');
  const {mountM02Landscape}=await mod('cartography/m02-dual-entry');
  const {initPhysics,Physics}=await mod('physics');
  const {waters}=await mod('cartography/water/map');
  const {exteriorDistricts}=await mod('cartography/active');
  await mountM02Landscape();await initPhysics();
  // Positions used for streaming are drawn directly from the source alignment and site constant.
  const fork=exteriorDistricts.find(d=>d.id==='creekwind').ways.find(w=>w.id==='cw-west').points[0].slice(0,3);
  const arc=file(files[1]).match(/const center\s*=\s*new T.Vector3\(([^)]+)\)/)[1].split(',').map(Number);
  assert(arc.length===3&&arc.every(Number.isFinite));
  const {createCreekwindFork}=await mod('cartography/m03-creekwind-fork.local');
  const {createMirrorNorth}=await mod('cartography/m03-mirror-north.local');
  const configs=[
    ['fork','m03.creekwind.cliff-fork',files[0],fork,createCreekwindFork,'m03CreekwindFork','MOUNTED_VISUAL_ONLY'],
    ['arc','m03.mirror-north.moon-arc',files[1],arc,createMirrorNorth,'m03MirrorNorth','VISUAL_ONLY']
  ];
  for(const [code,id,source,pos,make,key,status] of configs){
    const phys=new Physics(),scene=new T.Scene(),camera=new T.PerspectiveCamera(),canvas={dataset:{}};
    try{
      const p=new T.Vector3(...pos);
      phys.stream(p);phys.world.step();phys.world.updateSceneQueries();camera.position.copy(p);
      const tick=make(scene,phys,canvas,waters);
      const counts=()=>[phys.world.colliders.len(),phys.world.bodies.len()];
      const beforeCount=counts();
      tick(p,camera,1,false);
      const test=JSON.parse(canvas.dataset[key]||'{}');
      console.log('SURVEY',code,test.status,test.reason||'',Object.keys(test));
      assert.equal(test.status,status);
      const root=scene.getObjectByName(id);
      assert(root&&root.visible);root.updateWorldMatrix(true,true);
      const anchor=root.position.toArray();
      for(const [level,d] of [['near',0],['middle',18]]){
        camera.position.copy(root.position);camera.position.z+=d;
        tick(p,camera,1,false);
        assert(root.visible&&root.getObjectByName(level).visible);
        retain('m03.'+code+'.'+level,root.getObjectByName(level),{source,anchor,recipe:id,unit:'m',
          terrain:'verified source site only',boundaries:'native bearings, scale and clearances, no relocation',collision:'visual only',lod:level,originalInspection:test});
      }
      tick(p,camera,1,true);assert(!root.visible);assert.deepEqual(counts(),beforeCount);
      proof[code]={nativeStatus:test.status,lod:['near','middle'],nativeUndergroundCull:true,
        frozenPhysics:true,colliders:beforeCount[0],bodies:beforeCount[1],bearingCount:test.bearings?.length??null,
        inspectionSHA256:binary(test)};
    }finally{phys.world.free();}
  }
}
process.env.NODE_ENV='production';
await withForge(section==='m02'?yard:art,offline());
tap.finish(finalVisualScene);
const summary=tap.inventory();assert.equal(summary.textures,0);
assert.equal(summary.rows,manifests.reduce((v,a)=>v+a.meshCount,0));
assert.deepEqual(before,snapshot());assert.deepEqual(baseline,verify());
mkdirSync(out,{recursive:true});
const metaSHA256={};
for(const [name,n] of Object.entries({meshes:summary.meshes,rows:summary.rows,mats:summary.materials,lights:summary.lights})){
  const path=join(out,name+'.jsonl');
  writeFileSync(path,tap.metadata(name,0,n).map(d=>JSON.stringify(d)+'\n').join(''));metaSHA256[name]=sha(path);
}
const geom=join(out,'geometry.bin');
const packet=tap.bytes(0,0,summary.bytes);assert.equal(packet.i,summary.data);
const data=Buffer.from(packet.body,'base64');assert.equal(data.length,summary.bytes);writeFileSync(geom,data);
const receipt={section,sourceDigests:before,baseline,entry:binary(before),metaSHA256,summary,dataSHA256:sha(geom),
  textureHashes:[],missedTextures:[],proof,production:false,routeGrant:false};
save('private/'+section+'/manifest.json',manifests);
save('private/'+section+'/receipt.json',receipt);
save('checks/forge-'+section+'.json',receipt);
console.log('CANDIDATE',section,summary.stats);
