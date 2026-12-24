// Same real host fixture as the no-art survey. Compare every simulation
// step and replay the identical native train probe with the art present.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {build} from 'esbuild';
import {pin,saves,url} from './m03-creekwind-host.local.mjs';
import {setup,fixture,counts,x,z,T,V,sha,inputs} from './m03-mirror-north-world.local.mjs';
import {walk,drive} from './m03-mirror-north-route.local.mjs';
import {checkSupports} from './m03-mirror-north-support.local.mjs';
const name='m03.mirror-north.moon-arc',old='m03.creekwind.cliff-fork';
const src='src/cartography/m03-mirror-north.local.ts';
const data=await setup('export {createMirrorNorth} from "./src/cartography/m03-mirror-north.local";');
const baseline=JSON.parse(read(process.argv[2]??'checks/m03-mirror-north/survey.public.json'));
assert.equal(baseline.status,'PASS_NATIVE_MIRROR_DRY_SURVEY');
for(const [p,digest] of Object.entries(baseline.files))assert.equal(sha(read(p)),digest,p);
async function gates(){
  const report={};
  for(const [mode,flag,host,unified,sealed,android,lookout,creek,enabled] of [
    ['default',undefined,true,'1','1','','','',false],['zero','0',true,'1','1','','','',false],
    ['invalid','true',true,'1','1','','','',false],['open','1',false,'1','1','','','',false],
    ['standalone','1',true,'','1','','','',false],['unsealed','1',true,'1','','','','',false],
    ['yard','1',true,'1','1','yard','','',false],['shaft','1',true,'1','1','shaft','','',false],
    ['river','1',true,'1','1','','on','',false],['creekOnly',undefined,true,'1','1','','','1',false],
    ['northOnly','1',true,'1','1','','','',true],['both','1',true,'1','1','','','1',true],
  ]){
    const r=await build({entryPoints:['src/main.ts'],format:'esm',bundle:true,write:false,platform:'browser',
      target:'es2022',minifySyntax:true,treeShaking:true,logLevel:'silent',
      define:{__WS_PRIVATE_CREEK__:String(host),__WS_PRIVATE_FACADES__:String(host),
        'import.meta.env.VITE_WS_PRIVATE_M03_MIRROR_NORTH':JSON.stringify(flag)??'undefined',
        'import.meta.env.VITE_WS_PRIVATE_M03_CREEKWIND_FORK':JSON.stringify(creek),
        'import.meta.env.VITE_WS_M02_UNIFIED':JSON.stringify(unified),
        'import.meta.env.VITE_WS_RECOVERY_SEALED_FORGE':JSON.stringify(sealed),
        'import.meta.env.VITE_WS_ANDROID_RAIL_PREVIEW':JSON.stringify(android),
        'import.meta.env.VITE_WS_M03_RIVER_LOOKOUT':JSON.stringify(lookout)},
      plugins:[{name:'both-real-entry-gates',setup(b){
        b.onResolve({filter:/.*/},a=>a.kind==='entry-point'||
          /m03-(mirror-north|creekwind-fork)\.local$|m02-android-preview-scope$/.test(a.path)?null:{path:a.path,external:true});
      }}]});
    const code=r.outputFiles[0].text;
    const row={arc:code.includes(name),creek:code.includes(old)};
    assert.equal(row.arc,enabled,mode);assert.equal(row.creek,creek==='1',mode);
    report[mode]=row;
  }
  return report;
}
function synthetic(m,xyz){
  // Convert only the memory fixture's region to the original L0 lake site.
  const keys=saves(m,xyz);
  for(const [k,v] of Object.entries(keys)){
    const d=JSON.parse(v);
    if(d.position){d.position.region='windstars.base.site.mirror';keys[k]=JSON.stringify(d)}
  }
  const map=new Map(Object.entries(keys));
  const store={get length(){return map.size},key:i=>[...map.keys()][i]??null,
    getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),
    removeItem:k=>map.delete(k),clear:()=>assert.fail('legacy reset')};
  const candidate=m.prepareV2Copy(store,url);
  candidate.confirm(true,[],candidate.book.data.position);
  assert.equal(map.get(m.copyPrefix+m.SLOT),keys[m.SLOT]);
  return ()=>{for(const [k,v] of Object.entries(keys))assert.equal(map.get(k),v);return Object.keys(keys).length};
}

function negative(f,camera){
  const {world,chunks,capsule}=f.phys;
  const errors={};
  for(const [type,expected] of [['miss','unsupported'],['foreign','unsupported'],['slope','unsupported'],
    ['drift','ground-changed'],['wet','wet'],['obstacle','blocked'],['duplicate','duplicate']]){
    let n=0;
    const proxy={chunks,capsule,world:{
      castRayAndGetNormal(...args){
        const hit=world.castRayAndGetNormal(...args);
        if(++n!==11)return hit;
        if(type==='miss')return null;
        if(type==='foreign')return {...hit,collider:capsule};
        if(type==='slope')return {...hit,normal:{y:.78}};
        if(type==='drift')return {...hit,timeOfImpact:hit.timeOfImpact+.03};
        return hit;
      },
      intersectionWithShape(...args){return type==='obstacle'?capsule:world.intersectionWithShape(...args)},
    }};
    const water=type==='wet'?{surface:(_x,_z,t)=>t===19.25?{}:null}:f.m.waters;
    const canvas={dataset:{}},scene=type==='duplicate'?f.scene:new T.Scene(),before=scene.children.length;
    const tick=f.a.createMirrorNorth(scene,proxy,canvas,water);
    tick(f.game.p,camera,0,false);tick(f.game.p,camera,0,false);
    const result=JSON.parse(canvas.dataset.m03MirrorNorth);
    assert.equal(result.status,'HOLD');assert.equal(result.reason,expected);
    assert.equal(scene.children.length,before);errors[type]=result.reason;
  }
  return errors;
}

function mount(f,detailed){
  const {phys,m,a,game,scene}=f;
  const snapshot=sha(phys.world.takeSnapshot()),before=counts(f);
  const camera=new T.PerspectiveCamera(),canvas={dataset:{}};
  let rays=0,boxes=0;
  const proxy={capsule:phys.capsule,chunks:new Map(),world:{
    castRayAndGetNormal(...args){rays++;return phys.world.castRayAndGetNormal(...args)},
    intersectionWithShape(...args){boxes++;return phys.world.intersectionWithShape(...args)},
  }};
  const tick=a.createMirrorNorth(scene,proxy,canvas,m.waters);
  const center=new V(x,3.373629,z);
  tick(game.p,camera,0,false);
  proxy.chunks=phys.chunks;
  tick(new V(0,0,0),camera,0,false);tick(game.p,camera,0,true);
  assert(!canvas.dataset.m03MirrorNorth&&rays===0&&boxes===0);
  const transitions=[];
  for(const [d,q,underground,next] of [[3,0,false,0],[10.5,0,false,0],[11.5,0,false,1],[10.5,0,false,1],
    [25,0,false,-1],[23,0,false,-1],[21,0,false,1],[13,1,false,0],[15.5,1,false,1],
    [30,1,false,-1],[4,1,false,0],[4,1,true,-1],[4,0,false,0]]){
    camera.position.copy(center);camera.position.z+=d;
    tick(game.p,camera,q,underground);
    const level=Number(canvas.dataset.m03MirrorNorthLod);
    assert.equal(level,next,JSON.stringify(canvas.dataset).slice(0,155));
    const root=scene.getObjectByName(name);
    let draws=0;root.traverseVisible(o=>{if(o.isMesh)draws++});
    assert.equal(draws,next===-1?0:2);
    transitions.push({d,q,underground,level,draws});
  }
  const state=JSON.parse(canvas.dataset.m03MirrorNorth);
  assert.equal(state.status,'VISUAL_ONLY');assert.equal(state.samples.length,19);
  const root=scene.getObjectByName(name);
  assert.equal(scene.children.filter(c=>c.name===name).length,1);
  const geometry=detailed?checkSupports(f,root):undefined;
  const refusals=detailed?negative(f,camera):undefined;
  const after=sha(phys.world.takeSnapshot());
  assert.equal(snapshot,after);assert.deepEqual(before,counts(f));
  return {
    tick(p){camera.position.copy(p);tick(p,camera,0,false)},
    report(){
      assert.equal(rays,19);assert.equal(boxes,1);assert.deepEqual(before,counts(f));
      return {state,rays,boxes,before,after:counts(f),snapshot,postMountSnapshot:after,transitions,geometry,refusals};
    },
  };
}
function physicalState(f){
  const c=[],b=[],world=f.phys.world;
  world.forEachRigidBody(v=>b.push([v.handle,v.translation(),v.rotation(),v.linvel(),v.angvel(),
    v.isSleeping(),v.isEnabled()]));
  world.forEachCollider(v=>c.push([v.handle,v.translation(),v.rotation(),v.isEnabled(),v.isSensor(),
    v.shapeType(),v.parent()?.handle??null,v.collisionGroups()]));
  return sha(JSON.stringify([b,c]));
}
function run(collect,on){
  const f=fixture(data);
  try{
    const initialPhysics=sha(f.phys.world.takeSnapshot()),initialState=physicalState(f);
    const protect=synthetic(f.m,f.game.p.toArray());
    const layer=on?mount(f,collect):undefined;
    const train=collect?drive(f):undefined;
    const {proof,trace}=walk(f,collect,layer?.tick);
    const keys=protect();
    const art=layer?.report();
    return {train,proof,trace,keys,art,initialPhysics,initialState,finalState:physicalState(f),finalPhysics:sha(f.phys.world.takeSnapshot())};
  }finally{f.phys.world.free()}
}

const gate=await gates(),cases=[];
// The first fresh Rapier world can have a distinct binary snapshot BEFORE
// art. Keep that OFF run and all its state checks. Only compare serialized
// bytes between worlds that also match byte-for-byte at the start.
const cold=run(true,false);
for(const [i,collect] of [true,false].entries()){
  const off=run(collect,false),on=run(collect,true);
  assert.deepEqual(off.proof,baseline.controls[i]);assert.deepEqual(on.proof,off.proof);
  assert.equal(off.initialState,on.initialState);assert.equal(off.finalState,on.finalState);
  assert.equal(off.initialPhysics,on.initialPhysics);
  assert.equal(off.finalPhysics,on.finalPhysics);
  if(collect){
    assert.deepEqual(cold.proof,off.proof);assert.deepEqual(cold.trace,off.trace);
    assert.deepEqual(cold.train,off.train);assert.equal(cold.keys,off.keys);
    assert.equal(cold.initialState,off.initialState);assert.equal(cold.finalState,off.finalState);
  }
  if(collect)assert.deepEqual(off.train,baseline.drive);
  assert.deepEqual(on.train,off.train);assert.equal(on.keys,off.keys);
  assert.equal(off.trace.length,on.trace.length);
  for(let k=0;k<off.trace.length;k++)assert.deepEqual(on.trace[k],off.trace[k],'tick '+k);
  cases.push({off:off.proof,on:on.proof,train:off.train,trainMatched:collect?true:undefined,
    legacySyntheticKeys:on.keys,equalTicks:on.trace.length,equalInitialPhysics:off.initialPhysics,
    equalInitialState:off.initialState,equalFinalState:off.finalState,equalFinalPhysics:off.finalPhysics,art:on.art});
}
const files={...inputs()};
for(const p of [src,'src/main.ts','tests/m03-mirror-north-route.local.mjs',
  'tests/m03-mirror-north-support.local.mjs','tests/m03-mirror-north-native.local.mjs'])files[p]=sha(read(p));
const result={status:'PASS_MIRROR_NORTH_NATIVE_CONTROL_PAIRS',scope:'Private native fixture. Main entry build gates, no browser. Same original track and earthworks. Native cart query limited to reserved envelope and measured rail heads. Synthetic keys only. Predicate test, no live star or boarding event.',
  pin,files,gate,coldOff:{initialPhysics:cold.initialPhysics,finalPhysics:cold.finalPhysics,
    initialState:cold.initialState,finalState:cold.finalState,trajectorySHA256:cold.proof.trajectorySHA256,
    equalTraceAndExposedState:true,binaryVariationBeforeArt:cold.initialPhysics!==cases[0].equalInitialPhysics},
  cases,browser:'NOT RUN',screenReview:'NOT RUN',android:'NOT RUN'};
if(process.argv[3])write(process.argv[3],JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({status:result.status,gate:Object.keys(gate).length,cases:cases.map(c=>[c.equalTicks,c.legacySyntheticKeys,c.off.minCapsuleToArtM]),
  geometry:cases[0].art.geometry.map(({links,...g})=>g),train:cases[0].train.minBoundM}));
