import {
  Euler,
  MathUtils,
  Matrix4,
  Quaternion,
  Vector3 as V,
  type Group,
} from "three";
import { climbSpan, type MotionSample } from "./motion";
import { ease, sides, type Pose } from "./pose";
import type { Physics } from "../physics";
const { lerp, clamp, euclideanModulo: mod } = MathUtils;
const { sin, cos, PI } = Math;
const X = new V(1, 0, 0);
const UP = new V(0, 1, 0);
const TAU = 2 * PI;
const plant = 0.56;
// Coordinates in the wall frame: +Z out of the wall, +Y up.
// Absolute placement is derived from the resolved capsule, never the reverse.
export class ClimbPose {
  private euler = new Euler();
  private contact = new V();
  private dir = new V();
  private pole = new V();
  private axis = new V();
  private bend = new V();
  private local = new V();
  private frame = new Matrix4();
  private arm = new Quaternion();
  private fore = new Quaternion();
  private grip = new Quaternion();
  private q = new Quaternion();
  private inv = new Quaternion();
  private wall = new Quaternion();
  private palm = new Quaternion();
  private pelvis = new V();
  private chest = new V();
  private chestQ = new Quaternion();
  private anchors = [0, 0, 0, 0];
  private prev = [1, 1, 1, 1];
  private lastRise = 0;
  private soles = [new V(), new V()];
  private shoes = [new Quaternion(), new Quaternion()];
  private ahead = new V();
  private approach = 0;
  private catching = 0;

  // A planted hand/boot descends in capsule space at exactly the observed
  // ascent. On release lift it clear, reach past the hold, then load it.
  private stride(id: number, t: number, side: number) {
    if (t < this.prev[id]) this.anchors[id] = side;
    this.prev[id] = t;
    // Keep lateral purchase as the fingers peel off, then move the limb
    // across during recovery. Resetting at release causes a visible snap.
    return (
      clamp(this.anchors[id] - side, -0.095, 0.095) *
      (1 - ease((t - plant) / 0.225))
    );
  }
  private basis(axis: V, pole: V, q: Quaternion) {
    const x = this.axis.copy(axis).normalize();
    const z = this.bend.crossVectors(x, pole).normalize();
    const y = this.local.crossVectors(z, x);
    return q.setFromRotationMatrix(this.frame.makeBasis(x, y, z));
  }
  private reach(r: Pose, s: number, w: number, press: number) {
    const arm = r.get("arm" + s),
      elbow = r.get("fore" + s),
      wrist = r.get("hand" + s);
    const a = elbow.position.length(),
      b = wrist.position.length();
    const start = this.local
      .copy(arm.position)
      .applyQuaternion(this.chestQ)
      .add(this.chest);
    const dir = this.dir.copy(this.contact).sub(start);
    const d = clamp(dir.length(), 0.16, a + b - 0.001);
    dir.normalize();
    const k = (d * d + a * a - b * b) / (2 * d);
    const bend = this.pole
      .set(s * 0.85, -1 + press, 0.38 + 0.65 * press)
      .applyQuaternion(this.wall);
    bend
      .addScaledVector(dir, -bend.dot(dir))
      .setLength(Math.sqrt(Math.max(0, a * a - k * k)))
      .addScaledVector(dir, k);
    const f = dir.multiplyScalar(d).sub(bend).normalize();
    // Aim the upper arm. Keep roll in the forearm so the hand only bends
    // by the residual angle between the palm and the approach.
    this.arm.setFromUnitVectors(
      this.local.copy(elbow.position).normalize(),
      bend.normalize(),
    );
    this.local.copy(wrist.position).normalize().applyQuaternion(this.palm);
    this.fore.setFromUnitVectors(this.local, f).multiply(this.palm);
    this.grip.copy(this.fore).invert().multiply(this.palm);
    const angle = 2 * Math.acos(Math.min(1, Math.abs(this.grip.w)));
    if (angle > 1.46) this.grip.slerp(this.q.identity(), 1 - 1.46 / angle);
    r.orient(
      arm.name,
      w,
      this.inv.copy(this.chestQ).invert().multiply(this.arm),
    );
    r.orient(
      elbow.name,
      w,
      this.inv.copy(this.arm).invert().multiply(this.fore),
    );
    r.orient(wrist.name, w, this.grip);
  }
  private brace(r: Pose, s: number, w: number, flare: number) {
    const pelvis = r.get("pelvis"),
      hip = r.get("thigh" + s),
      knee = r.get("calf" + s),
      ankle = r.get("foot" + s);
    const a = knee.position,
      b = ankle.position;
    const dir = this.dir
      .copy(this.contact)
      .sub(pelvis.position)
      .sub(this.local.copy(hip.position).applyQuaternion(pelvis.quaternion));
    const u = Math.hypot(a.y, a.z),
      v = Math.hypot(b.y, b.z);
    const d2 = dir.lengthSq() - (a.x + b.x) ** 2;
    const angle = clamp(
      Math.acos(clamp((d2 - u * u - v * v) / (2 * u * v), -1, 1)),
      0.2,
      2.47,
    );
    const flex = Math.atan2(-a.z, -a.y) - Math.atan2(-b.z, -b.y) - angle;
    this.fore.setFromAxisAngle(X, flex);
    const span = this.contact.copy(b).applyQuaternion(this.fore).add(a);
    this.basis(span, a, this.inv).invert();
    // Turn the entire hinge towards the outside of the wall. The calf
    // remains a one-axis joint so the existing patella helper still fits.
    this.pole.set(s * flare, 0.02, -1).applyQuaternion(this.wall);
    this.basis(dir, this.pole, this.arm).multiply(this.inv);
    r.orient(
      hip.name,
      w,
      this.inv.copy(pelvis.quaternion).invert().multiply(this.arm),
    );
    r.orient(knee.name, w, this.fore);
    this.q.copy(this.arm).multiply(this.fore).invert().multiply(this.grip);
    r.orient(ankle.name, w, this.q);
  }
  apply(
    r: Pose,
    root: Group,
    m: MotionSample,
    action: string,
    phys: Physics,
    grounded: boolean,
  ) {
    const climbing = action === "climb";
    const preparing = !m.climbWeight;
    let n = m.wallNormal;
    let dist = root.position.dot(n) - m.wallPoint.dot(n);
    if (preparing) {
      this.approach = 0;
      const aerial = !grounded && /^(jump|air|fall)$/.test(action);
      if (
        m.draw ||
        phys.support ||
        (!aerial && !(grounded && /^(start|walk|run|sprint)$/.test(action)))
      )
        return;
      const yaw = root.rotation.y;
      const gap = phys.approachWall(
        root.position,
        this.dir.set(-sin(yaw), 0, -cos(yaw)),
        this.ahead,
      );
      if (
        gap === undefined ||
        (aerial && !phys.wall && phys.relative.dot(this.ahead) >= -0.0003)
      )
        return;
      this.approach = ease((1.04 - gap) / 0.593);
      if (!this.approach) return;
      this.catching = aerial ? (action === "jump" ? ease(m.age / 0.14) : 1) : 0;
      dist = gap;
      n = this.ahead;
    }
    const contact = climbing ? 1 - ease(m.climbWeight) : preparing ? 1 : 0;
    const loadIn = this.approach * contact;
    const w = loadIn + ease(m.climbWeight);
    this.wall.setFromAxisAngle(UP, Math.atan2(n.x, n.z) - root.rotation.y);
    const rise = preparing
      ? 0
      : m.climbRise + (climbing ? root.position.y - m.wallY : 0);
    if (rise < this.lastRise - 0.001) this.prev.fill(1);
    this.lastRise = rise;
    const phase = rise / climbSpan;
    const beat = TAU * phase;
    const gap = preparing ? 3 : Math.min(3, m.ledge - root.position.y);
    const fold = ease((1.39 - gap) / 0.91);
    const over = ease((0.77 - gap) / 0.74);
    const transfer = ease((0.83 - gap) / 0.43);
    const landing = !climbing && m.crest > 0;
    if (landing) {
      root.getWorldQuaternion(this.inv).invert();
      for (const s of sides) {
        const j = s === 1 ? 0 : 1,
          foot = r.get("foot" + s);
        root.worldToLocal(foot.getWorldPosition(this.soles[j]));
        foot.getWorldQuaternion(this.shoes[j]).premultiply(this.inv);
      }
    }
    const reach = ease((1.72 - gap) / 0.49);
    const lead =
      Number.isFinite(m.ledge) &&
      cos(TAU * ((m.ledge - m.wallY + m.climbRise - 1.62) / climbSpan)) > 0
        ? 1
        : -1;
    const sway = sin(beat - 0.5) * (1 - fold);
    const turn = sin(beat + 0.8) * (1 - fold);
    const load = cos(2 * beat) * (1 - fold);
    const center = r.get("pelvis");
    this.pelvis
      .set(
        0.039 * sway + 0.049 * lead * over,
        0.864 - 0.014 * load - 0.235 * fold - 0.05 * over + 0.17 * transfer,
        0.159 + 0.012 * load - 0.198 * over - 0.046 * loadIn,
      )
      .applyQuaternion(this.wall);
    center.position.lerp(this.pelvis, w);
    r.rotate(
      "pelvis",
      w,
      -0.11 - 0.211 * fold,
      0.126 * turn - 0.119 * lead * over,
      -0.047 * sway,
    );
    r.rotate(
      "chest",
      w,
      -0.36 + 0.027 * load - 0.54 * fold,
      -0.237 * turn + 0.178 * lead * over,
      0.106 * sway + 0.07 * lead * over,
    );
    r.rotate(
      "head",
      w,
      0.64 + 0.05 * load - 0.139 * fold,
      0.076 * turn,
      -0.065 * sway,
    );
    this.chest
      .copy(r.get("chest").position)
      .applyQuaternion(center.quaternion)
      .add(center.position);
    this.chestQ.copy(center.quaternion).multiply(r.get("chest").quaternion);
    for (const s of sides) {
      const id = s === 1 ? 0 : 1;
      const first = s === lead;
      const t = mod(phase + id * 0.5, 1);
      const push = ease((t - plant) / (1 - plant));
      const lift = sin(PI * push);
      const pin = this.stride(id, t, m.climbSide);
      const liftHand = ease(((first ? 1.93 : 1.78) - gap) / 0.34);
      const sweep = ease(((first ? 0.755 : 0.705) - gap) / 0.48);
      const handY = 1.68 + climbSpan * (push - t);
      // The wrist is offset from the contact patch. Wait until the arm
      // can reach above the rim before rotating the glove onto the deck.
      const hook = ease(((first ? 1.62 : 1.48) - gap) / 0.192);
      const clearance = 0.034 + 0.054 * sin(PI * hook) + 0.044 * (1 - hook);
      const reachY = lerp(handY, Math.min(1.654, gap + clearance), liftHand);
      // Release the downhill hand a little earlier during a traverse.
      // Otherwise a fully flexed wrist folds the fingertips into the face.
      const stretch = ease(Math.abs(pin) / 0.09);
      const peel =
        (0.014 + 0.03 * stretch) *
        ease((t - 0.515 + 0.06 * stretch) / 0.062) *
        (1 - ease((t - 0.58) / 0.087));
      this.contact.set(
        s * (0.196 + 0.079 * lift * (1 - liftHand)) + pin,
        reachY,
        -dist +
          lerp(
            0.055 + 0.11 * lift * (1 - liftHand) + peel + 0.025 * liftHand,
            0.023,
            hook,
          ) +
          0.032 * sin(PI * hook),
      );
      if (sweep) {
        this.contact.lerp(
          this.dir.set(
            s * (first ? 0.36 : 0.31),
            0.645 + 0.12 * over,
            first ? -0.145 : -0.065,
          ),
          sweep,
        );
        this.contact.y += 0.046 * ease((0.77 - gap) / 0.18) * (1 - sweep);
      }
      if (loadIn)
        this.contact.lerp(
          this.dir.set(
            s * 0.226,
            1.32 + s * 0.113 + 0.176 * this.catching,
            -Math.min(0.266, dist - 0.094 + 0.029 * this.catching),
          ),
          loadIn,
        );
      // A chest-high rim may be reachable on the very first frame. Keep
      // the glove upright until both the wrist and fingertips clear it.
      const handHook = hook * (1 - ease(loadIn * 2));
      if (loadIn && hook) this.contact.y += 0.09 * hook * sin(PI * loadIn);
      if (!preparing && !climbing && !landing)
        this.contact.z += 0.155 * sin(PI * w);
      this.contact.applyQuaternion(this.wall);
      this.palm
        .setFromRotationMatrix(
          this.frame.makeBasis(
            this.pole.set(0, 0, s),
            this.dir.set(0, -1, 0),
            this.axis.set(s, 0, 0),
          ),
        )
        .premultiply(
          this.q.setFromAxisAngle(
            X,
            lerp(-0.179 - 0.38 * lift, -PI / 2, handHook) -
              0.95 * ease((sweep - 0.22) / 0.7),
          ),
        )
        .premultiply(this.wall);
      this.reach(r, s, w, handHook);
      // Fingers relax in flight and curl over the edge as the other hand
      // takes the load. The grip layer resets them before the next sample.
      const curl = 0.23 * lift * (1 - hook) + 0.24 * hook * (1 - sweep);
      if (curl > 0.001)
        for (const finger of ["index", "middle", "ring", "little"]) {
          const joint = r.find(finger + "2_" + (s === 1 ? "R" : "L"));
          if (joint) joint.rotateZ(-s * curl * w);
        }
      const u = mod(phase + (1 - id) * 0.5 + 0.053, 1);
      const recover = ease((u - plant) / (1 - plant));
      const arc = sin(PI * recover);
      const ankleX =
        s * (0.131 + 0.069 * arc) + this.stride(id + 2, u, m.climbSide);
      const ankleY = 0.71 + climbSpan * (recover - u);
      const ankleZ = -dist + 0.185 + 0.14 * arc;
      this.contact.set(ankleX, ankleY, ankleZ);
      const step = ease((1.28 - gap) / 0.51);
      if (first && step) {
        // Lift the lead boot outside the lip before bringing it over.
        const plantTop = ease((0.46 - gap) / 0.36);
        this.contact.lerp(
          this.dir.set(
            s * 0.163,
            lerp(
              0.322,
              Math.min(0.613, gap + 0.172 + 0.061 * sin(PI * plantTop)),
              transfer,
            ),
            -dist + lerp(0.227, -0.145, plantTop),
          ),
          step,
        );
      } else if (!first && reach) {
        this.contact.lerp(
          this.dir.set(
            s * 0.133,
            0.188 + 0.136 * over,
            -dist + 0.211 + 0.22 * over,
          ),
          reach,
        );
      }
      if (loadIn) {
        // Catch a jump with the opposite knee raised and the trailing
        // foot clear. On foot, settle the front boot before the first pull.
        const flying = this.catching;
        this.contact.lerp(
          this.dir.set(
            s * (0.113 + 0.036 * flying),
            0.175 + flying * (s === 1 ? 0.093 : 0.415),
            s === 1 ? lerp(-0.082, 0.163, flying) : lerp(0.135, -0.097, flying),
          ),
          loadIn,
        );
        // Carry the toe up before crossing the edge of a low obstacle,
        // including a vault shorter than the initial pose blend.
        if (first && gap < 0.48) this.contact.y += 0.104 * sin(PI * loadIn);
      }
      this.contact.applyQuaternion(this.wall);
      this.grip
        .setFromEuler(
          this.euler.set(
            0.118 * (1 - loadIn) -
              0.38 * arc * (1 - reach) -
              0.118 * over -
              (first ? 0 : 0.58) * over,
            -s * 0.23,
            0,
            "YXZ",
          ),
        )
        .premultiply(this.wall);
      if (landing) {
        // Transfer the stance to the running solver in endpoint space so
        // the two bent leg poses cannot blend through the deck.
        this.contact.lerp(this.soles[id], 1 - w);
        this.grip.slerp(this.shoes[id], 1 - w);
        const forward = this.local.set(0, 0, 1).applyQuaternion(this.grip).y;
        const up = this.local.set(0, 1, 0).applyQuaternion(this.grip).y;
        const side = this.local.set(1, 0, 0).applyQuaternion(this.grip).y;
        const top =
          gap +
          0.166 * up +
          Math.max(0.182 * forward, -0.064 * forward) +
          0.052 * Math.abs(side);
        this.contact.y = Math.max(this.contact.y, top + 0.002);
      }
      this.brace(
        r,
        s,
        landing ? 1 : w,
        (0.78 + 0.48 * arc * (1 - reach) + 0.38 * step) * (landing ? w : 1),
      );
    }
  }
}
