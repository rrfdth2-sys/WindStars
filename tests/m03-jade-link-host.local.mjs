// Native harness for the unified Jade–Mirror owner. No document renderer,
// network, persisted saves, user models, sound playback or dispatch requests.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {build} from 'esbuild';

import {pin,T,R,sha,url} from './m03-creekwind-host.local.mjs';
export {pin,T,R,sha,url};
export const V=T.Vector3,root=resolve(process.env.M03_INPUTS??'../../inputs');
export const bank=JSON.parse(read('studio/examples/m02/jade-west-return.geometry.json')).construction.stops[0];
export const owner='m02.jade-mirror.intertie.passage';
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
  insertAdjacentHTML(place,html){assert.equal(place,'beforeend');this.innerHTML+=html}
  querySelector(key){
    if(!this.nodes.has(key)){
      assert(key==='output'||key.startsWith('[data-yard=')||key.match(/^\[data-m02="(board|forward|back|auto|exit)"\]$/),key);
      const e=new Element(key);
      if(key!=='output'){
        const kind=key.startsWith('[data-yard=')?'yard':'m02';
        e.dataset[kind]=key.split('"')[1];assert(this.innerHTML.includes(key.slice(1,-1)));
      }
      this.nodes.set(key,e);
    }
    return this.nodes.get(key);
  }
  getContext(tag){
    assert.equal(tag,'2d');
    return {fillRect(){},strokeRect(){},fillText(){},createRadialGradient(){return {addColorStop(){}}}};
  }
}
// This process has no app profile. Any attempted write by the yard fails.
export const reads=[];
Object.defineProperty(globalThis,'localStorage',{value:Object.freeze({
  getItem(k){reads.push(k);return null},get length(){return 0},key(){return null},
  setItem(){throw Error('unexpected host write')},removeItem(){throw Error('unexpected host deletion')},
  clear(){throw Error('unexpected host clear')},
})});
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
  'export {atmosphere} from "./src/sky";',
  'export {shieldBanks} from "./src/cartography/water/bank-roots";',
  'export {initPhysics,Physics,step} from "./src/physics";',
  'export {Adventure} from "./src/game";',
  'export {height} from "./src/land";',
  'export {meadow} from "./src/nature";',
  'export {waters,pool} from "./src/cartography/water/map";',
  'export {mountM02Landscape,openM02WorldRail} from "./src/cartography/m02-dual-entry";',
  'export {compileJadeReturn,mountJadeReturnInfrastructure} from "./src/cartography/m02-jade-west-return-entry";',
  'export {MINE_CART_PROFILE} from "./src/cartography/m02-vehicle-profile";',
  'export {railFrame} from "./src/cartography/rail-volume";',
  'export {buildInfrastructure} from "./src/cartography/roads";',
  'export {excavation} from "./src/cartography/excavation";',
  'export {galleries} from "./src/cartography/galleries";',
  'export {patchMineRock,recordMineRock} from "./src/cartography/m02-shaft-landscape";',
  'export {layout,networkId} from "./src/cartography/layout";',
  'export {districts} from "./src/cartography/active";',
  'export {WorldCore} from "./src/world/world";',
  'export {prepareV2Copy,copyPrefix} from "./src/core/u01-v2-copy";',
  'export {migrate,SaveBook,SLOT,OLD,ORIGINAL,RESTORE} from "./src/core/save";',
].join('\n');
const bundle=await build({stdin:{contents:entry,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,
  format:'cjs',platform:'node',target:'node24',packages:'external',logLevel:'silent',
  define:{__WS_PRIVATE_CREEK__:'true',__WS_PRIVATE_FACADES__:'true','import.meta.env':JSON.stringify(env)},
  plugins:[{name:'m03-jade-pins',setup(b){
    b.onResolve({filter:/^@dimforge\/rapier3d-compat$/},()=>({path:'@dimforge/rapier3d-compat/rapier.es.js',external:true}));
    b.onResolve({filter:/^\.\/(districts|surface-flora-compiled)\.json$/},a=>a.importer.endsWith('active.ts')?
      {path:resolve(root,a.path.includes('flora')?'flora.json':'field-habitat-v1/districts.json')}:null);
  }}]});
const mod={exports:{}};
new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,createRequire(import.meta.url));
export const m=mod.exports;
await m.mountM02Landscape();await m.initPhysics();

// Use the application's exact WorldCore methods and survey registry for
// these two regions. Unrelated interiors and asset-dependent props are omitted.
export async function open({surveyOnly=false}={}){
  const scene=new T.Scene(),phys=new m.Physics(),canvas=new Element('canvas'),d=canvas.dataset;
  const world=Object.assign(Object.create(m.WorldCore.prototype),
    {phys,origins:new Map(),markers:[],structures:[]});
  const game=new m.Adventure(scene,phys,{},()=>{}),toasts=[];
  let saves=0;
  m.atmosphere(scene);m.meadow(scene);
  if(m.waters.ports.length)m.shieldBanks(scene,m.waters);
  m.buildInfrastructure(scene,phys,new T.Group());
  for(const q of m.districts)world.origins.set(m.networkId(q.id),new V());
  for(const f of m.layout.features){
    const [x,y,z,layer]=f.points[0],id=m.networkId(f.id),at=new V(x,y,z);
    if(f.kind==='mark')world.markers.push({id,title:f.title,layer,at});
    if(['tunnel','portal','island','lift'].includes(f.kind))world.origins.set(id,at);
  }
  phys.fitNextMineShell(()=>({...m.patchMineRock(scene.getObjectByName('network/rock')),bound:m.recordMineRock}));
  m.excavation(scene,phys);m.galleries(scene,phys);
  if(surveyOnly){
    const {service,attest}=await m.mountJadeReturnInfrastructure({scene,phys,canvas});
    await attest();
    return {world,game,scene,phys,service,d};
  }
  const bones=new Map(),hero={root:new T.Group(),bone:n=>{
    if(!bones.has(n))bones.set(n,new T.Bone());return bones.get(n);
  }};
  const main=read('src/main.ts','utf8');
  assert(main.includes('phys.tickSeatedRail(q,time)')&&main.includes('phys.finishSeatedRail(q)'));
  const rail=await m.openM02WorldRail({scene,phys,game,hero,canvas,
    uiAvailable:()=>true,dryRail:()=>true,toast:s=>toasts.push(s),save:()=>saves++,
    clearFootInput:()=>{if(main.includes('game.resetFootActions()'))game.resetFootActions();else game.queue.length=0},
    seatedPhysics:(q,t)=>phys.tickSeatedRail(q,t),releasePhysics:q=>phys.finishSeatedRail(q)});
  // draw(1) places the real parked collision boxes. No WebGL draw call.
  function sync(){rail.restoreHero();rail.draw(1);rail.updateUI()}
  sync();
  function click(id){
    rail.updateUI();
    const sections=all.filter(e=>e.id==='m02-rail-controls'&&!e.hidden);
    assert.equal(sections.length,1);
    const b=sections[0].querySelector('[data-m02="'+id+'"]');
    assert(!b.hidden&&!b.disabled&&typeof b.onclick==='function',id);
    return b.onclick();
  }
  return {rail,game,world,d,phys,scene,click,sync,toasts,saves:()=>saves};
}
