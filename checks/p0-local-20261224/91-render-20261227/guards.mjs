// Headless CPU checks against the exact ON implementation and Three r180.
// No GL or timing extrapolation: these are additional invalidation/edge controls.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const dir=resolve(process.argv[2]),load=path=>import(pathToFileURL(resolve(dir,path)));
const T=await load('node_modules/three/build/three.module.js');
assert.equal(T.REVISION,'180');
const mod='src/world/p0-static91.ts',sha=x=>createHash('sha256').update(x).digest('hex');
const source=read(resolve(dir,mod),'utf8');
const patch=read(new URL('./static91.patch',import.meta.url),'utf8');
assert.equal(patch.split('+++ b/'+mod+'\n')[1].trimEnd().split('\n').slice(1).map(x=>x.slice(1)).join('\n')+'\n',source);
const {markStatic91,installStatic91}=await load(mod);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(56,16/9,.07,950),mirror=cam.clone();
cam.layers.enable(1);
const metal=new T.MeshLambertMaterial({color:0x443a29}),lens=new T.MeshBasicMaterial({color:0xffffff});
const round=new T.CylinderGeometry(1,1,1,8),shape=[new T.BoxGeometry(),round,round,new T.CylinderGeometry(.66,1,1,8)];
const rows=[],roots=[],owners=[{},{}],src=new Map();
let token=0;
for(const owner of owners)for(let i=0;i<8;i++){
 const root=new T.Group(),x=i%2,y=(i>>1)%2,z=(i>>2)%2;
 root.name='mine-lanterns/'+[x,y,z].join('/');
 roots.push(root);scene.add(root);markStatic91(root,owner);
 const center=new T.Vector3(3+x*28+i,8+28*y,6+28*z+owners.indexOf(owner)*3);
 for(let k=0;k<4;k++){
  const o=new T.InstancedMesh(shape[k],k===2?lens:metal,(1+i%3)*(k===0?7:1));
  o.name=k===2?'glass-lens':'metal-cage';
  for(let j=0;j<o.count;j++){
   const p=center.clone().add(new T.Vector3(.073*j,.19*(k-1),.113*(j+1)*Math.sin(i+k)));
   const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),i*.37+k*.12);
   const mat=new T.Matrix4().compose(p,q,new T.Vector3(.12+j*.02,.11+k*.04,.09));
   o.setMatrixAt(j,mat);
   if(k===2)o.setColorAt(j,new T.Color(j%2?0xffc478:0xb2eddd));
   const key=Array.from(o.instanceMatrix.array.slice(j*16,j*16+16)).join(',');
   assert(!src.has(key));src.set(key,{token:token++,owner,o,k,j});
  }
  o.computeBoundingSphere();root.add(o);rows.push(o);
 }
}
const fr=new T.Frustum(),pv=new T.Matrix4(),v=new T.Vector4();
let drawPools=0,throws=false,target=null,packed=0;
const select=(c,comparison=false)=>{
 scene.updateMatrixWorld();c.updateMatrixWorld();
 fr.setFromProjectionMatrix(pv.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
 const objects=[];
 scene.traverseVisible(o=>{
  if(!o.isInstancedMesh||!o.layers.test(c.layers)||!o.material.visible||(o.frustumCulled&&!fr.intersectsObject(o)))return;
  const z=v.copy(o.boundingSphere.center).applyMatrix4(o.matrixWorld).applyMatrix4(pv).z;
  objects.push({o,z});
 });
 objects.sort((a,b)=>a.o.material.id-b.o.material.id||a.z-b.z||a.o.id-b.o.id);
 const result=[],order=new Map();
 for(const {o} of objects){
  const ownersHere=new Set();
  const pool=o.name.startsWith('p0-91/');
  if(pool){assert(!comparison);drawPools++;packed+=o.count}
  for(let j=0;j<o.count;j++){
   const key=Array.from(o.instanceMatrix.array.slice(j*16,j*16+16)).join(','),part=src.get(key);
   assert(part);assert(o.geometry===part.o.geometry&&o.material===part.o.material);
   assert(o.matrixWorld.equals(part.o.matrixWorld));
   if(o.instanceColor)assert.deepEqual(o.instanceColor.array.slice(j*3,j*3+3),part.o.instanceColor.array.slice(part.j*3,part.j*3+3));
   ownersHere.add(part.owner);result.push(part.token);
   if(part.k!==2&&part.j===0){
    const id=part.o.parent.id;
    if(!order.has(id))order.set(id,[]);
    order.get(id).push(part.k);
   }
  }
  assert.equal(ownersHere.size,1);
 }
 return {result:result.sort((a,b)=>a-b),order:[...order].sort((a,b)=>a[0]-b[0])};
};
const original=function(s,c){
 s.updateMatrixWorld();c.updateMatrixWorld();
 s.onBeforeRender(this,s,c,target);
 if(throws)throw Error('test draw error');
 return select(c);
};
const before=scene.onBeforeRender;
const renderer={render:original,getRenderTarget:()=>target,sortObjects:true,xr:{enabled:false},shadowMap:{type:T.PCFSoftShadowMap,autoUpdate:true}};
scene.updateMatrixWorld();
const remove=installStatic91(renderer,scene,cam);
assert(remove);
let count=0,instances=0,partial=0;
function pair(c=cam,fallback=false){
 const raw=select(c,true),old=rows.map(o=>o.visible),n=drawPools;
 const test=renderer.render(scene,c);
 assert.deepEqual(raw,test);
 assert.deepEqual(rows.map(o=>o.visible),old);
 assert(scene.onBeforeRender===before);
 assert(!scene.children.some(o=>o.name.startsWith('p0-91/')&&o.visible));
 if(fallback)assert.equal(drawPools,n);
 instances+=raw.result.length;count++;
 if(raw.result.length&&raw.result.length<token)partial++;
}
for(let i=0;i<96;i++){
 const angle=i*Math.PI/48;
 cam.position.set(23+58*Math.sin(angle),24+22*Math.sin(angle*3),20+58*Math.cos(angle));
 cam.lookAt(19+42*Math.cos(angle*2),14,19+54*Math.sin(angle*2));pair();
 mirror.position.copy(cam.position);mirror.position.y*=-1;mirror.lookAt(23,5,25);mirror.layers.set(0);
 target={};renderer.shadowMap.autoUpdate=false;pair(mirror);target=null;renderer.shadowMap.autoUpdate=true;
}
assert(drawPools>0&&partial>0);
cam.position.set(21,22,105);cam.lookAt(24,20,20);
rows[0].visible=false;roots[1].visible=false;rows[10].visible=false;pair();
rows[0].visible=true;roots[1].visible=true;rows[10].visible=true;
const negative=[];
function reject(label,obj,k,newValue){
 const old=obj[k];obj[k]=newValue;
 try{pair(cam,true);negative.push(label)}finally{obj[k]=old}
}
reject('layer',rows[0].layers,'mask',2);reject('sort',renderer,'sortObjects',false);
reject('cast',rows[0],'castShadow',true);reject('receive',rows[0],'receiveShadow',true);
reject('dynamic',roots[0].userData,'dynamic',true);reject('moving',roots[0].position,'x',1);
reject('glass',lens,'transparent',true);reject('texture',lens,'map',new T.Texture());
reject('material',rows[0],'material',metal.clone());reject('geometry',rows[0],'geometry',shape[0].clone());
reject('order',rows[0],'renderOrder',3);reject('callback',rows[0],'onBeforeRender',()=>{});
reject('override',scene,'overrideMaterial',lens);reject('shadow mode',renderer.shadowMap,'type',T.VSMShadowMap);
reject('draw range owner',rows[0],'count',rows[0].count-1);reject('XR',renderer.xr,'enabled',true);
reject('offscreen transform',rows[0],'frustumCulled',false);
throws=true;assert.throws(()=>renderer.render(scene,cam),/test draw error/);throws=false;
assert(rows.every(o=>o.visible)&&scene.onBeforeRender===before);pair();
rows[2].instanceColor.needsUpdate=true;pair(cam,true);negative.push('color version');
rows[0].instanceMatrix.needsUpdate=true;pair(cam,true);negative.push('matrix version together with color');
remove();assert(renderer.render===original);assert.equal(scene.children.length,roots.length);
pair(cam,true);
console.log(JSON.stringify({source:sha(source),three:T.REVISION,scope:'synthetic CPU frusta, order within each cage, matrix and instance colors; no renderer timing',
  count,partial,instances,drawPools,packed,negative,exceptionRestored:true,disposed:true},null,2));
