import { TraversalConfig } from './config';
import { Vec3, vec, clamp, approach, len, forwardOf } from './math';

/** 空气相对坐标下的点质量滑翔：空速、航迹角、航向、坡度 */
export interface GlideState { speed: number; gamma: number; yaw: number; bank: number; stall: number }

export function glideFromVelocity(air: Vec3, fallbackYaw: number): GlideState {
  const h = Math.hypot(air.x, air.z);
  return {
    speed: Math.max(len(air), 0.5),
    gamma: clamp(Math.atan2(air.y, h), -1.45, 1.05),
    yaw: h > 0.5 ? Math.atan2(-air.x, -air.z) : fallbackYaw,
    bank: 0,
    stall: 0,
  };
}

export function glideAirVelocity(s: GlideState): Vec3 {
  const f = forwardOf(s.yaw), h = Math.cos(s.gamma) * s.speed;
  return vec(f.x * h, Math.sin(s.gamma) * s.speed, f.z * h);
}

export function stepGlide(s: GlideState, pitch: number, turn: number, dt: number, cfg: TraversalConfig) {
  const c = cfg.glide, g = cfg.gravity;
  s.bank += (turn * c.maxBank - s.bank) * approach(dt, c.bankTau);

  // 阻力极曲线：最佳空速处寄生阻力 = 诱导阻力
  const k0 = g / (2 * c.glideRatio * c.bestSpeed ** 2);
  const ki = (g * c.bestSpeed ** 2) / (2 * c.glideRatio);

  const trim = -Math.asin(1 / c.glideRatio);
  const stability = c.speedStability * clamp((c.bestSpeed - s.speed) / c.bestSpeed, -1, 1);
  const target = trim - stability + pitch * (pitch > 0 ? c.maxClimb : c.maxDive);

  // 升力上限决定能多快拉起；低于失速速度时机头自然下沉
  const v = Math.max(s.speed, 1);
  const nMax = Math.min(c.maxLoad, (s.speed / c.stallSpeed) ** 2);
  const lo = (g * (-0.5 - Math.cos(s.gamma))) / v;
  const hi = Math.max(lo, (g * (nMax * Math.cos(s.bank) - Math.cos(s.gamma))) / v);
  const rate = clamp((target - s.gamma) / c.pitchTau, lo, hi);

  const n = clamp((Math.cos(s.gamma) + (s.speed * rate) / g) / Math.cos(s.bank), -0.5, nMax);
  const drag = k0 * s.speed ** 2 + (ki * n * n) / Math.max(s.speed, c.stallSpeed) ** 2;

  s.speed = clamp(s.speed + (-g * Math.sin(s.gamma) - drag) * dt, 0.5, c.maxSpeed);
  s.gamma = clamp(s.gamma + rate * dt, -1.45, 1.45);
  s.yaw -= ((g * Math.tan(s.bank)) / Math.max(s.speed, c.stallSpeed)) * dt;
  s.stall = clamp((c.stallSpeed * 1.1 - s.speed) / (c.stallSpeed * 0.3), 0, 1);
}
