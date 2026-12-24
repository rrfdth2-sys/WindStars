// Native, offline integration for the existing private field snapshot. No browser,
// system save file, audio, GPU context, network or generated map substitute.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write,existsSync,mkdirSync,realpathSync,lstatSync} from 'node:fs';
import {resolve,join,dirname,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat/rapier.es.js';
export {T,R};
const req=createRequire(import.meta.url);
const {PNG,jpegjs}=req('../../node_modules/playwright-core/lib/utilsBundle.js');
export const repo=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
export const source=realpathSync(resolve(process.env.M04C_SOURCE||repo));
export const inputs=realpathSync(resolve(process.env.M04C_INPUTS||join(repo,'../inputs')));
export const assetRoot=join(inputs,'field-habitat-v1/web');
export const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
export const json=p=>JSON.parse(read(p));
export const round=n=>Number(n.toFixed(6));
export const inventory={
  'field-habitat-v1/districts.json':'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4',
  'return.json':'33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868',
  'shaft.json':'4677cfc2ae3910c69fa8c5bbf40c958051edca38982b0aa26a8a67cb614abd40',
  'flora.json':'6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c',
};
export function save(file,obj) {
  const p=resolve(repo,file),dir=dirname(p);
  assert(['.m04c-local','checks/m04-c'].some(d=>p.startsWith(resolve(repo,d)+sep)));
  const parts=relative(repo,dir).split(sep);
  let base=repo;
  for(const child of parts){
    base=join(base,child);
    if(!existsSync(base))mkdirSync(base);
    assert(!lstatSync(base).isSymbolicLink()&&realpathSync(base)===base);
  }
  write(p,JSON.stringify(obj,null,2)+'\n',{flag:'wx'});
}
export const privateEnv={PROD:true,DEV:false,
  ...Object.fromEntries(('M02_UNIFIED M02_WORLD M02_DUAL M02_THROUGH U01_JOINT U01_G U01_REGIONAL U01_NORTH U01_SIGHT U01_V2_COPY U01_G_MANUAL_LIFT U01_G_S43 M02_JADE_RETURN M02_UPLAND RECOVERY_SEALED_FORGE M02_UNIFIED_YARD M02_UNIFIED_YARD_DOCK M02_UNIFIED_YARD_BENCH M02_UNIFIED_YARD_SEAT M02_YARD_SHAFT_CLOSED_RECEIVER M02_YARD_SAFE_RELOAD')
    .split(' ').map(k=>['VITE_WS_'+k,'1'])),
  VITE_WS_U01_RETURN_MOUTH_PILOT:'lap',VITE_WS_U01_RETURN_COLD:inventory['return.json'],
  VITE_WS_M02_SHAFT_PIN:inventory['shaft.json'],
};
export const nativeURL='https://appassets.androidplatform.net/index.html';
const offlineFetch=globalThis.fetch;
function installOffline(){
  globalThis.window=new EventTarget();
  globalThis.self=globalThis;
  globalThis.location=new URL(nativeURL);
  // Record-only Canvas2D surface for the existing atlas and sign builders.
  globalThis.document={
    addEventListener(){},getElementById(){return this.createElement('canvas')},
    createElement(tag){
      assert.equal(tag,'canvas');
      const canvas={style:{},addEventListener(){},width:300,height:150};
      const context={canvas,createRadialGradient(){return {addColorStop(){}}},createLinearGradient(){return {addColorStop(){}}}};
      for(const name of 'fillRect strokeRect fillText strokeText beginPath moveTo lineTo arc fill stroke closePath clearRect save restore translate scale rotate rect bezierCurveTo quadraticCurveTo drawImage ellipse setLineDash'.split(' '))context[name]=()=>{};
      canvas.getContext=type=>{assert.equal(type,'2d');return context};
      return canvas;
    },
  };
  globalThis.Path2D=class {lineTo(){}moveTo(){}closePath(){}rect(){}};
  globalThis.ProgressEvent=class {constructor(type,init){this.type=type;Object.assign(this,init)}};
  globalThis.createImageBitmap=async blob=>{
    const data=Buffer.from(await blob.arrayBuffer());
    const pixels=data[0]===137?PNG.sync.read(data):data[0]===255?jpegjs.decode(data,{useTArray:true}):null;
    assert(pixels?.width&&pixels?.height&&pixels.data.length===pixels.width*pixels.height*4);
    return {width:pixels.width,height:pixels.height,data:pixels.data,m04sha:sha(data),close(){}};
  };
  globalThis.fetch=async arg=>{
    const name=typeof arg==='string'?arg:arg.url??arg.href;
    const resource=/^https:\/\/appassets\.androidplatform\.net\/e10b-assets\/objects\/([a-f0-9]{64}\.(?:gltf|bin|png|jpg))$/.exec(name);
    if(resource)return new Response(read(join(assetRoot,'e10b-assets/objects',resource[1])));
    if(name.startsWith('blob:nodedata:')||name.startsWith('data:image/'))return offlineFetch(arg);
    const transfer={'./v01f/return-closed.json':'return.json','./v01f/ridge-tide-site.json':'shaft.json'}[name];
    if(transfer)return new Response(read(join(inputs,transfer)));
    assert(/^\.\/v01f\/(?:b|facades|g)\/[\w-]+\.(?:json|png|glb)$/.test(name),'unexpected request '+name);
    return new Response(read(join(assetRoot,name)));
  };
}
const exportsList=[
  ['src/physics','initPhysics,Physics,step'], ['src/game','Adventure'],['src/land','height'],
  ['src/core/save','migrate,SLOT,OLD,ORIGINAL,RESTORE'],['src/core/u01-v2-copy','prepareV2Copy,copyPrefix'],
  ['src/cartography/active','districts,exteriorDistricts,instanceFeatures'],
  ['src/cartography/water/map','waters'],['src/cartography/m02-dual-entry','mountM02Landscape'],
  ['src/cartography/m02-world-entry','firstWorldRailInput'],['src/cartography/m02-earthwork-mount','mountM02Earthwork'],
  ['src/cartography/rail-line','compileFixedRailLane'],['src/cartography/rail-volume','railFrame'],['src/cartography/m02-vehicle-profile','SURFACE_PASSENGER_PROFILE'],
  ['src/cartography/paths','onSpan'],['src/cartography/ground-trace','liveFoundations'],
  ['src/nature','meadow'],['src/assets','Resources'],['src/world/scenery','scenery'],
  ['studio/forge/rustic-fronts','registerCottageYardKit'],['studio/forge/settlement-trial','mountSettlement'],
  ['studio/forge/rustic-lots','homesOf'],['src/resources/registry','queryAssets'],
];
export async function host({mode='',extra='',full=false}={}){
  for(const [file,pin] of Object.entries(inventory))assert.equal(sha(read(join(inputs,file))),pin,file);
  installOffline();
  const contents=exportsList.map(([p,key])=>'export {'+key+'} from "./'+p+'";').join('\n')+'\n'+
    (full?'export { WorldCore } from "./src/world/world";export { atmosphere } from "./src/sky";\n':'')+extra;
  const env={...privateEnv,VITE_WS_PRIVATE_M04_C:mode};
  const result=await build({
    stdin:{contents,resolveDir:source,loader:'ts'},format:'cjs',bundle:true,write:false,platform:'node',
    target:'node24',packages:'external',logLevel:'silent',metafile:true,
    define:{__WS_PRIVATE_CREEK__:'true',__WS_PRIVATE_FACADES__:'true','import.meta.env':JSON.stringify(env)},
    plugins:[{name:'m04-c-exact-donors',setup(b){
      b.onResolve({filter:/^\.\/(districts|surface-flora-compiled)\.json$/},a=>a.importer.endsWith('active.ts')?
        {path:join(inputs,a.path.includes('flora')?'flora.json':'field-habitat-v1/districts.json')}:null);
    }}],
  });
  const mod={exports:{}};
  // Only this local project bundle. Three's GLTFLoader and application code
  // must use the same ESM classes for the production instanceof checks.
  new Function('module','exports','require',result.outputFiles[0].text)(mod,mod.exports,
    name=>name==='three'?T:name==='@dimforge/rapier3d-compat'?R:req(name));
  const api=mod.exports;
  await api.mountM02Landscape();
  await api.initPhysics();
  return api;
}

export async function parseGlb(m,bytes){
  const resources=new m.Resources();
  resources.manager.setURLModifier(url=>{assert(url.startsWith('blob:nodedata:'));return url});
  const glb=await resources.gltf.parseAsync(new Uint8Array(bytes).buffer,'');
  glb.scene.traverse(node=>{
    if(!node.isMesh)return;
    for(const mat of [node.material].flat())if(mat.map)assert(mat.map.image?.m04sha,'texture decode');
  });
  return glb.scene;
}

export async function fixture(m,{full=false}={}){
  const scene=new T.Scene(),phys=new m.Physics();
  const readModel=async name=>parseGlb(m,read(join(assetRoot,name+'.glb')));
  const assets=await readModel('scenery');
  if(full)m.atmosphere(scene).quality(0);
  m.meadow(scene);
  const saveBook=m.migrate({open:[0,1],found:[5]});
  // Local baseline uses the native settlement and its door/garden hooks.
  // Full mode additionally constructs all WorldCore infrastructure.
  const world=full?new m.WorldCore(scene,phys,await readModel('pavilion'),assets,[],saveBook,()=>{},()=>{}):
    {tick(){},inside(){return false},interact(){return undefined}};
  const lod=m.scenery(scene,phys,assets);
  if(world.cavern?.artsReady)await world.cavern.artsReady;
  const {spec,floors,strips}=m.firstWorldRailInput();
  const farm=json(join(source,'studio/examples/m02/village-south-extension.route.json'));
  const farmwork=json(join(source,'studio/examples/m02/village-south-extension.earthwork.json'));
  const stop=farm.construction.stop;
  const rail=m.mountM02Earthwork(scene,phys,[...strips,...farmwork.strips],
    [...floors,{...stop,center:stop.platform.center,side:stop.platform.side}]);
  const station=floors.find(s=>s.id==='m02.creekwind-sw');
  assert(rail.floors.has(station.id));
  const game=new m.Adventure(scene,phys,{},()=>{});
  m.registerCottageYardKit(scene,assets);
  const release=await m.mountSettlement(scene,phys,world,true,{lod,player:game.p});
  const homes=m.homesOf(world),cw=m.exteriorDistricts.find(d=>d.id==='creekwind');
  assert.equal(homes.length,2);
  assert.equal(m.liveFoundations(world,cw).length,5);
  scene.updateMatrixWorld(true);
  game.warp(...station.center,0);
  for(let i=0;i<24;i++){game.tick(new T.Vector3(),false,false,0);world.tick(game.p)}
  assert(phys.grounded);
  return {m,scene,phys,world,game,cw,homes,rail,spec,farm,station,strips,lod,saveBook,release};
}
