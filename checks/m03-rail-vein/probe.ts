// Browser-only cut of the real R20 galleries pipeline. No map or actor replacements.
import * as T from 'three';
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js';
import {atmosphere} from '../../source/src/sky';
import {initPhysics,Physics} from '../../source/src/physics';
import {batch} from '../../source/src/batch';
import {paintWorld} from '../../source/src/render';
import {excavation} from '../../source/src/cartography/excavation';
import {galleries} from '../../source/src/cartography/galleries';
import {mountM02Landscape} from '../../source/src/cartography/m02-dual-entry';
import {patchMineRock,recordMineRock} from '../../source/src/cartography/m02-shaft-landscape';

async function sample(){
 await mountM02Landscape();
 const w=960,h=540,canvas=document.querySelector('canvas')!,q=1;
 const r=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
 const cam=new T.PerspectiveCamera(56,w/h,.07,950),scene=new T.Scene();
 cam.layers.enable(1);r.setPixelRatio(1);r.setSize(w,h,false);
 r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.enabled=true;r.info.autoReset=false;
 const loader=new KTX2Loader().setTranscoderPath('./basis/').detectSupport(r);
 const [paint]=await Promise.all([loader.loadAsync('./strokes.ktx2'),initPhysics()]);
 paint.wrapT=paint.wrapS=T.RepeatWrapping;paint.colorSpace=T.NoColorSpace;loader.dispose();
 const phys=new Physics(),sky=atmosphere(scene);sky.quality(q);
 phys.fitNextMineShell(()=>({...patchMineRock(scene.getObjectByName('network/rock') as T.Mesh),bound:recordMineRock}));
 excavation(scene,phys);galleries(scene,phys);batch(scene);paintWorld(scene,paint,new T.Group(),q);
 scene.updateMatrixWorld(true);
 const root=scene.getObjectByName('m03.vault-link.tide-fold') as T.LOD;
 if(!root?.isLOD)throw Error('candidate missing');
 const gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
 const model=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown';
 let pointLights=0;scene.traverse(o=>{if(o instanceof T.PointLight)pointLights++});
 const views=[
   {key:'face',eye:[-120.5,-23.9,-197.61],target:[-120.5,-23.21,-202.55],feet:[-120.5,-26,-199.55]},
   {key:'approach',eye:[-115.25,-24.42,-199.55],target:[-120.45,-23.28,-202.4],feet:[-116.8,-26,-200]},
   {key:'away',eye:[-120.5,-24.42,-199.55],target:[-120.5,-24.0,-196.75],feet:[-120.5,-26,-199.55]},
 ];
 const set=(v:typeof views[number])=>{
   cam.position.fromArray(v.eye);cam.lookAt(new T.Vector3().fromArray(v.target));cam.updateMatrixWorld(true);
   sky.update(cam,new T.Vector3().fromArray(v.feet),10.35,0,12,'mine','L-2');sky.reflect(r,cam,false);
 };
 function render(on:boolean,save:boolean){
   root.visible=on;
   r.info.reset();
   const t=performance.now();r.render(scene,cam);const submitMs=performance.now()-t;
   const {calls,triangles}=r.info.render;
   const pixels=new Uint8Array(4*w*h);
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
   const readbackMs=performance.now()-t-submitMs;
   if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('framebuffer read failed');
   return {pixels,png:save?canvas.toDataURL().split(',')[1]:null,stats:{calls,triangles,submitMs,readbackMs,programs:r.info.programs?.length}};
 }
 function compare(a:Uint8Array,b:Uint8Array){
   let changed=0,over8=0,sum=0,peak=0,l=w,r=-1,t=h,d=-1;
   for(let i=0;i<a.length;i+=4){
     const dif=[0,1,2].map(k=>Math.abs(a[i+k]-b[i+k])),m=Math.max(...dif);
     if(!m)continue;
     const x=i/4%w,y=h-1-Math.floor(i/4/w);
     l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);d=Math.max(d,y);
     changed++;if(m>8)over8++;peak=Math.max(peak,m);sum+=dif[0]+dif[1]+dif[2];
   }
   return {changed,over8,mean:sum/(3*w*h),peak,box:changed?[l,t,r,d]:null};
 }
 set(views[0]);render(true,false);
 const results=[],png:Record<string,string>={};let first;
 for(const view of views){
   set(view);const save=view.key!=='away';
   const a=render(false,save),b=render(true,save);
   if(save){png[view.key+'-off']=a.png!;png[view.key+'-on']=b.png!}
   if(!first)first=b.pixels;
   results.push({...view,off:a.stats,on:b.stats,delta:compare(a.pixels,b.pixels)});
 }
 set(views[0]);const back=render(true,false),repeat=compare(first!,back.pixels);
 const data={w,h,quality:q,model,antialias:gl.getContextAttributes()?.antialias,shadow:1024,pointLights,results,repeat,returnOn:back.stats};
 phys.world.free();r.dispose();
 return {data,png};
}
(globalThis as any).probe=sample;
