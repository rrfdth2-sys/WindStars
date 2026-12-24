import {SwordAssist} from "./animation/swordAssist";
import {drives,driveBeat,charges,beat,beats,aerialCuts,airBeat,pursuits,launchSpeed} from "./animation/beats";
import { exteriors } from "./cartography/active";
import { allowedStep,LEGACY_EDGE } from "./cartography/exterior";
import { MotionSample } from "./animation/motion";
import {pool, waters} from "./cartography/water/map";
import {windX} from "./cartography/water/field";
import {ripples} from "./water/interaction";
import {depthRegion} from "./world/strata";
import * as T from "three";
import type R from "@dimforge/rapier3d-compat";
import { step, Physics } from "./physics";
import { group, mesh, glow, V } from "./art";
import { ground, height, PI, cos, sin, clamp, hypot } from "./land";
import { Effects } from "./effects";
import { splash, spell, wallContact } from "./audio";
import { valley } from "./valley";
import { walker } from "./nature";
import type { HapticCue } from "./core/files";
import { Traversal, defaultConfig, type Mode, type AnimationParams } from "./traversal";
import { traversalInput } from "./traversal/host";
const down=new V(0,-1,0);
const chargeAt = charges[0].at;
const inputLifetime = .34;
const thrustWindow = .94;
const swordAction = /^(?:slash[1-4]|lunge|thrust|riser|chase|returnCut|wheelCut|heavy|plunge(?:Prep|Land)?)$/;
const slashRequest = (code: string) => code === "slash" || code === "heavy";
type Valley = ReturnType<typeof valley>;
type Foe = {
  root: T.Group;
  home: T.Vector3;
  push: T.Vector3;
  hp: number;
  delay: number;
  metal: boolean;
  practice?: boolean;
  vertical?: number;
  carry?: number;
  windup?: number;
};
export class Adventure {
  motion = new MotionSample();
  courtSkills = false;
  readonly assist=new SwordAssist();
  private followUntil=0;
  get canThrust(){return this.followUntil>this.time&&!this.air;}
  get thrustRemaining(){return this.canThrust?clamp((this.followUntil-this.time)/thrustWindow):0;}
  get airButton(){return this.air || this.action==="riser"&&this.left>0;}
  // A single airborne sequence. Releasing the buttons never generates cuts.
  airIndex = 0;
  p = new V();
  // Host owns abilities, energy, controls and the single Rapier world.
  traversal = new Traversal({...defaultConfig,characterHeight:1.72,flight:{...defaultConfig.flight,speed:17,boostSpeed:17,verticalSpeed:11,diveSpeed:17,accelTau:0.24,maxAccel:46},swim:{...defaultConfig.swim,diveAccel:24,floatSubmersion:0.37,enterAt:0.23,exitAt:0.15,speed:3.54,boostSpeed:3.54}});
  traversalAnim?: AnimationParams;
  private liftGlide = false;
  prev = new V();
  v = new V();
  look = new V(0, 0, -1);
  yaw = 0;
  time = 0;
  health = 100;
  energy = 1;
  wing = 1;
  air = false;
  fly = false;
  glide = false;
  swim = false;
  climb = false;
  private spentGrip = false;
  action = "idle";
  left = 0;
  anim = "idle";
  queue: { code: string; until: number; level?:number }[] = [];
  strike = 0;
  combo = 0;
  chain = 0;
  dmg = 0;
  hold = -1;
  feedback="";
  private hintTime=0;
  private hint(text:string){
    this.feedback=text;
    this.hintTime=.48;
  }
  resetFootActions(){
    this.cancelSword();
    this.spentGrip = false;
    this.left=this.strike=this.burst=0;
    this.feedback="";
    this.motion=new MotionSample(this.yaw);
  }
  private chargeGround = false;
  get chargeStage() {
    if (!this.chargeGround) return 0;
    const t=this.hold+1e-8;
    return t>=charges[2].at?3:t>=charges[1].at?2:t>=chargeAt?1:0;
  }
  get chargeFill() {
    const stage=this.chargeStage;
    if(stage===3)return 1;
    if(!stage)return this.chargeProgress/3;
    const start=charges[stage-1].at;
    return (stage+(this.hold-start)/(charges[stage].at-start))/3;
  }
  get chargeProgress() { return this.chargeGround && this.hold >= 0 ? clamp(this.hold / chargeAt) : 0; }
  shake = 0;
  burst = 0;
  mill = 0;
  focus = 0;
  lastSpeed = 0;
  iceTime = 0;
  inv = 0;
  lift = false;
  cd = { E: 0, Q: 0, R: 0 };
  ice = new T.Mesh(
    new T.CylinderGeometry(5.4, 5.4, 0.18, 48),
    new T.MeshStandardMaterial({
      color: 0x91eaff,
      transparent: true,
      opacity: 0.84,
      roughness: 0.24,
    }),
  );
  iceCollider?: R.Collider;
  foes: Foe[] = [];
  fx: Effects;
  wake: ReturnType<typeof ripples>;
  constructor(
    public scene: T.Scene,
    public phys: Physics,
    public valley: Valley,
    public toast: (s: string) => void,
    private readonly haptic: (cue: HapticCue) => void = () => {},
  ) {
    this.fx = new Effects(scene);
    this.wake = ripples(scene);
    scene.add(this.ice);
    this.ice.visible = false;
    this.ice.receiveShadow = true;
    for (let [x, z, metal] of [
      [-10, 93, 0],
      [5, 76, 0],
      [36, 76, 1],
      [-139, -30, 1],
      [113, 34, 1],
      [9, 130, 0],
    ]) {
      let root = group(scene, x, ground(x, z) + 1, z),
        c = metal ? 0xffb153 : 0x59fff1;
      const gem = new T.MeshBasicMaterial({ color: c });
      mesh(root, new T.OctahedronGeometry(0.48, 1), gem).scale.y = 1.28;
      glow(root, 0, 0, 0, 2.42, c);
      for (let j = 0; j < 6; j++) {
        let a = (j * PI) / 3;
        let hull = mesh(
          root,
          new T.DodecahedronGeometry(0.31, 0),
          metal ? 0x6c584d : 0x26738a,
          cos(a) * 0.52,
          0,
          sin(a) * 0.52,
        );
        hull.scale.set(0.61, 1.54, 0.76);
        hull.rotation.y = -a;
      }
      if (metal)
        for (let s of [-1, 1])
          mesh(root, new T.TorusGeometry(0.78, 0.048, 7, 28), gem).rotation.x =
            s * 0.77;
      this.foes.push({
        root,
        home: root.position.clone(),
        push: new V(),
        hp: metal ? 95 : 55,
        delay: 0,
        metal: !!metal,
      });
    }
    this.warp(0, ground(0, 115), 115, 0);
  }
  warp(x: number, y: number, z: number, yaw: number) {
    this.assist.reset();
    this.followUntil=0;
    this.airIndex=0;
    this.motion = new MotionSample(yaw);
    this.wake.reset();
    this.p.set(x, y + 0.058, z);
    this.prev.copy(this.p);
    this.yaw = yaw;
    this.aim(-yaw);
    this.phys.warp(this.p);
    this.traversal.reset(); this.traversalAnim = undefined; this.liftGlide = false;
    this.v.setScalar(0);
    this.left = this.strike = this.burst = 0;
    this.cancelSwordInput();
    this.feedback="";
    this.chain=this.combo=0;
    this.focus = 0;
    this.action = "idle";
    this.wingPlunge = false;
    this.queue = [];
    this.air = this.glide = this.fly = this.climb = this.swim = false;
    this.spentGrip = false;
    this.energy = 1;
    this.wing = 1;
  }
  private wingPlunge = false;
  play(name: string, duration: number) {
    if (name !== "plunge" && name !== "plungeLand") this.wingPlunge = false;
    if(name!=="plunge" && !(name==="plungeLand" && this.motion.spiral.planted))this.motion.spiral.reset();
    if(name!=="lunge" && name!=="idle" && name!=="start" && name!=="brake")this.followUntil=0;
    this.action = name;
    this.left = duration;
  }
  aim(yaw: number) {
    this.look.set(sin(yaw), 0, -cos(yaw));
  }
  cancelSwordInput() {
    if(this.chargeProgress>.16)this.hint("已取消");
    this.hold = -1;
    this.chargeGround = false;
    this.queue = this.queue.filter(r => !slashRequest(r.code));
  }
  private swordUnsafe(allowUpdraft = false) {
    return this.swim || this.climb || this.lift && !allowUpdraft ||
      this.phys.carriers.some(c => c.aboard(this.p) || c.supported(this.p));
  }
  private swordBlocked() {
    return this.fly || this.swordUnsafe(this.wingPlunge && this.left > 0);
  }
  private minimumPlungeClearance() {
    const {x,y,z} = this.p;
    return this.phys.ray(new V(x,y+.25,z),new V(0,-1,0),.84) >= .83;
  }
  private plungeGap() {
    const floor=this.phys.ray(this.p,down,32);
    const water=waters.sample(this.p,this.time,32);
    return water && water.depth>=.82 ? Math.max(0,Math.min(floor,this.p.y-water.surfaceY)) : floor;
  }
  private plantSite(gap:number){
    if(gap>10)return false;
    const point=this.motion.spiral.point;
    point.set(.36,0,.17).applyAxisAngle(down,-this.yaw).add(this.p);
    const y=this.phys.swordFloor(point,gap+.26,this.motion.spiral.normal);
    if(y===undefined || Math.abs(this.p.y-gap-y)>.17)return false;
    point.y=y;
    const water=waters.sample(point,this.time,.15);
    return !water || water.surfaceY<=y+.015;
  }
  private startSpiral() {
    if(!this.motion.spiral.begin(this.plungeGap(),Math.max(15.5,-this.v.y)))return false;
    this.wingPlunge=true;
    this.v.y=Math.min(this.v.y,-15.5);
    this.play("plunge",6.5);
    this.hint("旋身坠剑");
    return true;
  }
  private startWingPlunge() {
    const water = pool(this.p, this.time);
    if (this.swordUnsafe(true) || water && this.p.y <= water.surfaceY + .12 ||
        this.left > .115 && /slash|lunge|thrust|riser|chase|returnCut|wheelCut|frost|dodge|heavy|plunge|hit|wind/.test(this.action) ||
        !this.minimumPlungeClearance()) return;
    this.cancelSword();
    if (this.fly) this.endFlight();
    this.glide = this.liftGlide = false;
    this.traversal.reset();
    this.traversalAnim = undefined;
    this.air = true;
    this.burst = 0;
    this.v.x *= .25;
    this.v.z *= .25;
    this.v.y = Math.min(this.v.y, -15.5);
    this.faceSword();
    if(this.startSpiral())return;
    // The ordinary jump plunge keeps its existing short wind-up and timer.
    // Flight can start much higher; keep the pose until the real landing, with a bounded timeout.
    this.wingPlunge = true;
    this.play("plunge", 6.5);
  }
  private cancelSword() {
    this.cancelSwordInput();
    if(driveBeat(this.action))this.v.x=this.v.z=0;
    this.assist.reset();
    this.followUntil=0;
    this.queue=this.queue.filter(r=>r.code!=="drive");
    this.combo = this.chain = 0;
    if (swordAction.test(this.action)) {
      this.strike = 0;
      this.play("idle", 0);
    }
  }
  private canBufferPursuit() {
    const prior=airBeat(this.action);
    // Two separate finger presses can straddle a link by one or two ticks.
    // Keep the second only if the pending one is about to start, and never
    // turn several taps in a single frame into an automatic full chain.
    return this.air && prior && this.airIndex+1<pursuits.length &&
      this.queue.length===1 && this.queue[0].code==="Q" &&
      this.queue[0].until-this.time < inputLifetime-.12 &&
      this.left <= prior.duration-prior.link+.045;
  }
  press(code: string) {
    if (code === "attackCancel") {
      this.cancelSwordInput();
      return;
    }
    if ((code === "down" || code === "slash") && (this.fly || this.air && this.glide)) {
      // Begin on the input edge; pointer-up cannot arm a second strike.
      this.startWingPlunge();
      return;
    }
    if (/^plunge/.test(this.action)&&this.left>0&&/^(down|up|slash|heavy)$/.test(code))return;
    if (code === "down") {
      if (this.hold < 0 && !this.swordBlocked() && !(this.action==="hit"&&this.left>0)) {
        this.feedback="";
        this.hold = 0;
        this.chargeGround = !this.air && !this.glide;
      }
      return;
    }
    const level=this.chargeStage;
    if (code === "up") {
      if (this.hold < 0) return;
      if(this.chargeGround===this.air){this.cancelSwordInput();return;}
      code = level ? "heavy" : "slash";
      this.hold = -1;
      this.chargeGround = false;
    }
    if (slashRequest(code)) {
      if (this.swordBlocked() || this.queue.some(r => slashRequest(r.code))) return;
      const b=beat(this.action);
      // Coalesce repeated early taps without retaining a stale press.
      if(b && this.left>b.duration-b.link+b.buffer)return;
      if(this.queue.length<5)this.queue.push({code,level,until:this.time+(b?.buffer??.24)});
      return;
    }
    if(code==="dodge"&&this.energy>.16){
      const b=beat(this.action);
      if(b&&this.left>b.duration-b.dodge+.09)return;
      if(!this.queue.some(r=>r.code==="dodge"))this.queue.unshift({code,until:this.time+.11});
      return;
    }
    if(this.courtSkills && (code==="E" || code==="Q")){
      // A second press on either button means "continue", not a second launch.
      if(this.air || this.action==="riser" && this.left>0)code="Q";
      if(code==="Q" && this.airIndex>=pursuits.length)return;
      if(this.queue.some(r=>r.code===code) && !(code==="Q" && this.canBufferPursuit()))return;
      if(code==="Q" && !this.airButton && !this.queue.some(r=>r.code==="E" || r.code==="jump")){
        // A fresh tap late in the landing recovery can launch the next step.
        // Inputs from the airborne finisher cannot survive touchdown.
        const recovering=this.action==="plungeLand" && this.left<.24;
        if(this.swordBlocked() || this.queue.some(r=>r.code==="drive") ||
           this.action==="thrust" && this.left>.14 ||
           /^plunge/.test(this.action) && this.left>0 && !recovering)return;
        if(this.queue.length<5)this.queue.push({code:"drive",until:this.time+.44});
        return;
      }
    }
    if (this.queue.length < 5)
      this.queue.push({ code, until: this.time + inputLifetime });
  }
  localUse?: () => boolean;
  interact() {
    if (this.localUse?.()) return;
    const p = this.p;
    if (p.distanceTo(this.valley.gate.position) < 8) {
      this.valley.unlock();
      this.fx.pulse(p, 7, 0xffe4aa);
      this.toast("星光共鸣 · 月门开启");
      spell(7);
      return;
    }
    if (hypot(p.x + 24, p.z - 85) < 11) {
      this.windmill();
      return;
    }
    for (let { body } of this.phys.props)
      if (p.distanceTo(body.translation()) < 3.5) {
        this.phys.impulse(p, 4, 41);
        spell(4);
        this.toast("推动物件");
        return;
      }
    this.toast("靠近木箱、风车或银月森林的月门");
  }
  windmill() {
    this.mill = 21;
    this.toast("风车启动 · 风车东侧出现上升气流");
    this.fx.pulse(new V(-18, height(-18, 85), 85), 6, 0x70fff0);
  }
  // Open water retains a jump at the surface. In the galleries Space
  // must always ascend, never fire the actor into a low stone ceiling.
  get ascendInWater() {
    const col = this.swim && pool(this.p, this.time);
    return !!col && (!!depthRegion(this.p) || col.surfaceY - this.p.y > 1.02);
  }
  // The camera never redirects a strike. Commit on the input edge, then
  // finish the short alignment during anticipation, before propulsion.
  private faceSword(dir?: T.Vector3, ground=false) {
    const guided=ground && this.courtSkills;
    if(guided)this.assist.scan(this.phys,this.p,this.yaw,this.foes,this.time,dir,true);
    const pursuit=this.courtSkills && this.air && airBeat(this.action) && dir
      ? this.assist.follow(this.phys,this.p,this.yaw,this.time,dir) : undefined;
    if(pursuit!==undefined)this.yaw=pursuit;
    else if(dir && dir.lengthSq()>.03 && !(guided && this.assist.target))
      this.yaw=Math.atan2(-dir.x,-dir.z);
    this.aim(-this.yaw);
    if(guided)this.assist.commit(this.p,this.yaw,driveBeat(this.action));
  }
  private drive(dir?:T.Vector3){
    if(this.air||this.swordBlocked()||this.glide||this.action==="hit"&&this.left>0)return true;
    const prior=driveBeat(this.action)??beat(this.action);
    if(prior&&this.left>prior.duration-prior.link)return false;
    if(!prior&&this.left>.115&&(swordAction.test(this.action)||this.action==="dodge"))return false;
    const name=this.canThrust?"thrust":"lunge";
    const spec=drives[name];
    this.cancelSwordInput();
    this.combo=this.chain=this.burst=0;
    this.play(name,spec.duration);
    this.followUntil=name==="lunge"?this.time+thrustWindow:0;
    this.faceSword(dir,true);
    this.strike=spec.contact;
    this.hint(spec.title);
    return true;
  }
  private get canLinkAir(){
    const cut=airBeat(this.action);
    return this.left<=0 || this.action==="jump" || !!cut && this.left<=cut.duration-cut.link;
  }
  get canChase() {
    return this.courtSkills && this.air && !this.glide && !this.swordBlocked()
      && this.airIndex<pursuits.length && this.canLinkAir && this.minimumPlungeClearance();
  }
  get lowFinish() {
    if(!this.courtSkills || !this.air || this.airIndex!==pursuits.length-1 || this.v.y>=0)return false;
    // A late third press must still fit the complete spin and a short
    // recovery before touch-down. Use the ordinary low chop if it won't.
    const t=aerialCuts.wheelCut.contact+2*step;
    const fall=-this.v.y*t+.5*9.81*t*(t+step)+.04;
    return this.phys.ray(this.p,down,fall)<fall;
  }
  private courtCut(code:"E"|"Q", dir?:T.Vector3) {
    if(this.swordBlocked() || this.glide)return true;
    if(/^plunge/.test(this.action) && this.left>0){
      // Accept a fresh launcher from recovery without cancelling the impact.
      return !(code==="E" && this.action==="plungeLand" && this.left<.32);
    }
    if(code==="Q" && !this.canChase) {
      if(this.airIndex>=pursuits.length)return true;
      // Buffer during takeoff or the preceding swing, never across landing.
      return !(this.left>0 && airBeat(this.action) || this.air && this.v.y>0);
    }
    if(code==="E" && this.air)return true;
    if(code==="Q" && this.lowFinish){
      this.dropCut(dir);
      return true;
    }
    const prior=driveBeat(this.action);
    if(code==="E" && (prior?this.left>prior.duration-prior.link:
        this.left>.115 && (swordAction.test(this.action)||/^(hit|dodge)$/.test(this.action))))return false;
    const name=code==="Q"?pursuits[this.airIndex++]:"riser", spec=aerialCuts[name];
    this.cancelSwordInput();
    this.chain=this.combo=this.burst=0;
    this.play(name,spec.duration);
    this.faceSword(dir,code==="E");
    this.strike=spec.contact;
    this.hint(spec.title);
    return true;
  }
  private dropCut(dir?:T.Vector3) {
    this.strike=this.combo=this.chain=0;
    this.cancelSwordInput();
    this.queue=this.queue.filter(r=>r.code!=="Q");
    this.faceSword(dir);
    if(this.startSpiral())return;
    this.v.y=Math.min(this.v.y,0);
    // Shorten the wind-up only if a fast fall is about to touch down.
    const gap=this.phys.ray(this.p,down,7);
    const windup=Math.min(.177,Math.max(0,(gap-.28)/(-this.v.y+1)));
    if(windup<step){
      this.v.y=Math.min(this.v.y,-21);
      this.play("plunge",2.25);
    }else this.play("plungePrep",windup);
  }
  handle(code: string, dir?:T.Vector3, level=1) {
    const p = this.p;
    if(code==="drive")return !this.courtSkills||this.drive(dir);
    if (this.courtSkills && (code === "E" || code === "Q")) return this.courtCut(code,dir);
    if(code==="slash" && this.courtSkills && this.air && (this.airIndex || this.action==="riser") &&
        !this.swordBlocked() && !this.glide && !/^plunge/.test(this.action)){
      if(!this.canLinkAir)return false;
      if(this.minimumPlungeClearance())this.dropCut(dir);
      return true;
    }
    if (code === "F") {
      this.interact();
      return true;
    }
    if (code === "jump") {
      if(driveBeat(this.action)&&this.strike>0)return false;
      if(this.left > 0 && /^plunge/.test(this.action)) return true;
      if(this.action==="slash4"&&this.left>.19)return false;
      if (this.action === "frost" && this.left > 0) return false;
      if (this.fly || this.ascendInWater) return true;
      // An input during the very last descent frames can survive touchdown.
      if(this.air&&!this.glide&&!this.climb&&this.v.y< -2&&this.phys.ray(this.p,down,.32)<.3)return false;
      this.cancelSword();
      if (this.swim || this.climb || !this.air || this.focus > 0) {
        if (this.climb) {
          // Push off the contacted face. Air steering can aim back at it.
          this.v.copy(this.motion.wallNormal).multiplyScalar(2.8);
        }
        this.v.y = 6.82;
        this.air = true;
        this.swim = false;
        this.focus = 0;
        this.play("jump", 0.31);
      } else { this.glide = !this.glide && this.energy > 0.04; this.liftGlide = false; }
      return true;
    }
    if (code === "R" && this.action === "wind") {
      this.left = 0;
      this.burst = 0;
    }
    const b=beat(this.action);
    const prior=driveBeat(this.action);
    if(prior&&this.left>0&&(code==="dodge"||slashRequest(code))){
      if(this.left>prior.duration-prior.link)return false;
    }else if(b&&this.left>0&&(code==="dodge"||slashRequest(code))){
      if(this.left>b.duration-(code==="dodge"?b.dodge:b.link))return false;
    }else if(this.left>.115&&/slash|lunge|thrust|riser|chase|returnCut|wheelCut|frost|dodge|heavy|plunge|hit|wind/.test(this.action))return false;
    if (code === "E" && this.cd.E <= 0) {
      this.cancelSword();
      this.cd.E = 5;
      this.burst = 0.41;
      this.v.copy(this.look).multiplyScalar(17.7);
      this.v.y = 12.4;
      this.air = true;
      this.glide = false;
      this.play("wind", 0.65);
      this.impact(7, 32, 65, 0x7fffda);
      if (hypot(p.x + 24, p.z - 85) < 12) this.windmill();
      spell(5);
    }
    if (code === "Q" && this.cd.Q <= 0) {
      this.cancelSword();
      this.cd.Q = 18;
      this.play("frost", 1.62);
      this.v.y = 3.2;
      this.strike = 0.97;
      this.inv = 1.75;
      spell(6);
      if (this.valley.gate.position.distanceTo(p) < 11) this.valley.unlock();
    }
    if (code === "R" && this.cd.R <= 0) {
      const col = pool(p, this.time);
      if (col && (depthRegion(p) || col.surfaceY - p.y > 1.2)) return true;
      this.cancelSword();
      if (this.fly) this.endFlight();
      else if (this.wing > 0.15) {
        this.fly = true;
        this.glide = false;
        this.liftGlide = false;
        this.traversal.reset();
        this.air = true;
        this.v.y = 8;
        this.fx.pulse(p, 4, 0xeed6ff);
        spell(7);
        this.toast("龙翼巡游 · 跳跃上升，冲刺俯冲");
      }
    }
    if (code === "dodge" && this.energy > 0.16) {
      const interrupt=!!b&&this.left>0;
      this.cancelSword();
      if(interrupt)this.hint("闪避收招");
      this.v.copy(this.look).multiplyScalar(13);
      this.burst = 0.31;
      this.energy -= 0.16;
      this.inv = 0.47;
      this.play("dodge", 0.4);
      spell(4);
    }
    if (slashRequest(code)) {
      if (this.swordBlocked()) return true;
      if (this.air) {
        // Only a tap in free descent initiates the action. Rising taps are not
        // converted into a delayed dive. The ray is a minimum clearance check,
        // not the landing signal; only the existing capsule solver can land.
        if (code === "heavy" || this.v.y > -.75 || this.glide ||
            !this.minimumPlungeClearance()) return true;
        this.dropCut(dir);
        return true;
      }
      const heavy=code==="heavy";
      const cut=charges[(level||1)-1];
      this.motion.power=heavy?level||1:0;
      this.combo = heavy ? 0 : this.chain > 0 ? (this.combo % 4) + 1 : 1;
      this.chain = heavy ? 0 : 1.02;
      this.play(
        heavy ? "heavy" : "slash" + this.combo,
        heavy ? cut.duration : beats[this.combo-1].duration,
      );
      this.strike = heavy ? cut.contact : beats[this.combo-1].contact;
      this.faceSword(dir,true);
      if(heavy)this.hint(cut.title);
    }
    return true;
  }
  endFlight() {
    this.fly = false;
    this.cd.R = 4;
    this.glide = this.air;
    this.liftGlide = false;
  }
  impact(r: number, damage: number, power: number, color: number, arc = false, sword = false) {
    const planted=this.motion.spiral.planted && this.action==="plunge";
    const centerPoint=planted ? this.motion.spiral.point : this.p;
    let hit = false;
    for (let f of this.foes) {
      let d = f.root.position.clone().sub(centerPoint);
      d.y = 0;
      if (
        f.hp <= 0 ||
        d.length() > r ||
        (arc && d.normalize().dot(this.look) < -0.04)
      )
        continue;
      if (sword) {
        if(driveBeat(this.action)){
          const dx=f.root.position.x-centerPoint.x,dz=f.root.position.z-centerPoint.z;
          if(dx*this.look.x+dz*this.look.z<=0||Math.abs(dx*this.look.z-dz*this.look.x)>.64)continue;
        }
        const center = centerPoint.y + (airBeat(this.action) && this.action!=="riser" ? .78 : 0);
        if (Math.abs(f.root.position.y - center) > 2.2) continue;
        const origin = centerPoint.clone().add(new V(0, .85, 0));
        const ray = f.root.position.clone().sub(origin);
        const range = ray.length();
        if (range > .16 && this.phys.ray(origin, ray.divideScalar(range), range) < range - .13) continue;
      }
      f.hp -= damage;
      hit = true;
      f.push.copy(d.normalize().multiplyScalar(power * 0.184));
      if((f.practice || (this.courtSkills && f.hp>0)) && airBeat(this.action)){
        f.carry=1.35;
        // Drive a struck target ahead of the next step, along the
        // strike direction. The target never drags the player with it.
        f.push.copy(this.look).multiplyScalar(this.action==="wheelCut"?7:12.8);
        if(this.action==="riser"){
          f.vertical=launchSpeed;
          this.assist.confirmLaunch(f);
        }
        if(this.action==="wheelCut")f.vertical=-10;
      }
      if((f.practice || f.carry) && (planted || this.action==="plungeLand")){
        f.vertical=-12;
        f.carry=.48;
      }
      f.delay = 0.7;
      this.fx.emit(f.root.position, 0xffd25a, sword?13:28, 5, sword);
      if (f.hp <= 0) {
        f.root.visible = false;
        f.delay = 26;
        this.toast("灵体消散 · 体力恢复");
        this.energy = 1;
      }
    }
    this.phys.impulse(centerPoint, r, power);
    if (!arc && sword) this.fx.bladeImpact(centerPoint,planted?this.motion.spiral.normal:undefined,this.action==="heavy"?r:undefined);
    else if (!arc) this.fx.pulse(centerPoint, r, color);
    if (hit && sword) {
      this.hint(driveBeat(this.action)?"突刺命中":planted?"坠剑 · 贯地":this.action==="riser"?"挑起 · 接追斩":airBeat(this.action)?["","追斩一式","追斩二式","回旋 · 下劈"][this.airIndex]:this.action==="heavy"?charges[this.motion.power-1].title+" · 命中":this.action==="plungeLand"?"落击命中":("命中 · "+this.combo));
    }
    if (hit || !arc) this.shake = sword ? .055 : .14;
    if (hit) spell(8);
  }
  resolve() {
    const drive=driveBeat(this.action);
    if(drive){
      if(!this.air&&!this.swordBlocked()){
        spell(drive===drives.lunge?1:3);
        this.haptic("slash");
        this.impact(2.08,drive.damage,drive===drives.lunge?23:40,0x83ffff,true,true);
      }
      return;
    }
    if (airBeat(this.action)) {
      const rising=this.action==="riser";
      if(rising === this.air) return;
      if(rising) {
        this.v.y=launchSpeed;
        this.air=true;
        this.focus=0;
      } // The chase preserves gravity. Only the finisher drives down.
      this.haptic("slash");
      spell(rising?2:this.airIndex===3?4:this.airIndex);
      this.impact(rising?3.15:3.45,rising?34:54,rising?16:40,rising?0x70f8ff:0xffe6a6,true,true);
      return;
    }
    if (this.action === "frost") {
      this.impact(11, 86, 114, 0x78ddff);
      if (height(this.p.x, this.p.z) < 0.48 && this.p.y < 5) {
        this.ice.position.set(this.p.x, 0.04, this.p.z);
        this.ice.visible = true;
        this.iceTime = 13;
        if (this.iceCollider)
          this.phys.world.removeCollider(this.iceCollider, false);
        this.iceCollider = this.phys.disc(this.p.x, 0.04, this.p.z, 5.4, 0.09);
        this.toast("霜桥凝结 · 13 秒");
      }
    } else if (this.action === "heavy") {
      const level=this.motion.power||1,cut=charges[level-1];
      spell(level===3?8:4);
      this.haptic("slash");
      this.impact(cut.radius,cut.damage,cut.impulse,0xffe49a,level!==3,true);
    }
    else if (this.action.startsWith("slash")) {
      spell(this.action==="heavy"?4:this.combo-1);
      this.haptic("slash");
      this.impact(
        2.84 + this.combo * 0.19,
        14 + this.combo * 5,
        24 + this.combo * 4,
        0xffec9f,
        true,
        true,
      );
    }
  }
  private shove = new V();
  // A live spirit used to hit immediately at 1.78 m. That pre-empted a
  // valid lunge, which deliberately brakes with the blade in reach. Signal
  // a short attack and check contact again. No i-frames or bonus sword range.
  private spiritContact(f: Foe, ready: boolean) {
    if (!this.courtSkills && !f.windup) return ready;
    const duration = f.metal ? .25 : .20;
    if (ready) {
      const d = this.shove.copy(this.p).sub(f.root.position);
      d.y += .9;
      const length = d.length();
      if (length > .1 && this.phys.ray(f.root.position,d.normalize(),length)<length-.06)
        ready=false;
    }
    const age = ready ? (f.windup ?? 0) + step : 0;
    const hit = age >= duration-1e-6;
    if (age || f.windup) {
      f.windup = hit ? 0 : age;
      const force = sin(PI * f.windup / duration);
      f.root.scale.set(1+.14*force,1-.17*force,1+.14*force);
      f.root.rotation.y += force * .135;
    }
    return hit;
  }

  // Keep the actual enemy's HP, respawn and AI. Carry it only after a
  // confirmed aerial hit, sweeping its core against the same streamed world.
  private carrySpirit(f:Foe) {
    const q=f.root.position;
    f.carry=Math.max(0,(f.carry??0)-step);
    const dy=(f.vertical??0)-step*9.81;
    const delta=this.shove.copy(f.push).multiplyScalar(step);
    delta.y=dy*step;
    const hit=this.phys.tailSweep(q,delta,.43);
    q.addScaledVector(delta,hit?Math.max(0,hit.time_of_impact-.01):1);
    f.push.multiplyScalar(hit?0:.9);
    f.vertical=hit?Math.min(dy,0):dy;
    const hover=ground(q.x,q.z)+1+.21*sin(this.time*3+f.home.z);
    if(dy<=0 && (q.y<=hover || hit)){
      if(!hit)q.y=hover;
      f.carry=0;
      f.vertical=undefined;
    }
    f.root.rotation.y+=step*1.13;
  }

  enemies() {
    for (let f of this.foes) {
      if (f.practice) {
        // Keep the original hit test, particles and damage. Only disable AI.
        const y=f.root.position.y;
        f.carry=Math.max(0,(f.carry??0)-step);
        if(!f.carry){
          const distance=f.root.position.distanceTo(f.home);
          f.root.position.lerp(f.home,Math.min(.13,8*step/Math.max(distance,.01)));
        }
        if (f.vertical || y>f.home.y) {
          f.vertical=(f.vertical??0)-9.81*step;
          f.root.position.y=Math.max(f.home.y,y+f.vertical*step);
          if(f.root.position.y===f.home.y)f.vertical=0;
        }
        const speed=f.push.length();
        if(f.carry && speed>.02){
          const length=step*speed+.42;
          if(this.phys.ray(f.root.position,this.shove.copy(f.push).normalize(),length)<length) f.push.setScalar(0);
        }
        f.root.position.addScaledVector(f.push, step);
        f.push.multiplyScalar(f.carry?.9:.76);
        f.root.rotation.y += step;
        continue;
      }
      f.delay -= step;
      if (f.hp <= 0) {
        if(f.windup || f.carry || f.vertical!==undefined) {
          f.carry=f.windup=0;
          f.vertical=undefined;
          f.root.scale.setScalar(1);
          f.push.setScalar(0);
        }
        if (f.delay <= 0) {
          f.hp = f.metal ? 95 : 55;
          f.root.visible = true;
          f.root.position.copy(f.home);
        }
        continue;
      }
      let q = f.root.position,
        d = this.p.clone().sub(q),
        dist = d.length();
      f.root.visible = dist < 55;
      if (f.carry || f.vertical!==undefined) {
        this.spiritContact(f,false);
        this.carrySpirit(f);
        continue;
      }
      if (dist > 55) {
        if(f.windup)this.spiritContact(f,false);
        continue;
      }
      let chase = dist < 10 && q.distanceTo(f.home) < 16;
      if (this.spiritContact(f,
        chase &&
        dist < 1.78 &&
        f.delay < 0 &&
        this.inv <= 0 &&
        this.action !== "frost"
      )) {
        this.health -= f.metal ? 18 : 11;
        this.inv = 1.21;
        this.shake = 0.21;
        f.delay = 2.1;
        this.v.addScaledVector(d.normalize(), 5);
        const interrupted=this.chargeProgress>.16||swordAction.test(this.action)&&this.left>0;
        this.cancelSword();
        if(interrupted)this.hint("受击中断");
        this.play("hit", 0.31);
        this.strike = 0;
        spell(8);
        if (this.health <= 0) {
          this.warp(0, ground(0, 115), 115, 0);
          this.health = 100;
          this.toast("星光庇护 · 返回风语草原");
        }
      }
      if (!chase) d.copy(f.home).sub(q);
      d.y = 0;
      if (d.length() > (chase ? 1.24 : 0.2))
        q.addScaledVector(d.normalize(), step * (f.metal ? 1.4 : 2.08));
      q.addScaledVector(f.push, step);
      f.push.multiplyScalar(0.93);
      q.y = ground(q.x, q.z) + 1 + 0.21 * sin(this.time * 3 + f.home.z);
      f.root.rotation.y += step * 1.13;
    }
  }
  tick(dir: T.Vector3, run: boolean, up: boolean, yaw: number) {
    let p = this.p,
      v = this.v,
      h = step;
    this.prev.copy(p);
    this.time += h;
    if((this.hintTime-=h)<=0)this.feedback="";
    this.enemies();
    for (let k of ["E", "Q", "R"] as const)
      this.cd[k] = Math.max(0, this.cd[k] - h);
    this.inv -= h;
    this.chain -= h;
    this.mill -= h;
    this.focus -= h;
    this.left -= h;
    this.burst -= h;
    this.shake = Math.max(0, this.shake - h);
    const chargedBefore = this.chargeStage;
    if (this.hold >= 0) {
      this.hold = Math.min(2, this.hold + h);
      if (this.air===this.chargeGround) this.cancelSwordInput();
    }
    const contactWater = pool(p, this.time);
    if ((this.hold >= 0 || swordAction.test(this.action) && this.left > 0) &&
        (this.swordBlocked() || /^plunge/.test(this.action) && contactWater &&
          p.y <= contactWater.surfaceY + .12)) this.cancelSword();
    if (this.chargeStage>chargedBefore) {
      this.haptic("ready");
      spell(this.chargeStage);
    }
    if(this.action==="wheelCut" && this.strike<=0 && this.air && !this.swordBlocked()){
      // Once the blade has passed through contact, spend the last metre
      // descending instead of waiting for the rest of the spin to expire.
      const closing=this.v.y < -2 && this.phys.ray(p,down,1.2)<1.2;
      if(closing || this.canLinkAir && this.minimumPlungeClearance())this.dropCut();
    }
    if (this.left <= 0 && this.action === "plungePrep") {
      this.v.y = Math.min(this.v.y, -21);
      this.play("plunge", 2.25);
    } else if (this.left <= 0 && this.action === "plunge") this.play("idle", 0);

    if (this.iceTime > 0 && (this.iceTime -= h) <= 0 && this.iceCollider) {
      this.phys.world.removeCollider(this.iceCollider, false);
      this.iceCollider = undefined;
      this.ice.visible = false;
    }
    if (this.left <= 0 && this.action === "hit") this.play("recover", 0.38);
    if(this.left<=0 || !swordAction.test(this.action)){
      if (dir.lengthSq() > 0.03) this.look.copy(dir).normalize();
      else this.aim(yaw);
    }
    if(this.courtSkills){
      this.assist.observeInput(dir,yaw,this.left>0 && swordAction.test(this.action));
      if(this.swordBlocked()||this.glide||this.action==="hit"&&this.left>0||/^plunge/.test(this.action)&&this.left>0){
        this.assist.reset();
        this.followUntil=0;
      }else if(this.air){
        this.followUntil=0;
        this.assist.follow(this.phys,p,this.yaw,this.time);
      }else if(this.left<=0||!swordAction.test(this.action)){
        this.assist.scan(this.phys,p,this.yaw,this.foes,this.time,dir);
      }
    }
    const request = this.queue[0];
    if (request && (request.until < this.time || (this.swim && up && run && request.code === "jump") || this.handle(request.code,dir,request.level)) && this.queue[0] === request)
      this.queue.shift();
    const drive=this.left>0?driveBeat(this.action):undefined;
    if(this.courtSkills&&this.left>0&&swordAction.test(this.action)&&!this.air){
      this.yaw+=this.assist.turn(h);
      this.aim(-this.yaw);
    }
    if (this.strike > 0 && (this.strike -= h) <= 0) this.resolve();
    const aerial = this.left>0 ? airBeat(this.action) : undefined;
    let frost = this.left > 0 && this.action === "frost";
    const waterRegion = pool(p, this.time);
    // A surface launch starts with the feet in the column. Keep the
    // existing upward impulse until it clears the same entry threshold
    // as a jump. A powered dive, including unlimited wing, yields to the
    // swim solver here, before the one traversal step and capsule move.
    const risingOut = v.y > 4 && (this.action === "jump" || this.fly);
    const water = !!waterRegion && p.y < waterRegion.surfaceY+(this.swim ? -0.28 : -0.39) && !risingOut;
    if (water && this.fly) {
      this.endFlight();
      this.glide = false;
    }
    if (water && !this.swim) {
      const at=new V(p.x,waterRegion!.surfaceY,p.z);
      const force=clamp(-v.y/10,.28,1);
      this.fx.emit(at,0x9decff,Math.round(32*force),2.4*force);
      splash(force);
    }
    this.swim = water;
    const climbing = this.climb;
    const surface = this.motion;
    const normal = this.phys.wall ? this.phys.wallNormal : surface.wallNormal;
    const into = -dir.dot(normal);
    // Spend the last three percent only to complete a measured step onto
    // the rim. A low-energy final plant is still resolved by the capsule.
    const reserve = !climbing ? .09 : surface.ledge - p.y <= .3 ? 0 : .03;
    // Exhaustion ends this attempt. Regenerating a little energy in free
    // fall must not repeatedly catch the player on the same held input.
    if (climbing && this.energy <= reserve && surface.ledge - p.y > .12 &&
        this.left <= 0 && !this.swim && !this.fly && !this.glide) {
      this.spentGrip = true;
      this.toast("攀爬体力耗尽 · 落地后松开方向再试");
    }
    if (this.spentGrip && (this.swim || this.fly || this.glide || this.phys.support ||
        (this.phys.grounded && dir.dot(surface.wallNormal) > -.2)))
      this.spentGrip = false;
    // The lower hemisphere rolls over a lip before the capsule's feet clear
    // it. Keep the last handhold only across that measured, short arc.
    const rolling = climbing && !this.phys.wall && surface.ledge - p.y < .46 &&
      p.y < surface.ledge && v.y > 0 &&
      p.dot(normal) - surface.wallPoint.dot(normal) < .33 &&
      Math.abs((this.phys.wallTop(p,normal) ?? Infinity) - surface.ledge) < .08;
    const seeking = (this.phys.wall || rolling) && !this.phys.support && !this.spentGrip &&
      into > (climbing ? .26 : .42) &&
      !this.fly && !this.swim && !this.glide && !this.lift &&
      !drive && !aerial && this.burst <= 0 && this.hold < 0 &&
      !(this.left > 0 && !/^(start|turn|brake|land)$/.test(this.action)) &&
      this.energy > reserve && (climbing || v.y < 2);
    surface.stowing = seeking;
    this.climb = seeking && !surface.draw;
    if (this.climb) {
      if (this.left > 0) this.left = 0;
      if (this.phys.wall) {
        // Rapier's contact normal can flicker a few degrees on a flat
        // face during a traverse. Filter only the pose, not the collision
        // or the direction of movement. Real corners switch immediately.
        if (climbing && surface.wallNormal.dot(normal) > .98)
          surface.wallNormal.lerp(normal, .2).normalize();
        else surface.wallNormal.copy(normal);
        surface.wallPoint.copy(this.phys.wallPoint);
        surface.ledge = this.phys.wallTop(p) ?? Infinity;
        if (!climbing) surface.vault = surface.ledge - p.y < 1 && !this.air;
      }
    } else if (climbing && !this.fly && !this.swim && !this.glide &&
               this.left <= 0 && surface.ledge - p.y > .12) {
      v.y = Math.min(0, v.y);
      if (dir.lengthSq() < .01 || this.spentGrip) {
        // Unweight the hands before the drop. The same capsule clips the
        // short push-off in a narrow space, with no vertical boost.
        v.x = surface.wallNormal.x * .88;
        v.z = surface.wallNormal.z * .88;
      }
    }
    const lift =
      (!water && p.y > .1 && hypot(p.x - 28, p.z - 6) < 5.9 && p.y < 63) ||
      (this.mill > 0 && hypot(p.x + 18, p.z - 85) < 4.5 && p.y < 56);
    if (lift && !this.lift) this.toast("上升气流 · 展翼滑翔");
    this.lift = lift;
    // Keep the environmental updraft cue, but never re-deploy wings or replace
    // this intentional downward motion (and its landing recovery) with ascent.
    const travelLift = lift && !(this.wingPlunge && this.left > 0);
    const sprint = run && this.energy > 0.02 && dir.lengthSq() > 0.03;
    this.energy = clamp(
      this.energy +
        h *
          (lift
            ? 0.5
            : this.climb
              ? -0.098
              : this.glide
                ? -0.05
                : sprint && !this.fly
                  ? -0.073
                  : 0.14),
    );
    if (this.energy <= 0) this.glide = false;
    if (this.fly) {
      this.wing = clamp(this.wing - h * 0.054);
      if (this.wing === 0 || p.y > 145) this.endFlight();
    }
    if (travelLift && !this.fly) this.liftGlide = true;
    if (!this.glide && !travelLift) this.liftGlide = false;
    // Scripted lift route and ability impulses retain the established behavior.
    const special = frost || this.burst > 0 || (this.left > 0 && /^(hit|plunge(?:Prep)?|jump)$/.test(this.action));
    // A submerged actor takes exactly one Traversal swim step, even if an
    // action is still animating. A deliberate surface jump is excluded above.
    const mode: Mode = this.swim ? "swim" : special ? "ground" : this.fly ? "fly" : travelLift || this.liftGlide || this.climb ? "ground" : this.glide && this.air ? "glide" : "ground";
    let command: ReturnType<Traversal["step"]> | undefined;
    if (mode !== "ground") {
      if (this.traversal.mode === "ground") this.traversal.observe(v, this.phys.grounded);
      const controls = traversalInput(dir, yaw, v, up, run, mode);
      command = this.traversal.step(h, controls, {position:p, wind:{x:windX(this.time,p.z),y:lift?13:0,z:0},water:waterRegion,groundDistance:Infinity}, mode);
      v.copy(command.velocity);
      this.glide = mode === "glide";
      this.swim = mode === "swim";
      this.climb = false;
    } else {
      if (this.traversal.mode !== "ground") this.traversal.reset();
      this.traversalAnim = undefined;
    }
    let stride = dir.length(),
      speed = this.fly
        ? 17
        : this.swim
          ? 3.54
          : this.glide
            ? 9.7
            : this.climb
              ? 2
              : sprint
                ? 8.62
                : stride < 0.62
                  ? 2.8
                  : 4.62;
    if (frost || this.chargeProgress >= .28) speed *= 0.22;
    if(this.left>0 && swordAction.test(this.action)) speed *= /^plunge/.test(this.action) ? .07 : .25;
    const old=Math.hypot(v.x,v.z);
    const foot=!this.air&&!this.fly&&!this.swim&&!this.climb&&!this.glide&&!frost&&this.burst<=0;
    const reverse=foot&&old>.28&&stride>.08&&dir.dot(v)<-.62*old*stride;
    // Interpolate the walk/run seam without changing the maximum pace.
    if(foot&&!sprint&&stride>.56&&stride<.84){
      speed*=T.MathUtils.lerp(2.8,4.62,T.MathUtils.smoothstep(stride,.56,.84))/(stride<.62?2.8:4.62);
    }
    if (!command) {
    if (this.burst <= 0) {
      let u =
        1 -
        Math.exp(
          -h *
            (this.fly ? 3 : this.glide ? 4.6 : this.air ? 6 : !foot ? (stride?11:14) : !stride ? 32 : reverse ? 37 : old<1.2 ? 16 : 12),
        );
      v.x += (dir.x * speed - v.x) * u;
      v.z += (dir.z * speed - v.z) * u;
      if (this.spentGrip && this.air) {
        // Keep the outward release and sideways control. Only remove
        // fresh acceleration back into the face that just lost its hold.
        const inward = Math.min(0, dir.dot(surface.wallNormal));
        v.addScaledVector(surface.wallNormal, -inward * speed * u);
      }
      if (foot && this.phys.wall && into > 0 && into <= .42 && stride > .55 &&
          !(this.left > 0 && swordAction.test(this.action))) {
        // On a curved wall above sloping ground the two contact normals
        // can pin a perfectly tangential sweep at the contact offset.
        // Steer the next grounded step slightly outward, still through
        // the capsule solver, without increasing horizontal speed.
        const speedXZ = Math.hypot(v.x, v.z);
        const stalled = this.phys.relative.lengthSq() < (.72 * old * h) ** 2;
        const outward = (stalled ? .19 : .025) * speedXZ;
        v.addScaledVector(normal, Math.max(0, outward - v.dot(normal)));
        const limit = speedXZ / (Math.hypot(v.x, v.z) || 1);
        v.x *= limit;
        v.z *= limit;
      }
      if(foot&&!stride&&Math.hypot(v.x,v.z)<.04)v.x=v.z=0;
    }
    if (this.fly || this.glide)
      v.x += windX(this.time, p.z) * h;
    if(drive&&!this.air){
      const pulse=this.assist.speed(this.phys,p,this.look,drive,this.left,h);
      v.x=this.look.x*pulse;
      v.z=this.look.z*pulse;
    }
    if (aerial) {
      // A finite velocity pulse in the locked strike direction. Gravity and
      // the existing capsule solve both the ascent and the approaching cut.
      const u=clamp((aerial.duration-this.left-aerial.delay)/aerial.pulse);
      const approach=this.action==="riser"?this.assist.riseScale:1;
      const impulse=aerial.peak*approach*sin(PI*u);
      const speed=this.action==="riser"?impulse:this.assist.pursuitSpeed(p,this.look,impulse);
      v.x=this.look.x*speed;
      v.z=this.look.z*speed;
    }
    if (frost) {
      v.y = this.left > 1.26 ? 3 : 0;
      this.fx.emit(p, 0x7dfcff, 2, 4);
    } else if (this.fly) {
      v.y += ((up ? 11 : run ? -17 : 0) - v.y) * h * 4;
    } else if (travelLift) {
      this.glide = true;
      v.y = 13;
    } else if (this.climb) {
      const gap = surface.ledge - p.y;
      const side = dir.x * normal.z - dir.z * normal.x;
      // A shallow diagonal lets the climber move across a face. Input
      // parallel to it breaks contact. Rapier still resolves every step.
      const across = Math.abs(side) > .13 ? side * .84 : 0;
      const press = surface.vault ? 3.88 : gap < .42 ? 2.03 : 1.23;
      v.x = normal.z * across - normal.x * press;
      v.z = -normal.x * across - normal.z * press;
      const pulse = 1 - .21 * cos(4*PI*(climbing ? surface.climbPhase : 0));
      const pace = (.75 + .68 * into + (sprint ? .68 : 0)) * pulse;
      const push = T.MathUtils.smoothstep(1.09-gap,0,.71);
      v.y = surface.vault ? (gap < .23 ? 1.48 : 3.04) :
        T.MathUtils.lerp(pace, gap < .23 ? 1.08 : 2.26, push);
    }
    else v.y = Math.max(this.glide ? -1.87 : -32, v.y - h * 9.81);
    }
    // A fast lateral sweep can skim the contact offset even on a flat
    // surface. Apply a small downward request only on an already supported
    // step. Rapier still clips the full vector and decides actual support.
    if(drive&&this.phys.grounded&&!this.air&&v.y<=0)
      v.y=Math.min(v.y,-.7-.085*Math.hypot(v.x,v.z));
    if (!this.fly) this.wing = clamp(this.wing + h * 0.048);
    if (this.burst > 0) this.fx.emit(p, 0x97ffef, 3, 2.5);
    if (exteriors.length) {
      const dx = command ? command.displacement.x : v.x * h;
      const dz = command ? command.displacement.z : v.z * h;
      const [u,w]=allowedStep(p.x,p.z,dx,dz,exteriors);
      if(command) { command.displacement.x=u; command.displacement.z=w; }
      else { if(u!==dx)v.x=u/h; if(w!==dz)v.z=w/h; }
    } else for (let axis of ["x", "z"] as const)
      if (Math.abs(p[axis] + (command ? command.displacement[axis] : v[axis] * h)) > LEGACY_EDGE) {
        v[axis] = -Math.sign(p[axis]) * 2;
        if (command) command.displacement[axis] = v[axis] * h;
      }
    const dive=this.motion.spiral;
    let contact=false;
    if(dive.planted && dive.release===0) v.x=v.z=0;
    if(dive.active && !dive.planted && dive.brace>.94 && v.y<0 && this.plantSite(this.plungeGap())){
      // Sweep the final sword reach, including the last fast partial step.
      // Rapier must accept the displacement before the impact can resolve.
      const travel=p.y-dive.point.y-.99;
      if(travel>=-.02 && travel<=-v.y*h){
        v.y=-Math.max(0,travel)/h;
        v.x=v.z=0;
        contact=true;
      }
    }
    let fall = v.y,
      was = this.air;
    const previousStroke=this.traversalAnim?.strokePhase??0;
    const moved = this.phys.move(p, v, this.time, command?.displacement,this.climb);
    if (command) {
      this.traversalAnim = this.traversal.commit(moved, this.phys.grounded);
      v.copy(this.traversal.getVelocity());
      if (this.phys.grounded && v.y < 0) v.y = 0;
      if (this.traversal.mode === "ground") this.glide = false;
    } else this.traversal.observe(v, this.phys.grounded);
    this.air = !this.phys.grounded && !water;
    if(drive&&this.air){
      // A step can briefly lift the capsule within Rapier's 31 cm snap
      // distance. Keep the attack only over an actual walkable support.
      // Never change the capsule's position or its grounded flag.
      if(v.y<=0&&this.assist.supported(this.phys,p))this.air=false;
      else this.cancelSword();
    }
    if(contact && this.air && !this.swordBlocked() && Math.abs(p.y-dive.point.y-.99)<.022) {
      dive.catchBlade();
      v.y=-3.08;
      this.haptic("land");
      this.impact(5,45,48,0xffeda6,false,true);
      spell(4);
    }else if(dive.planted && this.air && dive.age>.32){
      this.cancelSword();
    }
    if (!this.air && !this.fly) {
      this.focus = 0.09;
      this.glide = false;
      this.liftGlide = false;
      const landingWet = pool(p, this.time);
      if(was && this.courtSkills){
        this.assist.reset();
        this.airIndex=0;
        this.queue=this.queue.filter(r=>r.code!=="Q");
      }
      if (was && aerial) this.cancelSword();
      if (was && fall <= 0 && /^plunge(?:Prep)?$/.test(this.action) && this.left > 0) {
        if (!water && (!landingWet || p.y >= landingWet.surfaceY + .12) &&
            !this.swordBlocked() && this.action === "plunge" && fall < -3) {
          this.play("plungeLand", .62);
          if(dive.planted)this.fx.emit(p,0xbbeaff,12,2.1,true);
          else {
            this.haptic("land");
            this.impact(5, 45, 48, 0xffeda6, false, true);
            spell(4);
          }
        } else this.cancelSword();
      } else if (was && fall < -3 && !water) {
        this.play(fall < -10 ? "hard" : "land", fall < -10 ? 0.54 : 0.34);
        if (fall < -10) this.shake = 0.14;
      }
    }
    if ((p.y < -13 && !depthRegion(p)) || !Number.isFinite(p.y))
      this.warp(0, ground(0, 115), 115, 0);
    const sp = hypot(v.x, v.z);
    if (this.left <= 0 && !this.air && !this.swim) {
      if(reverse&&old>1.1)this.play("turn",.19);
      else if(old<.13&&sp>.13)this.play("start",.135);
      else if(old>1&&stride===0)this.play("brake",.225);
    }
    if (
      sp > 0.15 &&
      stride > 0.07 &&
      (!swordAction.test(this.action) || this.left <= 0)
    ) {
      let a = (this.climb ? Math.atan2(normal.x,normal.z) : Math.atan2(-v.x, -v.z)) - this.yaw;
      this.yaw += Math.atan2(sin(a), cos(a)) * (foot&&this.action==="turn"&&this.left>0?.34:.21);
    }
    this.anim =
      this.left > 0
        ? this.action
        : this.chargeProgress >= .28
          ? "charge"
          : this.fly
            ? "flight"
            : this.climb
              ? "climb"
              : this.swim
                ? "swim"
                : this.glide
                  ? "glide"
                  : this.air
                    ? v.y < -1.3
                      ? "fall"
                      : "air"
                    : sp < 0.21
                      ? "idle"
                      : sp < 2.63
                        ? "walk"
                        : sp < 6
                          ? "run"
                          : "sprint";
    if (
      this.mill > 0 &&
      this.p.distanceTo(new V(-18, ground(-18, 85), 85)) < 40
    ) {
      let phase = this.time * 3;
      this.fx.emit(
        new V(
          -18 + cos(phase) * 2.6,
          ground(-18, 85) + 1 + ((this.time * 6) % 8),
          85 + sin(phase) * 2.6,
        ),
        0x8dffe4,
        1,
        4,
      );
    }
    if (this.anim === "frost") {
      let a = this.time * 7;
      this.fx.emit(
        new V(p.x + 3 * cos(a), p.y + 0.7, p.z + 3 * sin(a)),
        0xffea99,
        1,
        1.3,
      );
    }
    this.health = clamp(this.health + (this.inv < -5 ? h * 2 : 0), 0, 100);
    // Post-Rapier sample is shared by pose, splashes and the only wake mesh.
    const wet = waters.sample(p, this.time, 0);
    this.motion.depth = wet ? Math.max(0, wet.surfaceY - p.y) : 0;
    const phase = this.traversalAnim?.strokePhase ?? 0;
    const catchHand = this.swim && !!this.traversalAnim &&
      Math.floor(phase * 2) !== Math.floor(previousStroke * 2);
    this.wake.tick(p, v, this.time, this.swim, wet, catchHand);
    if (wet && catchHand && this.motion.depth < 1.02 && sp > .78) {
      const side = phase < .5 ? 1 : -1;
      const at = new V(
        p.x + side * .32 * cos(this.yaw) - .78 * sin(this.yaw),
        wet.surfaceY,
        p.z - side * .32 * sin(this.yaw) - .78 * cos(this.yaw),
      );
      this.fx.emit(at, 0xb5f5ff, 5, 1.15);
      splash(.22);
    }
    this.motion.chargeTime=this.chargeGround?Math.max(0,this.hold):0;
    const contactSound = this.motion.observeWall(h, p, this.anim, this.phys.relative);
    if (contactSound) wallContact(contactSound);
    this.motion.observe(h,this.phys.relative,this.yaw,this.anim,this.phys.grounded && !this.swim && !this.fly,v.y,fall);
    if(this.motion.spiral.active){
      if(dive.planted) dive.settle(contact?0:h,this.air,this.motion.age);
      else if(this.anim==="plunge" && this.air){
        const gap=this.plungeGap();
        dive.sample(this.motion.age,h,gap,-v.y,this.plantSite(gap));
      } else dive.reset();
    }
    walker.value.copy(p);
  }
}
