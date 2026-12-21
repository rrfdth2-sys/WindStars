import { MathUtils } from "three";
import { ease, type Pose } from "./pose";

// Estimate only the time available for animation. Adventure and the Rapier
// capsule still own velocity, contact, interruption and the single hit.
function timeToFloor(gap: number, speed: number) {
  const fall = Math.max(0, speed);
  return (2 * gap) / (fall + Math.sqrt(fall * fall + 19.62 * gap) || 1);
}

export class Spiral {
  active = false;
  invert = 0;
  turns = 0;
  private startExit = 0;
  private exitPhase = 0;
  private exitRate = 0;
  private exitTurn = 0;
  private progress = 0;

  begin(gap: number, speed: number) {
    this.reset();
    this.active = gap >= 12 && timeToFloor(gap, speed) >= 0.6;
    return this.active;
  }
  reset() {
    this.active = false;
    this.turns = this.invert = this.startExit = this.progress = 0;
  }
  sample(age: number, dt: number, gap: number, speed: number) {
    const left = timeToFloor(gap, speed);
    // Unwrapped turns avoid reversing on a 180° crossing or a slow frame.
    const rate =
      ease((age - 0.065) / 0.18) *
      MathUtils.clamp(1.42 + speed * 0.059, 2.3, 3.3);
    if (!this.startExit && left <= 0.255) {
      this.startExit = Math.max(0.001, left);
      this.exitPhase = this.turns;
      this.exitRate = rate * this.startExit;
      this.exitTurn = Math.ceil(this.turns + this.exitRate / 3);
    }
    if (this.startExit) {
      // Stop on the original heading. Never unwind back into a dive if the
      // supporting ledge moves out from under the capsule during recovery.
      const u = (this.progress = Math.max(
        this.progress,
        1 - ease((left - 0.032) / this.startExit),
      ));
      this.turns =
        MathUtils.lerp(this.exitPhase, this.exitTurn, u) +
        this.exitRate * u * (1 - u) ** 2;
    } else this.turns += dt * rate;
    this.invert = ease(age / 0.235) * (1 - this.progress);
  }
}

// Applied over the normal plunge. Keep the shoulder outside the horns and
// align the existing wrist/grip with local +Y (world down while inverted).
export function spiralPose(r: Pose, d: Spiral) {
  const w = d.invert;
  if (!w) return;
  const coil = 4 * w * (1 - w);
  r.rotate("pelvis", w, 0);
  r.rotate("chest", w, 0);
  r.rotate("head", w, 0.22, -0.1, 0.095);
  r.rotate("arm1", w, 2.46, 0, -0.12);
  r.rotate("fore1", w, 0.21 + 0.58 * coil);
  r.rotate("hand1", w, -0.194, -0.065, 0.067);
  r.rotate("arm-1", w, -0.38, 0.18, -0.32 - 0.65 * coil);
  r.rotate("fore-1", w, 0.36 + 0.46 * coil);
  r.rotate("hand-1", w, 0.12, 0, -0.1);
  for (const s of [-1, 1]) {
    r.rotate(
      "thigh" + s,
      w,
      0.12 + 0.18 * s + coil * (0.68 + 0.35 * s),
      0,
      0.09 * s,
    );
    r.rotate("calf" + s, w, -0.26 - 0.15 * s - 0.75 * coil);
    r.rotate("foot" + s, w, -0.62 + 0.1 * s);
    r.rotate("ribbon" + s, w, -0.24, 0.16 * s, 0.16 * s);
  }
  r.rotate("mane", w, -0.2, 0.18, -0.13);
  r.rotate("tips", w, -0.18, 0.19, -0.22);
}
