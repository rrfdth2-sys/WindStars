import { MathUtils } from "three";
import { clamp, PI, sin, cos } from "../land";
import { ease, Pose, sides } from "./pose";
import type { MotionSample } from "./motion";
import type { AnimationParams } from "../traversal";

// Shoulder flexion (unwrapped), abduction, elbow and wrist. Local +Y
// points along a prone swimmer's travel after the pelvis pivot.
const crawl = [
  [0, 2.96, 0.16, 0.19, -0.18], // entry
  [0.105, 2.81, 0.22, 0.38, -0.31],
  [0.22, 1.89, 0.47, 1.07, -0.32], // high elbow catch
  [0.36, 0.68, 0.32, 0.71, -0.21],
  [0.49, -0.12, 0.24, 0.15, 0.04], // finish at hip
  [0.62, -0.68, 0.69, 0.87, 0.23],
  [0.77, -1.89, 0.91, 1.28, 0.36], // relaxed recovery
  [0.92, -2.97, 0.44, 0.54, 0.04],
  [1, 2.96 - PI * 2, 0.16, 0.19, -0.18],
];
function stroke(u: number) {
  let i = 1;
  while (i < crawl.length - 1 && crawl[i][0] < u) i++;
  const a = crawl[i - 1],
    b = crawl[i],
    t = (u - a[0]) / (b[0] - a[0]);
  // Cubic Hermite interpolation, matching velocity across the cycle seam.
  const before = crawl[i - 2] ?? crawl[crawl.length - 2],
    after = crawl[i + 1] ?? crawl[1];
  const value = (j: number) => {
    const offset = j === 1 ? 2 * PI : 0;
    const inSlope =
      (b[j] - before[j] - (i === 1 ? offset : 0)) /
      (b[0] - before[0] + (i === 1 ? 1 : 0));
    const outSlope =
      (after[j] - a[j] - (i === crawl.length - 1 ? offset : 0)) /
      (after[0] - a[0] + (i === crawl.length - 1 ? 1 : 0));
    return (
      MathUtils.lerp(a[j], b[j], ease(t)) +
      (b[0] - a[0]) * t * (1 - t) * ((1 - t) * inSlope - t * outSlope)
    );
  };
  return [value(1), value(2), value(3), value(4)];
}

export class WaterPose {
  weight = 0;
  pitch = 0;
  height = 0.94;
  roll = 0;
  state = "";
  private effort = 0;
  private deep = 0;
  private phase = 0;
  private rest = 0;
  private exit = 0;
  private floating = 0;
  update(
    dt: number,
    m: MotionSample,
    travel: AnimationParams | undefined,
    action: string,
  ) {
    const swimming = travel?.mode === "swim" && action === "swim";
    this.weight = MathUtils.damp(
      this.weight,
      +swimming,
      swimming ? 11 : 13,
      dt,
    );
    if (!swimming) {
      this.exit = Math.max(0, this.exit - dt);
      this.state = this.exit > 0 ? "shore" : m.depth > 0.035 ? "wade" : "";
      return;
    }
    this.exit = 0.32;
    this.phase = travel.strokePhase;
    const speed = travel.horizontalSpeed,
      vy = travel.verticalSpeed;
    this.rest = travel.effort < 0.08 ? this.rest + dt : 0;
    this.deep = MathUtils.damp(
      this.deep,
      ease((m.depth - 0.82) / 0.68),
      12,
      dt,
    );
    const under = this.deep > 0.42;
    const progress = ease(speed / 1.72);
    const swimmingHard = Math.max(
      progress,
      under ? clamp(Math.abs(vy) / 2) : 0,
    );
    this.effort = MathUtils.damp(this.effort, swimmingHard, 8, dt);
    this.state = under
      ? Math.abs(m.turn) > 1.7
        ? "under-turn"
        : vy < -0.48
          ? "descend"
          : vy > 0.48
            ? "ascend"
            : speed < 0.45
              ? "hover"
              : "submerged"
      : vy < -1
        ? "dive-entry"
        : vy > 1
          ? "resurface"
          : this.rest > 0 && speed > 0.52
            ? "coast"
            : speed > 0.52
              ? "crawl"
              : this.rest > 1.65
                ? "float"
                : "tread";
    const glide = this.effort;
    this.floating = MathUtils.damp(
      this.floating,
      +(this.state === "float"),
      3,
      dt,
    );
    const surface = -0.13 - 1.18 * glide + 0.31 * this.floating;
    const direction = Math.atan2(vy, Math.max(0.75, speed));
    const dive = -1.48 + clamp(direction, -0.99, 1.01);
    const pitch =
      MathUtils.lerp(surface, dive, this.deep) -
      clamp(-vy * 0.09, 0, 0.43) * (1 - this.deep);
    this.pitch = MathUtils.damp(this.pitch, pitch, 10, dt);
    // C02's equilibrium is only 0.636 m above the capsule bottom.
    // Compensate visually around the hips, never move the root or collider.
    // The collar and the breathing side of a stroke should break
    // the surface. This lift fades out with the prone underwater pose.
    const hip = clamp(m.depth, 0.42, 0.79) - 0.54 + 0.465 * glide;
    this.height =
      MathUtils.lerp(hip, 0.84, this.deep) + 0.028 * sin(4 * PI * this.phase);
    this.roll = MathUtils.damp(
      this.roll,
      clamp(m.turn * 0.104, -0.38, 0.38),
      9,
      dt,
    );
  }
  apply(rig: Pose) {
    const w = this.weight;
    if (w < 0.001) return;
    const relaxed = this.floating;
    const p = this.phase * 2 * PI,
      drive = this.effort;
    const breathe =
      (1 - this.deep) * ease((sin(p - 0.35) - 0.45) / 0.55) * drive;
    const twist = cos(p) * drive * 0.29;
    rig.rotate("chest", w, 0.09 * drive, twist, 0.045 * sin(p));
    rig.rotate(
      "head",
      w,
      0.12 + 0.68 * drive - 0.47 * this.deep + 0.12 * breathe,
      -twist * 0.64 + 0.56 * breathe + this.roll * 0.55,
      -this.roll * 0.45,
    );
    for (const s of sides) {
      const u = (this.phase + (s < 0 ? 0.5 : 0)) % 1;
      const [reach, side, bend, wrist] = stroke(u);
      const scull = p * 2 + s * 0.62;
      const mix = (a: number, b: number) => MathUtils.lerp(a, b, drive);
      const idleArm = 0.83 + 0.31 * sin(scull) + this.deep * 0.84;
      // Blend in quaternion space: interpolating an unwrapped reach angle
      // directly would rewind the arm on every slow stroke.
      rig.rotate(
        "arm" + s,
        w,
        idleArm,
        0,
        s * (0.73 + 0.26 * relaxed + 0.2 * cos(scull)),
      );
      rig.rotate(
        "arm" + s,
        w * drive,
        reach,
        s * 0.09 * sin(2 * PI * u),
        s * (side + this.deep * 0.22),
      );
      rig.rotate(
        "fore" + s,
        w,
        mix(0.72 + 0.26 * cos(scull), bend),
        0,
        -s * 0.09,
      );
      rig.rotate("hand" + s, w, mix(0.26 * sin(scull), wrist), s * 0.16, 0);
      const kick = PI * 2 * u * 3;
      const knee = 0.17 + 0.48 * clamp(sin(kick - 0.85));
      rig.rotate(
        "thigh" + s,
        w,
        mix(0.52 + s * 0.3 * sin(p), 0.12 + 0.27 * sin(kick)),
        0,
        s * mix(0.23, 0.053),
      );
      rig.rotate(
        "calf" + s,
        w,
        -mix(0.91 - 0.39 * relaxed + s * 0.39 * sin(p - 0.7), knee),
      );
      rig.rotate("foot" + s, w, mix(0.12, -0.69 + 0.13 * sin(kick - 1.26)));
    }
  }
}
