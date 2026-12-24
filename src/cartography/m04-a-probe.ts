// Private paired-camera evidence in the actual R8 requestAnimationFrame loop.
// This module is never imported by the default build or normal candidate.
import type * as T from "three";
import type {mountHabitat} from "./m04-a-surface";

interface Pose { position:[number,number,number]; target:[number,number,number]; fov:number }
interface Row {
  frame:number; clock:number; hour:number; quality:number; scale:number; pixels:number[];
  intervalMs:number; calls:number; triangles:number; enabled:boolean; lod:number[];
  camera:number[]; projection:number[]; image?:string;
}
type Job={pose:Pose[]; still:boolean; enabled:boolean; warm:number; frames:number};
export function frameProbe(canvas:HTMLCanvasElement,camera:T.PerspectiveCamera,renderer:T.WebGLRenderer,
  layer:ReturnType<typeof mountHabitat>,planSHA256:string){
  canvas.dataset.m04AVerified=planSHA256;
  let jobs:Job[]=[],index=0,frame=0,rows:Row[]=[];
  let finish:((rows:Row[])=>void)|undefined;
  const current=()=>jobs[index];
  layer.setVisual(false);
  const run=(batch:Job[])=>{
    if (finish || !Array.isArray(batch) || !batch.length || batch.length>10 || batch.some(j=>
      typeof j.still!=="boolean"||typeof j.enabled!=="boolean"||
      !Number.isInteger(j.warm)||j.warm<1||j.warm>20||
      !Number.isInteger(j.frames)||j.frames<1||j.frames>90||
      (j.still&&j.frames!==1)||![1,j.frames].includes(j.pose.length)||
      j.pose.some((s:Pose)=>!Number.isFinite(s.fov)||s.fov<28||s.fov>85||
        [s.position,s.target].some(p=>p.length!==3||!p.every(Number.isFinite)||
          p[0]<-130||p[0]>75||p[1]<-10||p[1]>60||p[2]<55||p[2]>190))))
      throw Error("Invalid M04-A camera pass");
    jobs=batch;index=0;frame=0;rows=[];
    return new Promise<Row[]>(resolve=>{finish=resolve;});
  };
  Object.defineProperty(canvas,"M04_A_CAPTURE",{value:run});
  function place(){
    const j=current();
    if(!j)return;
    if(frame===0)layer.setVisual(j.enabled);
    const pose=j.pose[Math.max(0,frame-j.warm)]??j.pose[0];
    camera.position.fromArray(pose.position);
    camera.lookAt(...pose.target);
    camera.fov=pose.fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  function afterPasses(ms:number,t:number,hour:number,quality:number,scale:number){
    const j=current();
    if(!j)return;
    if(frame>=j.warm){
      const {calls,triangles}=renderer.info.render;
      const sample:Row={frame:frame-j.warm,clock:t,hour,quality,scale,pixels:[canvas.width,canvas.height],
        intervalMs:ms,calls,triangles,enabled:j.enabled,lod:j.enabled?layer.tiles.map(tile=>tile.level()):[],
        camera:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray()};
      if(j.still) sample.image=canvas.toDataURL("image/png");
      rows.push(sample);
    }
    frame++;
    if(frame===j.warm+j.frames){
      frame=0;index++;
      if(!current()){
        const resolve=finish!;
        jobs=[];finish=undefined;
        resolve(rows);
      }
    }
  }
  // Set dt to zero solely for matching still pairs. Interval sampling is a separate live pass.
  return {place,afterPasses,holdStill:()=>!!current()?.still};
}
