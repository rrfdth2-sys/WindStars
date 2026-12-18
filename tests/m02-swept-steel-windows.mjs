import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import * as T from 'three';
import {createServer} from 'vite';
const rapier=join(dirname(createRequire(import.meta.url).resolve('@dimforge/rapier3d-compat')),'rapier.es.js');
const v=await createServer({configFile:false,appType:'custom',logLevel:'error',server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const R=(await v.ssrLoadModule(rapier)).default;await R.init();const world=new R.World({x:0,y:-9.81,z:0});
 try{
 const {compileFixedRailLane}=await v.ssrLoadModule('/src/cartography/rail-line.ts');
 const {railFrame}=await v.ssrLoadModule('/src/cartography/rail-volume.ts');
 const {sweepRailSteel,sweepRailSteelWindows}=await v.ssrLoadModule('/studio/forge/m02-swept-steel.ts');
 const raw=JSON.parse(readFileSync('studio/examples/m02/bluedepth-east-range.candidate.json','utf8')).regions.flatMap(r=>r.edges);
 const rail=compileFixedRailLane('main',raw,.18,5,6,12);
 assert.throws(()=>sweepRailSteel(rail,0,rail.lengthM,1.06));
 for(const [first,count] of [[-1,2],[.5,2],[8,1],[2,0],[2,-1],[2,7],[2,Infinity]])assert.throws(()=>sweepRailSteelWindows(rail,first,count,1.06));
 const windows=sweepRailSteelWindows(rail,2,2,1.06);
 assert.deepEqual(windows.map(q=>q.start),[rail.edges[2].s0,rail.edges[4].s0,rail.edges[6].s0]);
 assert.equal(windows.at(-1).end,rail.lengthM);
 let maxRingDeltaM=0;
 for(let i=1;i<windows.length;i++){
  const a=windows[i-1],b=windows[i];assert.equal(a.end,b.start);
  for(let j=0;j<6;j++){
   const u=a.meshes[j].vertices.slice(-12),v=b.meshes[j].vertices.slice(0,12);
   assert.deepEqual(u,v);
   maxRingDeltaM=Math.max(maxRingDeltaM,...u.map((q,k)=>Math.abs(q-v[k])));
  }
 }
 const heads=windows.map(w=>new Map(w.meshes.filter(p=>p.head).map(m=>[m.side,world.createCollider(
   R.ColliderDesc.trimesh(new Float32Array(m.vertices),new Uint32Array(m.indices),R.TriMeshFlags.FIX_INTERNAL_EDGES)
 )])));
 world.updateSceneQueries();
 let check=0,minDot=1,err=0;
 function test(s,side){
  const f=railFrame(rail.at(s)),p=f.p.clone().addScaledVector(f.right,.53*side).addScaledVector(f.u,.38);
  const hit=world.castRayAndGetNormal(new R.Ray(p,f.u.clone().negate()),.29,true,undefined,undefined,undefined,undefined,c=>heads.some(w=>w.get(side).handle===c.handle));
  if(!hit)return null;
  const d=new T.Vector3().copy(hit.normal).dot(f.u);minDot=Math.min(minDot,d);err=Math.max(err,Math.abs(hit.timeOfImpact-.174));check++;
  return hit;
 }
 for(let s=windows[0].start+.03;s<rail.lengthM-.03;s+=.075)for(const side of [-1,1])assert(test(s,side));
 for(const {start} of windows.slice(1))for(const e of [-.071,-.015,-.001,0,.001,.015,.071])for(const side of [-1,1])assert(test(start+e,side));
 assert(minDot>.95&&err<.002);
 world.removeCollider(heads[1].get(1),false);world.updateSceneQueries();
 assert.equal(test((windows[1].start+windows[1].end)*.5,1),null);
 assert(test((windows[1].start+windows[1].end)*.5,-1));assert(test(windows[0].start+1,1));assert(test(windows[2].start+1,1));
 console.log(JSON.stringify({status:'PASS',scope:'three actual public rail collision windows, not dispatch',check,minDot,err,maxRingDeltaM,missingWindowNegative:true}));
 }finally{world.free();}
}finally{await v.close();}
