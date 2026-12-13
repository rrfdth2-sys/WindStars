import { MathUtils, Vector3 } from "three";
import { clamp } from "../land";

// Observations only. The host owns time, displacement and every collision.
export class MotionSample {
  speed = 0;
  acceleration = 0;
  turn = 0;
  slope = 0;
  phase = 0;
  span = 1.32;
  contact = 0.52;
  vertical = 0;
  impact = 0;
  lift = 0;
  climbPhase = 0;
  depth = 0;
  age = 0;
  private lastAction = "";
  private heading = 0;
  constructor(yaw = 0) {
    this.heading = yaw;
  }
  observe(
    dt: number,
    delta: Vector3,
    yaw: number,
    action: string,
    grounded: boolean,
    vy: number,
    fall: number,
  ) {
    const distance = Math.hypot(delta.x, delta.z);
    const speed = distance / dt;
    const a = yaw - this.heading;
    this.heading = yaw;
    this.turn = MathUtils.damp(
      this.turn,
      clamp(Math.atan2(Math.sin(a), Math.cos(a)) / dt, -5, 5),
      11,
      dt,
    );
    this.acceleration = MathUtils.damp(
      this.acceleration,
      clamp((speed - this.speed) / dt, -30, 30),
      12,
      dt,
    );
    this.speed = speed;
    this.vertical = vy;
    this.age = this.lastAction === action ? this.age + dt : 0;
    if (!this.age && (action === "land" || action === "hard"))
      this.impact = Math.max(0, -fall);
    this.lastAction = action;
    const grade =
      grounded && distance > 0.005 ? clamp(delta.y / distance, -0.72, 0.72) : 0;
    this.slope = MathUtils.damp(this.slope, grade, 9, dt);
    this.lift = MathUtils.damp(
      this.lift,
      grounded ? clamp((delta.y - 0.07) * 5) : 0,
      14,
      dt,
    );
    if (action === "climb")
      this.climbPhase = (this.climbPhase + Math.abs(delta.y) / 1.55) % 1;
    if (!grounded) return;
    // Limit the distance a planted leg must reach. Fast gaits have an
    // unsupported flight interval instead of stretching the planted leg.
    this.span = clamp(1.03 + 0.36 * speed, 1.12, 3.96);
    this.contact = Math.min(0.54, 0.72 / this.span);
    if (speed > 0.065) this.phase = (this.phase + distance / this.span) % 1;
  }
}
