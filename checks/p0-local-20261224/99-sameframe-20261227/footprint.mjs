// Independent extent witness. Reconstruct the actual reflection camera from
// the recorded main transform, verify the full digest, and project every
// fixed source box, even if frustum-culled. Never read a game pixel from disk.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const [source,archive,log,out]=process.argv.slice(2),sha=b=>createHash('sha256').update(b).digest('hex');
const {load}=await import(pathToFileURL(join(archive,'fixture.mjs')));
const {T,buildShaftLeads,mountRailLift,recipe,low,high}=await load(source,true);
const {map,plan,c,g}=buildShaftLeads(low.map.runs[0],high.map.runs[0],recipe);
const s=new T.Scene(),root=new T.Group();root.name=map.id;s.add(root);
const lift=mountRailLift(root,{id:c.id,center:g.center,forward:g.forward,riseM:c.measuredRiseM,
 deckLengthM:c.deckLengthM,widthM:c.deckWidthM,gaugeM:1.06},()=>({setTranslation(){}}),2.60,plan.sections);
s.updateMatrixWorld(true);
const boxes=lift.structure.children.filter(o=>o.geometry?.type==='BoxGeometry');
assert.equal(boxes.length,274);
const reports=[];
const rows=readFileSync(log,'utf8').trim().split('\n').map(x=>JSON.parse(x));
for(const {value:f} of rows.filter(r=>r.key==='frame'&&r.value.targets.mirror)){
 const sample=f.targets.mirror.samples[0],key=f.camera;
 const mirror=new T.PerspectiveCamera();
 const original=new T.Matrix4().fromArray(key);
 mirror.position.setFromMatrixPosition(original);mirror.position.y*=-1;
 const e=new T.Euler().setFromRotationMatrix(original,'YXZ');
 mirror.rotation.set(-e.x,e.y,-e.z,e.order);
 mirror.projectionMatrix.fromArray(key,32);mirror.near=key[49];mirror.far=key[50];mirror.layers.set(0);
 mirror.updateMatrixWorld();
 const fields=[...mirror.matrixWorld.elements,...mirror.matrixWorldInverse.elements,...mirror.projectionMatrix.elements,1,mirror.near,mirror.far];
 const mirrorId=sha(JSON.stringify(fields));
 const {width,height}=sample.image;
 const xs=[],ys=[],z=[];
 for(const b of boxes){
   const a=b.geometry.attributes.position;
   const mv=new T.Matrix4().multiplyMatrices(mirror.matrixWorldInverse,b.matrixWorld);
   // Include float32 uploads, and expand the resulting envelope by 2 pixels.
   const gpuView=new T.Matrix4().fromArray(new Float32Array(mv.elements));
   const gpuProjection=new T.Matrix4().fromArray(new Float32Array(mirror.projectionMatrix.elements));
   for(const [view,projection] of [[mv,mirror.projectionMatrix],[gpuView,gpuProjection]]){
     for(let i=0;i<a.count;i++){
       const p=new T.Vector4(a.getX(i),a.getY(i),a.getZ(i),1).applyMatrix4(view).applyMatrix4(projection);
       z.push(p.w);xs.push((p.x/p.w+1)*width/2);ys.push((p.y/p.w+1)*height/2);
     }
   }
 }
 let extent=null;
 if(Math.min(...z)>mirror.near)extent=[Math.floor(Math.min(...xs))-2,Math.floor(Math.min(...ys))-2,Math.ceil(Math.max(...xs))+2,Math.ceil(Math.max(...ys))+2];
 const compare=({pixels:v})=>{
   if(!v.pixels)return {changed:0,separate:true};
   const [x0,y0,x1,y1]=v.bbox;
   const gap=extent?Math.max(extent[0]-x1,x0-extent[2],extent[1]-y1,y0-extent[3]):-1;
   return {changed:v.pixels,bbox:v.bbox,gap,separate:gap>0&&mirrorId===sample.camera};
 };
 const item={tag:f.tag,checked:boxes.length,submitted:sample.fixed,mirrorId,actualId:sample.camera,
   exactCamera:mirrorId===sample.camera,allForward:Math.min(...z)>mirror.near,extent,
   pairs:f.targets.mirror.pairs.map(compare)};
 console.log(JSON.stringify(item));reports.push(item);
}
if(out)writeFileSync(out,JSON.stringify({scope:'All 274 fixed boxes, 2 px margin, lower-left origin, no visibility assumption.',reports},null,2)+'\n',{flag:'wx'});
