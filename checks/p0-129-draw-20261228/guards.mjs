// In-process r180 traversal tests. No WebGL performance claim.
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
const rootNode=new T.Group();scene.add(rootNode);
const pivot=new T.Group();rootNode.add(pivot);
const box=new T.BoxGeometry(),lambert=new T.MeshLambertMaterial({color:0xe3ad59});
const std=new T.MeshStandardMaterial({color:0x93a7dc,metalness:.26,roughness:.56});
const painted=std.customProgramCacheKey()+'-pigment';
std.customProgramCacheKey=()=>painted;
std.onBeforeCompile=s=>{s.uniforms.brush={value:1};s.vertexShader+='\n// painted';};
const glass=new T.MeshBasicMaterial({transparent:true,opacity:.6});
const unlit=new T.MeshBasicMaterial({color:0xffed9c});
let paintedPackets=0,basicPackets=0;
for(let i=0;i<11;i++){
  for(const mat of [std,unlit]){
    const o=new T.Mesh(new T.BoxGeometry(.173,.231,.063),mat);
    o.position.set((i-5)*.21,mat===unlit?1:2,6);o.receiveShadow=mat===std;
    scene.add(o);
  }
}
const leaves=new T.MeshStandardMaterial({color:0x5da138});
leaves.customProgramCacheKey=()=>'windstars-canopy-pigment';
const leafGeo=new T.BoxGeometry(.8,2,.7);
const all=[],casters=[],grove=[];
for(let i=0;i<360;i++){
  const g=i<284?box:i%2?new T.BoxGeometry(.4,.2,3.6):new T.CylinderGeometry(.15,.21,1.1,8);
  const o=new T.Mesh(g,i<284?lambert:std);
  o.position.set((i%40-20)*.6,Math.floor(i/40)*.8-2.5,((i%7)-3)*.35);
  o.scale.set(.12,.24+i*.005,.43);o.rotation.y=i*.07;
  if(i>=284){o.castShadow=o.receiveShadow=true;casters.push(o)}
  (i%3?rootNode:pivot).add(o);all.push(o);
}
const beacon=new T.Mesh(box,glass);scene.add(beacon);
// Expose ordinary byte-equivalent shape aliases before reusing the same
// source with InstancedMesh. Native draws must retain the exact geometry.
scene.add(new T.Mesh(leafGeo.clone(),std),new T.Mesh(leafGeo,std));
for(let i=0;i<5;i++){
 const o=new T.InstancedMesh(leafGeo,leaves,15);o.name='cc0/CommonTree_1/tiny/'+i;
 for(let j=0;j<15;j++){
  const mx=new T.Matrix4().makeRotationY(i*j*.021).setPosition((j-7)*5,i*.28,-i*2);
  o.setMatrixAt(j,mx);o.setColorAt(j,new T.Color(.2,j/16,.5));
 }
 o.castShadow=o.receiveShadow=true;o.computeBoundingSphere();scene.add(o);grove.push(o);casters.push(o);
}
// A user-customized shader can observe per-draw instance IDs. Never fold it.
const customShader=leaves.clone();
customShader.customProgramCacheKey=()=>'custom-instance-ID';
customShader.onBeforeCompile=s=>{s.vertexShader+='\n// int k=gl_InstanceID;';};
for(let i=0;i<2;i++){
  const o=new T.InstancedMesh(leafGeo,customShader,3);o.name='cc0/unknown/'+i;
  scene.add(o);
}
const sky=new T.Mesh(new T.SphereGeometry(740,36,24),new T.ShaderMaterial());
sky.frustumCulled=false;
const lake=new T.Mesh(box,glass);scene.add(sky,lake);
const real=scene.children.slice(),lists=new WebGLRenderLists(),list=lists.get(scene,0);
let target=null,custom=false,throwAt='',out=[],matches=0,batches=0,cuts=0,components=0,total=0,partial=0;
const f=new T.Frustum(),p=new T.Matrix4(),v=new T.Vector4();
let updates=0;
const renderer={info:{render:{frame:0}},capabilities:{isWebGL2:true,maxAttributes:16,logarithmicDepthBuffer:false},sortObjects:true,
 xr:{enabled:false},clippingPlanes:[],localClippingEnabled:false,renderLists:lists,
 shadowMap:{type:T.PCFSoftShadowMap,autoUpdate:true},getRenderTarget:()=>target,
 render(s,cam){
   if(s.matrixWorldAutoUpdate){s.updateMatrixWorld();updates++}this.info.render.frame++;cam.updateMatrixWorld();p.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);f.setFromProjectionMatrix(p);
   list.init();out=[];
   function project(o,order=0){
     if(!o.visible)return;
     if(o.layers.test(cam.layers)){
       if(o.isGroup)order=o.renderOrder;
       else if(o.isLOD&&o.autoUpdate)o.update(cam);
       else if(o.isMesh&&(!o.frustumCulled||f.intersectsObject(o))&&o.material.visible){
         const bound=o.boundingSphere??o.geometry.boundingSphere;
         if(!bound)o.geometry.computeBoundingSphere();
         const center=(bound??o.geometry.boundingSphere).center;
         const z=v.copy(center).applyMatrix4(o.matrixWorld).applyMatrix4(p).z;
         list.push(o,o.geometry,o.material,order,z,null);
       }
     }
     for(const child of o.children)project(child,order);
   }
   project(s);list.finish();if(throwAt==='project')throw Error('intentional');
   list.sort(custom?(a,b)=>b.id-a.id:null,null);
   assert.deepEqual(scene.children,real);
   if(throwAt==='render')throw Error('intentional');
   for(const row of list.opaque)out.push(row.object);
   assert(list.transparent.some(x=>x.object===beacon));
   const present=[];s.traverseVisible(o=>{if(o.castShadow)present.push(o)});
   assert.deepEqual(new Set(present),new Set(casters.filter(o=>o.visible)));
 }};
const raw=renderer.render,originalSort=list.sort,uninstall=installDraw129(renderer,scene,main),ctrl=renderer.__p0Draw129;
assert(ctrl&&ctrl.entries>300&&ctrl.cells>0);
function run(cam=main,allow=true){
 target=cam===main?null:{};renderer.shadowMap.autoUpdate=!target;
 ctrl.active=false;renderer.render(scene,cam);const expected=out.slice();
 ctrl.active=true;renderer.render(scene,cam);
 assert.equal(list.sort,originalSort);assert.deepEqual(scene.children,real);
 const reported=cam===main?ctrl.main:ctrl.mirror;
 let pos=0,dropped=0,used=0;
 for(const proxy of out){
    if(!proxy.name.startsWith('p0-129/')){assert(proxy===expected[pos++],'unexpected item '+pos);continue}
    assert(allow);used++;
    if(proxy.isInstancedMesh){
      const full=[];
      while(pos<expected.length&&grove.includes(expected[pos])){
        const x=expected[pos++];
        for(let j=0;j<x.count;j++)full.push([x,j]);
      }
      let index=0;
      for(const [o,j] of full){
        const src=o.instanceMatrix.array.slice(j*16,j*16+16);
        const got=proxy.instanceMatrix.array.slice(index*16,index*16+16);
        if(index>=proxy.count||!src.every((x,k)=>x===got[k])){
          const m=new T.Matrix4().fromArray(src);
          // Every corner is outside one common frustum half-space.
          const verts=leafGeo.attributes.position;
          assert(f.planes.some(plane=>{
            for(let i=0;i<verts.count;i++)if(plane.distanceToPoint(new T.Vector3().fromBufferAttribute(verts,i).applyMatrix4(m))>=-.05)return false;
            return true;
          }));
          dropped++;continue;
        }
        assert.deepEqual(o.instanceColor.array.slice(j*3,j*3+3),proxy.instanceColor.array.slice(index*3,index*3+3));
        assert.equal(o.material,proxy.material);assert.equal(o.geometry,proxy.geometry);index++;
      }
      assert.equal(index,proxy.count);
    }else{
      const g=proxy.geometry,buf=g.attributes.wsWorld129.data.array,base=g.attributes.wsWorld129.offset;
      assert.equal(g.attributes.wsView129.offset,base+16);assert.equal(g.attributes.wsNormal129.offset,base+32);
      assert(base+g.instanceCount*41<=buf.length);
      assert(g.isInstancedBufferGeometry&&g.instanceCount>1);
      for(let i=0;i<g.instanceCount;i++){
        const x=expected[pos++],mv=new T.Matrix4().multiplyMatrices(cam.matrixWorldInverse,x.matrixWorld);
        assert.equal(proxy.receiveShadow,x.receiveShadow);
        const a=new Float32Array([...x.matrixWorld.elements,...mv.elements,...new T.Matrix3().getNormalMatrix(mv).elements]);
        assert.deepEqual(buf.slice(base+i*41,base+(i+1)*41),a);components+=41;
        for(const k of ['position','normal','uv'])assert.deepEqual(x.geometry.attributes[k].array,g.attributes[k].array);
        assert.deepEqual(x.geometry.index?.array,g.index?.array);
        assert(proxy.material.color.equals(x.material.color));
        if(x.material===unlit)basicPackets++;
        if(x.material===std){
          paintedPackets++;
          assert.equal(proxy.material.roughness,std.roughness);
          assert.equal(proxy.material.metalness,std.metalness);
          assert(proxy.material.emissive.equals(std.emissive));
          assert.equal(proxy.material.emissiveIntensity,std.emissiveIntensity);
          const shader={uniforms:{},vertexShader:'void main(){}',fragmentShader:'original'};
          proxy.material.onBeforeCompile(shader,renderer);
          assert.equal(shader.fragmentShader,'original');assert(shader.uniforms.brush&&shader.vertexShader.includes('painted'));
        }
      }
    }
 }
 assert.equal(pos,expected.length);
 if(allow){assert(used>0);assert.equal(reported.cut,dropped);assert.equal(reported.batches,used)}
 else assert.equal(used,0);
 total++;batches+=used;cuts+=dropped;matches+=pos;
 if(pos<all.length)partial++;
}
for(let i=0;i<28;i++){
  pivot.rotation.y=i*.21;rootNode.rotation.x=i*.03;
  pivot.position.y=.4*Math.sin(i);rootNode.position.x=(i-6)*.3;
  for(const o of all)o.visible=(o.id+i)%13!==1;
  for(const cam of [main,mirror])run(cam);
}
for(const o of all)o.visible=true;
for(let i=0;i<9;i++){
  main.rotation.set(.012*i,.026*i,-.004*i);
  mirror.rotation.set(-.012*i,.026*i,.004*i);
  std.roughness=.42+.05*i;std.metalness=.034*i;std.emissiveIntensity=.24*i;
  std.emissive.setRGB(.1*i,.01,.02);unlit.color.setRGB(.15*i,.13,.11);
  run();run(mirror);
}
main.rotation.set(0,0,0);mirror.rotation.set(0,0,0);
assert(paintedPackets>0&&basicPackets>0);
run();run();assert.equal(ctrl.main.dirty,0);
ctrl.fine=false;run();assert.equal(ctrl.main.cut,0);ctrl.fine=true;
let negatives=0;
function avoid(change,undo){change();run(main,false);undo();negatives++}
for(const [o,k,x] of [[renderer,'sortObjects',false],[renderer.xr,'enabled',true],[renderer,'localClippingEnabled',true],
 [renderer,'clippingPlanes',[new T.Plane()]],[renderer.shadowMap,'type',T.VSMShadowMap],[scene,'overrideMaterial',std],[main,'reversedDepth',true]]){
 const was=o[k];if(Object.getOwnPropertyDescriptor(T.Camera.prototype,k)?.get)continue;
 avoid(()=>o[k]=x,()=>o[k]=was);
}
avoid(()=>custom=true,()=>custom=false);
for(const stage of ['project','render']){
  throwAt=stage;assert.throws(()=>renderer.render(scene,main),/intentional/);
  assert.deepEqual(scene.children,real);assert.equal(list.sort,originalSort);
  assert(!list.opaque.some(t=>t.object?.name.startsWith('p0-129/')));
  throwAt='';run();negatives++;
}
const subjects=all.slice(0,284);
for(const [k,x]of [['onBeforeRender',()=>{}],['onAfterRender',()=>{}],['renderOrder',1],['receiveShadow',true],['frustumCulled',false]]){
 const old=subjects[0][k];for(const o of subjects)o[k]=x;
 run();assert(!out.some(x=>x.name==='p0-129/MeshLambertMaterial'));negatives++;
 for(const o of subjects)o[k]=old;
}
for(const [k,x]of [['side',T.BackSide],['depthFunc',T.EqualDepth],['opacity',.5],['flatShading',true],['fog',false],
  ['map',new T.Texture()],['alphaHash',true],['onBeforeCompile',()=>{}],['customProgramCacheKey',()=> 'changed']]){
 const old=lambert[k];lambert[k]=x;run();
 assert(!out.some(x=>x.name==='p0-129/MeshLambertMaterial'),k);negatives++;
 lambert[k]=old;
}
for(const o of subjects)o.scale.x*=-1;
run();assert(!out.some(x=>x.name==='p0-129/MeshLambertMaterial'));negatives++;
for(const o of subjects)o.scale.x*=-1;
const originalArrays=grove.map(o=>o.instanceMatrix.array);
for(const o of grove){
  const a=o.instanceMatrix.array=o.instanceMatrix.array.slice();
  for(let i=0;i<o.count;i++)a[16*i+12]*=.12;
  o.computeBoundingSphere();
}
run();assert.equal(ctrl.main.cut,0);negatives++;
for(const [i,o] of grove.entries()){
  o.instanceMatrix.array=originalArrays[i];o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();
}
run();assert.equal(ctrl.main.cut,0);negatives++;
for(const o of grove)o.position.x=1;
run();assert(!out.some(x=>x.isInstancedMesh&&x.name.startsWith('p0-129/')));negatives++;
for(const o of grove)o.position.x=0;
box.attributes.position.needsUpdate=true;run();assert(!out.some(x=>x.name==='p0-129/MeshLambertMaterial'));negatives++;
let shared=0,blocked=0,verified=0;
async function pair(change,expected){
 target={};renderer.shadowMap.autoUpdate=false;
 ctrl.active=ctrl.pair=true;
 sky.position.copy(mirror.position);lake.visible=false;renderer.render(scene,mirror);
 target=null;renderer.shadowMap.autoUpdate=true;sky.position.copy(main.position);lake.visible=true;
 if(change==='wrong-mirror')mirror.position.x++;
 if(change==='hidden')lake.visible=false;
 if(change==='extra')renderer.info.render.frame++;
 if(change==='disabled')ctrl.pair=false;
 if(change!=='none')restoredSky129(renderer,scene,main,sky,lake);
 if(change==='async')await Promise.resolve();
 const before=updates;
 if(change==='failure')throwAt='render';
 if(throwAt)assert.throws(()=>renderer.render(scene,main),/intentional/);
 else renderer.render(scene,main);
 throwAt='';
 assert.equal(ctrl.main.paired,Number(expected),change);assert.equal(updates-before,expected?0:1);
 assert(scene.matrixWorldAutoUpdate);assert.deepEqual(scene.children,real);
 if(expected)shared++;else blocked++;
 const after=[];scene.traverse(o=>after.push([o,o.matrixWorld.elements.slice()]));
 scene.updateMatrixWorld(true);
 for(const [o,x]of after){assert.deepEqual(o.matrixWorld.elements,x);verified+=16}
 renderer.render(scene,main);assert.equal(ctrl.main.paired,0);
 if(change==='wrong-mirror')mirror.position.x--;
 lake.visible=true;ctrl.pair=true;
}
for(let i=0;i<8;i++){
 rootNode.rotation.z=i*.05;pivot.position.x=i*.03;
 main.position.z=mirror.position.z=11-i*.04;await pair('active',true);
}
await pair('failure',true);
for(const k of ['wrong-mirror','hidden','extra','disabled','async','none'])await pair(k,false);
uninstall();assert.equal(renderer.render,raw);assert(!renderer.__p0Draw129);assert.deepEqual(scene.children,real);
console.log(JSON.stringify({three:T.REVISION,passes:total,partial,entries:ctrl.entries,cells:ctrl.cells,
 inputDraws:matches,batches,components,cuts,negativeCases:negatives,paired:shared,blocked,verified,paintedPackets,basicPackets,removed:true}));
