import { graspAxis } from "./sword";
import type {Physics} from "../physics";
import {Euler,Quaternion,Vector3,MathUtils} from "three";
import {clamp,PI} from "../land";
import {ease,Pose} from "./pose";
import type {MotionSample} from "./motion";

// Authored against Liora's bind axes in radians. Independent hip and chest
// curves lead the hand. The final two columns describe the visible arc in
// actor space, before the full-body pivot. No root displacement tracks.
type Key=[t:number, hips:number,chest:number,lean:number,sink:number,shift:number,
 shoulder:number,reach:number,open:number,elbow:number,free:number,az:number,el:number];
const ready:Key=[0,-.09,-.1,-.08,.03,.01,.43,-.04,.23,.57,.13,-.49,-.41];
const wind:Key=[0,-.32,-.45,-.08,.09,.06,.93,-.56,.48,.72,.74,-1.92,.43];
const sweep:Key=[0,.06,.21,-.24,.107,-.04,1.36,.25,.14,.23,-.41,-.06,.08];
const across:Key=[0,.33,.61,-.16,.074,-.065,1.21,.6,.18,.53,-.73,1.57,.09];
const high:Key=[0,-.22,-.26,-.015,.051,.049,2.03,.16,.34,.81,.47,-.57,1.68];
const low:Key=[0,.21,.3,-.34,.151,-.048,.91,.15,.22,.27,-.55,.58,-.56];
const finish:Key=[0,-.18,-.26,-.11,.071,.026,.69,-.13,.29,.71,.35,-.95,-.28];
const at=(t:number,k:Key):Key=>[t,...k.slice(1)] as Key;
const tracks:Record<string,Key[]>={
 slash1:[ready,at(.125,wind),at(.215,sweep),at(.315,across),
 [.46,.25,.33,-.11,.057,-.03,.99,.63,.18,.72,-.24,1.18,.22]],
 slash2:[at(0,across),[.092,.24,.47,-.21,.128,-.055,.89,.76,.15,.89,-.2,1.49,-.52],
 [.205,-.11,.03,-.18,.084,.02,1.34,.19,.12,.31,.31,.12,.08],
 [.333,-.31,-.49,.024,.052,.06,1.7,-.49,.45,.36,.67,-1.53,.98],
 [.50,-.24,-.34,-.024,.066,.034,1.39,-.23,.4,.64,.43,-1.11,.71]],
 slash3:[at(0,wind),at(.14,high),[.238,.06,.12,-.28,.106,-.032,1.47,.26,.14,.18,-.29,.12,.15],at(.338,low),at(.54,finish)],
 slash4:[at(0,finish),[.108,.23,.27,-.22,.138,-.06,.89,.74,.16,1.02,-.4,1.4,-.18],
 [.26,-.23,-.33,-.18,.085,.035,1.06,-.6,.48,.54,.21,-1.59,.15],
 [.408,.04,.08,-.23,.12,-.04,1.33,.31,.16,.21,-.5,.03,.02],at(.513,across),at(.71,ready)],
 charge:[ready,at(.22,wind),[.44,-.44,-.55,-.22,.165,.065,1.16,-.65,.5,1.0,.7,-1.52,.48],
  [.74,-.42,-.55,-.23,.178,.067,1.14,-.62,.48,.97,.7,-1.50,.49]],
 heavy:[[0,-.42,-.55,-.23,.172,.067,1.14,-.62,.48,.97,.7,-1.50,.49],
  at(.12,high), [.29,-.31,-.39,-.18,.147,.055,1.51,-.47,.36,.52,.5,-1.74,.37],
  [.39,.14,.38,-.32,.183,-.059,1.52,.35,.15,.2,-.54,.21,.12],
  at(.53,across),at(.79,ready)],
 plungePrep:[ready,[.045,-.12,-.20,-.11,.037,.034,1.56,-.20,.35,.69,.45,-.52,.80],
  [.105,.02,.07,-.36,.056,-.021,1.22,.22,.23,.34,-.26,-.23,-.91],
  [.12,.02,.12,-.40,.064,-.025,1.21,.22,.21,.31,-.31,-.22,-1.06]],
 plunge:[[0,.02,.12,-.40,.064,-.025,1.21,.22,.21,.31,-.31,-.22,-1.06],
  [.075,.03,.13,-.41,.065,-.025,1.22,.20,.21,.32,-.32,-.22,-1.11],
  [.40,.054,.15,-.39,.074,-.02,1.16,.26,.22,.25,-.25,-.19,-1.16]],
 plungeLand:[[0,.054,.15,-.39,.074,-.02,1.16,.26,.22,.25,-.25,-.19,-1.16],
  [.12,.14,.29,-.63,.247,-.043,.84,.24,.21,.24,-.82,-.07,-.91],
  [.29,-.06,-.02,-.23,.129,.01,.7,.05,.26,.47,-.40,-.48,-.44],at(.56,ready)],

};
function interpolate(track:Key[],t:number,out:Key){
 let j=1;
 while(j<track.length-1&&t>track[j][0])j++;
 const a=track[j-1],b=track[j],before=track[j-2]||a,after=track[j+1]||b;
 const d=b[0]-a[0],u=clamp((t-a[0])/d);
 for(let i=1;i<out.length;i++){
   const va=(b[i]-before[i])/(b[0]-before[0]);
   const vb=(after[i]-a[i])/(after[0]-a[0]);
   out[i]=MathUtils.lerp(a[i],b[i],ease(u))+d*u*(1-u)*((1-u)*va-u*vb);
 }
}

export class ActionPose{
 private value:Key=[...ready];
 private next:Key=[...ready];
 private rot=new Quaternion();
 private angles=new Euler();
 private direction=new Vector3();
 private centre=new Vector3();
 private roll=new Quaternion();
 private axis=new Vector3();
 private close=0;
 weight=0; spin=0; hip=0; sink=0; shift=0; step=0; pivot=0;
 update(m:MotionSample,action:string,dt:number,root:import("three").Group,phys:Physics){
  const track=tracks[action],t=m.age;
  if(!m.draw&&!this.weight){this.close=0;return;}
  // At a wall, tuck the arm before the palm can cross the surface.
  this.centre.copy(root.position);this.centre.y+=1.12;
  this.direction.set(0,0,-1).applyQuaternion(root.quaternion);
  const reach=phys.ray(this.centre,this.direction,1.15);
  const close=ease((1.15-reach)/.48);
  this.close=Math.max(close,MathUtils.damp(this.close,close,18,dt));
  const fade=track?1:0;
  if(track)interpolate(track,t,this.next);
  else for(let i=1;i<ready.length;i++)this.next[i]=ready[i];
  const u=1-Math.exp(-dt*(fade?48:12));
  for(let i=1;i<ready.length;i++)this.value[i]=MathUtils.lerp(this.value[i],this.next[i],u);
  this.weight=ease(m.draw);
  const turn=action==="slash4"?ease((t-.075)/.36):0;
  this.spin=turn*PI*2;
  this.pivot=Math.sin(PI*turn);
  this.hip=this.value[1]*this.weight;
  this.sink=this.value[4]*this.weight;
  this.shift=this.value[5]*this.weight;
  this.step=(action==="slash2"?-1:1)*this.weight*(track&&!/^plunge|charge/.test(action)?Math.sin(PI*clamp(t/track.at(-1)![0])):.0);
 }
 apply(r:Pose){
  const w=this.weight;
  if(!w)return;
  const [,hip,twist,lean,,,arm,reach,open,bend,off,az,el]=this.value;
  r.rotate("chest",w,lean,twist,-.096*twist);
  r.rotate("head",w,-lean*.66,clamp(-.63*(hip+twist)+.23*this.pivot,-.73,.73),.06*twist);
  r.rotate("arm-1",w,off,-.24*twist,-.32-.39*Math.abs(off));
  r.rotate("fore-1",w,.51+.49*Math.max(0,off));
  r.rotate("hand-1",w,.06,0,-.13);
  r.orient("arm1",w,this.rot.setFromEuler(this.angles.set(arm,reach,open,"YXZ")));
  r.rotate("fore1",w,bend);
  if(this.close){
    const tuck=this.close*w;
    // Keep the wrist outside the torso and bend the elbow, preserving
    // the sampled pelvis, legs and free arm. No capsule translation.
    r.rotate("chest",tuck,-.04,twist*.31,0);
    r.orient("arm1",tuck,this.rot.setFromEuler(this.angles.set(.13+arm*.13,-.5,.49,"YXZ")));
    r.rotate("fore1",tuck,.85+.18*bend);
  }
  // Aim the fixed grip through the wrist. The wrist cannot turn the blade
  // independently of the hand or compensate for an entire missed body turn.
  const q=this.rot.copy(r.get("pelvis").quaternion).multiply(r.get("chest").quaternion)
    .multiply(r.get("arm1").quaternion).multiply(r.get("fore1").quaternion);
  const yaw=az+this.spin;
  const local=this.direction.set(-Math.sin(yaw)*Math.cos(el),Math.sin(el),-Math.cos(yaw)*Math.cos(el)).applyQuaternion(q.invert());
  q.setFromUnitVectors(graspAxis,local);
  const angle=2*Math.acos(clamp(q.w,-1,1));
  if(angle>1.04)q.slerp(identity,1-1.04/angle);
  r.orient("hand1",w,q);
  // Pronation belongs to the forearm. Decompose about the actual
  // forearm-to-wrist axis, keeping the wrist centre and grip together.
  const hand=r.get("hand1"),fore=r.get("fore1");
  const axis=this.axis.copy(hand.position).normalize();
  const rotation=hand.quaternion;
  const projection=rotation.x*axis.x+rotation.y*axis.y+rotation.z*axis.z;
  this.roll.set(axis.x*projection,axis.y*projection,axis.z*projection,rotation.w).normalize();
  fore.quaternion.multiply(this.roll);
  rotation.premultiply(this.roll.invert());
  // Permit more flexion than lateral deviation. Use one ellipse so a
  // diagonal bend cannot hit the maximum in both directions at once.
  const requested=this.rot.copy(rotation);
  const e=this.angles.setFromQuaternion(rotation,"XZY");
  const limit=Math.max(1,Math.hypot(e.x/(e.x<0?.28:.46),e.z/(e.z<0?.7:.47)));
  rotation.setFromEuler(e.set(e.x/limit,clamp(e.y,-.16,.16),e.z/limit,"XZY"));
  // Transfer the residual swing into shoulder space. Limit the extra
  // reach at a wall and fade it with draw, including on interrupted poses.
  const residual=requested.multiply(this.roll.copy(rotation).invert())
    .premultiply(fore.quaternion).multiply(this.roll.copy(fore.quaternion).invert());
  const amount=Math.min(.82,.36/Math.max(.001,residual.angleTo(identity)));
  r.get("arm1").quaternion.multiply(this.roll.slerpQuaternions(identity,residual,amount*w*(1-this.close)));
 }
}
const identity=new Quaternion();
