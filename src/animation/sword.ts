import { Quaternion, Vector3 } from "three";
import type { Physics } from "../physics";
import { ease, type Pose } from "./pose";
import type { MotionSample } from "./motion";

const X = new Vector3(1, 0, 0),
  Y = new Vector3(0, 1, 0);
// Turn the guard flat against the hip, clear of the resting hand.
const stow = new Quaternion()
  .setFromAxisAngle(X, 1.83)
  .multiply(new Quaternion().setFromAxisAngle(Y, Math.PI / 2));
const across = new Quaternion()
  .setFromAxisAngle(Y, -0.45)
  .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -1.55))
  .multiply(new Quaternion().setFromAxisAngle(Y, 1.45));
const grip = new Quaternion().setFromAxisAngle(X, -2.47);
export const graspAxis = Y.clone().applyQuaternion(grip);
const palm = new Vector3(0.002, -0.046, -0.017);

// One skinned joint. The scabbard and hand are moving reference frames.
// Recompute the local transform from the final sampled bones, even when paused.
export class SwordMount {
  private a = new Quaternion();
  private b = new Quaternion();
  private q = new Quaternion();
  private guide = new Quaternion();
  private aim = new Vector3();
  private v = new Vector3();
  private axis = new Vector3();
  private origin = new Vector3();
  apply(rig: Pose, m: MotionSample, phys: Physics) {
    const bone = rig.get("blade"),
      hand = rig.get("hand1"),
      hip = rig.get("pelvis");
    const w = ease(m.draw);
    if (w === 1) {
      bone.position.copy(palm);
      bone.quaternion.copy(grip);
    } else {
      const a = hip.getWorldQuaternion(this.a);
      const inv = hand.getWorldQuaternion(this.b).invert();
      hip.localToWorld(this.v.set(0.296, -0.002, -0.135));
      hand.worldToLocal(this.v);
      bone.position.copy(this.v).lerp(palm, w);
      const turn = inv.multiply(a);
      if (!w) {
        bone.quaternion.copy(turn).multiply(stow);
        bone.scale.setScalar(1);
        return;
      }
      // Interpolate roll along a spherical quadratic through the hip guide.
      this.guide.copy(turn).multiply(across);
      bone.quaternion.copy(turn).multiply(stow);
      // Blend the blade axis separately from its roll, so the guard's
      // half turn cannot dip the tip toward the ground during the draw.
      // Keep the guide dominant until the fingers have almost closed.
      const aim = this.aim
        .copy(Y)
        .applyQuaternion(bone.quaternion)
        .multiplyScalar((1 - w) ** 2)
        .addScaledVector(
          this.axis.copy(Y).applyQuaternion(this.guide),
          4 * w * (1 - w),
        )
        .addScaledVector(graspAxis, w * w * w);
      this.q.copy(this.guide).slerp(grip, w);
      bone.quaternion.slerp(this.guide, w).slerp(this.q, w);
      this.axis.copy(Y).applyQuaternion(bone.quaternion);
      if (aim.lengthSq() > 1e-8)
        bone.quaternion.premultiply(
          this.q.setFromUnitVectors(this.axis, aim.normalize()),
        );
    }
    // Limit only the rendered reach near scenery. No change to player movement.
    bone.scale.setScalar(1);
    if (w > 0 && !m.spiral.planted) {
      bone.getWorldPosition(this.origin);
      this.axis.copy(Y).applyQuaternion(bone.getWorldQuaternion(this.q));
      const max = phys.ray(this.origin, this.axis, 1.105);
      bone.scale.y = Math.max(0.15, (max - 0.02) / 1.085);
    }
  }
}
