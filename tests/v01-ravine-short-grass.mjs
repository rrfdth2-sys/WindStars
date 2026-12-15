// Scope is the sparse garnish. Reuse the unchanged scene/collision/map and
// material evidence. Only sample the roots added by this pass and its LOD.
import assert from "node:assert/strict";
import fs from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
import * as T from "three";

const id=process.argv[2];
assert(/^[a-z0-9][a-z0-9_-]{1,48}$/.test(id));
const districtBytes=fs.readFileSync(".studio-build/f/production/"+id+"/districts.json");
const d=JSON.parse(districtBytes).find(q=>q.id==="creekwind");
const vite=await createServer({configFile:false,appType:"custom",ssr:{noExternal:["@dimforge/rapier3d-compat"]},define:{__WS_PRIVATE_CREEK__:"false"},logLevel:"error", server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]}});
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:[d],id:d.id,start:d.start})};
try{
 const {terrain, riverPass:p, river, reserved}=await vite.ssrLoadModule("/src/land.ts");
 const {wallRoots, wallGrass, wallTerrainLOD}=await vite.ssrLoadModule("/src/world/cliff-tufts.ts");
 const {Physics, initPhysics}=await vite.ssrLoadModule("/src/physics.ts");
 const o={high:p.habitatGround,river,dry:p.dry,reserved};
 const roots=wallRoots(o);
 assert.deepEqual(wallRoots(o),roots);
 const span=Math.max(...roots.map(t=>t.x))-Math.min(...roots.map(t=>t.x));
 const bin=Array.from({length:8},(_,i)=>roots.filter(t=>t.x>=128+18*i&&t.x<146+18*i).length);
 const sides=[-1,1].map(s=>roots.filter(t=>t.side===s).length);
 const patches=new Set(roots.map(t=>t.patch));
 assert(span>120&&sides.every(n=>n>24)&&bin.every(n=>n>=5)&&patches.size<=58);
 assert(roots.length<=93&&roots.every(t=>t.y>=2.4&&t.foot<=.91&&!reserved(t.x,t.z,1.4)));
 assert.deepEqual(wallRoots({...o,high:(x,z)=>1.9*x+.51*z}),[]);
 assert.deepEqual(wallRoots({...o,high:()=>.2}),[]);
 assert.deepEqual(wallRoots({...o,reserved:()=>true}),[]);
 for(const p of patches)assert(roots.filter(x=>x.patch===p).length<=3);
 // Exact high terrain contact through the real host and its triangle grid.
 await initPhysics();
 const phys=new Physics();
 let rayGap=0;
 for (const t of roots) {
   phys.stream(new T.Vector3(t.x,t.y,t.z));phys.world.step();
   const dist=phys.ray(new T.Vector3(t.x,t.y+1,t.z),new T.Vector3(0,-1,0),2);
   rayGap=Math.max(rayGap,Math.abs(dist-1));
 }
 assert(rayGap<.003);
 const scene=new T.Scene();
 const quality=terrain(scene);
 const surfaces=wallTerrainLOD(scene);
 const mat=new T.ShaderMaterial();
 const old=scene.children.length;
 const run=wallGrass(scene,mat,o);
 assert.equal(scene.children.length,old+1);
 const mesh=scene.children.at(-1), g=mesh.geometry;
 assert.equal(mesh.material,mat);
 assert(mesh.isMesh && !mesh.castShadow && !mesh.receiveShadow);
 const geomBytes=Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,0)+g.index.array.byteLength;
 const profiles=[];
 for(const [x,z,y,q] of [[144,-8,17,0],[161.29,10.43,11,0],[251,45,57,0],[107,34,5,0],[144,-8,17,1]]){
   quality(q);run(x,z,q,y,1);
   const index=g.index.array,pos=g.attributes.position;
   const count=g.drawRange.count;
   assert(count>0 && count/3<583 && mesh.visible);
   let farN=0, worstRoot=0;
   for(let i=0;i<count;i+=3){
     const t=roots[Math.floor(index[i]/18)];
     const entry=surfaces.at(t.x,t.z);
     const far=!!entry && Math.hypot(x-entry.tile.position.x,y-entry.tile.position.y,z-entry.tile.position.z)>=entry.tile.levels[1].distance;
     if(far)farN++;
     for(let j=0;j<2;j++) {
       const k=index[i+j], a=pos.getX(k),b=pos.getZ(k),v=pos.getY(k);
       const dy=(far?surfaces.floor(a,b):o.high(a,b))-v;
       assert(dy>0 && dy<.03,JSON.stringify({x,z,q,i,k,far,dy}));
       worstRoot=Math.max(worstRoot,dy);
     }
   }
   profiles.push({camera:[x,y,z],quality:q,triangles:count/3,farTriangles:farN,maxRootEmbed:worstRoot});
 }
 run(-300,200,0,9,1);assert(!mesh.visible);
 console.log(JSON.stringify({
  schema:"windstars.ravine.short-wall-grass.1",districtSHA:createHash("sha256").update(districtBytes).digest("hex"),
  platform:"Existing terrain mesh and real Rapier high-terrain ray tests. Actual WebGL separately.",
  stage:"PASS scoped root, LOD, budget and spatial checks",admission:"HOLD",android:"NOT RUN",
  patches:patches.size,rootCount:roots.length,xSpanMetres:span,sides,countsBy18m:bin,
  maximumFootGrade:Math.max(...roots.map(t=>t.foot)),rootRayGap:rayGap,geometryBytes:geomBytes,
  newTextures:0,newDrawsMaximum:1,newColliders:0,profiles,
  negativeControls:["sheer surface", "wet surface", "protected mask", "offscreen batch"],
 },null,2));
}finally{await vite.close()}
