// A real Three r180 scene and matrix implementation. No browser, GPU or game-loop substitution.
import assert from 'node:assert/strict';
import * as T from 'three';
import {renderPair84} from './guarded-pair84.ts';
assert.equal(T.REVISION,'180');
function make(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),sky=new T.Mesh(),water=new T.Mesh();
 const root=new T.Group(),hidden=new T.Group(),skin=new T.SkinnedMesh(),bone=new T.Bone();
 const inst=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),3);
 scene.position.set(3,2,-5);scene.add(root,sky,water);
 root.rotation.set(-.4,.2,.3);root.add(skin,hidden,inst);hidden.visible=false;hidden.add(new T.Mesh());skin.add(bone);
 skin.bind(new T.Skeleton([bone]));
 const count={full:0,mirror:0,screen:0};let revision=0;
 const state={scene,sky,water,camera,root,inst,hidden,skin,bone,count,
  advance(){revision++},target:null,seen:false,p:null};
 const renderer={getRenderTarget:()=>state.target,xr:{enabled:false},shadowMap:{autoUpdate:true}};
 function draw(k){
  // Three r180 WebGLRenderer.js:1536 and :1540 matrix prelude only.
  if(scene.matrixWorldAutoUpdate){scene.updateMatrixWorld();count.full++}
  if(!k.parent&&k.matrixWorldAutoUpdate)k.updateMatrixWorld();
 }
 const mirror=camera.clone();
 state.p={scene,sky,camera,renderer,optIn:true,quality:1,revision:()=>revision,
  reflect(){
   count.mirror++;water.visible=false;
   mirror.copy(camera);mirror.position.y*=-1;sky.position.copy(mirror.position);
   draw(mirror);water.visible=true;sky.position.copy(camera.position);return true;
  },
  renderScreen(){count.screen++;state.seen=!scene.matrixWorldAutoUpdate;draw(camera)}};
 return state;
}
function evolve(s,j){
 s.root.position.set(Math.sin(j*.017),0,Math.cos(j*.03));s.hidden.position.y=j/127;
 s.bone.rotation.x=Math.sin(j*.04);s.camera.position.set(Math.sin(j*.02),20+j*.01,115-j/17);
 s.camera.rotation.y=j*.002;s.inst.setMatrixAt(1,new T.Matrix4().makeTranslation(j*.1,2,-j*.1));
 s.inst.instanceMatrix.needsUpdate=true;
 if(j===12||j===64)s.root.add(new T.Group());
 if(j===40)s.root.remove(s.root.children.at(-1));
}
const matrices=s=>{const v=[];s.scene.traverse(o=>v.push(o.matrixWorld.toArray()));return [...v,s.skin.bindMatrixInverse.toArray(),s.camera.matrixWorld.toArray(),s.camera.matrixWorldInverse.toArray()]};
const off=make(),on=make();off.p.optIn=false;
let matricesCompared=0;
for(let j=0;j<128;j++){
 for(const x of [off,on])evolve(x,j);
 assert.equal(renderPair84(off.p),false);assert.equal(renderPair84(on.p),true);
 const ref=matrices(off);assert.deepEqual(matrices(on),ref);matricesCompared+=ref.length;
 assert.deepEqual(on.inst.instanceMatrix.array,off.inst.instanceMatrix.array);
 assert(on.seen&&!off.seen&&on.scene.matrixWorldAutoUpdate&&on.water.visible&&off.water.visible);
}
assert.deepEqual(off.count,{full:256,mirror:128,screen:128});
assert.deepEqual(on.count,{full:128,mirror:128,screen:128});
let fallback=0;
for(const change of [
 s=>s.p.optIn=false,s=>s.p.quality=2,s=>s.p.revision=undefined,s=>s.p.revision=()=>null,
 s=>s.p.revision=()=>{throw Error('unavailable')},s=>s.p.revision=()=>NaN,s=>s.p.revision=()=>-1,s=>s.p.renderer.xr.enabled=true,
 s=>s.target={},s=>s.p.renderer.shadowMap.autoUpdate=false,s=>s.sky.add(new T.Group()),
 s=>s.scene.overrideMaterial=new T.MeshBasicMaterial(),s=>s.scene.add(s.camera),
 s=>s.p.reflect=()=>false,s=>s.sky.matrixAutoUpdate=false,s=>s.sky.matrixWorldAutoUpdate=false,
 s=>s.scene.remove(s.sky),
 s=>{const fn=s.p.reflect;s.p.reflect=()=>{fn();s.root.position.x=17;s.advance();return true}},
 s=>{const fn=s.p.reflect;s.p.reflect=()=>{fn();s.sky.position.y+=1;return true}},
 s=>{const fn=s.p.reflect;s.p.reflect=()=>{fn();s.scene.matrixWorldNeedsUpdate=true;return true}}
]){
 const s=make();change(s);assert.equal(renderPair84(s.p),false);
 assert.equal(s.count.screen,1);assert(!s.seen&&s.scene.matrixWorldAutoUpdate);fallback++;
}
const failure=make(),screen=failure.p.renderScreen;
failure.p.renderScreen=()=>{assert(!failure.scene.matrixWorldAutoUpdate);throw Error('screen failure')};
assert.throws(()=>renderPair84(failure.p),/screen failure/);assert(failure.scene.matrixWorldAutoUpdate);
failure.p.renderScreen=screen;assert(renderPair84(failure.p));
const changed=make(),original=changed.p.reflect;
changed.p.reflect=()=>{original();changed.root.position.x=99;changed.advance();return true};
assert(!renderPair84(changed.p));assert.equal(changed.root.matrixWorld.elements[12],102);
const nested=make(),saved=nested.p.reflect;
nested.p.reflect=()=>{saved();assert(!renderPair84({...nested.p,reflect:saved}));return true};
assert(!renderPair84(nested.p));assert(nested.scene.matrixWorldAutoUpdate);
assert.equal(nested.count.full,4);
const inScreen=make(),baseScreen=inScreen.p.renderScreen;
inScreen.p.renderScreen=()=>{
 baseScreen();assert(!inScreen.scene.matrixWorldAutoUpdate);
 assert(!renderPair84({...inScreen.p,renderScreen:baseScreen}));
 assert(!inScreen.scene.matrixWorldAutoUpdate);
};
assert(renderPair84(inScreen.p));assert(inScreen.scene.matrixWorldAutoUpdate);
assert.equal(inScreen.count.full,3);
const failMirror=make(),origMirror=failMirror.p.reflect;
failMirror.p.reflect=()=>{throw Error('mirror failure')};
assert.throws(()=>renderPair84(failMirror.p),/mirror failure/);assert.equal(failMirror.count.screen,0);
failMirror.p.reflect=origMirror;assert(renderPair84(failMirror.p));
const disabled=make();disabled.scene.matrixWorldAutoUpdate=false;
assert(!renderPair84(disabled.p));assert(!disabled.scene.matrixWorldAutoUpdate);
console.log(JSON.stringify({nestedFallback:true,mirrorThrow:true,preservedOff:true,three:T.REVISION,pairs:128,matricesCompared,off:off.count,on:on.count,fallback,restoredAfterThrow:true,revisionInvalidation:true,gpu:'NOT RUN'}));
