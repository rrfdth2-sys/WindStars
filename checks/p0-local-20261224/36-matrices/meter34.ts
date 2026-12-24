// Measurement only. No per-object tracing in idle or movement samples.
import * as T from "three";
import type {WaterScene} from "./yard-samples";
export function meter34(r:T.WebGLRenderer,scene:WaterScene,camera:T.PerspectiveCamera,height:(x:number,z:number)=>number){
 const c=r.domElement as any,gl=r.getContext() as WebGL2RenderingContext,info=r.info.render;
 const totals={primaryPass:0,mirrorPass:0,primaryWorld:0,mirrorWorld:0,primaryWorldMs:0,mirrorWorldMs:0};
 let tracing=false;
 const before=scene.onBeforeRender,world=scene.updateMatrixWorld;
 scene.onBeforeRender=function(...args){
   if(tracing){if(args[2]===camera)totals.primaryPass++;else totals.mirrorPass++}
   before.apply(this,args);
 };
 scene.updateMatrixWorld=function(force?:boolean){
   if(!tracing)return world.call(this,force);
   const mirror=!!r.getRenderTarget(),start=performance.now();
   try{world.call(this,force)}finally{
    const dt=performance.now()-start;
    if(mirror){totals.mirrorWorld++;totals.mirrorWorldMs+=dt}
    else{totals.primaryWorld++;totals.primaryWorldMs+=dt}
   }
 };
 function observed(render:()=>void){
   tracing=true;
   try{render()}finally{tracing=false}
   if(!scene.matrixWorldAutoUpdate)throw Error("world matrix auto-update not restored");
 }
 const ctrl=c.__p34={totals,want:false,bank:false,pair:false,out:null as any,last:[0,0]};
 const capture=()=>{const a=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);
   gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,a);
   return a};
 const diff=(a:Uint8Array,b:Uint8Array)=>{
   if(a.length!==b.length)throw Error("size");
   let changed=0,alpha=0,over8=0,total=0,max=0;
   for(let i=0;i<a.length;i+=4){let v=0;
    for(let j=0;j<3;j++){const d=Math.abs(a[i+j]-b[i+j]);v=Math.max(d,v);total+=d}
    changed+=+(v>0);alpha+=+(a[i+3]!==b[i+3]);over8+=+(v>8);max=Math.max(max,v)}
   return {pixels:a.length/4,changed,alpha,over8,max,mean:total/(a.length/4*3)};
 };
 const digest=(a:Uint8Array)=>{
  let min=255,max=0,hash=2166136261;
  for(let i=0;i<a.length;i++){hash=Math.imul(hash^a[i],16777619);if(i%4!==3){min=Math.min(min,a[i]);max=Math.max(max,a[i])}}
  if(min===max)throw Error("blank frame");
  return {min,max,fnv32:(hash>>>0).toString(16)};
 };
 function shore(){
   // Select a bank from this mounted world's terrain. Look down the first open
   // corridor toward the lake. No warp, physics query or simulation advance.
   for(const [dx,dz] of [[-.35,-.94],[0,-1],[-1,0],[1,0],[0,1]]){
     for(let z=88;z>=-60;z-=2)for(let x=44;x>=-64;x-=2){
      const y=height(x,z);if(!(y>.08&&y<1.5))continue;
      const depths=[4,8,12,16,20].map(k=>height(x+dx*k,z+dz*k));
      if(!depths.every(h=>h<-.25&&h>-18)||depths[2]>-1)continue;
      const from=new T.Vector3(x,y+2.2,z),to=new T.Vector3(x+dx*14,0,z+dz*14);
      camera.position.copy(from);camera.lookAt(to);camera.updateMatrixWorld(true);
      return {from:from.toArray(),to:to.toArray(),ground:y,beds:depths};
     }
   }
   throw Error("no shoreline");
 }
 function inspect(render:()=>void){
   const orig=r.renderBufferDirect;
   let target:T.WebGLRenderTarget|null=null;
   let mirror:number[]=[],projection:number[]=[];
   const bins={main:{draw:0,tri:0,yard:0},mirror:{draw:0,tri:0,yard:0},shadow:{draw:0,tri:0,yard:0}};
   let water=0;let query:WebGLQuery|null=null;
   info.calls=0;info.triangles=0;
   r.renderBufferDirect=function(eye,sc,g,mat,o,group){
     const prev=info.calls,tri=info.triangles;
     const pass=eye===camera?"main":mat instanceof T.MeshDepthMaterial||mat instanceof T.MeshDistanceMaterial?"shadow":"mirror";
     if(pass==="mirror"&&!target){target=r.getRenderTarget();mirror=eye.matrixWorld.elements.slice();projection=eye.projectionMatrix.elements.slice()}
     const check=pass==="main"&&o.name==="s4/lake-and-river"&&!query&&!gl.getQuery(gl.ANY_SAMPLES_PASSED,gl.CURRENT_QUERY);
     if(check){query=gl.createQuery();if(query)gl.beginQuery(gl.ANY_SAMPLES_PASSED,query)}
     try{orig.call(this,eye,sc,g,mat,o,group)}finally{if(check&&query)gl.endQuery(gl.ANY_SAMPLES_PASSED)}
     const n=info.calls-prev;
     const a=bins[pass];a.draw+=n;a.tri+=info.triangles-tri;
     if(pass==="main"&&o.name==="s4/lake-and-river")water+=n;
     let root=o;while(root.parent&&root.parent!==scene)root=root.parent;
     if(root.name==="m02.ridge-tide.exchange.physical-lab")a.yard+=n;
   };
   const snap={...totals};
   try{observed(render)}finally{r.renderBufferDirect=orig}
   const observedWorld=Object.fromEntries((Object.keys(snap) as (keyof typeof snap)[]).map(k=>[k,totals[k]-snap[k]]));
   const rt=target as T.WebGLRenderTarget|null;
   if((rt&&(rt.width!==512||rt.height!==320||rt.samples!==0))||r.getRenderTarget())throw Error("unexpected reflected viewport");
   const full=capture(),texture=new Uint8Array(rt?4*rt.width*rt.height:0);
   if(rt)r.readRenderTargetPixels(rt,0,0,rt.width,rt.height,texture);
   const visibility={passed:null as boolean|null};
   if(query){
    const handle=query;
    let polls=0;
    const check=()=>{
     if(gl.getQueryParameter(handle,gl.QUERY_RESULT_AVAILABLE)){
       visibility.passed=!!gl.getQueryParameter(handle,gl.QUERY_RESULT);gl.deleteQuery(handle);
     }else if(++polls<12)requestAnimationFrame(check);else gl.deleteQuery(handle);
    };requestAnimationFrame(check);
   }
   const err=gl.getError();if(err)throw Error("read "+err);
   return {full,texture,raw:{draw:info.calls,tri:info.triangles,bins,water,visibility,observedWorld,reflection:rt?[rt.width,rt.height,rt.samples]:null,
    mirror,projection,camera:camera.matrixWorld.elements.slice(),proj:camera.projectionMatrix.elements.slice(),
    rgb:digest(full),tex:rt?digest(texture):null}};
 }
 return (render:()=>void)=>{
   if(!ctrl.want){observed(render);ctrl.last[0]=info.calls;ctrl.last[1]=info.triangles;return}
   ctrl.want=false;
   const draw=scene.__m03WaterDraw;
   if(!draw)throw Error("sample filter unavailable");
   const tick=c.__p0SealedRead().steps,src=camera.position.clone(),q=camera.quaternion.clone();
   const yard=scene.getObjectByName("m02.ridge-tide.exchange.physical-lab")!;
   const count=()=>yard.children.filter(o=>o.visible).length;
   const initial=count();
   try{
     const bank=ctrl.bank?shore():null;
     // Pair only the matrix reuse branch. The measured water filter never changes.
     c.__p36Off=true;
     if(bank)render();
     const old=inspect(render),ref=inspect(render);
     c.__p36Off=false;
     const replay=inspect(render);
     if(scene.__m03WaterDraw!==draw)throw Error("water path changed");
     ctrl.out={bank,tick,after:c.__p0SealedRead().steps,visible:[initial,count()],old:old.raw,ref:ref.raw,replay:replay.raw,
       diff:diff(ref.full,replay.full),texture:ref.texture.length?diff(ref.texture,replay.texture):null,
       noise:diff(old.full,ref.full),textureNoise:ref.texture.length?diff(old.texture,ref.texture):null};
   }finally{
     c.__p36Off=false;
     if(ctrl.bank){camera.position.copy(src);camera.quaternion.copy(q);camera.updateMatrixWorld(true);
        info.calls=info.triangles=0;render()}
   }
 };
}
