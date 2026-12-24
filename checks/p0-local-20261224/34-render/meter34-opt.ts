// Test only. Bracket one complete frame on request. No replays during timing.
import * as T from "three";
type Record34={n:number;t:number;i:number;shadow:number;instanced:number;name:string};
export function meter34(r:T.WebGLRenderer,scene:T.Scene,camera:T.Camera) {
 const c=r.domElement as any;
 const ctrl=c.__p34={want:false,pair:false,out:null as any,last:[0,0]};
 const info=r.info.render;
 // Compare the two full-detail representations at the same fixed step.
 const pair=scene.getObjectByName("p0.lift.fixed");
 if(pair instanceof T.LOD){
   const entries=pair.levels[0].object.children as T.Mesh[],batches=pair.levels[1].object.children as T.InstancedMesh[];
   c.__p34Toggle=(active:boolean)=>{
     pair.autoUpdate=active;
     if(!active){pair.levels[0].object.visible=true;pair.levels[1].object.visible=false}
   };
   c.__p34Stats=()=>{
     let i=0,maxError=0,exact=true,depth=0;
     const m=new T.Matrix4();
     for(const batch of batches){
       for(let k=0;k<batch.count;++k){
         batch.getMatrixAt(k,m);
         const o=entries[i++];
         if(!o||batch.material!==o.material||batch.geometry!==o.geometry||
           batch.castShadow!==o.castShadow||batch.receiveShadow!==o.receiveShadow||
           batch.layers.mask!==o.layers.mask||!o.visible||!batch.visible||!batch.matrixWorld.equals(o.parent!.matrixWorld))
           throw Error("fixed tower identity");
         for(let j=0;j<16;j++){
           const v=o.matrix.elements[j];
           exact&&=m.elements[j]===Math.fround(v);
           maxError=Math.max(maxError,Math.abs(m.elements[j]-v));
         }
         depth+=(batch.geometry.index?.count??0)/3;
       }
     }
     return {original:entries.length,instances:i,batches:batches.length,depth,exact,maxError,
       active:pair.getCurrentLevel(),cutover:pair.levels[1].distance,
       distance:new T.Vector3().setFromMatrixPosition(pair.matrixWorld).distanceTo(camera.position)};
   }
 }
 function inspect(render:()=>void){
   const bins=new Map<string,Record34>();
   const original=r.renderBufferDirect, calls=info.calls,tri=info.triangles;
   let seen=0,faces=0;
   r.renderBufferDirect=function(cam,sc,g,mat,obj,group){
     const b=info.calls,f=info.triangles;
     original.call(this,cam,sc,g,mat,obj,group);
     const d=info.calls-b,t=info.triangles-f;
     if(!d)return;
     seen+=d;faces+=t;
     const pass=cam===camera?"main":(mat instanceof T.MeshDepthMaterial||mat instanceof T.MeshDistanceMaterial)?"shadow":"mirror";
     let root=obj,owner=obj;
     while(root.parent&&root.parent!==scene){root=root.parent;if(!owner.name&&root.name)owner=root}
     const name=(o:T.Object3D)=>o.name.replace(/\d+/g,"#").replace(/[0-9a-f]{8,}/gi,"*").slice(0,56);
     const mesh=obj instanceof T.InstancedMesh,source=(obj as T.Mesh).material;
     const key=[pass,name(root)||root.type,name(owner)||owner.type,g.type,mesh?"i":"m",Array.isArray(source)?"multi":source?.type].join("|");
     for(const k of [pass,key,pass+"::"+(name(root)||root.type),pass+"::"+(mesh?"instance":"object")+"::"+(Array.isArray(source)?"multi":source?.type)+"::"+g.type]){
       let a=bins.get(k);if(!a){a={n:0,t:0,i:0,shadow:0,instanced:0,name:k};bins.set(k,a)}
       a.n+=d;a.t+=t;a.i+=mesh?obj.count:1;a.shadow+=+obj.castShadow;a.instanced+=+mesh;
     }
   };
   try{render()}finally{r.renderBufferDirect=original}
   const all=Array.from(bins.values());
   const top=(part:Record34[],n:number)=>[...new Set([...part.sort((a,b)=>b.n-a.n).slice(0,n),...part.sort((a,b)=>b.t-a.t).slice(0,n)])];
   return {camera:camera.matrixWorld.elements.slice(),projection:camera.projectionMatrix.elements.slice(),
    draw:info.calls-calls,tri:info.triangles-tri,seen,faces,pass:all.filter(x=>!/[|:]/.test(x.name)),
    groups:top(all.filter(x=>x.name.includes("::")),24),owners:top(all.filter(x=>x.name.includes("|")),28)};
 }
 const grab=()=>{
   const gl=r.getContext(),bytes=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);
   gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
   if(gl.getError()!==0||!bytes.some((v,i)=>i%4!==3&&v))throw Error("invalid readback");
   return bytes;
 };
 const diff=(a:Uint8Array,b:Uint8Array)=>{
   let changed=0,total=0,max=0,over8=0;
   for(let i=0;i<a.length;i+=4){
    let v=0;
    for(let j=0;j<3;j++){const d=Math.abs(a[i+j]-b[i+j]);total+=d;v=Math.max(d,v)}
    if(v>0)changed++;if(v>8)over8++;max=Math.max(max,v);
   }
   return {pixels:a.length/4,changed,over8,max,mean:total/(a.length/4*3)};
 };
 return (render:()=>void)=>{
   if(!ctrl.want){render();ctrl.last[0]=info.calls;ctrl.last[1]=info.triangles;return}
   ctrl.want=false;
   const toggle=c.__p34Toggle;
   if(!ctrl.pair||!toggle){ctrl.out={single:inspect(render)};return}
   let old,ref,replay,u,v;
   const tick=c.__p0SealedRead().steps;
   try{
     toggle(false);old=inspect(render);u=grab();info.calls=info.triangles=0;
     ref=inspect(render);v=grab();info.calls=info.triangles=0;
   }finally{toggle(true)}
   replay=inspect(render);
   ctrl.out={tick,after:c.__p0SealedRead().steps,old,ref,replay,noise:diff(u,v),diff:diff(v,grab()),stats:c.__p34Stats?.()};
 };
}
