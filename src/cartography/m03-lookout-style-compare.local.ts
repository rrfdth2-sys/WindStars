import * as T from "three";
import {makeLookoutStyle} from "./m03-lookout-style-benchmark.local";
import {makeLookoutStyleV2} from "./m03-lookout-style-v2.local";
type XYZ=[number,number,number];
const p=(x:number,y:number,z:number):XYZ=>[x,y,z];
const v=(a:XYZ)=>new T.Vector3(...a);

const poses=[
 {name:"entry",eye:p(1.40,1.68,-4.24),aim:p(-1.78,1.35,.55)},
 {name:"deck-side",eye:p(1.30,1.74,-.56),aim:p(-2.22,1.13,.64)},
 {name:"rack-medium",eye:p(.72,1.62,-1.59),aim:p(-2.23,1.15,.74)},
];
export function attachM03LookoutComparison(canvas:HTMLCanvasElement,renderer:T.WebGLRenderer,scene:T.Scene,site:{xyz:XYZ;path:XYZ[]}){
 const v1=makeLookoutStyle(site),v2=makeLookoutStyleV2(site);
 v1.visible=false;scene.add(v1,v2);
 let request:number|null=null;
 const meta={v1:v1.userData.audit,v2:v2.userData.audit,origin:site.xyz};
 canvas.dataset.m03StyleAttached=JSON.stringify(meta);
 canvas.addEventListener("m03-style-shot",evt=>{
   const i=(evt as CustomEvent).detail;if(Number.isInteger(i)&&i>=0&&i<poses.length&&request===null)request=i;
 });
 const survey=new T.PerspectiveCamera(54,1,.07,120);survey.layers.enable(1);
 const lights=()=>{let n=0;scene.traverseVisible(o=>{if(o instanceof T.PointLight&&o.intensity>0)n++;});return n;};
 return (hour:number,clock:number)=>{
   if(request===null)return;
   const i=request;request=null;const q=poses[i],origin=v(site.xyz);
   survey.aspect=canvas.width/canvas.height;survey.position.copy(origin).add(v(q.eye));survey.lookAt(origin.clone().add(v(q.aim)));
   survey.updateProjectionMatrix();survey.updateMatrixWorld(true);
   const record=(state:"base"|"v1"|"v2")=>{
     v1.visible=state==="v1";v2.visible=state==="v2";renderer.info.reset();renderer.render(scene,survey);
     const {triangles,calls,points}=renderer.info.render;
     return {triangles,calls,points,realtimePointLights:lights(),png:canvas.toDataURL("image/png")};
   };
   const ordinaryCounters={...renderer.info.render};
   try{
     const base=record("base"),amber=record("v1"),revised=record("v2");
     canvas.dispatchEvent(new CustomEvent("m03-style-shot-finished",{detail:{i,name:q.name,eye:survey.position.toArray(),aim:origin.add(v(q.aim)).toArray(),
       fov:survey.fov,near:survey.near,far:survey.far,projection:survey.projectionMatrix.toArray(),clock,hour,width:canvas.width,height:canvas.height,meta,base,amber,revised}}));
   } finally{v1.visible=false;v2.visible=true;Object.assign(renderer.info.render,ordinaryCounters);}
 };
}
