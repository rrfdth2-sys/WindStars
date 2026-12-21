import { MathUtils, Vector3, Quaternion } from "three";
import { graspAxis } from "./sword";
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
  readonly normal = new Vector3(0, 1, 0);
  readonly point = new Vector3();
  brace = 0;
  planted = false;
  age = 0;
  release = 0;
  depth = 0;
  pull = 0;
  catchBlade() {
    this.planted = true;
    this.age = this.release = 0;
    this.brace = this.invert = 1;
    this.turns = this.exitTurn;
  }
  settle(dt: number, airborne: boolean, landAge: number) {
    this.age += dt;
    this.invert = airborne ? 1 - ease((this.age - 0.016) / 0.207) : 0;
    this.pull = airborne ? 0 : ease((landAge - 0.1) / 0.155);
    this.release = airborne ? 0 : ease((landAge - 0.26) / 0.205);
    this.depth = 0.103 * ease(this.age / 0.067);
    if (this.release >= 1) this.reset();
  }

  begin(gap: number, speed: number) {
    this.reset();
    this.active = gap >= 12 && timeToFloor(gap, speed) >= 0.6;
    return this.active;
  }
  reset() {
    this.active = this.planted = false;
    this.age = this.release = this.brace = this.pull = this.depth = 0;
    this.turns = this.invert = this.startExit = this.progress = 0;
  }
  sample(age: number, dt: number, gap: number, speed: number, solid: boolean) {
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
        1 - ease((left - 0.072) / Math.max(0.001, this.startExit - 0.072)),
      ));
      this.turns =
        MathUtils.lerp(this.exitPhase, this.exitTurn, u) +
        this.exitRate * u * (1 - u) ** 2;
    } else this.turns += dt * rate;
    this.brace = solid ? this.progress : 0;
    this.invert = ease(age / 0.235) * (solid ? 1 : 1 - this.progress);
  }
}

// Applied over the normal plunge. Keep the shoulder outside the horns and
// align the existing wrist/grip with local +Y (world down while inverted).
export function spiralPose(r: Pose, d: Spiral) {
  if (d.planted) return vault(r, d);
  const w = d.invert;
  if (!w) return;
  const coil = 4 * w * (1 - w);
  r.rotate("pelvis", w, 0);
  r.rotate("chest", w, 0);
  r.rotate("head", w, 0.22, -0.1, 0.095);
  r.rotate("arm1", w, 2.46, 0, -0.12 + 0.42 * d.brace);
  r.rotate("fore1", w, 0.21 + 0.58 * coil);
  r.rotate("hand1", w, -0.194, -0.065, 0.067);
  if (d.brace) aimDown(r, -Math.PI, 0, 2.46, 0.21, -0.12 + 0.42 * d.brace, 1);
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

// Point the gripped sword down through the whole vault. The shoulder
// absorbs the torso rotation so the wrist only supplies a small correction.
const x = new Vector3(1, 0, 0),
  z = new Vector3(0, 0, 1),
  axis = new Vector3();
const q = new Quaternion(),
  tmp = new Quaternion();
function aimDown(
  r: Pose,
  pitch: number,
  lean: number,
  arm: number,
  bend: number,
  open: number,
  w: number,
) {
  q.setFromAxisAngle(x, pitch + lean + arm)
    .multiply(tmp.setFromAxisAngle(z, open))
    .multiply(tmp.setFromAxisAngle(x, bend));
  axis.set(0, -1, 0).applyQuaternion(q.invert());
  r.orient("hand1", w, tmp.setFromUnitVectors(graspAxis, axis));
}
function vault(r: Pose, d: Spiral) {
  const t = 1 - d.invert,
    coil = 4 * t * (1 - t),
    w = 1 - d.release;
  const lean = -0.85 * t + 0.55 * d.pull,
    bend = 0.21 + 0.66 * t + 0.28 * coil + 1.25 * d.pull;
  const pitch = -Math.PI * d.invert,
    arm = -pitch - lean - bend - 0.47;
  r.rotate("pelvis", w, 0);
  r.rotate("chest", w, lean);
  r.rotate("head", w, 0.22 + 0.25 * t, -0.1, 0.095 * (1 - t));
  // Withdraw on the outside of the knee, through a side guard. Direct
  // shortest-path interpolation here would swing the elbow behind the back.
  const lift = ease(d.release * 2);
  const guard = 1 - ease(2 * d.release - 1);
  r.rotate(
    "arm1",
    guard,
    MathUtils.lerp(arm, -0.24, lift),
    -0.28 * lift,
    0.3 + 0.78 * lift,
  );
  r.rotate("fore1", guard, MathUtils.lerp(bend, 1.48, lift));
  aimDown(r, pitch, lean, arm, bend, 0.3, w);
  r.rotate(
    "arm-1",
    w,
    -0.38 - 0.67 * coil - 0.34 * t,
    0.18,
    -0.32 - 0.9 * coil,
  );
  r.rotate("fore-1", w, 0.36 + 0.46 * coil);
  // Release the legs to the normal foot solver just before floor contact.
  for (const s of [-1, 1]) {
    const k = 1 - ease((t - 0.79) / 0.21);
    r.rotate(
      "thigh" + s,
      k,
      0.12 + 0.18 * s + coil * (0.9 + 0.3 * s) + 0.44 * t,
      0,
      s * (0.09 + 0.19 * coil),
    );
    r.rotate("calf" + s, k, -0.26 - 0.15 * s - 1.27 * coil - 0.48 * t);
    r.rotate("foot" + s, k, -0.62 + 0.1 * s + 0.35 * t);
  }
}
