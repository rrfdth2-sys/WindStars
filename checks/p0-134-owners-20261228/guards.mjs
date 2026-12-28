// Low-cost integration tests for the actual production entry and Three r180.
// Synthetic transforms, no hardware timing or claims about image quality.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const base=resolve(process.argv[2]),req=createRequire(resolve(base,'package.json')),T=req('three');
const code=req('esbuild').buildSync({entryPoints:[resolve(base,'src/world/p0-terrain59.ts')],
  bundle:true,platform:'node',format:'cjs',external:['three'],write:false,
  define:{'import.meta.env':JSON.stringify({VITE_WS_PRIVATE_P0_SLOTS134:'1'})}});
const mod={exports:{}};
new Function('require','module','exports',code.outputFiles[0].text)(req,mod,mod.exports);
const install=mod.exports.installTerrain59;
const scene=new T.Scene(),root=new T.Group(),box=new T.BoxGeometry();
const mat=[new T.MeshLambertMaterial(),new T.MeshLambertMaterial()];
const prior=mat.map(m=>[m.onBeforeCompile,m.customProgramCacheKey]);
const main=new T.PerspectiveCamera(48,1.5,.1,340),mirror=main.clone();
main.layers.enable(1);
root.name='m02.forge.recovered.closed-survey';scene.add(root);
const rows=[];
let n=0;
for(let i=0;i<60;i++){
 const size=i===59?52211-n:828+i;
 const o=new T.InstancedMesh(box,mat[i%2],size);
 o.name='m02.forge.visual.'+(i%2?'a':'b')+'.'+i+',0,0';
 const m=new T.Matrix4(),theta=(i%30)*Math.PI/15;
 for(let j=0;j<size;j++){
   m.makeRotationY(i*.1).scale(new T.Vector3(1,.5,1.003));
   m.setPosition(55*Math.sin(theta)+j*.0001,(i%3)-1,-55*Math.cos(theta));
   m.elements[3]=-0;
   o.setMatrixAt(j,m);
 }
 n+=size;o.computeBoundingSphere();root.add(o);rows.push(o);
}
assert.equal(n,52211);
let target=null,stage='',thrown=0,original=0,indexed=0,passes=0,compared=0,peak=0,selected=0,partial=0,restore=0,live=0;
let ctrl,slots,history=0;
const canvas=new EventTarget();
const renderer={capabilities:{maxTextureSize:8192,maxVertexTextures:16,precision:'highp',logarithmicDepthBuffer:false},
 domElement:canvas,xr:{enabled:false},sortObjects:true,clippingPlanes:[],localClippingEnabled:false,
 shadowMap:{type:T.PCFSoftShadowMap,autoUpdate:true},
 getRenderTarget:()=>target,getContext:()=>({DEPTH_BITS:3414,getParameter:()=>24}),
 render(sc,c){
   sc.updateMatrixWorld();c.updateMatrixWorld();sc.onBeforeRender(this,sc,c);
   if(stage==='draw-error')throw Error(stage);
   const active=root.children.slice(rows.length).filter(o=>o.visible);
   if(stage==='reject'){assert(!active.length&&rows.every(m=>m.visible));original++;return}
   assert(rows.every(m=>!m.visible));
   const p=new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse),f=new T.Frustum().setFromProjectionMatrix(p);
   const z=o=>new T.Vector4(...o.boundingSphere.center,1).applyMatrix4(p).z;
   const table=ctrl.table,all=new Uint32Array(table.image.data.buffer);
   for(const a of table.updateRanges){
      assert.equal(a.start,history);
      assert.equal(Math.floor(a.start/8192),Math.floor((a.start+a.count-1)/8192));
      history+=a.count;
   }
   table.clearUpdateRanges();
   assert.equal(history*4,ctrl.read().prepared);
   if(history<16*52211)partial++;
   for(const material of mat){
     const expected=rows.filter(o=>o.material===material&&f.intersectsObject(o)).sort((a,b)=>z(a)-z(b)||a.id-b.id);
     const found=active.filter(o=>o.material===material);
     assert.equal(found.length,Number(expected.length>0));if(!found.length)continue;
     const [o]=found;assert(!o.castShadow&&!o.receiveShadow);
     const a=o.geometry.attributes.wsSlot134;
     if(a){
       assert(ctrl.active&&a.array instanceof Uint16Array);indexed++;
       for(const k of ['position','normal','uv'])assert.deepEqual(o.geometry.attributes[k].array,box.attributes[k].array);
       assert.deepEqual(o.geometry.index.array,box.index.array);
     }else{assert(!ctrl.active&&o.isInstancedMesh);original++}
     const words=a?all:new Uint32Array(o.instanceMatrix.array.buffer);
     let offset=0;
     for(const row of expected){
       const src=new Uint32Array(row.instanceMatrix.array.buffer);
       for(let i=0;i<row.count;i++){
         const j=a?a.array[offset]:offset;
         if(a)assert(j<history/16);
         for(let k=0;k<16;k++)if(src[i*16+k]!==words[j*16+k])throw Error('matrix or order');
         compared+=16;offset++;
       }
     }
     assert.equal(offset,a?o.geometry.instanceCount:o.count);
     selected+=offset;
     if(a)a.clearUpdateRanges();
   }
   const info=ctrl.read();
   peak=Math.max(peak,info.count);
   if(ctrl.active)assert(info.count>=live);live=info.count;
   passes++;
 }};
const source=renderer.render;
scene.onBeforeRender=()=>{if(stage==='scene-error')throw Error(stage)};
const pre=scene.onBeforeRender;
for(const [k,bad] of [['maxTextureSize',1024],['precision','mediump'],['maxVertexTextures',0]]){
 const old=renderer.capabilities[k];renderer.capabilities[k]=bad;
 const remove=install(renderer,scene,main);
 assert(remove&&!renderer.__p0Slots134);remove();renderer.capabilities[k]=old;
 assert.equal(root.children.length,rows.length);
}
const foreign=new T.Mesh(box,mat[0]);scene.add(foreign);
const denied=install(renderer,scene,main);assert(denied&&!renderer.__p0Slots134);denied();foreign.removeFromParent();
const drop=install(renderer,scene,main);
ctrl=renderer.__p0Slots134;
assert(drop&&ctrl.active&&ctrl.read().count===0&&ctrl.table.updateRanges.length===0);
const stockMaterial=mat[0],test={instancing:true,vertexShader:T.ShaderLib.lambert.vertexShader,uniforms:{}};
stockMaterial.onBeforeCompile(test,renderer);assert.equal(test.vertexShader,T.ShaderLib.lambert.vertexShader);
test.instancing=false;stockMaterial.onBeforeCompile(test,renderer);
assert(test.vertexShader.includes('texelFetch')&&test.uniforms.wsTable134.value===ctrl.table);
const run=(c,why='')=>{
 stage=why;target=c===main?null:{};renderer.shadowMap.autoUpdate=c===main;
 try{
   if(why.endsWith('error')){assert.throws(()=>renderer.render(scene,c),new RegExp(stage));thrown++}
   else renderer.render(scene,c);
 }finally{
   assert(scene.onBeforeRender===pre&&rows.every(o=>o.visible));
   assert(root.children.slice(rows.length).every(o=>!o.visible));
 }
};
let released=0,stockReleased=0,tableReleased=0,sourceReleased=0;
root.children.slice(rows.length).forEach(o=>o.geometry.addEventListener('dispose',()=>released++));
ctrl.table.addEventListener('dispose',()=>tableReleased++);
box.addEventListener('dispose',()=>sourceReleased++);mat.forEach(m=>m.addEventListener('dispose',()=>sourceReleased++));
run(main);const first={...ctrl.read()};
run(main);assert.equal(first.writeBytes,ctrl.read().writeBytes);assert(first.count>0&&first.count<n);
run(mirror);
run(main,'draw-error');run(mirror,'scene-error');
for(let i=0;i<64;i++){
 main.rotation.y=i*Math.PI/30;mirror.rotation.y=1.32-i*Math.PI/29;
 run(main);run(mirror);
 if(i===13){
   ctrl.active=false;
   root.children.slice(rows.length).forEach(o=>o.addEventListener('dispose',()=>stockReleased++));
   run(main);run(mirror);ctrl.active=true;
 }
 if(i===28){canvas.dispatchEvent(new Event('webglcontextrestored'));history=0;restore++}
}
for(const [target,k,bad] of [[renderer,'sortObjects',false],[renderer.xr,'enabled',true],[scene,'overrideMaterial',mat[0]],
 [rows[0],'castShadow',true],[rows[0],'receiveShadow',true],[rows[0],'count',0],[root.position,'x',.1]]){
 const old=target[k];target[k]=bad;run(main,'reject');target[k]=old;run(main);
}
const final=ctrl.read();
assert.equal(peak,n);assert.equal(final.rows,60);assert.equal(final.prepared,n*64);
assert(partial>0&&indexed>0&&final.warmRows>0);
drop();
assert(renderer.render===source&&!renderer.__p0Slots134&&root.children.length===rows.length);
assert.equal(released,4);assert.equal(stockReleased,4);assert.equal(tableReleased,1);assert.equal(sourceReleased,0);
mat.forEach((m,i)=>{assert.equal(m.onBeforeCompile,prior[i][0]);assert.equal(m.customProgramCacheKey,prior[i][1])});
console.log(JSON.stringify({passes,original,indexed,selected,compared,partial,peak,first,final,thrown,restore,
  released,stockReleased,tableReleased,sourceReleased,unsupported:4,forcedOriginal:7}));

