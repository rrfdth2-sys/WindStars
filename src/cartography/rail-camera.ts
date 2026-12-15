import * as T from "three";
import R from "@dimforge/rapier3d-compat";

const V=T.Vector3, up=new V(0,1,0), Q0=new T.Quaternion();
const rad=Math.PI/180;
const wrap=(n:number)=>Math.atan2(Math.sin(n),Math.cos(n));
type Mode="third"|"first";
type Frame={focus:T.Vector3;eye:T.Vector3;along:T.Vector3;bankRad:number};

export function createRailView(canvas:HTMLCanvasElement,camera:T.PerspectiveCamera,world:R.World,
  blocks:(c:R.Collider)=>boolean){
  const probe=new R.Ball(.19),eyeProbe=new R.Ball(.075);
  // One world-space gaze whose positive yaw turns right (X forward, +Z right).
  // Third-person reverses the complete look vector for its arm; it does not
  // reinterpret the horizontal drag as an orbit-angle with opposite sign.
  let yaw:number|null=null,pitch=-23*rad,bearing=0;
  const gaze=()=>new V(Math.cos(yaw??bearing)*Math.cos(pitch),Math.sin(pitch),Math.sin(yaw??bearing)*Math.cos(pitch));
  const limitPitch=(a:number)=>T.MathUtils.clamp(a,mode==="first"?-.84:-1.06,mode==="first"?.87:.35);
  let mode:Mode="third",pointer:number|null=null,lastX=0,lastY=0,length=5.85,roll=0;
  const unobstructed=(p:T.Vector3,shape:R.Shape)=>
    !world.intersectionWithShape(p,Q0,shape,undefined,undefined,undefined,undefined,blocks);
  function stopDrag(){
    const id=pointer;pointer=null;
    if(id!==null&&canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
  }
  canvas.style.pointerEvents="auto";
  canvas.style.touchAction="none";
  canvas.addEventListener("pointerdown",e=>{
    if(pointer!==null||e.button!==0)return;
    pointer=e.pointerId;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  canvas.addEventListener("pointermove",e=>{
    if(e.pointerId!==pointer)return;
    yaw=wrap((yaw??bearing)+(e.clientX-lastX)*.009);
    pitch=limitPitch(pitch-(e.clientY-lastY)*.007);
    lastX=e.clientX;lastY=e.clientY;
  });
  const release=(e:PointerEvent)=>{if(pointer===e.pointerId)stopDrag();};
  canvas.addEventListener("pointerup",release);
  canvas.addEventListener("pointercancel",release);
  canvas.addEventListener("lostpointercapture",release);
  canvas.addEventListener("contextmenu",e=>e.preventDefault());
  function use(next:Mode){mode=next;pitch=limitPitch(pitch);length=5.85;stopDrag();}
  function reset(){
    yaw=wrap(bearing+(mode==="third"?-39:0)*rad);pitch=(mode==="third"?-23:-4)*rad;
    stopDrag();
  }
  let retracted=false;
  function draw({focus,eye,along,bankRad}:Frame,dt:number) {
    bearing=Math.atan2(along.z,along.x);
    if(yaw===null)reset();
    let eyeSafe=unobstructed(eye,eyeProbe);
    if(mode==="first"&&!eyeSafe){
      // Try a modest head-height clearance before using the protected orbit.
      for(const h of [.10,.22,.34]){
        const p=eye.clone().addScaledVector(up,h);
        if(unobstructed(p,eyeProbe)){eye.copy(p);eyeSafe=true;break;}
      }
      if(!eyeSafe)use("third");
    }
    if(mode==="first"){
      const aim=gaze();
      camera.near=.045;
      camera.position.copy(eye);camera.lookAt(eye.clone().add(aim));
      camera.layers.disable(1);
      roll=T.MathUtils.damp(roll,0,9,dt);
      retracted=false;
    }else{
      camera.near=.07;
      const pivot=focus.clone();
      for(const h of [.12,.26,.52,1.0]){
        if(unobstructed(pivot,probe))break;
        pivot.copy(focus).addScaledVector(up,h);
      }
      const ray=gaze().negate();
      const d=5.85;
      const hit=world.castShape(pivot,Q0,ray.clone().multiplyScalar(d),probe,.028,1,true,
        undefined,undefined,undefined,undefined,blocks);
      const free=hit?Math.max(.02,d*hit.time_of_impact-.035):d;
      length=Math.min(free,T.MathUtils.damp(length,free,5.2,dt));
      retracted=free<d-.05;
      // Never interpolate an unchecked Cartesian endpoint across a wall.
      camera.position.copy(pivot).addScaledVector(ray,length);
      for(let n=0;n<6&&!unobstructed(camera.position,probe);n++){
        length*=.65;camera.position.copy(pivot).addScaledVector(ray,length);
      }
      camera.lookAt(pivot);
      camera.layers.enable(1);
      roll=T.MathUtils.damp(roll,bankRad*.12,4.8,dt);
      camera.rotateZ(roll);
    }
    camera.updateProjectionMatrix();
    const clear=unobstructed(camera.position,mode==="first"?eyeProbe:probe);
    const actual=camera.getWorldDirection(new V());
    canvas.dataset.cameraMode=mode;
    canvas.dataset.cameraYawDeg=(Math.atan2(actual.z,actual.x)/rad).toFixed(3);
    canvas.dataset.cameraPitchDeg=(Math.atan2(actual.y,Math.hypot(actual.x,actual.z))/rad).toFixed(3);
    canvas.dataset.cameraArmM=(mode==="first"?0:length).toFixed(3);
    canvas.dataset.cameraClear=String(clear);
    canvas.dataset.cameraRetracted=String(retracted);
    canvas.dataset.ownLayer=String(camera.layers.isEnabled(1));
    canvas.dataset.horizonDeg=(roll/rad).toFixed(3);
    return {mode,roll,clear,length,retracted};
  }
  return {draw,stopDrag,reset,gaze,toggle:()=>use(mode==="first"?"third":"first"),mode:()=>mode};
}
