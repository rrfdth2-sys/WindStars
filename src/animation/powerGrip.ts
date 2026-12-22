import { Matrix4, Quaternion, Vector3, MathUtils } from "three";
import { ease, type Pose } from "./pose";
import type { MotionSample } from "./motion";
import { charges, driveBeat } from "./beats";

const X = new Vector3(1, 0, 0);
const pitch = -2.47 + Math.PI / 2;
const spacing = 0.088;
// In chest space, measured from the midpoint between the shoulders.
// Right palm centre and sword azimuth/elevation. Keep both elbows bent
// at the stops so the blade is accelerated by the back and legs.
type Frame = [number, number, number, number, number, number];
const low: Frame = [charges[0].at, 0.067, -0.218, -0.263, -0.19, 0.47];
const side: Frame = [charges[1].at, 0.125, -0.081, -0.25, -0.73, 1.02];
const crown: Frame = [charges[2].at, 0.062, 0.197, -0.208, -0.26, 1.97];
const through: Frame = [0.39, 0.018, -0.101, -0.35, 0.16, 0.18];
const finish: Frame = [0.53, -0.078, -0.168, -0.252, 0.66, 0.06];
const gather: Frame[] = [
  [0.23, 0.153, -0.208, -0.222, -0.62, 0.19],
  low,
  side,
  crown,
];
const strikes: Frame[][] = [
  [low, [0.19, 0.108, -0.092, -0.248, -0.56, 0.91], through, finish],
  [
    side,
    [0.14, 0.056, 0.11, -0.246, -0.32, 1.69],
    [0.34, 0.014, -0.069, -0.356, 0.06, 0.1],
    [0.49, -0.039, -0.231, -0.233, 0.2, -0.42],
  ],
  [
    crown,
    [0.155, 0.055, 0.114, -0.238, -0.54, 1.81],
    [0.33, 0.118, -0.092, -0.251, -0.78, 0.69],
    [0.48, 0.038, -0.095, -0.341, -0.09, 0.22],
    [0.62, -0.067, -0.108, -0.282, 0.71, 0.17],
    [0.79, -0.079, -0.171, -0.23, 0.82, 0.36],
  ],
];
// Shaft angles here are actor-relative. The body rotates around the
// straight thrust line rather than swinging the blade with the torso.
const lunge: Frame[] = [
  [0,.088,-.187,-.25,-.45,.15],[.16,.104,-.19,-.16,.08,.04],
  [.251,.072,-.126,-.225,.04,.05],[.345,.042,-.031,-.358,0,.058],
  [.411,.035,-.045,-.342,0,.055],[.504,.059,-.124,-.239,-.09,.2],
];
const stab: Frame[] = [
  [0,.037,-.049,-.323,0,.06],[.08,-.068,-.082,-.171,-.12,-.038],
  [.205,-.035,-.022,-.36,0,.042],[.272,-.04,-.046,-.343,0,.045],
  [.375,.029,-.159,-.211,-.15,.24],
];
const cleave: Frame[] = [
  [0, 0.075, -0.048, -0.26, -0.45, 1.21],
  [0.121, 0.039, 0.151, -0.239, -0.12, 1.88],
  [0.247, 0.027, -0.077, -0.353, 0.13, 0.12],
  [0.345, -0.016, -0.202, -0.261, 0.32, -0.38],
];
// Re-clasp on the pivot, carry the follow-through past the lead leg,
// and let the support hand open before the stance returns to neutral.
const sweep: Frame[] = [
  [0, -0.04, -0.224, -0.22, 0.51, -0.25],
  [0.126, 0.028, -0.186, -0.246, 0.08, 0.27],
  [0.257, 0.111, -0.089, -0.251, -0.69, 0.62],
  [0.4, 0.032, -0.071, -0.349, -0.13, 0.25],
  [0.517, -0.076, -0.118, -0.252, 0.65, 0.24],
];
for (const path of strikes) path[0] = [0, ...path[0].slice(1)] as Frame;

// Fixed-length two-bone solve. The palms share one rigid handle. Iterate
// only the short wrist-to-palm offset, never scale or translate a limb.
export class PowerGrip {
  weight = 0;
  private target = new Vector3();
  private shaft = new Vector3();
  private path = new Vector3();
  private elbow = new Vector3();
  private wrist = new Vector3();
  private f = new Vector3();
  private x = new Vector3();
  private y = new Vector3();
  private z = new Vector3();
  private basis = new Matrix4();
  private arm = new Quaternion();
  private fore = new Quaternion();
  private hand = new Quaternion();
  private tmp = new Quaternion();
  private roll = new Quaternion();
  private pivot = new Vector3();
  private corrections = [new Quaternion(), new Quaternion()];
  private last = "";
  private linked = false;
  private from = new Vector3();
  private dir = new Vector3();
  private solve(r: Pose, s: number) {
    const shoulder = r.get("arm" + s),
      forearm = r.get("fore" + s),
      joint = r.get("hand" + s);
    const a = forearm.position.length(),
      b = joint.position.length();
    const end = this.path.copy(this.target).sub(shoulder.position);
    if (s < 0) end.addScaledVector(this.shaft, -spacing);
    const wrist = this.wrist.copy(end).setLength(end.length() - 0.04);
    const z = this.z.copy(this.shaft).negate();
    const correction = this.corrections[s === 1 ? 1 : 0];
    for (let i = 0; i < 4; i++) {
      const d = MathUtils.clamp(
        wrist.length(),
        Math.abs(a - b) + 0.001,
        a + b - 0.001,
      );
      const along = (a * a - b * b + d * d) / (2 * d);
      const n = this.f.copy(wrist).normalize();
      const e = this.elbow.set(s * 0.94, -1, 0.38);
      e.addScaledVector(n, -e.dot(n))
        .setLength(Math.sqrt(Math.max(0, a * a - along * along)))
        .addScaledVector(n, along);
      const f = n.multiplyScalar(d).sub(e).normalize();
      // Roll about the handle, not about a world axis. Keep the thumbs
      // facing the guard. The fingers can change pitch within the palm.
      const x = this.x.crossVectors(f, this.shaft);
      if (x.lengthSq() < 0.001) x.set(1, 0, 0).addScaledVector(z, -z.x);
      x.normalize();
      const y = this.y.crossVectors(z, x);
      const turn = Math.asin(MathUtils.clamp(f.dot(this.shaft), -1, 1));
      const flex = MathUtils.clamp(-pitch - turn, -0.18, 0.29);
      this.hand
        .setFromRotationMatrix(this.basis.makeBasis(x, y, z))
        .multiply(this.tmp.setFromAxisAngle(X, turn + flex));
      correction.setFromAxisAngle(X, -turn - flex - pitch);
      if (i < 3)
        wrist
          .set(0.002 * s, -0.046, -0.017)
          .applyQuaternion(this.hand)
          .negate()
          .add(end);
    }
    const upper = this.arm.setFromUnitVectors(
      this.x.copy(forearm.position).normalize(),
      this.elbow.normalize(),
    );
    // Preserve the wrist's roll in the forearm. Local wrist motion contains
    // only the small residual swing, even over the head.
    this.x.copy(joint.position).normalize().applyQuaternion(this.hand);
    this.fore.setFromUnitVectors(this.x, this.f).multiply(this.hand);
    r.orient(shoulder.name, this.weight, upper);
    r.orient(forearm.name, this.weight, upper.invert().multiply(this.fore));
    r.orient(joint.name, this.weight, this.fore.invert().multiply(this.hand));
  }

  apply(r: Pose, action: string, m: MotionSample, wall: number) {
    const holding = action === "charge",
      heavy = action === "heavy",
      third = action === "slash3",
      fourth = action === "slash4";
    const tier = (m.power || 1) - 1;
    const t = holding ? m.chargeTime : m.age;
    const drive=driveBeat(action);
    const path = drive?(action==="lunge"?lunge:stab):holding
      ? gather
      : third
        ? cleave
        : fourth
          ? sweep
          : strikes[tier];
    // Keep both hands closed on the hilt when the follow-up is buffered.
    if (action !== this.last)
      this.linked = action === "thrust" && this.last === "lunge" && this.weight > .96;
    const join = drive
      ? action === "lunge" ? ease(t/.157) : this.linked ? 1 : ease(t/.08)
      : heavy
      ? 1
      : third
        ? ease(t / 0.105)
        : fourth
          ? ease(t / 0.14)
          : holding
            ? ease((t - 0.29) / 0.13)
            : 0;
    const leave = holding
      ? 0
      : ease(
          (t - path[path.length - 1][0]) /
            (drive?drive.duration-path[path.length-1][0]-.012:third
              ? 0.156
              : fourth
                ? 0.17
                : charges[tier].duration - path[path.length - 1][0] - 0.025),
        );
    this.weight = join * (1 - leave) * ease((m.draw - 0.84) / 0.16);
    if (heavy && this.last === "charge") {
      this.from.copy(this.target);
      this.dir.copy(this.shaft);
    } else if (!heavy) this.dir.setScalar(0);
    this.last = action;
    if (!this.weight) return;
    let i = 1;
    while (i < path.length - 1 && path[i][0] < t) i++;
    const a = path[i - 1],
      b = path[i],
      u = ease((t - a[0]) / (b[0] - a[0]));
    const at = (j: number) => MathUtils.lerp(a[j], b[j], u);
    this.target.set(
      at(1),
      at(2) + r.get("arm1").position.y,
      at(3) + wall * 0.09,
    );
    const az = at(4),
      el = at(5);
    this.shaft.set(
      -Math.sin(az) * Math.cos(el),
      Math.sin(el),
      -Math.cos(az) * Math.cos(el),
    );
    if(drive){
      const chest=this.tmp.copy(r.get("pelvis").quaternion).multiply(r.get("chest").quaternion);
      this.shaft.applyQuaternion(chest.invert());
    }
    if (heavy && this.dir.lengthSq()) {
      const stay = 1 - ease(t / 0.135);
      this.target.lerp(this.from, stay);
      this.shaft.lerp(this.dir, stay).normalize();
    }
    this.solve(r, 1);
    this.solve(r, -1);
  }
  private curl(r: Pose, s: number, q: Quaternion) {
    const handle = this.pivot.set(s * 0.002, -0.046, -0.017);
    for (const name of ["palm" + s, s === 1 ? "thumb1_R" : "thumb1_L"]) {
      const joint = r.get(name);
      joint.position.sub(handle).applyQuaternion(q).add(handle);
      joint.quaternion.premultiply(q);
    }
  }
  // The point trails the fist in a same-side draw. Seat the grip in
  // reverse until it clears, then roll it forward during the wrist turn.
  draw(r: Pose, blade: Quaternion, amount: number) {
    const axis = this.z.set(0, -1, 0).applyQuaternion(blade);
    const rest = this.f
      .set(0, 1, 0)
      .applyQuaternion(this.tmp.setFromAxisAngle(X, -2.47));
    this.tmp.setFromUnitVectors(rest, axis);
    this.curl(r, 1, this.roll.identity().slerp(this.tmp, amount));
  }
  // Rotate closed knuckles about the grip centre. Thumb base and palm
  // are siblings in the GLB. Descendant joints inherit the new pitch.
  finish(r: Pose) {
    if (!this.weight) return;
    for (const s of [-1, 1]) {
      const q = this.roll
        .identity()
        .slerp(this.corrections[s === 1 ? 1 : 0], this.weight);
      this.curl(r, s, q);
      if (s === 1) r.get("blade").quaternion.premultiply(q);
    }
  }
}
