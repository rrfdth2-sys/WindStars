// Differential tests against installed Three r180, including side effects and signed zero.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {readFileSync as read} from 'node:fs';
import {sha,save} from './app.mjs';
const [root,output]=process.argv.slice(2),req=createRequire(resolve(root,'package.json')),T=req('three');
const f=join(root,'src/world/p0-pair88.ts'),bytes=read(f);
assert.equal(sha(bytes),'88e8304eeca498f98dcac8ea6e0854610c6a04b32e1eeda072771d665c14e221');
assert.equal(T.REVISION,'180');
const old=T.Object3D.prototype.updateMatrixWorld,counts={A:0,B:0};let arm;
T.Object3D.prototype.updateMatrixWorld=function(force){if(arm)counts[arm]++;return old.call(this,force)};
const mod={exports:{}};
const js=req('esbuild').transformSync(bytes,{loader:'ts',format:'cjs',target:'es2022'}).code;
new Function('require','module','exports',js)(req,mod,mod.exports);
const {screen88}=mod.exports;
const camera=new T.PerspectiveCamera();
function make(){
 const scene=new T.Scene(),a=new T.Group(),b=new T.Group(),c=new T.Group(),d=new T.Group(),e=new T.Group();
 const geo=new T.BoxGeometry(),mat=new T.MeshLambertMaterial();
 const leaf=new T.Mesh(geo,mat),dynamic=new T.InstancedMesh(geo,mat,3),bone=new T.Bone(),skin=new T.SkinnedMesh(geo,mat);
 scene.add(a,b,c,d);a.add(leaf,dynamic);b.add(e);skin.add(bone);skin.bind(new T.Skeleton([bone]));c.add(skin);
 const lod=new T.LOD();d.add(lod);lod.addLevel(new T.Mesh(geo,mat),0).addLevel(new T.Mesh(geo,mat),10);
 const list=[];scene.traverse(o=>list.push(o));const calls=[];
 const r={xr:{enabled:false},getRenderTarget:()=>null,shadowMap:{enabled:true,autoUpdate:true},
   render(s,cam){if(s.matrixWorldAutoUpdate===true)s.updateMatrixWorld();calls.push('screen');cam.updateMatrixWorld()}};
 return {scene,a,b,c,d,e,dynamic,skin,leaf,bone,lod,r,list,calls};
}
const cases={
 identity:()=>{},
 stale:({a,leaf})=>{a.matrix.makeRotationX(.3);a.matrixWorld.makeScale(2,3,4);leaf.matrixWorld.makeTranslation(1,2,3)},
 anim:({b,e,bone})=>{b.position.set(-3,7,5);e.rotation.set(.42,.12,2);bone.quaternion.setFromAxisAngle(new T.Vector3(0,1,0),.5)},
 negativeZero:({a,b,c})=>{a.position.x=-0;b.quaternion.set(0,-0,0,1);c.quaternion.set(0,0,0,-1)},
 dirty:({leaf,b})=>{leaf.matrixWorldNeedsUpdate=true;b.matrixWorldNeedsUpdate=true},
 manualLocal:({a,leaf})=>{a.matrixAutoUpdate=false;a.matrix.makeScale(1,3,-2);leaf.position.x=5},
 manualWorld:({a,b})=>{a.matrixWorldAutoUpdate=false;a.matrixWorld.makeTranslation(-8,1,5);b.matrixWorldAutoUpdate=false},
 rootManual:({scene})=>{scene.matrixAutoUpdate=false;scene.matrix.makeTranslation(2,7,4);scene.matrixWorldNeedsUpdate=true},
 rootDisabled:({scene})=>{scene.matrixWorldAutoUpdate=false},
 local:({a,e})=>{a.scale.set(0,2,-3);e.position.y=Infinity},
 attached:({b,leaf})=>{b.attach(leaf);b.position.x=1},
 moved:({b,leaf,dynamic})=>{leaf.position.set(4,3,2);b.add(leaf);dynamic.setMatrixAt(1,new T.Matrix4().makeRotationY(.3));dynamic.instanceMatrix.needsUpdate=true},
 removal:({a,leaf})=>a.remove(leaf),
 callback:({a,b,calls})=>{const prev=a.updateMatrixWorld;a.updateMatrixWorld=function(force){calls.push(['callback',force]);b.position.x++;return prev.call(this,force)}},
 ancestor:({scene,a,calls})=>{const prev=a.updateMatrix;a.updateMatrix=function(){calls.push('parent');prev.call(this);scene.matrixWorld.makeTranslation(-1,2,3)}},
 grandchild:({scene,leaf})=>{leaf.updateMatrix=()=>{scene.matrixWorld.makeTranslation(4,2,3)}},
 customCompose:({e,calls})=>{e.matrix.compose=function(){calls.push('compose');return this.makeRotationX(.3)}},
 customMultiply:({leaf,calls})=>{leaf.matrixWorld.multiplyMatrices=function(){calls.push('multiply');return this.makeScale(2,5,8)}},
 skinned:({skin,bone})=>{skin.position.z=4;bone.position.x=3;skin.bindMatrixInverse.makeTranslation(91,4,2)},
 hidden:({d,lod,leaf})=>{d.visible=false;lod.visible=false;leaf.castShadow=true;leaf.layers.set(2)},
 force:({r,calls})=>{r.render=s=>{s.updateMatrixWorld(true);calls.push('forced')}},
 double:({r,calls})=>{r.render=s=>{s.updateMatrixWorld();s.updateMatrixWorld();calls.push('double')}},
 nested:({a,scene,calls})=>{let hit=false;const old=a.updateMatrixWorld;a.updateMatrixWorld=function(force){if(!hit){hit=true;calls.push('nested');scene.updateMatrixWorld()}old.call(this,force)}},
 delayed:({r,calls})=>{r.render=()=>calls.push('no-scene-call')},
 afterThrow:({r})=>{r.render=s=>{s.updateMatrixWorld();throw Error('after')}},
 beforeThrow:({r})=>{r.render=()=>{throw Error('before')}},
 nodeThrow:({leaf})=>{leaf.updateMatrixWorld=()=>{throw Error('leaf')}},
 customScene:({scene,calls})=>{scene.updateMatrixWorld=function(force){calls.push('customRoot');old.call(this,force)}},
 sceneParent:({scene})=>{const b=new T.Group();b.position.set(9,8,7);b.updateMatrixWorld();b.add(scene)},
 override:({scene})=>{scene.overrideMaterial=new T.MeshNormalMaterial()},
 xr:({r})=>{r.xr.enabled=true},shadowOff:({r})=>{r.shadowMap.enabled=false},
 shadowFreeze:({r})=>{r.shadowMap.autoUpdate=false},target:({r})=>{r.getRenderTarget=()=>({})},
 locked:({scene})=>{Object.preventExtensions(scene)}
};
const reports=[],values=[];
function run(name,variant,makeEdit){
 const x=make();x.scene.updateMatrixWorld(true);makeEdit(x);
 const {scene,r,list,calls}=x;
 const before=Object.getOwnPropertyDescriptor(scene,'updateMatrixWorld');
 const refs=list.map(o=>[o.matrix,o.matrixWorld,o.matrix.elements,o.matrixWorld.elements]);
 let err=null,oldCount=counts[variant];arm=variant;
 try{variant==='B'?screen88(r,scene,camera):r.render(scene,camera)}catch(e){err=e.message}
 finally{arm=null}
 assert.deepEqual(Object.getOwnPropertyDescriptor(scene,'updateMatrixWorld'),before);
 const frames=list.map((o,i)=>{
  const slot=refs[i];assert(slot[0]===o.matrix&&slot[1]===o.matrixWorld&&slot[2]===o.matrix.elements&&slot[3]===o.matrixWorld.elements);
  values.push(o.matrix.elements.length+o.matrixWorld.elements.length+(o.isSkinnedMesh?16:0));
  return [o.type,o.matrix.elements,o.matrixWorld.elements,o.matrixWorldNeedsUpdate,o.matrixAutoUpdate,o.matrixWorldAutoUpdate,
   o.bindMatrixInverse?.elements,o.instanceMatrix?.array,o.instanceMatrix?.version,o.visible,o.layers.mask,o.castShadow,
   o.children.map(x=>list.indexOf(x)),list.indexOf(o.parent)];
 });
 return {frames,calls,err,count:counts[variant]-oldCount};
}
function pair(name,edit){
 const {count:a,...x}=run(name,'A',edit),{count:b,...y}=run(name,'B',edit);
 assert.deepEqual(y,x,name);assert(b<=a,name);if(name==='identity')assert(b<a);
 if(['xr','customScene','sceneParent','locked','override','shadowOff','shadowFreeze','target','rootDisabled','force','rootManual'].includes(name))assert.equal(a,b);
 if(name.endsWith('Throw'))assert.equal(typeof x.err,'string');else assert.equal(x.err,null,name);
 return {name,n:x.frames.length,a,b,calls:x.calls,expectedThrow:x.err};
}
for(const [name,edit] of Object.entries(cases))reports.push(pair(name,edit));
let seed=88069;
function rnd(){seed=(1664525*seed+1013904223)>>>0;return seed/2**32}
const random=[];
for(let n=0;n<256;n++){
 const list=Array.from({length:14},()=>[Math.floor(rnd()*11),rnd()-.5,rnd()-.5,rnd()-.5]);
 const p=pair('generated'+n,x=>x.list.forEach((o,i)=>{
  const [k,a,b,c]=list[i];
  if(k===0)o.position.set(a,b,c);
  if(k===1)o.rotation.set(10*a,10*b,10*c);
  if(k===2)o.scale.set(a,2*b,3*c);
  if(k===3)o.matrixWorld.elements[n%16]=a;
  if(k===4)o.matrix.elements[(n+1)%16]=b;
  if(k===5)o.matrixWorldNeedsUpdate=true;
  if(k===6)o.visible=false;
 }));
 random.push([p.a,p.b]);
}
T.Object3D.prototype.updateMatrixWorld=old;
const result={r180:T.REVISION,node:process.version,helper:sha(bytes),reports,random,seed:88069,pairs:reports.length+random.length,
  numbersCompared:values.reduce((n,v)=>n+v,0)/2,nativeCalls:counts,mismatch:0};
save(output,result);console.log(result.pairs,result.numbersCompared,counts);
