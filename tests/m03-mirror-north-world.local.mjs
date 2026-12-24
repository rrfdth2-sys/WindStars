// Mirror Lake north bank. Read the original service, portals and terrain.
// This is an isolated simulation. Nothing is installed into a running map.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import {T,R,host,sha} from './m03-creekwind-host.local.mjs';
export {T,R,sha};
export const root=resolve(process.env.M03_INPUTS??'../../inputs');
export const V=T.Vector3;
export const bank='m02.mirror-lake.north-bank';
export const x=28.5,z=-76.45,yaw=Math.atan2(-x,-z),radius=.90;
export const star=[34.05882548049301,-80.37751932848194];
export const history={
  physical:{commit:'60306cff526cc24b880fa1ae28135d6abba88091',receiptBlob:'b32525c5e2a1b3aec8bcd2656dd6993fc5c9f50a',
    alight:[39.83602,3.74097,-62.48054],dry:[32.80008,4.02175,-80.39001],
    scope:'Physical loop recorded. Historic harness exited 1 on star count.'},
  controls:{commit:'e4f0e419db6f14255bb08d315e9376a63968d1af',receiptBlob:'eb5666a068cd9d3919b3506ae2e605f12a6c03d5',
    testBlob:'9eebfa1d36acf1c55547daff56e2f85efd8a4825',starId:'windstars.base.star.014',star,
    scope:'Original collect/avoid controls, no shoreline contact.'},
};
// Same 8 targets as the historic touch script. The avoidance control stops at 7.
export const points=[[38.92,-63.2],[37.5196,-64.3072],[35.75,-65.70],[32.5466,-68.2289],
  [30.0600,-70.1898],[30.94,-73.49],[31.91,-77.11],[32.907,-80.815]];
export const xy=(u,v)=>[x+u*Math.cos(yaw)+v*Math.sin(yaw),z-u*Math.sin(yaw)+v*Math.cos(yaw)];
export const names=['silver-foothills','north-ring','mirror-lake'];
export const file=(name,k)=>'studio/examples/m02/'+name+'.'+k+'.json';
const same=(a,b,epsilon=1e-4)=>assert(Math.abs(a-b)<epsilon);
export async function nativeModules(extra=''){
  const source=`
export {compileM02ThroughService} from "./src/cartography/m02-through-service";
export {mountMeasuredRunningHeads} from "./src/cartography/m02-measured-heads";
export {mountRailTrack} from "./src/cartography/rail-fixed-track";
export {railFrame} from "./src/cartography/rail-volume";
export {MINE_CART_PROFILE,SURFACE_PASSENGER_PROFILE} from "./src/cartography/m02-vehicle-profile";
export {createRailCart} from "./src/cartography/rail-cart";`;
  const result=await build({stdin:{contents:source+extra,resolveDir:process.cwd(),loader:'ts'},
    format:'cjs',bundle:true,write:false,platform:'node',target:'node24',packages:'external',logLevel:'silent',
    define:{__WS_PRIVATE_CREEK__:'true',__WS_PRIVATE_FACADES__:'true','import.meta.env.DEV':'false'},
    plugins:[{name:'mirror-rapier',setup(b){
      b.onResolve({filter:/^@dimforge\/rapier3d-compat$/},
        ()=>({path:'@dimforge/rapier3d-compat/rapier.es.js',external:true}));
    }}]});
  const mod={exports:{}};
  new Function('module','exports','require',result.outputFiles[0].text)(mod,mod.exports,createRequire(import.meta.url));
  return mod.exports;
}

export async function setup(extra=''){
  const m=await host(root),a=await nativeModules(extra);
  const regions=names.map(name=>({route:JSON.parse(read(file(name,'route'))),earth:JSON.parse(read(file(name,'earthwork')))}));
  const specs=regions.map(r=>r.route.map);
  const service=await a.compileM02ThroughService([...specs].reverse(),specs.map(s=>s.id));
  const station=service.berths.find(s=>s.id===bank);
  same(station.sM,86.36387789554767,1e-7);
  const lake=regions[2].route.construction;
  assert.equal(lake.paths[0].anchorId,'moon.lake.ring.footpath');
  for(const [i,[u,v]] of lake.paths[0].waypoints.entries()){
    same(points[i+3][0],u);same(points[i+3][1],v);
  }
  same(lake.naturalRoadEnds[0][0],points.at(-1)[0]);same(lake.naturalRoadEnds[0][2],points.at(-1)[1]);
  const floors=regions.flatMap(({route:{construction:c}})=>(c.stops??[c.stop]).map(s=>({
    ...s,center:s.platform.center,side:s.platform.side,sM:service.berths.find(b=>b.id===s.id).sM})));
  const strips=regions.flatMap(r=>r.earth.strips);
  const parts=[],rails=new T.Group();
  a.mountRailTrack(service.line,[],()=>false,true,null,p=>{if(p.kind!=='support')parts.push(p)},rails);
  return {m,a,service,station,lane:service.line.routes.main,floors,strips,parts};
}

export function fixture(base){
  const {m,a,service,floors,strips,parts}=base;
  const phys=new m.Physics(),scene=new T.Scene();
  const platform=floors.find(s=>s.id===bank);
  const earth=m.mountM02Earthwork(scene,phys,strips,floors);
  assert(earth.floors.has(bank));
  // The test host uses the service's existing measured steel as a reference.
  // These heads and earthworks are present in both arms before mounting any art.
  const heads=a.mountMeasuredRunningHeads(phys.world,service.line,parts);
  const game=new m.Adventure(scene,phys,{},()=>{});
  game.warp(...platform.center,0);
  for(let i=0;i<24;i++)game.tick(new V(),false,false,0);
  assert(phys.grounded&&game.p.distanceTo(new V(...history.physical.alight))<.01);
  return {...base,phys,scene,heads,game,platform};
}
export function ground(f,X,Z,from=8){
  const {phys}=f;
  const h=phys.world.castRayAndGetNormal(new R.Ray({x:X,y:from,z:Z},{x:0,y:-1,z:0}),12,true,
    R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,phys.capsule);
  assert(h,'no terrain');
  const key=Math.floor(X/32)+','+Math.floor(Z/32);
  return {xyz:[X,from-h.timeOfImpact,Z],ny:h.normal.y,original:h.collider.handle===phys.chunks.get(key)?.[0].handle};
}
export const counts=f=>[f.phys.world.colliders.len(),f.phys.world.bodies.len()];
export function inputs(){
  return Object.fromEntries(['src/world/plots.json','src/land.ts','src/physics.ts','src/game.ts',
    'src/cartography/m02-through-service.ts','src/cartography/m02-vehicle-profile.ts','src/cartography/rail-cart.ts',
    'src/cartography/m02-earthwork-mount.ts','src/cartography/m02-measured-heads.ts',
    'tests/m03-creekwind-host.local.mjs','tests/m03-mirror-north-world.local.mjs',
    ...names.flatMap(n=>['route','earthwork'].map(t=>file(n,t)))].map(p=>[p,sha(read(p))]));
}
