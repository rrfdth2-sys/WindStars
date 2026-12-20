// Opt-in stationary demonstration. Reuse the world's actual avatar,
// control ownership and fixed-step callbacks; never grant vehicle authority.
import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import type {Adventure} from "../game";
import type {Character} from "../character";
import type {Physics} from "../physics";
import type {mountIsolatedTransfer} from "./m02-transfer-native-fixture";
type Bench=NonNullable<ReturnType<ReturnType<typeof mountIsolatedTransfer>["mineBenchReadback"]>>;
export type DockAvatarHost={
 phys:Physics;game:Adventure;hero:Character;
 clearFootInput:()=>void;seatedPhysics:(p:T.Vector3,t:number)=>void;releasePhysics:(p:T.Vector3)=>void;
 save:()=>void;toast:(text:string)=>void;
};
const V=T.Vector3,up=new V(0,1,0);
export function dockedPassenger(host:DockAvatarHost,read:()=>Bench|null,heading:()=>number,available:()=>boolean){
 const {game,phys,hero}=host;
 let phase:"walk"|"sit"|"seated"|"stand"="walk",revision=0,elapsed=0;
 let from=new V(),to=new V(),pelvis=new V();
 let theta=0,following=false;
 const bones:[T.Object3D,T.Quaternion][]=[];
 const duration=.42;
 const ready=()=>{const b=read();return b?.benchSupported&&b.standSupported&&b.standingClear&&b.torsoClear?b:null;};
 const solid=(c:R.Collider)=>c.handle!==phys.capsule.handle&&c.isEnabled()&&!c.isSensor();
 const busy=()=>phase!=="walk";
 function torsoPath(a:T.Vector3,z:T.Vector3){
  const upright=new T.Quaternion(),body=new R.Capsule(.255,.194);
  for(let i=0;i<8;i++){
   const p=a.clone().lerp(z,i/8),q=a.clone().lerp(z,(i+1)/8);
   if(phys.world.castShape(p,upright,q.sub(p),body,.004,1,true,undefined,undefined,undefined,undefined,solid))return false;
  }
  return true;
 }
 function sit(){
  const b=ready();
  if(!b||busy()||!available()||!phys.grounded||!phys.capsule.isEnabled()||game.air||game.fly||game.swim||game.climb)return false;
  const stand=new V(...b.stand),surface=new V(...b.surface);
  if(game.p.distanceTo(stand)>.37)return false;
  const a=game.p.clone().addScaledVector(up,.95),z=surface.clone().addScaledVector(up,.50);
  if(!torsoPath(a,z))return false;
  host.save();host.clearFootInput();
  game.hold=-1;game.action="idle";game.anim="idle";game.strike=0;game.v.setScalar(0);
  from=game.p.clone();pelvis=surface.addScaledVector(up,.052);to=pelvis.clone().addScaledVector(up,-.50);
  theta=heading();elapsed=0;phase="sit";revision++;phys.capsule.setEnabled(false);return true;
 }
 function stand(){
  if(phase!=="seated"||following)return false;
  const b=ready();if(!b)return false;
  const foot=new V(...b.stand);
  if(!torsoPath(new V(...b.surface).addScaledVector(up,.50),foot.clone().addScaledVector(up,.95)))return false;
  host.clearFootInput();from=game.p.clone();to=foot;elapsed=0;phase="stand";return true;
 }
 /** Seat tether only: use a fresh physical read after the owner steps the
  * original body. Refuse motion discontinuities, do not move or release
  * the vehicle, and let its owner brake on any false read. */
 function followLockedBench(expectedRevision:number,readLocked:(r:number)=>Bench|null){
  if(phase!=="seated"||phys.capsule.isEnabled()||revision!==expectedRevision)return false;
  const q=readLocked(revision),angle=heading();
  const next=q?.benchSupported&&q.torsoClear&&q.surface.every(Number.isFinite)
      ?new V(...q.surface).addScaledVector(up,.052):null;
  if(!next||!Number.isFinite(angle)||pelvis.distanceTo(next)>.07)return false;
  following=true;theta=angle;pelvis.copy(next);game.prev.copy(game.p);
  game.p.copy(pelvis).addScaledVector(up,-.50);
  return true;
 }
 function releaseBenchFollower(expectedRevision:number,readDocked:(r:number)=>Bench|null){
  const b=readDocked(expectedRevision);
  if(!following||phase!=="seated"||revision!==expectedRevision||!b?.benchSupported||!b.standSupported||!b.standingClear||!b.torsoClear||
     pelvis.distanceTo(new V(...b.surface).addScaledVector(up,.052))>.02)return false;
  following=false;return true;
 }
 function tick(dt:number){
  if(!busy())return false;
  if(phase==="sit"||phase==="stand"){
   elapsed=Math.min(duration,elapsed+dt);
   game.p.copy(from).lerp(to,T.MathUtils.smoothstep(elapsed,0,duration));game.prev.copy(game.p);
   if(elapsed===duration){
    if(phase==="sit")phase="seated";
    else{
     const b=ready();
     if(!b||new V(...b.stand).distanceTo(to)>.01){phase="seated";game.p.copy(pelvis).addScaledVector(up,-.50);}
     else{phase="walk";revision++;host.releasePhysics(game.p);host.save();return true;}
    }
   }
  }
  host.seatedPhysics(game.p,game.time);return true;
 }
 function restoreHero(){for(const [b,q] of bones)b.quaternion.copy(q);bones.length=0;}
 function draw(){
  if(!busy())return;
  const frac=phase==="seated"?1:phase==="sit"?elapsed/duration:1-elapsed/duration;
  hero.root.quaternion.slerp(new T.Quaternion().setFromAxisAngle(up,theta),frac);
  for(const side of [-1,1])for(const [name,a] of [["thigh",1.52],["calf",-1.43],["foot",-.09]] as const){
    const b=hero.bone(name+side);bones.push([b,b.quaternion.clone()]);b.rotateX(a*frac);
  }
  const p=hero.bone("pelvis").getWorldPosition(new V());
  hero.root.position.addScaledVector(pelvis.clone().sub(p),frac);
 }
 return {sit,stand,tick,draw,restoreHero,busy,followLockedBench,releaseBenchFollower,view:()=>({phase,revision,capsule:phys.capsule.isEnabled()})};
}
