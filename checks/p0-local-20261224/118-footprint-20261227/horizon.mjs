// CPU geometry regression only, independent of hardware timing. Recheck
// the surveyed camera matrices, then interpolate actual turns densely.
import {createRequire} from 'node:module';
import {readFileSync as read} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const [root,raw]=process.argv.slice(2).map(p=>resolve(p)),req=createRequire(join(root,'package.json'));
const T=req('three'),src=join(root,'src/world/footprint118.ts'),hash=b=>createHash('sha256').update(b).digest('hex');
const a=JSON.parse(read(new URL('./survey.json',import.meta.url)));
assert.equal(hash(read(src)),JSON.parse(read(new URL('./on.json',import.meta.url))).changed['src/world/footprint118.ts']);
assert.equal(hash(read(raw)),a.hash);
const out={exports:{}},compile=req('esbuild').buildSync({entryPoints:[src],platform:'node',format:'cjs',bundle:true,write:false,external:['three']});
new Function('require','module','exports',compile.outputFiles[0].text)(req,out,out.exports);
const f=JSON.parse(read(raw)).frames,{bound118}=out.exports;
const corners=({lo,hi})=>Array.from({length:8},(_,n)=>new T.Vector4(...[0,1,2].map(j=>(n>>j&1?hi:lo)[j]),1));
const flat=corners(a.mesh.base),rise=corners(a.mesh.reach);
const gpu=m=>new T.Matrix4().fromArray(new Float32Array(m.elements));
function clip(poly,dist){
 const next=[];
 for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],A=dist(a),B=dist(b);
   if(A>=0)next.push(a);
   if((A<0)!==(B<0))next.push({p:a.p.clone().lerp(b.p,A/(A-B)),q:a.q.clone().lerp(b.q,A/(A-B))});
 }
 return next;
}
const counts={empty:0,full:0,partial:0},direct=[],gaps=[],reachGaps=[],changes=[];
let previous;
function examine(cam,m,label){
 const main=cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse);
 const mirror=m.projectionMatrix.clone().multiply(m.matrixWorldInverse);
 const row=bound118(main,mirror,flat,rise);
 const mv=gpu(cam.matrixWorldInverse),proj=gpu(cam.projectionMatrix),q=gpu(mirror);
 const test=p=>p.clone().applyMatrix4(mv).applyMatrix4(proj);
 const r=rise.map(test);
 let outside=-Infinity;
 for(const key of ['x','y'])for(const s of [1,-1])outside=Math.max(outside,Math.min(...r.map(v=>s*v[key]-v.w)));
 if(row){assert(outside>.49);reachGaps.push(outside)}
 let poly=[0,1,5,4].map(i=>({p:test(flat[i]),q:flat[i].clone().applyMatrix4(q)}));
 for(const key of ['x','y','z'])for(const sign of [1,-1])poly=clip(poly,({p})=>p.w+sign*p[key]);
 let first=480;
 if(poly.length){
   const uv=Math.min(...poly.map(({q})=>{assert(q.w>0);return .5+.5*q.y/q.w-.051}));
   first=Math.max(0,Math.min(479,Math.floor(uv*480-.5)));
   assert(row<=first,'linear footprint');
   if(row>0)gaps.push(first-row);
 }
 assert(row!==480||!poly.length);
 const status=row===0?'full':row===480?'empty':'partial';
 counts[status]++;
 if(label)direct.push({label,row,first});
 if(previous!==status)changes.push(status);
 previous=status;
}
function newView(v){
 const cam=new T.PerspectiveCamera(53,1.6,.07,950);
 cam.position.fromArray(v.eye);cam.rotation.fromArray(v.euler);cam.projectionMatrix.fromArray(v.P);
 cam.updateMatrixWorld(true);return cam;
}
for(const t of f){
 const c=newView(t.main),m=newView(t.main);
 m.projectionMatrix.fromArray(t.reflection.P);m.matrixWorldInverse.fromArray(t.reflection.V);
 examine(c,m,t.label);
}
const perTurn=256;
for(let j=1;j<f.length;j++)for(let k=1;k<=perTurn;k++){
 const u=k/perTurn,s=f[j-1].main,t=f[j].main,cam=newView(s);
 cam.position.lerp(new T.Vector3().fromArray(t.eye),u);
 cam.rotation.set(...[0,1,2].map(l=>s.euler[l]*(1-u)+t.euler[l]*u),'YXZ');
 cam.updateMatrixWorld(true);
 const m=cam.clone();m.position.y*=-1;m.rotation.set(-cam.rotation.x,cam.rotation.y,-cam.rotation.z,'YXZ');m.updateMatrixWorld(true);
 examine(cam,m,null);
}
const expected=JSON.parse(read(new URL('./guards.json',import.meta.url))).rows;
assert.deepEqual(direct.map(x=>x.row),expected.map(x=>x[2]));
console.log(JSON.stringify({scope:'Measured camera inputs plus geometric interpolation only. No new game frames.',direct,perTurn,interpolated:(f.length-1)*perTurn,counts,changes,minLinearRows:Math.min(...gaps),minChannelGap:Math.min(...reachGaps),rejected:0},null,2));
