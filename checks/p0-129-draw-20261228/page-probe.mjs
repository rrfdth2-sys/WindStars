// Drive r180's own WebGLAttributes against a byte-recording GL stub. This is
// an upload-integrity test only. No GPU or timing result can be inferred.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.argv[2]),req=createRequire(resolve(root,'package.json'));
const input=process.argv[3]?resolve(process.argv[3]):resolve(root,'src/world/p0-draw129.ts');
const compiled=req('esbuild').buildSync({entryPoints:[input],platform:'node',format:'cjs',bundle:true,external:['three'],write:false});
const mod={exports:{}};new Function('require','module','exports',compiled.outputFiles[0].text)(req,mod,mod.exports);
const {installDraw129,restoredSky129}=mod.exports,T=req('three');
const {WebGLRenderLists}=await import(pathToFileURL(req.resolve('three/src/renderers/webgl/WebGLRenderLists.js')));
assert.equal(T.REVISION,'180');
const scene=new T.Scene(),main=new T.PerspectiveCamera(54,1.6,.1,600),mirror=main.clone();
main.position.set(0,2,12);main.layers.enable(1);mirror.position.set(0,-2,12);

const {WebGLAttributes}=await import(pathToFileURL(req.resolve('three/src/renderers/webgl/WebGLAttributes.js')));
const geometry=new T.BoxGeometry(),groups=[];
for(const count of [290,326,100,240,114,47,1000,650,67]){
 const m=new T.MeshLambertMaterial();
 const group=[];
 for(let i=0;i<count;i++){
   const o=new T.Mesh(geometry,m);
   o.position.set(i%13-5,Math.sin(i/52),-(i%53));
   o.scale.set(.23+i/3100,.8,.62);
   o.rotation.set(.2,1,.02*i);
   scene.add(o);group.push(o);
 }
 groups.push(group);
}
let bound,alloc=0,writes=0,bytes=0,pages=0,verified=0,unlisted=0,passes=0,pkts=0;
const gl={ARRAY_BUFFER:34962,FLOAT:5126,
 createBuffer(){return {}},
 bindBuffer(kind,b){assert.equal(kind,34962);bound=b},
 bufferData(kind,a){assert(!bound.a&&a instanceof Float32Array);bound.a=a.slice();alloc++},
 bufferSubData(kind,offset,a,first,count){
   assert.equal(kind,34962);assert.equal(offset%4,0);
   assert(first>=0&&count>0&&first+count<=a.length);
   assert.equal(offset/4,first);
   bound.a.set(a.subarray(first,first+count),offset/4);writes++;bytes+=count*4;
 }};
const attrs=new WebGLAttributes(gl),lists=new WebGLRenderLists(),seen=[new Set(),new Set()];
let view=0,expected;
const r={capabilities:{isWebGL2:true,maxAttributes:16,logarithmicDepthBuffer:false},sortObjects:true,xr:{enabled:false},clippingPlanes:[],localClippingEnabled:false,
 renderLists:lists,shadowMap:{type:T.PCFSoftShadowMap,autoUpdate:true},getRenderTarget:()=>view?{}:null,
 render(sc,c){
   sc.updateMatrixWorld();c.updateMatrixWorld();
   const list=lists.get(sc,0);list.init();
   function project(o){
     if(!o.visible)return;
     if(o.isLOD)o.update(c);
     if(o.isMesh){
       const g=o.geometry;
       if(g.isInstancedBufferGeometry){
         for(const k of ['wsWorld129','wsNormal129','wsView129'])attrs.update(g.attributes[k],gl.ARRAY_BUFFER);
       }
       list.push(o,g,o.material,0,o.position.z,null);
     }
     for(const ch of o.children)project(ch);
   }
   project(sc);list.finish();list.sort(null,null);
   if(!r.__p0Draw129.active){
     expected=list.opaque.map(row=>row.object);
     return;
   }
   let cursor=0;
   const regions=new Map();
   for(const row of list.opaque){
     const g=row.geometry;
     if(!g.isInstancedBufferGeometry){assert.equal(row.object,expected[cursor++]);unlisted++;continue}
     const attr=g.attributes.wsWorld129,base=attr.offset,page=attr.data;
     assert.equal(page.stride,41);
     assert(!seen[1-view].has(page));seen[view].add(page);
     const buf=attrs.get(attr).buffer.a;
     assert.equal(buf.length,page.array.length);
     assert(base+41*g.instanceCount<=buf.length);
     assert.equal(g.attributes.wsView129.offset,base+16);assert.equal(g.attributes.wsNormal129.offset,base+32);
     const areas=regions.get(page)??[];
     for(const [x,y]of areas)assert(base+41*g.instanceCount<=x||base>=y);
     areas.push([base,base+41*g.instanceCount]);regions.set(page,areas);pkts++;
     const exp=new Float32Array(41);
     for(let j=0;j<g.instanceCount;j++){
        const o=expected[cursor++];
        o.modelViewMatrix.multiplyMatrices(c.matrixWorldInverse,o.matrixWorld);o.normalMatrix.getNormalMatrix(o.modelViewMatrix);
        o.matrixWorld.toArray(exp,0);o.modelViewMatrix.toArray(exp,16);o.normalMatrix.toArray(exp,32);
        for(let k=0;k<41;k++)assert(Object.is(exp[k],buf[base+j*41+k]),'stale range at '+[passes,cursor,j,k]);
        verified+=41;
     }
   }
   assert.equal(cursor,expected.length);pages+=regions.size;passes++;
 }};
const cleanup=installDraw129(r,scene,main),ctl=r.__p0Draw129;
function run(i,unchanged=false){
 view=i;r.shadowMap.autoUpdate=!view;
 const c=i?mirror:main;
 const prior=writes+alloc;
 ctl.active=false;r.render(scene,c);
 ctl.active=true;r.render(scene,c);
 if(unchanged)assert.equal(prior,writes+alloc);
}
const set=(i,n)=>groups[i].forEach((o,j)=>{o.visible=j<n});
set(6,7);set(7,5);
for(const i of [0,1]){run(i);run(i,true)}
for(let i=0;i<12;i++){
 set(6,[4,15,32,91,210,580,1000,21,8,3,1000,987][i]);
 set(7,(i+1)*54);
 set(2,i%2?4:100);
 groups[0][38].position.y+=.15;
 groups[5][4].position.x-=.02;
 groups[8][61].rotation.y+=.42;
 if(i%2===0)main.rotation.y+=.11;
 if(i%3===0)mirror.rotation.x+=.045;
 run(i%2);run(1-i%2);
}
run(0,true);run(1,true);
assert(alloc>=6&&writes>0&&verified>2000000&&unlisted>0&&bytes>0);
cleanup();
console.log(JSON.stringify({passes,packets:pkts,plainFallbacks:unlisted,allocations:alloc,bufferSubData:writes,bytes,components:verified,
 mainPages:seen[0].size,mirrorPages:seen[1].size,separate:true,unchangedWrites:0}));
