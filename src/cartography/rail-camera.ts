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
  const third={yaw:39*rad,pitch:23*rad},first={yaw:0,pitch:-4*rad};
  let mode:Mode="third",pointer:number|null=null,lastX=0,lastY=0,length=5.85,roll=0;
  const unobstructed=(p:T.Vector3,shape:R.Shape)=>
    !world.intersectionWithShape(p,Q0,shape,undefined,undefined,undefined,undefined,blocks);
  function stopDrag(){pointer=null;}
  canvas.style.pointerEvents="auto";
  canvas.style.touchAction="none";
  canvas.addEventListener("pointerdown",e=>{
    if(pointer!==null||e.button!==0)return;
    pointer=e.pointerId;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  canvas.addEventListener("pointermove",e=>{
    if(e.pointerId!==pointer)return;
    const a=mode==="first"?first:third;
    a.yaw=wrap(a.yaw-(e.clientX-lastX)*.009);
    a.pitch=T.MathUtils.clamp(a.pitch+(e.clientY-lastY)*.007,mode==="first"?-.84:-.35,mode==="first"?.87:1.06);
    lastX=e.clientX;lastY=e.clientY;
  });
  const release=(e:PointerEvent)=>{if(pointer===e.pointerId)stopDrag();};
  canvas.addEventListener("pointerup",release);
  canvas.addEventListener("pointercancel",release);
  canvas.addEventListener("lostpointercapture",release);
  canvas.addEventListener("contextmenu",e=>e.preventDefault());
  function use(next:Mode){mode=next;length=5.85;stopDrag();}
  function reset(){
    third.yaw=39*rad;third.pitch=23*rad;first.yaw=0;first.pitch=-4*rad;
    stopDrag();
  }
  let retracted=false;
  function draw({focus,eye,along,bankRad}:Frame,dt:number) {
    const horizontal=along.clone().setY(0).normalize(),side=horizontal.clone().cross(up);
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
      const aim=horizontal.clone().multiplyScalar(Math.cos(first.yaw))
        .addScaledVector(side,Math.sin(first.yaw)).multiplyScalar(Math.cos(first.pitch))
        .addScaledVector(up,Math.sin(first.pitch));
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
      const ray=horizontal.multiplyScalar(-Math.cos(third.yaw)).addScaledVector(side,Math.sin(third.yaw))
        .multiplyScalar(Math.cos(third.pitch)).addScaledVector(up,Math.sin(third.pitch)).normalize();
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
    const modeYaw=mode==="first"?first:third;
    canvas.dataset.cameraMode=mode;
    canvas.dataset.cameraYawDeg=(modeYaw.yaw/rad).toFixed(2);
    canvas.dataset.cameraPitchDeg=(modeYaw.pitch/rad).toFixed(2);
    canvas.dataset.cameraArmM=(mode==="first"?0:length).toFixed(3);
    canvas.dataset.cameraClear=String(clear);
    canvas.dataset.cameraRetracted=String(retracted);
    canvas.dataset.ownLayer=String(camera.layers.isEnabled(1));
    canvas.dataset.horizonDeg=(roll/rad).toFixed(3);
    return {mode,roll,clear,length,retracted};
  }
  return {draw,stopDrag,reset,toggle:()=>use(mode==="first"?"third":"first"),mode:()=>mode};
}
