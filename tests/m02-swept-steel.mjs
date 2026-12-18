import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import * as T from 'three';
import {createServer} from 'vite';
const rapier=join(dirname(createRequire(import.meta.url).resolve('@dimforge/rapier3d-compat')),'rapier.es.js');
const v=await createServer({configFile:false,appType:'custom',logLevel:'error',server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const R=(await v.ssrLoadModule(rapier)).default;await R.init();const w=new R.World({x:0,y:-9.81,z:0});
 try{
 const {compileFixedRailLane}=await v.ssrLoadModule('/src/cartography/rail-line.ts');
 const {railFrame}=await v.ssrLoadModule('/src/cartography/rail-volume.ts');
 const {sweepRailSteel}=await v.ssrLoadModule('/studio/forge/m02-swept-steel.ts');
 const raw=JSON.parse(readFileSync('studio/examples/m02/bluedepth-east-batch.candidate.json','utf8')).regions[1].edges;
 const r=compileFixedRailLane('main',raw,.18,5,4,12);
 const all=sweepRailSteel(r,0,r.lengthM,1.06);
 assert.equal(all.length,6);
 assert.throws(()=>sweepRailSteel(r,3,2,1.06));
 assert.throws(()=>sweepRailSteel(r,0,r.lengthM,Infinity));
 const heads=new Map(all.filter(p=>p.head).map(p=>{
  const c=w.createCollider(R.ColliderDesc.trimesh(new Float32Array(p.vertices),new Uint32Array(p.indices),R.TriMeshFlags.FIX_INTERNAL_EDGES));
  return [p.side,c];
 }));
 w.updateSceneQueries();
 let checks=0,minDot=1,maxError=0,maxCant=0;
 function probe(s,side){
   const f=railFrame(r.at(s));maxCant=Math.max(maxCant,Math.abs(f.bankRad)*180/Math.PI);
   const start=f.p.clone().addScaledVector(f.right,.53*side).addScaledVector(f.u,.38);
   const c=heads.get(side);
   const hit=w.castRayAndGetNormal(new R.Ray(start,f.u.clone().negate()),.29,true,undefined,undefined,undefined,undefined,q=>q.handle===c.handle);
   if(!hit)return null;
   minDot=Math.min(minDot,new T.Vector3().copy(hit.normal).dot(f.u));maxError=Math.max(maxError,Math.abs(hit.timeOfImpact-.174));checks++;
   return hit;
 }
 for(let s=.018;s<r.lengthM-.018;s+=.043)for(const side of [-1,1])assert(probe(s,side),`actual steel missing at ${s}/${side}`);
 assert(maxCant>11.9&&minDot>.95&&maxError<.002);
 w.removeCollider(heads.get(1),false);w.updateSceneQueries();assert.equal(probe(r.lengthM*.54,1),null);
 console.log(JSON.stringify({status:'PASS',scope:'public East Ridge geometry / paired actual Rapier rail-head meshes; not dispatch or rider',checks,minDot,maxError,maxCant,missingRailNegative:true}));
 }finally{w.free();}
}finally{await v.close();}
