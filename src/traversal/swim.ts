import { TraversalConfig } from './config';
import { Vec3, vec, add, clamp, forwardOf, rightOf } from './math';
import type { FlightInput } from './flight';

export interface Water { surfaceY: number; current?: Vec3 }

export const submersion = (feetY: number, water: Water | null, height: number) =>
  water ? clamp((water.surfaceY - feetY) / height, 0, 1) : 0;

/** 浮力 + 线性/二次阻力（隐式积分，大步长也不会发散） */
export function stepSwim(v: Vec3, s: number, current: Vec3, i: FlightInput, dt: number, cfg: TraversalConfig): Vec3 {
  const c = cfg.swim, g = cfg.gravity;
  const mag = Math.max(1, Math.hypot(i.moveX, i.moveY));
  const top = i.boost ? c.boostSpeed : c.speed;
  // 推力取“维持目标速度所需值”，因此稳态速度等于配置速度
  const thrust = (c.linearDrag + c.quadraticDrag * top) * top * s;
  const dir = add(forwardOfScaled(i.yaw, i.moveY / mag), rightOfScaled(i.yaw, i.moveX / mag));

  // 接近水面时削弱上游推力，避免“游出水面飞起来”
  const headroom = clamp((s - c.floatSubmersion) / (1 - c.floatSubmersion), 0, 1);
  const vertical = i.ascend > 0 ? i.ascend * c.riseAccel * headroom : i.ascend * c.diveAccel;

  const rel = vec(v.x - current.x, v.y - current.y, v.z - current.z);
  const nx = rel.x + dir.x * thrust * dt;
  const nz = rel.z + dir.z * thrust * dt;
  const ny = rel.y + (-g + (g * s) / c.floatSubmersion + vertical) * dt;
  const hd = 1 + (c.linearDrag + c.quadraticDrag * Math.hypot(rel.x, rel.z)) * s * dt;
  const vd = 1 + (c.verticalLinearDrag + c.verticalQuadraticDrag * Math.abs(rel.y)) * s * dt;
  return vec(current.x + nx / hd, current.y + ny / vd, current.z + nz / hd);
}

const forwardOfScaled = (yaw: number, k: number) => { const f = forwardOf(yaw); return vec(f.x * k, 0, f.z * k); };
const rightOfScaled = (yaw: number, k: number) => { const r = rightOf(yaw); return vec(r.x * k, 0, r.z * k); };
