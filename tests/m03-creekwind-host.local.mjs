// Native, local-only host for the Creekwind fork. Keep the app's production
// terrain setup and Rapier code. No browser, WebGL, real storage or network.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {build} from 'esbuild';

const require = createRequire(import.meta.url);
export const T = require('three');
export const R = require('@dimforge/rapier3d-compat/rapier.es.js').default;
export const sha = b => createHash('sha256').update(b).digest('hex');
export const url = 'https://appassets.androidplatform.net/index.html';
export const pin = {
  'field-habitat-v1/districts.json':'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4',
  'return.json':'33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868',
  'shaft.json':'4677cfc2ae3910c69fa8c5bbf40c958051edca38982b0aa26a8a67cb614abd40',
  'flora.json':'6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c',
};
const env = { PROD:true, DEV:false,
  ...Object.fromEntries([
    'M02_UNIFIED','M02_WORLD','M02_DUAL','M02_THROUGH','U01_JOINT','U01_G',
    'U01_REGIONAL','U01_NORTH','U01_SIGHT','U01_V2_COPY','U01_G_MANUAL_LIFT',
    'U01_G_S43','M02_JADE_RETURN','M02_UPLAND','RECOVERY_SEALED_FORGE',
    'M02_UNIFIED_YARD','M02_UNIFIED_YARD_DOCK','M02_UNIFIED_YARD_BENCH',
    'M02_UNIFIED_YARD_SEAT','M02_YARD_SHAFT_CLOSED_RECEIVER','M02_YARD_SAFE_RELOAD',
  ].map(k=>['VITE_WS_'+k,'1'])),
  VITE_WS_U01_RETURN_MOUTH_PILOT:'lap', VITE_WS_U01_RETURN_COLD:pin['return.json'],
  VITE_WS_M02_SHAFT_PIN:pin['shaft.json'],
};
const entry = `
export {initPhysics,Physics,step} from "./src/physics";
export {Adventure} from "./src/game";
export {migrate,SLOT,OLD,ORIGINAL,RESTORE} from "./src/core/save";
export {prepareV2Copy,copyPrefix} from "./src/core/u01-v2-copy";
export {height} from "./src/land";
export {waters} from "./src/cartography/water/map";
export {mountM02Landscape} from "./src/cartography/m02-dual-entry";
export {firstWorldRailInput} from "./src/cartography/m02-world-entry";
export {mountM02Earthwork} from "./src/cartography/m02-earthwork-mount";
export {exteriorDistricts} from "./src/cartography/active";
export {onSpan} from "./src/cartography/paths";
export {compileFixedRailLane} from "./src/cartography/rail-line";
export {SURFACE_PASSENGER_PROFILE} from "./src/cartography/m02-vehicle-profile";
export {createCreekwindFork} from "./src/cartography/m03-creekwind-fork.local";`;

export async function host(inputs) {
  for (const [n,expected] of Object.entries(pin)) assert.equal(sha(read(resolve(inputs,n))),expected,n);
  // The atlas and the art module initialize icons/gradients at import. No
  // screen, icons, visual output or input events are asserted in this fixture.
  globalThis.window = new EventTarget();
  globalThis.document = {
    addEventListener(){}, getElementById(){return this.createElement('canvas')},
    createElement(tag){
      assert.equal(tag,'canvas');
      return {style:{},addEventListener(){},getContext(){
        return {createRadialGradient(){return {addColorStop(){}}},fillRect(){}};
      }};
    },
  };
  globalThis.Path2D = class {lineTo(){} moveTo(){} closePath(){} rect(){}};
  globalThis.location = new URL(url);
  globalThis.fetch = async name => {
    const file = {'./v01f/return-closed.json':'return.json','./v01f/ridge-tide-site.json':'shaft.json'}[name];
    assert(file,name);
    return new Response(read(resolve(inputs,file)));
  };
  const bundle = await build({
    stdin:{contents:entry,resolveDir:process.cwd(),loader:'ts'},format:'cjs',
    bundle:true,write:false,platform:'node',target:'node24',packages:'external',logLevel:'silent',
    define:{__WS_PRIVATE_CREEK__:'true',__WS_PRIVATE_FACADES__:'true','import.meta.env':JSON.stringify(env)},
    plugins:[{name:'m03-pinned-districts',setup(b) {
      b.onResolve({filter:/^@dimforge\/rapier3d-compat$/},
        ()=>({path:'@dimforge/rapier3d-compat/rapier.es.js',external:true}));
      b.onResolve({filter:/^\.\/(districts|surface-flora-compiled)\.json$/},a=>
        a.importer.endsWith('active.ts') ? {path:resolve(inputs,a.path.includes('flora')?
          'flora.json':'field-habitat-v1/districts.json')} : null);
    }}],
  });
  // Keep emitted code in memory. Vite's generated cache would live under
  // the shared node_modules junction on this recovered Windows copy.
  const mod = {exports:{}};
  new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,require);
  const m = mod.exports;
  await m.mountM02Landscape();
  await m.initPhysics();
  return m;
}

export function fixture(m) {
  const phys = new m.Physics(), scene = new T.Scene();
  const {spec,floors,strips} = m.firstWorldRailInput();
  const farm = JSON.parse(read('studio/examples/m02/village-south-extension.route.json'));
  const farmwork = JSON.parse(read('studio/examples/m02/village-south-extension.earthwork.json'));
  const stop = farm.construction.stop;
  const railway = m.mountM02Earthwork(scene,phys,[...strips,...farmwork.strips],
    [...floors,{...stop,center:stop.platform.center,side:stop.platform.side}]);
  const station = floors.find(p=>p.id==='m02.creekwind-sw');
  assert(railway.floors.has(station.id));
  const game = new m.Adventure(scene,phys,{},()=>{});
  game.warp(...station.center,0);
  for (let i=0;i<24;i++) game.tick(new T.Vector3(),false,false,0);
  assert(phys.grounded);
  return {phys,scene,game,spec,farm,station,strips,cw:m.exteriorDistricts.find(d=>d.id==='creekwind')};
}

// Synthetic ordinary v2 data only. No real save files are inputs or outputs.
export function saves(m,xyz,yaw=0,hour=10.35) {
  const legacy = {open:[0,1],found:[5,20]}, s = m.migrate(legacy);
  Object.assign(s.clock,{hour,flow:false,mode:0});
  Object.assign(s.prefs,{quality:0,adaptive:false,volume:0,blur:false,shake:false});
  s.position = {region:'windstars.base.network.creekwind',layer:'L0',xyz,yaw};
  s.visits = ['windstars.test.unmodified'];
  return {[m.SLOT]:JSON.stringify(s),[m.OLD]:JSON.stringify(legacy),
    [m.ORIGINAL]:JSON.stringify({open:[0],found:[5]}),[m.RESTORE]:JSON.stringify({...s,visits:[]}),
    ['windstars.u01-g-copy-v2.'+m.SLOT]:JSON.stringify({...s,visits:['windstars.test.stable']}),
    ['windstars.u01-g-ridge-link-copy-v2.'+m.SLOT]:JSON.stringify({...s,visits:['windstars.test.predecessor']})};
}

// Bundle main.ts and the candidate only. Resolve the Android scope as in the
// host. Other modules remain external for this lightweight dead-code check.
export async function gates() {
  const tested = {};
  for (const [mode,flag,creek,unified,sealed,android,lookout,enabled] of [
    ['default',undefined,true,'1','1','','',false], ['zero','0',true,'1','1','','',false],
    ['invalid','true',true,'1','1','','',false], ['public','1',false,'1','1','','',false],
    ['standalone','1',true,'','1','','',false], ['unsealed','1',true,'1','','','',false],
    ['android','1',true,'1','1','yard','',false], ['lookout','1',true,'1','1','','on',false],
    ['optIn','1',true,'1','1','','',true],
  ]) {
    const r = await build({
      entryPoints:['src/main.ts'],format:'esm',bundle:true,write:false,platform:'browser',
      target:'es2022',minifySyntax:true,treeShaking:true,logLevel:'silent',
      define:{__WS_PRIVATE_CREEK__:String(creek),__WS_PRIVATE_FACADES__:String(creek),
        'import.meta.env.VITE_WS_PRIVATE_M03_CREEKWIND_FORK':JSON.stringify(flag)??'undefined',
        'import.meta.env.VITE_WS_M02_UNIFIED':JSON.stringify(unified),
        'import.meta.env.VITE_WS_RECOVERY_SEALED_FORGE':JSON.stringify(sealed),
        'import.meta.env.VITE_WS_ANDROID_RAIL_PREVIEW':JSON.stringify(android),
        'import.meta.env.VITE_WS_M03_RIVER_LOOKOUT':JSON.stringify(lookout)},
      plugins:[{name:'main-gate-only',setup(b) {
        b.onResolve({filter:/.*/},a=>a.kind==='entry-point'||
          /m03-creekwind-fork\.local$|m02-android-preview-scope$/.test(a.path)?null:{path:a.path,external:true});
      }}],
    });
    const code = r.outputFiles[0].text;
    tested[mode] = code.includes('m03.creekwind.cliff-fork');
    assert.equal(tested[mode],enabled,mode);
  }
  return tested;
}
