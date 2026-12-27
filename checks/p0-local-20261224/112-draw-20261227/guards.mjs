// Isolated Three r180 CPU guards. No GL timings, map or physics substitutes.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const root=resolve(process.argv[2]),req=createRequire(resolve(root,'package.json'));
const compiled=req('esbuild').buildSync({entryPoints:[resolve(root,'src/cartography/transit112.ts')],platform:'node',format:'cjs',bundle:true,external:['three'],write:false});
const mod={exports:{}};new Function('require','module','exports',compiled.outputFiles[0].text)(req,mod,mod.exports);
const {rememberTransit112,installTransit112}=mod.exports,T=req('three');
assert.equal(T.REVISION,'180');
const s=new T.Scene(),main=new T.PerspectiveCamera(53,1.6,.1,600),mirror=main.clone();
main.position.set(0,3,10);mirror.position.set(0,-3,10);main.layers.enable(1);main.updateMatrixWorld();mirror.updateMatrixWorld();
const mat=new T.MeshStandardMaterial({color:0xe3ad59,side:T.DoubleSide});
mat.onBeforeCompile=sh=>{sh.uniforms.pigment={value:1};sh.vertexShader='varying vec3 vLand;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvLand=(modelMatrix*vec4(transformed,1.)).xyz;')};
mat.customProgramCacheKey=()=>'ok-pigment';
const roots=[new T.Group(),new T.Group(),new T.Group()];s.add(...roots);
const all=[];
for(const [j,root] of roots.entries()){
 root.position.set(j*7-3,j*2,0);root.userData.dynamic=true;
 for(let i=0;i<21;i++){
  const g=j===2?new T.CylinderGeometry(.085,.105,3.1,8):new T.BoxGeometry(.44,.1,3.96);
  const o=new T.Mesh(g,mat);o.position.set(i*.04,0,-j*1.6);o.rotation.x=i*.21;
  o.scale.set(1.04,.12,.31);o.castShadow=o.receiveShadow=true;root.add(o);all.push(o);
 }
 rememberTransit112(s,root,j===0?'wheel':'deck');
}
const other=new T.Mesh(all[0].geometry,mat);other.castShadow=other.receiveShadow=true;s.add(other);
const alien=mat.clone(),transparent=mat.clone();transparent.transparent=true;
const list={opaque:[],transmissive:[],transparent:[{object:other,material:transparent}],sort(){this.opaque.sort((a,b)=>a.z-b.z)}};
let tag='ok',force=false,rt=null,expected=[],batches=0,components=0,partCount=0,partial=0,frames=0,firstProgram=false;
const r={capabilities:{isWebGL2:true,maxVertexUniforms:1024},sortObjects:true,xr:{enabled:false},localClippingEnabled:false,clippingPlanes:[],shadowMap:{type:T.PCFSoftShadowMap,autoUpdate:true},
 getRenderTarget(){return rt},renderLists:{get:()=>list},
 render(sc,c){
   list.sort();const seq=[];let lastMat;
   assert.equal(list.transparent.length,1);assert.equal(list.transparent[0].material,transparent);
   if(force)throw Error('intentional');
   for(const it of list.opaque){
    const x=it.object,p=x.__transit112;
    if(!p){seq.push(x);continue}
    assert.equal(tag,'ok');assert.ok(p.rows.length>=2&&p.rows.length<=16);assert.equal(p.source,mat);
    assert.notEqual(lastMat,it.material);lastMat=it.material;
    x.onBeforeRender(r,s,c,it.geometry);
    assert.equal(it.geometry.instanceCount,p.rows.length);
    assert.ok(it.geometry.isInstancedBufferGeometry&&x.receiveShadow);
    if(!firstProgram){
      const shader={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}};
      it.material.onBeforeCompile(shader,r);assert(shader.vertexShader.includes('gl_InstanceID')&&shader.vertexShader.includes('vLand')&&shader.uniforms.pigment);
      assert.equal(shader.fragmentShader,T.ShaderLib.standard.fragmentShader);firstProgram=true;
    }
    for(const [j,o] of p.rows.entries()){
      seq.push(o);partCount++;
      const a=o.geometry;
      for(const [k,v] of Object.entries(a.attributes))assert.deepEqual(v.array,it.geometry.attributes[k].array);
      assert.deepEqual(a.index.array,it.geometry.index.array);
      const mv=new T.Matrix4().multiplyMatrices(c.matrixWorldInverse,o.matrixWorld);
      for(const [key,value] of [['ws112World',o.matrixWorld],['ws112MV',mv],['ws112N',new T.Matrix3().getNormalMatrix(mv)]]){
        const n=value.elements.length;assert.deepEqual(p.data[key].value.slice(j*n,(j+1)*n),new Float32Array(value.elements));components+=n;
      }
    }
    batches++;
   }
   assert.equal(seq.length,expected.length);seq.forEach((o,j)=>assert.equal(o,expected[j]));
 }};
const orig=r.render,sort=list.sort,uninstall=installTransit112(r,s,main);
assert(uninstall&&r.render!==orig);
function test(camera=main,which='ok',subset=all){
 tag=which;s.updateMatrixWorld(true);
 rt=camera===mirror?{}:null;r.shadowMap.autoUpdate=!rt;
 expected=subset.slice();expected.splice(11,0,other);
 list.opaque=expected.map((o,i)=>({object:o,geometry:o.geometry,material:o.material,z:i,groupOrder:0,renderOrder:0,group:null})).reverse();
 const start=batches;
 try{r.render(s,camera)}
 finally{
  assert.equal(list.sort,sort);assert.equal(list.opaque.length,expected.length);
  list.opaque.forEach((it,i)=>assert.equal(it.object,expected[i]));
 }
 if(which!=='ok')assert.equal(batches,start);
 else assert(batches>start);
 frames++;
}
for(let i=0;i<16;i++){
 roots[0].rotation.x=i*.58;roots[1].position.y+=.37;roots[2].rotation.y-=.1;
 for(const camera of [main,mirror]){
  const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const subset=all.filter(o=>{o.updateWorldMatrix(true,false);return frustum.intersectsObject(o)});
  if(subset.length>16&&subset.length<all.length){test(camera,'ok',subset);partial++}
  test(camera);
 }
}
const guards=[];
function reject(obj,k,value,desc=k){
 // Three's alpha-test setter increments version even when its old value is restored.
 // Reset only this synthetic fixture so each rejection has one independent cause.
 const old=obj[k],before=mat.version;obj[k]=value;
 try{test(main,desc);guards.push(desc)}finally{obj[k]=old;mat.version=before}
 test();
}
for(const [k,v] of Object.entries({transparent:true,map:new T.Texture(),opacity:.6,side:T.FrontSide,alphaTest:.01,wireframe:true,metalness:.1,roughness:.45,vertexColors:true,depthWrite:false,onBeforeCompile:()=>{},clippingPlanes:[]}))reject(mat,k,v);
reject(mat.color,'r',.1,'tint');reject(r,'sortObjects',false);reject(r.xr,'enabled',true,'XR');reject(list,'transmissive',[{}]);reject(s,'overrideMaterial',alien);
reject(all[0],'onBeforeRender',()=>{});reject(all[0],'castShadow',false);reject(all[0],'receiveShadow',false);reject(all[0],'material',alien);
reject(all[0].geometry.attributes.position,'version',2,'attribute version');reject(all[0].geometry.drawRange,'count',3,'partial indices');
reject(all[0].scale,'x',-1,'mirrored');reject(all[0].layers,'mask',2,'layer');reject(all[0],'parent',roots[1],'reparent');
force=true;assert.throws(()=>test(),/intentional/);force=false;test();
assert(uninstall());assert.equal(r.render,orig);assert(!uninstall());assert(partial>0);
console.log(JSON.stringify({kind:'synthetic CPU only',revision:T.REVISION,frames,partial,batches,parts:partCount,components,guards,restoredAfterThrow:true,uninstalled:true,fragmentPreserved:firstProgram},null,2));
