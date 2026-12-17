import assert from 'node:assert/strict';import {createServer} from 'vite';import * as T from 'three';
import {createRequire} from 'node:module';import {dirname,join} from 'node:path';
globalThis.location={origin:'https://appassets.androidplatform.net',pathname:'/index.html',href:'https://appassets.androidplatform.net/index.html',search:'',hash:''};
const rp=join(dirname(createRequire(import.meta.url).resolve('@dimforge/rapier3d-compat')),'rapier.es.js');
const s=await createServer({configFile:'vite.m02-world.config.ts',mode:'production',resolve:{alias:{'@dimforge/rapier3d-compat':rp}},appType:'custom',logLevel:'error',server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const R=(await s.ssrLoadModule(rp)).default;
 await R.init();const world=new R.World({x:0,y:-9.81,z:0}),scene=new T.Scene(),canvas={dataset:{}};
 const {mountSealedDiscovery}=await s.ssrLoadModule('/src/cartography/m02-discovery-sealed.ts');
 const {projectRailAtlas}=await s.ssrLoadModule('/src/cartography/rail-atlas.ts');
 const host={scene,phys:{world},canvas};
 location.href+='?x=1';assert.throws(()=>mountSealedDiscovery(host));assert.equal(world.colliders.len(),0);
 location.href='https://appassets.androidplatform.net/index.html';
 const {atlas,dynamic}=mountSealedDiscovery(host),m=JSON.parse(canvas.dataset.m02Discovery);
 assert.equal(m.colliders,world.colliders.len());assert(m.colliders>6000&&m.colliders<6400);assert.equal(scene.children.length,1);
 assert(m.routeGrant===false&&!atlas.stops.length&&!dynamic.vehicles.length&&!dynamic.selected);
 const layers=Object.fromEntries(['L-1','L-2','L0'].map(layer=>{const q=projectRailAtlas(atlas,{scope:'world',layer,w:600,h:600,project:(x,z)=>[x+300,z+300]},dynamic);
 return [layer,{network:q.network.length,stops:q.stops.length,vehicles:q.vehicles.length,route:q.route.length}]}));
 assert(layers['L-1'].network&&layers['L-2'].network&&!layers.L0.network);
 console.log(JSON.stringify({m,layers,queryURLDenied:true,worldReleased:true}));world.free();
}finally{await s.close();}
