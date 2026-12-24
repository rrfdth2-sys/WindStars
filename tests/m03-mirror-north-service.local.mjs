// Exercise the actual four-berth Silver Foothills service, including its
// own Rapier shape queries, station support, transfer and stop control.
// No other rail service, browser, render callbacks, sounds or storage.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import {pin} from './m03-creekwind-host.local.mjs';
import {T,V,sha,root,bank,history,names,file,x,z,counts} from './m03-mirror-north-world.local.mjs';
import {walk} from './m03-mirror-north-route.local.mjs';
const here='tests/m03-mirror-north-service.local.mjs',art='src/cartography/m03-mirror-north.local.ts';
const fn='src/cartography/',startId='m02.silver-foothills.foot';
for(const [name,h] of Object.entries(pin))assert.equal(sha(read(resolve(root,name))),h);
const env={PROD:true,DEV:false,...Object.fromEntries([
  'M02_UNIFIED','M02_WORLD','M02_DUAL','M02_THROUGH','U01_JOINT','U01_G','U01_REGIONAL',
  'U01_NORTH','U01_SIGHT','U01_V2_COPY','U01_G_MANUAL_LIFT','U01_G_S43','M02_JADE_RETURN',
  'M02_UPLAND','RECOVERY_SEALED_FORGE','M02_UNIFIED_YARD','M02_UNIFIED_YARD_DOCK','M02_UNIFIED_YARD_BENCH',
  'M02_UNIFIED_YARD_SEAT','M02_YARD_SHAFT_CLOSED_RECEIVER','M02_YARD_SAFE_RELOAD',
].map(k=>['VITE_WS_'+k,'1'])),VITE_WS_U01_RETURN_MOUTH_PILOT:'lap',VITE_WS_U01_RETURN_COLD:pin['return.json'],
VITE_WS_M02_SHAFT_PIN:pin['shaft.json']};
const all=[];
// Canvas text and element layout are deliberately not rendered. Use only
// handlers registered by the running service, never fabricate their state.
class Element extends EventTarget{
  dataset={};style={};hidden=false;disabled=false;children=[];nodes=new Map();
  classList={toggle(){},add(){},remove(){}};
  constructor(tag){super();this.tag=tag;all.push(this)}
  setAttribute(k,v){this[k]=v}
  removeAttribute(k){delete this[k]}
  append(...args){this.children.push(...args)}
  prepend(...args){this.children.unshift(...args)}
  before(){} after(){} replaceChildren(...args){this.children=args}
  querySelector(key){
    if(!this.nodes.has(key)){
      assert(key==='output'||key.match(/^\[data-m02="(board|forward|back|auto|exit)"\]$/),key);
      const e=new Element(key);
      if(key!=='output'){e.dataset.m02=key.split('"')[1];assert(this.innerHTML.includes('data-m02="'+e.dataset.m02+'"'))}
      this.nodes.set(key,e);
    }
    return this.nodes.get(key);
  }
  getContext(tag){
    assert.equal(tag,'2d');
    return {fillRect(){},strokeRect(){},fillText(){},createRadialGradient(){return {addColorStop(){}}}};
  }
}
globalThis.window=new EventTarget();
globalThis.document=Object.assign(new Element('document'),{body:new Element('body'),createElement:n=>new Element(n),
  getElementById:k=>new Element(k)});
globalThis.Path2D=class{lineTo(){}moveTo(){}closePath(){}rect(){}};
globalThis.location=new URL('https://appassets.androidplatform.net/index.html');
globalThis.fetch=async n=>{
  const file={'./v01f/return-closed.json':'return.json','./v01f/ridge-tide-site.json':'shaft.json'}[n];
  assert(file);return new Response(read(resolve(root,file)));
};
const entry=[
  'export {initPhysics,Physics} from "./src/physics";',
  'export {Adventure} from "./src/game";',
  'export {height} from "./src/land";',
  'export {meadow} from "./src/nature";',
  'export {waters} from "./src/cartography/water/map";',
  'export {mountM02Landscape} from "./src/cartography/m02-dual-entry";',
  'export {openM02WorldRail} from "./src/cartography/m02-silver-foothills-entry";',
  'export {compileM02ThroughService} from "./src/cartography/m02-through-service";',
  'export {createMirrorNorth} from "./src/cartography/m03-mirror-north.local";',
].join('\n');
const bundle=await build({stdin:{contents:entry,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,
  format:'cjs',platform:'node',target:'node24',packages:'external',logLevel:'silent',
  define:{__WS_PRIVATE_CREEK__:'true',__WS_PRIVATE_FACADES__:'true','import.meta.env':JSON.stringify(env)},
  plugins:[{name:'m03-bank-pins',setup(b){
    b.onResolve({filter:/^@dimforge\/rapier3d-compat$/},()=>({path:'@dimforge/rapier3d-compat/rapier.es.js',external:true}));
    b.onResolve({filter:/^\.\/(districts|surface-flora-compiled)\.json$/},a=>a.importer.endsWith('active.ts')?
      {path:resolve(root,a.path.includes('flora')?'flora.json':'field-habitat-v1/districts.json')}:null);
  }}]});
const mod={exports:{}};
new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,createRequire(import.meta.url));
const m=mod.exports;
await m.mountM02Landscape();await m.initPhysics();
const specs=names.map(n=>JSON.parse(read(file(n,'route'))));
const service=await m.compileM02ThroughService([...specs].reverse().map(q=>q.map),specs.map(q=>q.map.id));
const lane=service.line.routes.main,origin=specs[0].construction.stop.platform.center;
const main=read('src/main.ts','utf8');
assert(main.includes('phys.tickSeatedRail(q,time)')&&main.includes('phys.finishSeatedRail(q)'));
const readControl=key=>{
  const items=all.filter(o=>Object.entries(key).every(([k,v])=>o.dataset[k]===v));
  assert.equal(items.length,1,JSON.stringify(key));return items[0];
};
function press(key){
  const node=readControl(key);
  assert(!node.hidden&&!node.disabled&&typeof node.onclick==='function',JSON.stringify(key));
  return node.onclick();
}
async function run(on,collect){
  all.length=0;document.body=new Element('body');
  const scene=new T.Scene(),phys=new m.Physics(),canvas=new Element('canvas'),d=canvas.dataset;
  const camera=new T.PerspectiveCamera(56,850/460,.07,950),game=new m.Adventure(scene,phys,{},()=>{});
  const f={scene,phys,game,m,lane},dt=1/60,zero=new V();
  const toasts=[],buttons=[],transfers=[],lodChanges=[];
  let saveRequests=0,elapsed=0,firstMount=null,lastLod,artTick;
  try{
    m.meadow(scene);
    const hero={root:new T.Group(),bone:()=>{throw Error('unexpected draw')}};
    if(on)artTick=m.createMirrorNorth(scene,phys,canvas,m.waters);
    const rail=await m.openM02WorldRail({scene,phys,game,hero,canvas,combined:true,
      claimBlocked:()=>false,uiAvailable:()=>true,dryRail:()=>true,
      toast:s=>toasts.push(s),save:()=>saveRequests++,
      clearFootInput:()=>{if(main.includes('game.resetFootActions()'))game.resetFootActions();else game.queue.length=0},
      seatedPhysics:(q,t)=>phys.tickSeatedRail(q,t),releasePhysics:q=>phys.finishSeatedRail(q)},false);
    const atlas=rail.map().atlas;
    assert.equal(atlas.id,'m02.silver-foothills');
    assert.equal(atlas.stops.length,4);
    const id=rail.map().dynamic.vehicles[0].id;
    const refresh=()=>rail.updateUI(true,false);
    const button=key=>{refresh();buttons.push(key);return press(key)};
    const click=name=>button({m02:name});
    const point=()=>({tick:elapsed,position:game.p.toArray(),phase:d.m02RidePhase,rev:+d.m02RideRevision,
      station:d.m02Station,s:rail.state().s,v:rail.state().v,grounded:phys.grounded,capsule:phys.capsule.isEnabled(),
      counts:counts(f),shapeQueries:+d.m02Queries,seams:d.m02SeamWitness});
    const layer=()=>{
      elapsed++;
      if(!artTick)return;
      const check=!firstMount&&game.p.distanceToSquared(new V(x,3.373629,z))<=27**2;
      const before=check?counts(f):null;
      // Use seat/foot position as the distance probe only. No image is produced.
      camera.position.copy(game.p);artTick(game.p,camera,0,false);
      if(!firstMount&&d.m03MirrorNorth){
        assert(check);const result=JSON.parse(d.m03MirrorNorth);
        assert.equal(result.status,'VISUAL_ONLY',JSON.stringify(result));assert.equal(result.samples.length,19);
        assert.deepEqual(counts(f),before);
        firstMount={tick:elapsed,position:game.p.toArray(),s:rail.state().s,counts:before,base:result.base};
      }
      if(d.m03MirrorNorthLod!==lastLod){
        lastLod=d.m03MirrorNorthLod;lodChanges.push([elapsed,+lastLod]);
      }
    };
    function foot(n){
      for(let i=0;i<n;i++){assert(!rail.tick(dt));game.tick(zero,false,false,Math.PI);layer()}
      refresh();assert(phys.grounded&&phys.capsule.isEnabled()&&rail.canBoard());
    }
    function transfer(aboard,station){
      refresh();assert.equal(d.m02Station,station);
      if(aboard){
        assert(rail.canBoard()&&!rail.busy());
        assert(click('board'));
      }else{
        assert(rail.mounted()&&rail.state().v===0);
        click('exit');
      }
      assert(rail.busy()&&!rail.mounted());assert(!phys.capsule.isEnabled());
      let n=0;
      while(aboard?!rail.mounted():rail.busy()){
        assert(++n<120);assert(rail.tick(dt));layer();
      }
      refresh();
      assert.equal(rail.map().dynamic.vehicles[0].id,id);
      assert.equal(phys.capsule.isEnabled(),!aboard);assert.equal(rail.busy(),aboard);
      assert.equal(d.m02Station,station);
      transfers.push(point());
    }
    function travel(goal){
      const target=service.berths.find(b=>b.id===goal).sM,start=rail.state().s,sign=Math.sign(target-start);
      assert(sign!==0);
      click('auto');refresh();assert(!readControl({m02Picker:'true'}).hidden);
      button({m02Mode:'AUTO'});button({m02Destination:goal});
      refresh();assert.equal(d.m02Target,goal);
      const trace=[];let last=start,peak=0,maxStep=0;
      for(let i=0;i<8500;i++){
        assert(rail.tick(dt));layer();
        const q=rail.state();
        assert(rail.mounted()&&!phys.capsule.isEnabled());
        if(q.blockedBy||q.safetyInterventions||q.reason==='QUERY_FAULT')throw Error(JSON.stringify(q).slice(0,450));
        const step=(q.s-last)*sign;assert(step>=-1e-6&&step<.16);
        peak=Math.max(peak,Math.abs(q.v));maxStep=Math.max(maxStep,step);
        trace.push([q.s,q.v,q.reason,...game.p.toArray()]);last=q.s;
        if(Math.abs(q.s-target)<.025&&q.v===0)break;
      }
      refresh();const stop=point();
      assert(Math.abs(stop.s-target)<.025&&stop.v===0&&stop.station===goal&&stop.shapeQueries>0,JSON.stringify(stop));
      return {goal,start,target,meters:Math.abs(stop.s-start),ticks:trace.length,peak,maxStep,stop,sha256:sha(JSON.stringify(trace))};
    }
    game.warp(origin[0],origin[1]+.015,origin[2],-Math.PI);foot(24);
    const start=point();assert.equal(start.station,startId);
    transfer(true,startId);
    const outbound=travel(bank);transfer(false,bank);
    const alight=point();assert(game.p.distanceTo(new V(...history.physical.alight))<.04);
    foot(24);
    const trip=walk(f,collect,()=>{assert(!rail.tick(dt));layer()});
    refresh();const returned=point();assert(rail.canBoard()&&returned.station===bank&&returned.v===0);
    transfer(true,bank);
    const back=travel(startId);transfer(false,startId);foot(24);
    const end=point();
    assert.deepEqual(transfers.map(q=>q.rev),[1,2,3,4]);
    assert.deepEqual(transfers.map(q=>q.capsule),[false,true,false,true]);
    assert.deepEqual(transfers.map(q=>q.phase),['ride','walk','ride','walk']);
    assert.equal(start.s,3.6);
    assert.equal(id,'m02.north-ring.cart');
    const [checks,error]=end.seams.split(',').map(Number);
    assert(checks>0&&error<.002&&end.shapeQueries>outbound.stop.shapeQueries);
    assert.equal(end.rev,4);assert.equal(end.station,startId);
    assert(game.p.distanceTo(new V(...start.position))<.05);
    assert.equal(saveRequests,4);assert.equal(toasts.length,0);
    assert.equal(!!firstMount,on);assert.equal(!!d.m03MirrorNorth,on);
    if(on){
      assert(firstMount.tick<outbound.stop.tick);
      assert.equal(lodChanges.at(-1)[1],-1);
      assert.equal(scene.children.filter(c=>c.name==='m03.mirror-north.moon-arc').length,1);
    }
    const protectedSite={lake:d.m02ProtectedWater,north:d.m02NorthProtected,foothills:d.m02FoothillsProtected};
    for(const h of Object.values(protectedSite))assert(/^[a-f0-9]{64}$/.test(h));
    return {physical:{owner:atlas.id,vehicle:id,protectedSite,start,transfers,outbound,alight,walk:trip.proof,
      returned,back,end,buttons,saveRequests,toasts},firstMount,lodChanges};
  }finally{phys.world.free()}
}
const cases=[];
for(const collect of [true,false]){
  const off=await run(false,collect),on=await run(true,collect);
  assert.deepEqual(off.physical,on.physical);
  cases.push({off,on});
}
const files=Object.fromEntries([here,'src/main.ts',art,'src/game.ts','src/physics.ts','src/land.ts','src/nature.ts',
  'tests/m03-mirror-north-route.local.mjs','tests/m03-mirror-north-world.local.mjs',
  ...['m02-silver-foothills-entry','m02-mirror-lake-entry','m02-world-ride','m02-dual-entry',
    'm02-through-service','rail-cart','m02-earthwork-mount'].map(n=>fn+n+'.ts'),
  ...names.flatMap(n=>['route','earthwork'].map(k=>file(n,k)))].map(p=>[p,sha(read(p))]));
const result={status:'PASS_ORIGINAL_NATIVE_SILVER_MIRROR_RETURN',pin,files,cases,
  scope:'Original single four-stop service and real registered callbacks in memory. Actual Adventure, vehicle, streamed terrain, service colliders, transfer and seated physics. Text and DOM stand-ins only, no rendered avatar or UI, no browser, no other services or complete scenery. Save notifications counted only. No award assertion.',
  touch:'NOT RUN',browser:'NOT RUN',screenReview:'NOT RUN',android:'NOT RUN'};
if(process.argv[2])write(process.argv[2],JSON.stringify(result,null,2)+'\n',{flag:'wx'});
for(const {on} of cases){
  const q=on.physical;
  console.log(result.status,q.vehicle,q.outbound.ticks,q.back.ticks,q.walk.ticks,q.end.s,q.end.v,
    q.end.shapeQueries,q.end.seams,on.firstMount.tick,on.firstMount.s,q.walk.minCapsuleToArtM);
}
