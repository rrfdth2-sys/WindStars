import {charges} from "./beats";
import { SwordSteps } from "./swordSteps";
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
const across:Key=[0,.33,.61,-.16,.074,-.065,1.21,.6,.18,.53,-.73,1.57,.09];
const high:Key=[0,-.22,-.26,-.015,.051,.049,2.03,.16,.34,.81,.47,-.57,1.68];
const at=(t:number,k:Key):Key=>[t,...k.slice(1)] as Key;
// Strike poses lead contact slightly to allow for the hand's follow-through.
// A linked cut picks up the outgoing blade rather than revisiting ready.
const inside:Key=[0,.44,.66,-.2,.148,.042,1.28,.6,.24,.55,-.92,1.81,.13];
const rising:Key=[0,-.39,-.55,.07,.078,-.044,1.87,-.42,.49,.34,.87,-1.54,1.11];
const cleave:Key=[0,.32,.42,-.49,.217,.053,.94,.13,.25,.29,-.97,.69,-.48];
const tracks:Record<string,Key[]>={
 // Open to the right, drive the right shoulder past the hip, wrap left.
 slash1:[ready,
 [.091,-.38,-.54,-.12,.137,-.056,.91,-.71,.64,.88,.97,-2.19,.51],
 [.143,-.13,-.45,-.21,.129,-.025,1.18,-.49,.48,.48,.68,-1.57,.35],
 [.195,.14,.13,-.36,.19,.052,1.48,.26,.16,.18,-.56,-.04,.1],
 at(.304,inside),
 [.399,.4,.56,-.18,.129,.013,1.04,.7,.21,.74,-.58,1.72,-.19],
 at(.602,ready)],
 // Drop the point, transfer to the left foot, cut diagonally up and out.
 slash2:[inside,
 [.086,.37,.58,-.35,.184,.052,.78,.78,.19,.93,-.62,1.69,-.63],
 [.153,.03,.4,-.38,.18,.005,1.18,.53,.14,.54,-.08,.88,-.39],
 [.202,-.14,.06,-.27,.163,-.058,1.48,.25,.13,.18,.31,.03,.07],
 at(.321,rising),
 [.432,-.34,-.46,.049,.085,-.033,2.04,-.19,.41,.63,.78,-1.14,1.54],
 at(.65,ready)],
 // Hoist through the previous diagonal, then fold over the front knee.
 slash3:[rising,
 [.109,-.33,-.41,.083,.075,-.058,2.23,-.08,.47,.96,.98,-.66,1.99],
 [.17,-.09,-.28,-.07,.104,-.018,2.17,.08,.29,.59,.66,-.42,1.66],
 [.231,.16,.15,-.42,.192,.056,1.52,.24,.12,.17,-.48,.12,.18],
 at(.321,cleave),
 [.447,.28,.35,-.36,.17,.017,.91,.44,.21,.61,-.63,1.14,-.31],
 at(.675,ready)],
 // Gather, pivot on the left, then plant before the wide finishing cut.
 slash4:[cleave,
 [.102,.36,.49,-.29,.18,-.046,1.01,.68,.21,.91,-.44,1.37,-.14],
 [.193,-.04,-.11,-.12,.091,-.066,1.19,-.08,.53,.83,.63,-.51,.48],
 [.278,-.31,-.45,-.14,.088,-.048,1.31,-.58,.55,.46,.79,-1.71,.51],
 [.34,-.09,-.25,-.25,.143,.004,1.37,-.24,.36,.28,.35,-.95,.31],
 [.401,.16,.17,-.44,.226,.078,1.55,.31,.18,.17,-.74,.11,.07],
 [.508,.48,.74,-.31,.188,.054,1.27,.67,.29,.35,-1.06,1.96,-.14],
 [.594,.36,.55,-.22,.133,-.009,.99,.62,.26,.67,-.73,1.72,-.29],
 at(.858,ready)],
 // Compress over the back leg, drive up through the point, finish high.
 riser:[ready,
 [.087,-.36,-.47,-.39,.22,-.054,.58,-.49,.46,.91,.69,-1.46,-.81],
 [.148,-.26,-.32,-.31,.196,-.037,.89,-.36,.31,.53,.63,-.81,-.68],
 [.197,.06,.04,-.1,.045,.023,1.46,.17,.16,.18,-.39,-.01,.05],
 [.286,.26,.38,.088,.014,.06,2.19,.39,.26,.25,-.87,.49,1.4],
 [.415,.22,.23,.04,.025,.028,2.04,.25,.3,.58,-.66,.3,1.58],
 at(.56,high)],
 // Catch the high guard across the left shoulder, then cut out and down.
 chase:[high,
 [.089,.36,.5,.018,.014,-.022,2.01,.63,.22,.68,-.85,1.44,1.04],
 [.127,.24,.44,-.164,.016,-.032,1.9,.55,.15,.38,-.56,1.09,.68],
 [.166,-.04,.01,-.39,.024,.028,1.53,.18,.16,.18,.27,-.04,-.13],
 [.294,-.38,-.64,-.42,.045,.052,.96,-.44,.57,.33,.93,-1.62,-.65],
 [.394,-.31,-.44,-.26,.038,.018,.87,-.36,.49,.46,.77,-1.43,-.38],
 at(.46,ready)],
 // Unwind the outside guard into a rising diagonal. Exchange knees at contact.
 returnCut:[
 [0,-.38,-.64,-.42,.045,.052,.96,-.44,.57,.33,.93,-1.62,-.65],
 [.078,-.41,-.49,-.33,.045,.043,.79,-.48,.54,.48,.85,-1.32,-.78],
 [.151,.11,.09,-.19,.03,-.026,1.43,.17,.19,.23,-.52,.06,.05],
 [.239,.41,.67,.046,.02,-.046,1.89,.62,.32,.32,-.87,1.69,.87],
 [.34,.39,.53,-.04,.016,-.024,1.79,.58,.29,.42,-.61,1.48,.53],
 at(.47,high)],
 // Gather, turn over the raised knee, open the striking arm at the exit.
 wheelCut:[
 [0,.41,.67,.046,.02,-.046,1.89,.62,.32,.32,-.87,1.69,.87],
 [.091,-.01,-.16,-.15,.02,.04,1.08,.06,.38,.94,.6,-.36,.38],
 [.181,-.34,-.48,-.18,.04,.02,1.25,-.59,.66,.45,.79,-1.83,.05],
 [.248,.06,.13,-.34,.014,-.01,1.41,.13,.26,.16,-.82,.08,-.06],
 [.337,.43,.62,-.14,.02,-.04,1.72,.66,.28,.31,-.91,1.93,.74],
 at(.54,high)],
 // Pull the hilt to the flank, compress over the back leg and drive the
 // shoulders straight through the point. The second stab reverses the lead.
 lunge:[ready,
  [.117,-.36,-.38,-.26,.196,.066,.72,-.49,.32,1.1,.56,-.38,.08],
  [.225,-.22,-.25,-.53,.161,.041,1.05,-.31,.19,.83,.57,-.28,.04],
  [.346,.058,.065,-.46,.206,-.025,1.51,.12,.16,.22,.55,.12,.05],
  [.412,.091,.122,-.4,.238,-.05,1.48,.15,.16,.32,.41,.14,.08],
  [.526,-.124,-.165,-.192,.128,.024,.89,-.22,.25,.88,.42,-.32,.35],at(.67,ready)],
 thrust:[
  [0,.09,.12,-.36,.21,-.04,1.48,.15,.16,.32,.41,.14,.08],
  [.081,.34,.24,-.175,.154,-.068,.88,.39,.26,1.12,.51,.41,.13],
  [.208,-.105,-.078,-.48,.192,.026,1.54,.08,.12,.23,.42,-.06,-.05],
  [.274,-.158,-.11,-.54,.247,.061,1.44,.16,.2,.29,.37,-.09,-.08],
  [.4,-.13,-.18,-.19,.125,.03,.89,-.19,.28,.91,.39,-.24,.32],at(.57,ready)],
 charge:[ready,at(.29,wind),
  [.42,-.19,-.22,-.14,.087,.027,1.16,-.65,.5,1,.7,-1.52,.48],
  [.68,-.29,-.34,-.22,.149,.053,1.16,-.65,.5,1,.7,-1.52,.48],
  [1,-.49,-.53,-.23,.177,.071,1.16,-.65,.5,1,.7,-1.52,.48],
  [1.27,-.36,-.45,-.09,.12,.047,1.16,-.65,.5,1,.7,-1.52,.48],
  [1.65,-.38,-.31,.053,.218,.063,1.16,-.65,.5,1,.7,-1.52,.48]],
 heavy:[[0,-.42,-.55,-.23,.172,.067,1.14,-.62,.48,.97,.7,-1.50,.49],
  at(.12,high), [.29,-.31,-.39,-.18,.147,.055,1.51,-.47,.36,.52,.5,-1.74,.37],
  [.39,.14,.38,-.32,.183,-.059,1.52,.35,.15,.2,-.54,.21,.12],
  at(.53,across),at(.79,ready)],
 heavy2:[wind,at(.13,high),[.32,.08,.05,-.36,.147,-.026,1.43,.17,.19,.31,-.8,.2,-.06],
  at(.46,cleave),at(.62,across),at(.88,ready)],
 heavy3:[high,[.14,-.49,-.58,-.14,.216,.063,1.83,-.49,.29,.54,.63,-1.2,.35],
  [.31,-.24,-.49,-.27,.15,.024,1.57,-.44,.28,.51,.6,-1.11,.43],
  [.48,.05,.06,-.16,.077,-.018,1.53,.04,.16,.21,-.45,.05,.15],
  [.63,.42,.48,-.34,.214,-.057,1.31,.59,.13,.36,-.85,1.6,.18],
  at(.82,inside),at(1.12,ready)],
 // Wind over the crown, release from the hip through the shoulder and
 // extend down the blade. Contact is driven by Adventure, not these keys.
 plungePrep:[ready,
 [.057,-.25,-.39,.09,.045,.044,1.98,-.25,.37,.96,.73,-.85,1.55],
 [.11,-.39,-.48,.21,.032,.056,2.33,-.15,.35,.88,1.08,-.52,2.05],
 [.146,-.13,-.33,-.13,.02,.013,2.13,.03,.23,.5,.67,-.28,1.26],
 [.177,.16,.08,-.52,.035,-.018,1.58,.16,.18,.19,-.69,-.04,-.08]],
 plunge:[[0,.16,.08,-.52,.035,-.018,1.58,.16,.18,.19,-.69,-.04,-.08],
 [.049,.31,.33,-.79,.045,-.04,1.28,.16,.16,.21,-1.04,.12,-1.07],
 [.137,.29,.28,-.76,.059,-.03,1.17,.13,.18,.24,-.94,.14,-1.27],
 [.62,.24,.26,-.73,.062,-.023,1.19,.09,.2,.28,-.91,.08,-1.26]],
 plungeLand:[[0,.29,.28,-.76,.142,-.03,1.17,.13,.18,.24,-.94,.14,-1.27],
 [.084,.38,.44,-.92,.319,-.052,1.62,.31,.18,.33,-1.1,.36,-.76],
 [.176,.37,.42,-.83,.294,-.049,1.59,.34,.19,.45,-.87,.52,-.72],
 [.32,.27,.29,-.51,.205,-.037,1.19,.43,.3,.55,-.47,1.08,-.3],
 [.465,.07,.09,-.23,.102,-.01,.82,.08,.39,.66,.08,.34,-.54],
 at(.62,ready)],

};
function interpolate(track:Key[],t:number,out:Key,settle=false){
 let j=1;
 while(j<track.length-1&&t>track[j][0])j++;
 const a=track[j-1],b=track[j],before=track[j-2]||a,after=track[j+1]||b;
 const d=b[0]-a[0],u=clamp((t-a[0])/d);
 for(let i=1;i<out.length;i++){
   const va=(b[i]-before[i])/(b[0]-before[0]);
   // The last guard pose comes to rest without a hard stop.
   const vb=after===b && settle?0:(after[i]-a[i])/(after[0]-a[0]);
   out[i]=MathUtils.lerp(a[i],b[i],ease(u))+d*u*(1-u)*((1-u)*va-u*vb);
 }
}

export class ActionPose{
 readonly steps = new SwordSteps();
 // Join the outgoing curve in the same coordinates as the authored keys.
 // Carry a bounded tangent for the first few frames, then give the incoming
 // wind-up its full weight before contact. No extra attack timer or queue.
 private outgoing:Key=[...ready];
 private tangent:Key=[...ready];
 private previousTarget:Key=[...ready];
 private lastCut="";
 private cutAge=0;
 private lastDt=0;
 private overlap=0;
 private sample(action:string,t:number,dt:number){
  let track=tracks[action];
  const cut=action.startsWith("slash") && !!track;
  if(cut){
    if(action!==this.lastCut){
      this.overlap=0;
      if(this.lastCut && this.lastDt>0){
        this.overlap=Math.min(.112,track[1][0]);
        for(let i=1;i<ready.length;i++){
          this.outgoing[i]=this.next[i];
          const speed=(this.next[i]-this.previousTarget[i])/this.lastDt;
          const bound=i===4||i===5?1.4:10;
          this.tangent[i]=clamp(speed,-bound,bound);
        }
      }
    }
    this.lastCut=action;
    this.cutAge=t;
  }else if(this.lastCut && /^(idle|start|walk|run|sprint|brake|turn)$/.test(action)){
    // A free recovery can outlive the input lock. Discard it immediately
    // for dodge, hit, jump, charge and other authored actions.
    track=tracks[this.lastCut];
    this.overlap=0;
    this.cutAge+=dt;
    t=this.cutAge;
    if(t>=track[track.length-1][0])this.lastCut="";
  }else{
    this.lastCut="";
    this.overlap=0;
  }
  if(dt>0){
    for(let i=1;i<ready.length;i++)this.previousTarget[i]=this.next[i];
    this.lastDt=dt;
  }
  if(!track){
    for(let i=1;i<ready.length;i++)this.next[i]=ready[i];
    return false;
  }
  interpolate(track,t,this.next,cut || !tracks[action]);
  if(this.overlap && t<this.overlap){
    const elapsed=Math.min(this.overlap,t+Math.min(dt,1/30));
    const u=elapsed/this.overlap;
    for(let i=1;i<ready.length;i++){
      const projected=this.outgoing[i]+this.tangent[i]*elapsed*(1-.5*u);
      this.next[i]=MathUtils.lerp(projected,this.next[i],ease(u));
    }
  }
  return true;
 }
 private value:Key=[...ready];
 private next:Key=[...ready];
 private rot=new Quaternion();
 private angles=new Euler();
 private direction=new Vector3();
 private centre=new Vector3();
 private roll=new Quaternion();
 private axis=new Vector3();
 private close=0;
 get clearance(){return this.close;}
 weight=0; spin=0; hip=0; sink=0; shift=0; step=0; pivot=0;
 update(m:MotionSample,action:string,dt:number,root:import("three").Group,phys:Physics){
  const t=m.age;
  if(!m.draw&&!this.weight){this.close=0;return;}
  // At a wall, tuck the arm before the palm can cross the surface.
  this.centre.copy(root.position);this.centre.y+=1.12;
  this.direction.set(0,0,-1).applyQuaternion(root.quaternion);
  const reach=phys.ray(this.centre,this.direction,1.15);
  const close=ease((1.15-reach)/.48);
  this.close=Math.max(close,MathUtils.damp(this.close,close,18,dt));
  this.steps.update(action,t,1-this.close,dt);
  const heavy=action==="heavy",hold=action==="charge";
  const level=m.power||1;
  const sampled=this.sample(heavy&&level>1?"heavy"+level:action,hold?m.chargeTime:t,dt);
  const u=1-Math.exp(-dt*(heavy&&t<.125?12:sampled?48:12));
  for(let i=1;i<ready.length;i++)this.value[i]=MathUtils.lerp(this.value[i],this.next[i],u);
  this.weight=ease(m.draw);
  const turn=heavy&&level===3?ease((t-.063)/.443):action==="slash4"?ease((t-.052)/.332):action==="wheelCut"?ease((t-.013)/.248):0;
  this.spin=turn*PI*2;
  this.pivot=Math.sin(PI*turn);
  this.hip=this.value[1]*this.weight;
  this.sink=this.value[4]*this.weight;
  this.shift=this.value[5]*this.weight;
  this.step=action==="riser"?this.weight*ease(t/.132):
    hold?this.weight*(.48+.75*ease((m.chargeTime-.31)/1.3)):
    heavy?this.weight*(.42+.27*level+.48*ease(t/.34))*(1-ease((t/charges[level-1].duration-.6)/.4)):0;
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
