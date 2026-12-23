// node tests/m03-creekwind-fork-native.local.mjs ../../inputs [new-receipt.json]
// Pinned, isolated native gameplay fixture. Never boots a browser or writes a live save.
import assert from 'node:assert/strict';
import {readFileSync as read, writeFileSync as write} from 'node:fs';
import {resolve} from 'node:path';
import {T,R,sha,pin,host,fixture,gates,saves,url} from './m03-creekwind-host.local.mjs';

const inputs = resolve(process.argv[2]??'../../inputs');
const gate = await gates();
const m = await host(inputs);
const name = 'm03.creekwind.cliff-fork';
const focus = new T.Vector3(293.55,21.12242,111.42);
const V = T.Vector3;
const flower = [
  [297.987060546875,20.222828521728516,118.34295654296875],
  [296.9583435058594,20.34785903930664,118.34883117675781],
  [298.1239929199219,20.207014694213868,118.35139465332031],
];
const marker = {receipt:'600c85993b9272e70a99b2725604f80397b5bbe6fa873a69a68649bfa9149075',
  at:[300.25,19.971499797821046,118.25],xyz:flower};
const plain = v=>v.toArray();
const closeXZ = (p,x,z)=>Math.hypot(p.x-x,p.z-z);
const counts = phys=>[phys.world.colliders.len(),phys.world.bodies.len()];
function ray(phys,x,y,z) {
  const hit = phys.world.castRayAndGetNormal(new R.Ray({x,y:y+.48,z},{x:0,y:-1,z:0}),.99,true,
    R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,phys.capsule);
  assert(hit);
  return {floor:y+.48-hit.timeOfImpact,ny:hit.normal.y};
}
function memory(data) {
  const map = new Map(Object.entries(data));
  return {get length(){return map.size},key:i=>[...map.keys()][i]??null,
    getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),
    removeItem:k=>map.delete(k),clear:()=>assert.fail('cleared legacy keys')};
}
function sampleLevel(root,side,bearings) {
  let draws=0,triangles=0,lights=0,instances=0,bytes=0;
  const mats = new Set();
  root.traverseVisible(o=>{
    if (o.isLight) lights++;
    if (!o.isMesh) return;
    assert(!o.castShadow && o.frustumCulled && !o.material.transparent);
    const g=o.geometry;
    draws++; mats.add(o.material.uuid);
    instances+=o.isInstancedMesh?o.count:0;
    triangles+=(g.index?.count??g.attributes.position.count)/3*(o.count??1);
    bytes+=Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,0)+
      (g.index?.array.byteLength??0)+(o.instanceMatrix?.array.byteLength??0);
  });
  assert.equal(lights,0);
  if(side<0) assert.equal(draws,0);
  else {
    assert.equal(instances,3);assert.equal(mats.size,2);assert.equal(draws,3);
    assert(triangles<=(side?360:720));
    // Check all transformed vertices against the same conservative clearance envelope.
    root.children[side].traverseVisible(o=>{
      if(!o.isMesh)return;
      const v=o.geometry.attributes.position;
      for(let i=0;i<(o.count??1);i++){
        const local=new T.Matrix4();
        if(o.isInstancedMesh)o.getMatrixAt(i,local);
        const mat=local.premultiply(o.matrixWorld),b=bearings[o.isInstancedMesh?i:1];
        for(let j=0;j<v.count;j++){
          const p=new V().fromBufferAttribute(v,j).applyMatrix4(mat);
          assert(closeXZ(p,b.x,b.z)<=.405*b.scale+.00001);
          assert(p.y>=b.base-.00001&&p.y<=b.base+1.18*b.scale);
        }
      }
    });
  }
  return {draws,triangles,lights,instances,materials:mats.size,geometryBytes:bytes};
}

function survey(f,root,bearings) {
  const {cw,phys,spec,farm}=f;
  const refs = cw.ways.flatMap(w=>w.points.slice(1).map((b,i)=>({w,b,a:w.points[i]})));
  const rocks=root.children[0].getObjectByName('strata');
  const margins=[];
  for(const [i,b] of bearings.entries()){
    const mat = new T.Matrix4();rocks.getMatrixAt(i,mat);mat.premultiply(rocks.matrixWorld);
    const v=rocks.geometry.attributes.position,skirt=[];
    for(let j=0;j<v.count;j++){
      if(v.getY(j)!==0)continue;
      const p=new V().fromBufferAttribute(v,j).applyMatrix4(mat);
      if(!skirt.some(v=>p.distanceTo(v)<1e-5))skirt.push(p);
    }
    assert.equal(skirt.length,8);
    const penetration=[];
    for(let k=0;k<skirt.length;k++)for(let j=0;j<16;j++){
      const p=skirt[k].clone().lerp(skirt[(k+1)%skirt.length],j/16);
      const {floor,ny}=ray(phys,p.x,p.y,p.z);
      assert(ny>=.94&&floor-p.y>.012&&floor-p.y<.18);
      assert(!m.waters.sample({x:p.x,y:floor+.03,z:p.z},10.35,.04));
      penetration.push(floor-p.y);
    }
    let closest=Infinity,way;
    for(const {w,b:end,a} of refs){
      const d=m.onSpan(b.x,b.z,a,end).d-w.width/2-.405*b.scale;
      if(d<closest){closest=d;way=w.id}
    }
    assert(Math.abs(closest-b.edge)<1e-7&&closest>=1);
    margins.push({way,edgeM:closest,rays:penetration.length,
      minEmbedM:Math.min(...penetration),maxEmbedM:Math.max(...penetration)});
  }
  // Terrain already includes the closed return and shaft cuts. Audit their
  // rail centerlines separately from the two local earthwork donors.
  const closed=JSON.parse(read(resolve(inputs,'return.json')));
  let minRail=Infinity,railSamples=0,nearest;
  const step=.05;
  for(const run of [...spec.runs,...farm.map.runs,...closed.sections]){
    const lane=m.compileFixedRailLane('main',run.edges,.16,6,0);
    for(let j=0;j<=Math.ceil(lane.lengthM/step);j++){
      const [x,y,z]=lane.at(Math.min(j*step,lane.lengthM)).position;railSamples++;
      for (const b of bearings) {
        const d=closeXZ(b,x,z)-.405*b.scale;
        if(d<minRail){minRail=d;nearest={run:run.id,xyz:[x,y,z]}}
      }
    }
  }
  const sweep=minRail-step-m.SURFACE_PASSENGER_PROFILE.halfSweepM;
  assert(sweep>1);
  const plants=[...cw.features,...JSON.parse(read(resolve(inputs,'flora.json')))];
  const flowerGap=Math.min(...bearings.flatMap(b=>plants.flatMap(a=>
    a.points.map(([x,,z])=>closeXZ(b,x,z)-.405*b.scale))));
  const markerGap=Math.min(...bearings.map(b=>closeXZ(b,marker.at[0],marker.at[2])-.405*b.scale-.46));
  assert(flowerGap>3&&markerGap>4);
  const known=ray(phys,...marker.at);
  assert(Math.abs(known.floor-marker.at[1])<.001);
  return {margins,waySegments:refs.length,minPathClearanceM:Math.min(...margins.map(b=>b.edgeM)),
    railSamples,nearest,railStepM:step,railCenterM:minRail,passengerHalfSweepM:m.SURFACE_PASSENGER_PROFILE.halfSweepM,
    sampledLateralMarginM:sweep,plantOriginGapM:flowerGap,markerGapM:markerGap,priorMarkerGroundY:known.floor};
}

function probeFailures(f,camera) {
  const {phys,game,scene}=f;
  const fault={};
  for(const [test,expected] of [['missing','support'],['steep','support'],['wrong-owner','support'],
    ['off-survey','survey-or-water'],['overhead','blocked'],['duplicate','duplicate']]){
    let n=0;
    const world={
      colliders:phys.world.colliders,bodies:phys.world.bodies,
      castRayAndGetNormal(...args) {
        const hit=phys.world.castRayAndGetNormal(...args);
        if(++n!==14)return hit;
        if(test==='missing')return null;
        if(test==='steep')return {...hit,normal:{y:.7}};
        if(test==='wrong-owner')return {...hit,collider:phys.capsule};
        if(test==='off-survey')return {...hit,timeOfImpact:hit.timeOfImpact-.03};
        return hit;
      },
      intersectionWithShape(...args){
        return test==='overhead'?phys.capsule:phys.world.intersectionWithShape(...args);
      },
    };
    const canvas={dataset:{}};
    const parent=test==='duplicate'?scene:new T.Scene();
    const before=parent.children.length;
    const tick=m.createCreekwindFork(parent,{world,chunks:phys.chunks,capsule:phys.capsule},canvas);
    tick(game.p,camera,0,false);
    const status=JSON.parse(canvas.dataset.m03CreekwindFork);
    assert.equal(status.status,'HOLD',test);assert.equal(status.reason,expected,test);
    assert.equal(parent.children.length,before);
    fault[test]=status.reason;
  }
  return fault;
}

function mount(f) {
  const {phys,game,scene}=f,canvas={dataset:{}},camera=new T.PerspectiveCamera();
  const initial=sha(phys.world.takeSnapshot());
  let rays=0,shapes=0;
  const world={
    colliders:phys.world.colliders,bodies:phys.world.bodies,
    castRayAndGetNormal(...args){rays++;return phys.world.castRayAndGetNormal(...args)},
    intersectionWithShape(...args){shapes++;return phys.world.intersectionWithShape(...args)},
  };
  const tick=m.createCreekwindFork(scene,{world,chunks:phys.chunks,capsule:phys.capsule},canvas);
  camera.position.copy(focus);
  tick(new V(),camera,0,false);tick(game.p,camera,0,true);
  assert(!canvas.dataset.m03CreekwindFork&&rays===0&&shapes===0);
  tick(game.p,camera,0,false);
  const result=JSON.parse(canvas.dataset.m03CreekwindFork);
  assert.equal(result.status,'MOUNTED_VISUAL_ONLY');
  assert.deepEqual(result.before,result.after);assert.deepEqual(result.before,counts(phys));
  assert.equal(result.bearings.length,3);
  const root=scene.getObjectByName(name);
  const lod=[];
  for(const [distance,quality,below,expected] of [
    [0,0,false,0],[9.5,0,false,0],[11,0,false,1],[9.5,0,false,1],
    [23,0,false,-1],[21,0,false,-1],[18,0,false,1],[10,1,false,0],
    [14.2,1,false,1],[29,1,false,-1],[4,0,false,0],[4,0,true,-1],[4,0,false,0],
  ]) {
    camera.position.copy(focus);camera.position.z+=distance;
    tick(game.p,camera,quality,below);
    assert.equal(Number(canvas.dataset.m03CreekwindForkLod),expected);
    assert.equal(root.visible,expected!==-1);
    lod.push({distance,quality,below,level:expected,...sampleLevel(root,expected,result.bearings)});
  }
  const surveyResults=survey(f,root,result.bearings);
  const refusals=probeFailures(f,camera);
  const after=sha(phys.world.takeSnapshot());
  assert.equal(initial,after,'mount altered the Rapier snapshot');
  return {
    step() {camera.position.copy(game.p);tick(game.p,camera,0,false)},
    report() {
      assert.equal(rays,39);assert.equal(shapes,3);
      return {...result,rays,shapes,lod,refusals,survey:surveyResults,snapshotBefore:initial,snapshotAfter:after};
    },
  };
}

function run(active) {
  const f=fixture(m),{station,game,phys,cw,strips}=f;
  const legacy=saves(m,game.p.toArray());
  const store=memory(legacy),copy=m.prepareV2Copy(store,url);
  const start=game.p.clone(),before=counts(phys);
  const update=active?mount(f):null;
  copy.confirm(true,[],copy.book.data.position);
  assert.equal(store.getItem(m.copyPrefix+m.SLOT),legacy[m.SLOT]);
  const trace=[],keys=[],airFrames=[];
  const apron=strips.find(s=>s.id==='m02.creekwind-sw.apron').rows
    .map(({left:a,right:b})=>a.map((v,i)=>(v+b[i])*.5));
  const main=cw.ways.find(w=>w.id==='cw-main').points;
  const west=cw.ways.find(w=>w.id==='cw-west').points;
  assert.deepEqual(main[80],west[0]);assert.deepEqual(main[80],[296,20.624,113,'L0']);
  // The apron, historic flower trace and surveyed way knots are actual inputs.
  // [299,115] is the tested intermediate dry-ground turn, no new paving.
  const out=[...apron.filter((_,i)=>i%4===0),[299,m.height(299,115),115],...flower,
    main[75],main[80],west[3],west[7],west[10]];
  assert.deepEqual(out[12],apron.at(-1));
  const targets=[...out,...out.slice(0,-1).reverse(),station.center];
  const p=game.p,dir=new V();
  let walls=0,wet=0,dist=0,minGap=Infinity,maxDelta=0;
  function move() {
    const previous=p.clone();
    game.tick(dir,false,false,0);update?.step();
    const delta=p.distanceTo(previous);
    maxDelta=Math.max(maxDelta,delta);dist+=delta;
    assert(delta<.15&&!game.fly&&!game.climb&&!game.swim&&phys.capsule.isEnabled());
    if(!phys.grounded)airFrames.push({tick:trace.length+1,xyz:plain(p),aboveGroundM:p.y-ray(phys,p.x,p.y,p.z).floor});
    walls+=Number(phys.wall);wet+=Number(!!m.waters.sample({x:p.x,y:p.y+.08,z:p.z},10.35,.04));
    trace.push([...plain(p),phys.grounded,phys.wall,game.action]);
  }
  for(const [i,[x,,z]] of targets.entries()){
    let frames=0;
    while(closeXZ(p,x,z)>.11){
      assert(++frames<400,'stalled at target '+i);
      dir.set(x-p.x,0,z-p.z).normalize().multiplyScalar(.56);
      move();
    }
    assert(phys.canStand(p));
    keys.push({goal:[x,z],xyz:plain(p),tick:trace.length,distanceM:dist,grounded:phys.grounded});
  }
  dir.set(0,0,0);for(let n=0;n<24;n++)move();
  const end=plain(p);
  assert(phys.grounded&&p.distanceTo(start)<.2&&dist>70&&walls===0&&wet===0);
  assert(airFrames.length<=3&&airFrames.every(f=>Math.abs(f.aboveGroundM)<.045));
  for(const [k,v] of Object.entries(legacy))assert.equal(store.getItem(k),v);
  const layer=update?.report();
  if(layer) {
    for(const [x,,z] of trace)for(const b of layer.bearings)
      minGap=Math.min(minGap,closeXZ(b,x,z)-.405*b.scale-phys.capsule.radius());
    assert(minGap>1);
    layer.minPlayerCapsuleGapM=minGap;
  }
  const stats={start:plain(start),end,station:station.id,returnDeltaM:p.distanceTo(start),
    ticks:trace.length,distanceM:dist,maxDeltaM:maxDelta,walls,wet,airFrames,
    legacyKeysPreserved:Object.keys(legacy).length,isolatedCopy:true,countsBefore:before,countsAfter:counts(phys),
    trajectorySHA256:sha(JSON.stringify(trace))};
  phys.world.free();
  return {stats,keys,layer,trace};
}
const off=run(false),on=run(true);
assert.deepEqual(on.stats,off.stats);
assert.deepEqual(on.keys,off.keys);
assert.equal(on.trace.length,off.trace.length);
for(let i=0;i<off.trace.length;i++)assert.deepEqual(on.trace[i],off.trace[i],'state differs at tick '+i);
const files=['src/main.ts','src/cartography/miner-lanterns.ts','src/cartography/m03-creekwind-fork.local.ts',
  'src/physics.ts','src/game.ts','src/land.ts','src/cartography/m02-dual-entry.ts',
  'tests/m03-creekwind-host.local.mjs','tests/m03-creekwind-fork-native.local.mjs'];
const receipt={status:'PASS_M03_CREEKWIND_FORK_NATIVE',scope:'Node native Adventure.tick / Physics.move, unified terrain and original Creekwind + farm earthworks only. No train, full scene, browser, or device.',
  sourceSHA256:Object.fromEntries(files.map(p=>[p,sha(read(p))])),versions:{node:process.version,three:T.REVISION,rapier:R.version()},
  pin,marker,entryChunkPresent:gate,off:off.stats,on:on.stats,equalTicks:on.trace.length,
  checkpoints:on.keys,visual:on.layer,web:'NOT RUN',android:'NOT RUN'};
if(process.argv[3])write(resolve(process.argv[3]),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({status:receipt.status,off:off.stats,on:on.stats,visual:on.layer.survey,
  rays:on.layer.rays,shapes:on.layer.shapes,closestCapsuleM:on.layer.minPlayerCapsuleGapM}));
