// QA helper. Uses the game's mounted world, renderer, camera and materials.
import * as T from "three";

type Pose=[number,number,number];
export function surfaceAppearance(scene:T.Scene,camera:T.PerspectiveCamera,renderer:T.WebGLRenderer,
                                  root:T.Group,model:string,pose:Pose,reported:Pose,capture=false,exteriorX=0) {
 const meshes:T.InstancedMesh[]=[];
 root.traverse(o=>{if(o instanceof T.InstancedMesh&&o.name.includes(model+"/"))meshes.push(o);});
 if(!meshes.length)throw Error("Runtime did not place actual mesh: "+model);
 root.updateMatrixWorld(true);
 const dimensions=new T.Box3();
 // The stock InstancedMesh AABB is conservative under rotated local meshes.
 // For audit dimensions use world-transformed referenced vertices instead.
 const instance=new T.Matrix4(),world=new T.Matrix4(),point=new T.Vector3();
 for(const m of meshes){
   const pos=m.geometry.attributes.position, index=m.geometry.index;
   for(let i=0;i<m.count;i++){
     m.getMatrixAt(i,instance);world.multiplyMatrices(m.matrixWorld,instance);
     for(let j=0;j<(index?.count??pos.count);j++)
       dimensions.expandByPoint(point.fromBufferAttribute(pos,index?index.getX(j):j).applyMatrix4(world));
   }
 }
 const size=dimensions.getSize(new T.Vector3()),across=Math.max(...reported);
 const center=new T.Vector3(...pose);
 center.y+=reported[1]*.45;
 const mats=[...new Set(meshes.flatMap(o=>Array.isArray(o.material)?o.material:[o.material]))];
 const original=mats.map(m=>m.alphaTest), kind=original.some(x=>x>0)?"cutout":"opaque";
 const gl=renderer.getContext();
 const resolution=renderer.getDrawingBufferSize(new T.Vector2());
 const crop=Math.min(168,Math.trunc(resolution.x/2),Math.trunc(resolution.y/2));
 if(crop<60)throw Error("Insufficient actual render area");
 const x0=Math.floor((resolution.x-crop)/2), y0=Math.floor((resolution.y-crop)/2);
 function read() {
   const b=new Uint8Array(crop*crop*4);
   renderer.render(scene,camera);
   gl.finish();
   gl.readPixels(x0,y0,crop,crop,gl.RGBA,gl.UNSIGNED_BYTE,b);
   return b;
 }
 function measure(b:Uint8Array,a:Uint8Array) {
   let changed=0,left=crop,right=0,top=crop,bottom=0, sum=0;
   for(let i=0;i<b.length;i+=4) {
     const delta=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));
     if(delta<8) continue;
     const x=(i/4)%crop,y=Math.floor(i/(4*crop));
     changed++;sum+=delta;left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
   }
   return {changed,averageDelta:changed?Math.round(sum/changed):0,box:changed?[left,top,right,bottom]:[]};
 }
 const views=[];
 let actualSample:string|undefined;
 function captureSample(raw:Uint8Array) {
   const sample=document.createElement("canvas");sample.width=crop;sample.height=crop;
   const ctx=sample.getContext("2d");if(!ctx)return;
   const bits=ctx.createImageData(crop,crop);
   for(let y=0;y<crop;y++) bits.data.set(raw.subarray(y*crop*4,(y+1)*crop*4),(crop-1-y)*crop*4);
   ctx.putImageData(bits,0,0);actualSample=sample.toDataURL("image/png");
 }
 try{
  const viewsToTest=exteriorX ? [[1.44*exteriorX,.59,.68],[1.4*exteriorX,.80,-.72]] : [[-.43,.64,1.33],[.56,.92,-1.29]];
  for(const orbit of viewsToTest){
   const p=new T.Vector3(...orbit).multiplyScalar(Math.max(.82,across*1.58));
   camera.position.copy(center).add(p);camera.lookAt(center);camera.updateMatrixWorld(true);
   meshes.forEach(m=>m.visible=false);
   const background=read();
   meshes.forEach(m=>m.visible=true);
   const foreground=read(),live=measure(foreground,background);
   if(capture&&!actualSample)captureSample(foreground);
   let disabledMask=null;
   if(kind==="cutout"){
    for(const m of mats){m.alphaTest=0;m.needsUpdate=true;}
    disabledMask=measure(read(),background);
    for(const [i,m] of mats.entries()){m.alphaTest=original[i];m.needsUpdate=true;}
   }
   views.push({live,disabledMask,graphicsOK:!gl.isContextLost()&&gl.getError()===gl.NO_ERROR});
  }
 }finally{
  meshes.forEach(m=>m.visible=true);
  for(const [i,m] of mats.entries()){
   if(m.alphaTest!==original[i]){m.alphaTest=original[i];m.needsUpdate=true;}
  }
 }
 const triangles=meshes.reduce((n,m)=>n+(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0);
 return {size:size.toArray(),bounds:{min:dimensions.min.toArray(),max:dimensions.max.toArray()},bottom:dimensions.min.y,kind,alphaTest:original,pixels:views,draws:meshes.length,triangles,
  simpleMaterial:mats.every(m=>m.opacity===1&&!m.transparent),
  actualSample,pbrMaps:mats.every(m=>m instanceof T.MeshStandardMaterial&&
      !!m.map&&!!m.normalMap&&!!m.roughnessMap&&!!m.metalnessMap&&m.metalnessMap===m.roughnessMap),
  worldPigment:mats.every(m=>m.customProgramCacheKey().includes("pigment"))};
}
