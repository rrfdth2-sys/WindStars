import { TraversalConfig, defaultConfig } from './config';
import { Vec3, vec, add, sub, scale, len, approach, finite, safeVec } from './math';
import { GlideState, glideFromVelocity, glideAirVelocity, stepGlide } from './glide';
import { stepFlight } from './flight';
import { Water, submersion, stepSwim } from './swim';

export type Mode = 'ground' | 'fly' | 'glide' | 'swim';

export interface TraversalInput {
  moveX: number; moveY: number; // -1..1，右 / 前
  ascend: number;               // -1..1
  pitch: number;                // 滑翔：+1 抬头
  turn: number;                 // 滑翔：+1 右转
  yaw: number;                  // 飞行 / 游泳朝向（通常取相机 yaw）
  boost: boolean;
  wantsGlide: boolean;
  wantsFly: boolean;
  /** Explicit host-authorized launch (e.g. the existing R ability). */
  launch?: boolean;
}

export interface Environment {
  position: Vec3;         // 角色脚底
  wind: Vec3;
  water: Water | null;
  groundDistance: number; // 无命中时为 Infinity
}

export interface AnimationParams {
  mode: Mode;
  modeTime: number;
  horizontalSpeed: number;
  verticalSpeed: number;
  airspeed: number;
  yaw: number;
  pitch: number;
  bank: number;
  stall: number;          // 0..1
  submersion: number;     // 0..1
  strokePhase: number;    // 0..1 游泳划水相位
  effort: number;         // 0..1 输入强度
  windSpeed: number;
  landingImpact: number;  // 仅触地帧非零，m/s
}

export interface Command {
  takeover: boolean;      // false 时由现有控制器处理
  mode: Mode;
  displacement: Vec3;     // 本帧期望位移
  velocity: Vec3;
}

export class Traversal {
  mode: Mode = 'ground';
  private velocity = vec();
  private air = vec();
  private wind = vec();
  private glide: GlideState = glideFromVelocity(vec(), 0);
  private grounded = true;
  private modeTime = 0;
  private stroke = 0;
  // Transient only: no persistence or water-volume changes. The first
  // near-surface swim frame retains ordinary float recovery after entry.
  private holdY: number | undefined;
  private passiveEntry = false;
  private dt = 0;
  private desired = vec();
  private last?: { input: TraversalInput; env: Environment };
  readonly config: TraversalConfig;

  constructor(config: TraversalConfig = defaultConfig) {
    this.config = structuredClone(config);
    const c = this.config;
    for (const group of [c.glide, c.flight, c.swim]) for (const value of Object.values(group)) {
      if (!Number.isFinite(value) || value < 0 || value > 10000) throw new RangeError('invalid traversal config');
    }
    if (!(c.gravity > 0 && c.gravity <= 100 && c.characterHeight > 0.1 && c.characterHeight <= 10 && c.maxSubstep >= 0.001 && c.maxSubstep <= 0.1 && c.glide.bestSpeed > 0 && c.glide.stallSpeed > 0 && c.glide.maxSpeed >= c.glide.bestSpeed && c.glide.glideRatio > 1 && c.glide.maxBank < Math.PI/2 && c.glide.maxLoad > 0 && c.swim.floatSubmersion > 0 && c.swim.floatSubmersion < 1 && c.swim.exitAt < c.swim.enterAt && c.swim.enterAt <= 1 && c.flight.windInfluence <= 1)) throw new RangeError('invalid traversal config');
  }

  /** 现有控制器接管期间每帧调用，保证切换时速度连续 */
  observe(velocity: Vec3, grounded: boolean) {
    if (this.mode !== 'ground') return;
    this.velocity = safeVec(velocity);
    this.grounded = grounded;
  }

  getVelocity(): Vec3 { return { ...this.velocity }; }

  /** 传送、过门、读档时调用 */
  reset() {
    this.mode = 'ground'; this.velocity = vec(); this.air = vec();
    this.grounded = true; this.modeTime = 0;
    this.wind = vec(); this.glide = glideFromVelocity(vec(), 0); this.stroke = 0; this.holdY = undefined; this.passiveEntry = false; this.dt = 0; this.desired = vec(); this.last = undefined;
  }

  step(dt: number, raw: TraversalInput, rawEnv: Environment, hostMode?: Mode): Command {
    if (!rawEnv.position || ![rawEnv.position.x,rawEnv.position.y,rawEnv.position.z].every(Number.isFinite)) throw new RangeError('invalid position');
    const env: Environment = { ...rawEnv, position: {...rawEnv.position}, wind: safeVec(rawEnv.wind, 50), water: rawEnv.water && Number.isFinite(rawEnv.water.surfaceY) ? {...rawEnv.water,current:safeVec(rawEnv.water.current,20)} : null, groundDistance: rawEnv.groundDistance === Infinity ? Infinity : finite(rawEnv.groundDistance,0,10000) };
    const input: TraversalInput = {
      ...raw,
      moveX: finite(raw.moveX), moveY: finite(raw.moveY), ascend: finite(raw.ascend),
      pitch: finite(raw.pitch), turn: finite(raw.turn),
      yaw: Number.isFinite(raw.yaw) ? raw.yaw : 0,
    };
    dt = finite(dt, 0, 0.1);
    this.dt = dt;
    this.last = { input, env };
    if (hostMode === undefined) this.selectMode(input, env);
    else if (hostMode !== this.mode) { this.wind = {...env.wind}; this.enter(hostMode); }
    this.modeTime += dt;
    if (this.mode === 'ground') {
      this.desired = vec();
      return { takeover: false, mode: this.mode, displacement: vec(), velocity: this.getVelocity() };
    }

    const cfg = this.config;
    const count = Math.max(1, Math.ceil(dt / cfg.maxSubstep));
    const h = dt / count;
    let moved = vec();
    for (let n = 0; n < count; n++) {
      if (this.mode === 'glide') {
        this.wind = add(this.wind, scale(sub(env.wind, this.wind), approach(h, cfg.glide.windTau)));
        stepGlide(this.glide, input.pitch, input.turn, h, cfg);
        this.velocity = add(glideAirVelocity(this.glide), this.wind);
      } else if (this.mode === 'fly') {
        this.wind = add(this.wind, scale(sub(env.wind, this.wind), approach(h, cfg.glide.windTau)));
        this.air = stepFlight(this.air, input, h, cfg);
        this.velocity = add(this.air, scale(this.wind, cfg.flight.windInfluence));
      } else {
        const y = env.position.y + moved.y;
        const s = submersion(y, env.water, cfg.characterHeight);
        const effort = Math.min(1, Math.hypot(input.moveX,input.moveY,input.ascend));
        const cycle = h * (.32 + .71 * effort);
        const floatY = (env.water?.surfaceY ?? y) - cfg.swim.floatSubmersion * cfg.characterHeight;
        if (n === 0 && this.modeTime <= dt) this.passiveEntry = y >= floatY - .16;
        if (input.ascend !== 0) {
          this.holdY = undefined;
          this.passiveEntry = false;
        }
        const neutral = input.ascend === 0 && !!env.water &&
          !this.passiveEntry && (this.holdY !== undefined || y < floatY - .10);
        const priorVy = this.velocity.y;
        this.velocity = stepSwim(this.velocity, s, env.water?.current ?? vec(), input, h, cfg, this.stroke + cycle/2);
        if (neutral) {
          // Reuse the same collision-resolved motion command. The bounded
          // damped correction returns to release depth without teleporting
          // or affecting horizontal current and stroke acceleration.
          this.holdY = Math.min(this.holdY ?? y, floatY);
          const vz = finite((this.holdY - y) * 5, -.85, .85);
          this.velocity.y = priorVy + (vz - priorVy) * approach(h, .095);
        }
        this.stroke = (this.stroke + cycle) % 1;
      }
      moved = add(moved, scale(this.velocity, h));
    }
    this.desired = moved;
    return { takeover: true, mode: this.mode, displacement: { ...moved }, velocity: this.getVelocity() };
  }

  /** 传入角色控制器碰撞修正后的实际位移 */
  commit(actual: Vec3, grounded: boolean): AnimationParams {
    let landingImpact = 0;
    if (!this.last) return {mode:'ground',modeTime:0,horizontalSpeed:0,verticalSpeed:0,airspeed:0,yaw:0,pitch:0,bank:0,stall:0,submersion:0,strokePhase:0,effort:0,windSpeed:0,landingImpact:0};
    actual = safeVec(actual, 100);
    const { input, env } = this.last;
    if (this.mode !== 'ground' && this.dt > 0) {
      if (grounded && !this.grounded) landingImpact = Math.max(0, -this.velocity.y);
      let blocked = false;
      for (const axis of ['x','y','z'] as const) {
        if (Math.abs(actual[axis] - this.desired[axis]) > 0.001 + Math.abs(this.desired[axis])*0.08) {
          this.velocity[axis] = finite(actual[axis] / this.dt,-100,100); blocked = true;
        }
      }
      if (grounded && this.velocity.y < 0) { this.velocity.y = 0; blocked = true; }
      if (this.holdY !== undefined && this.mode === 'swim' &&
          Math.abs(actual.y - this.desired.y) > .001 + Math.abs(this.desired.y) * .08)
        this.holdY = env.position.y + actual.y; // No correction through the bed/ceiling.
      if (blocked) this.rebase(this.mode);
    }
    this.grounded = grounded;
    if (this.mode === 'glide' && grounded) this.enter('ground');

    const s = submersion(env.position.y + actual.y, env.water, this.config.characterHeight);
    const effort = Math.min(1, Math.hypot(input.moveX, input.moveY, input.ascend));


    const v = this.velocity;
    const gliding = this.mode === 'glide';
    return {
      mode: this.mode,
      modeTime: this.modeTime,
      horizontalSpeed: Math.hypot(v.x, v.z),
      verticalSpeed: v.y,
      airspeed: gliding ? this.glide.speed : len(this.air),
      yaw: gliding ? this.glide.yaw : input.yaw,
      pitch: gliding ? this.glide.gamma : Math.atan2(v.y, Math.max(Math.hypot(v.x, v.z), 1)),
      bank: gliding ? this.glide.bank : this.mode === 'fly' ? input.moveX * 0.35 : 0,
      stall: gliding ? this.glide.stall : 0,
      submersion: s,
      strokePhase: this.stroke,
      effort,
      windSpeed: len(env.wind),
      landingImpact,
    };
  }

  private selectMode(i: TraversalInput, e: Environment) {
    const c = this.config;
    const s = submersion(e.position.y, e.water, c.characterHeight);
    const takingOff = i.wantsFly && i.ascend > 0;
    let next: Mode = this.mode;

    if (this.mode === 'swim') {
      if (takingOff && s <= c.swim.floatSubmersion + 0.1) next = 'fly';
      else if (s <= c.swim.exitAt && (this.grounded || s === 0)) next = 'ground';
    } else if (s >= c.swim.enterAt && !(this.mode === 'fly' && takingOff)) next = 'swim';
    else if (i.wantsFly && (this.mode === 'fly' || !this.grounded || takingOff || i.launch)) next = 'fly';
    else {
      const canGlide = i.wantsGlide && !this.grounded && e.groundDistance > c.glide.minDeployHeight;
      if (this.mode === 'fly') next = canGlide ? 'glide' : 'ground';
      else if (this.mode === 'glide') next = i.wantsGlide ? 'glide' : 'ground';
      else if (canGlide && this.velocity.y <= 0) next = 'glide';
    }
    if (next !== this.mode) {
      this.wind = { ...e.wind };
      this.enter(next);
    }
  }

  private enter(next: Mode) {
    this.holdY = undefined; this.passiveEntry = false;
    this.mode = next;
    this.modeTime = 0;
    this.rebase(next);
  }

  private rebase(mode: Mode) {
    if (mode === 'glide') {
      const prev = this.glide;
      const air = sub(this.velocity, this.wind);
      const yaw = this.modeTime > 0 ? prev.yaw : this.last?.input.yaw ?? 0;
      this.glide = glideFromVelocity(air, yaw);
      if (this.modeTime > 0) this.glide.bank = prev.bank;
    } else if (mode === 'fly') {
      this.air = sub(this.velocity, scale(this.wind, this.config.flight.windInfluence));
    }
  }
}
