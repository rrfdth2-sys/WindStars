import { TraversalConfig } from './config';
import { Vec3, vec, add, sub, scale, len, approach, forwardOf, rightOf } from './math';

export interface FlightInput { moveX: number; moveY: number; ascend: number; yaw: number; boost: boolean }

/** 动力飞行：带惯性的目标速度模型。返回新的空气相对速度。 */
export function stepFlight(v: Vec3, i: FlightInput, dt: number, cfg: TraversalConfig): Vec3 {
  const c = cfg.flight;
  const mag = Math.max(1, Math.hypot(i.moveX, i.moveY));
  const speed = i.boost ? c.boostSpeed : c.speed;
  const target = add(
    add(scale(forwardOf(i.yaw), (i.moveY / mag) * speed), scale(rightOf(i.yaw), (i.moveX / mag) * speed)),
    vec(0, i.ascend * (i.ascend < 0 ? c.diveSpeed : c.verticalSpeed), 0),
  );
  let dv = scale(sub(target, v), approach(dt, len(target) > 0.1 ? c.accelTau : c.brakeTau));
  const limit = c.maxAccel * dt, d = len(dv);
  if (d > limit) dv = scale(dv, limit / d);
  return add(v, dv);
}
