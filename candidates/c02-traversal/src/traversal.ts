import { TraversalConfig, defaultConfig } from './config';
import { Vec3, vec, add, sub, scale, len, approach, finite } from './math';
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
  private dt = 0;
  private desired = vec();
  private last!: { input: TraversalInput; env: Environment };

  constructor(readonly config: TraversalConfig = defaultConfig) {}

  /** 现有控制器接管期间每帧调用，保证切换时速度连续 */
  observe(velocity: Vec3, grounded: boolean) {
    if (this.mode !== 'ground') return;
    this.velocity = { ...velocity };
    this.grounded = grounded;
  }

  getVelocity(): Vec3 { return { ...this.velocity }; }

  /** 传送、过门、读档时调用 */
  reset() {
    this.mode = 'ground'; this.velocity = vec(); this.air = vec();
    this.grounded = true; this.modeTime = 0;
  }

  step(dt: number, raw: TraversalInput, env: Environment): Command {
    const input: TraversalInput = {
      ...raw,
      moveX: finite(raw.moveX), moveY: finite(raw.moveY), ascend: finite(raw.ascend),
      pitch: finite(raw.pitch), turn: finite(raw.turn),
      yaw: Number.isFinite(raw.yaw) ? raw.yaw : 0,
    };
    dt = finite(dt, 0, 0.1);
    this.dt = dt;
    this.last = { input, env };
    this.selectMode(input, env);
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
        this.velocity = stepSwim(this.velocity, s, env.water?.current ?? vec(), input, h, cfg);
      }
      moved = add(moved, scale(this.velocity, h));
    }
    this.desired = moved;
    return { takeover: true, mode: this.mode, displacement: { ...moved }, velocity: this.getVelocity() };
  }

  /** 传入角色控制器碰撞修正后的实际位移 */
  commit(actual: Vec3, grounded: boolean): AnimationParams {
    let landingImpact = 0;
    const { input, env } = this.last;
    if (this.mode !== 'ground' && this.dt > 0) {
      if (grounded && !this.grounded) landingImpact = Math.max(0, -this.velocity.y);
      const error = len(sub(actual, this.desired));
      if (error > 0.25 * len(this.desired) + 0.001) {
        this.velocity = scale(actual, 1 / this.dt);
        this.rebase(this.mode);
      }
    }
    this.grounded = grounded;
    if (this.mode === 'glide' && grounded) this.enter('ground');

    const s = submersion(env.position.y + actual.y, env.water, this.config.characterHeight);
    const effort = Math.min(1, Math.hypot(input.moveX, input.moveY, input.ascend));
    if (this.mode === 'swim') this.stroke = (this.stroke + this.dt * (0.35 + 0.9 * effort)) % 1;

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
    else if (i.wantsFly) next = 'fly';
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
    this.mode = next;
    this.modeTime = 0;
    this.rebase(next);
  }

  private rebase(mode: Mode) {
    if (mode === 'glide') {
      const prev = this.glide;
      const air = sub(this.velocity, this.wind);
      const yaw = this.modeTime > 0 ? prev.yaw : this.last.input.yaw;
      this.glide = glideFromVelocity(air, yaw);
      if (this.modeTime > 0) this.glide.bank = prev.bank;
    } else if (mode === 'fly') {
      this.air = sub(this.velocity, scale(this.wind, this.config.flight.windInfluence));
    }
  }
}
