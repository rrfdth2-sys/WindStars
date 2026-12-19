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
const across = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -1.55);
const grip = new Quaternion().setFromAxisAngle(X, -2.47);
export const graspAxis = Y.clone().applyQuaternion(grip);
const palm = new Vector3(0.002, -0.046, -0.017);

// One skinned joint. The scabbard and hand are moving reference frames.
// Recompute the local transform from the final sampled bones, even when paused.
export class SwordMount {
  private a = new Quaternion();
  private b = new Quaternion();
  private q = new Quaternion();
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
      if (w < 0.45)
        bone.quaternion
          .copy(turn)
          .multiply(this.q.copy(stow).slerp(across, w / 0.45));
      else
        bone.quaternion
          .copy(turn)
          .multiply(across)
          .slerp(grip, (w - 0.45) / 0.55);
    }
    // Limit only the rendered reach near scenery. No change to player movement.
    bone.scale.setScalar(1);
    if (w > 0) {
      bone.getWorldPosition(this.origin);
      this.axis.copy(Y).applyQuaternion(bone.getWorldQuaternion(this.q));
      const max = phys.ray(this.origin, this.axis, 1.105);
      bone.scale.y = Math.max(0.15, (max - 0.02) / 1.085);
    }
  }
}
