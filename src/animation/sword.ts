import { Quaternion, Vector3 } from "three";
import type { Physics } from "../physics";
import { ease, type Pose } from "./pose";
import type { MotionSample } from "./motion";
import type { PowerGrip } from "./powerGrip";

const X = new Vector3(1, 0, 0),
  Y = new Vector3(0, 1, 0);
const socket = new Vector3(0.296, -0.002, -0.135);
const stow = new Quaternion()
  .setFromAxisAngle(X, 1.83)
  .multiply(new Quaternion().setFromAxisAngle(Y, Math.PI / 2));
const grip = new Quaternion().setFromAxisAngle(X, -2.47);
export const graspAxis = Y.clone().applyQuaternion(grip);
const palm = new Vector3(0.002, -0.046, -0.017);
const travel = 1.085 - 0.24 + 0.042;
const chain = ["chest", "arm1", "fore1", "hand1"];

export class SwordMount {
  private a = new Quaternion();
  private b = new Quaternion();
  private q = new Quaternion();
  private guide = new Quaternion();
  private v = new Vector3();
  private axis = new Vector3();
  private origin = new Vector3();
  private before = [
    new Quaternion(),
    new Quaternion(),
    new Quaternion(),
    new Quaternion(),
  ];
  apply(rig: Pose, m: MotionSample, phys: Physics, power: PowerGrip, stream=0) {
    const bone = rig.get("blade"),
      hand = rig.get("hand1"),
      hip = rig.get("pelvis");
    const carrier = rig.find("scabbard");
    const w = m.draw;
    bone.scale.setScalar(1);
    carrier?.position.copy(socket);
    carrier?.quaternion.identity();
    if (!w) {
      const turn = hand
        .getWorldQuaternion(this.b)
        .invert()
        .multiply(hip.getWorldQuaternion(this.a));
      // Swing the belt hanger out past the raised knee and the moving fan.
      // Blade and sheath share one pivot throughout the transfer.
      if(carrier && (m.climbWeight || stream)) {
        // Pivot the entire sheathed pair into the slipstream below the
        // right wing. The two meshes must stay coaxial as the body rolls.
        carrier.rotation.set(.25*m.climbWeight+1.11*stream,.23*m.climbWeight+.063*stream,0,"YXZ");
        turn.multiply(carrier.quaternion);
      }
      bone.position.copy(
        hand.worldToLocal(hip.localToWorld(this.v.copy(socket))),
      );
      bone.quaternion.copy(turn).multiply(stow);
      return;
    }
    if (w === 1) {
      bone.position.copy(palm);
      bone.quaternion.copy(grip);
      power.finish(rig);
    } else {
      // One reversible path, including a second press during the return.
      // Catch the handle, slide straight until clear, THEN swing outboard.
      const catchGrip = ease(w / 0.23),
        slide = ease((w - 0.24) / 0.4);
      const free = ease((w - 0.64) / 0.36);
      if (free)
        for (let i = 0; i < 4; i++)
          this.before[i].copy(rig.get(chain[i]).quaternion);
      rig.rotate(
        "chest",
        catchGrip,
        -0.115 - 0.295 * slide,
        0.04 + 0.15 * slide,
        -0.05,
      );
      rig.rotate(
        "arm1",
        catchGrip,
        -0.025 + 1.61 * slide,
        -0.051 * slide,
        0.13 + 0.055 * slide,
      );
      rig.rotate("fore1", catchGrip, 0.25 - 0.12 * slide);
      rig.rotate("hand1", catchGrip, -0.23 + 0.17 * slide);
      const tilt = this.q.setFromAxisAngle(X, 0.35 * slide);
      const axis = this.axis
        .copy(Y)
        .applyQuaternion(stow)
        .applyQuaternion(tilt);
      const pos = hip.worldToLocal(hand.localToWorld(this.v.copy(palm)));
      pos.lerp(socket, 1 - catchGrip);
      if (carrier) {
        // Backdraw on the belt, in the pelvis frame. Freeze at the clear
        // point until the tip has swung past the mouth.
        const home = ease((w - 0.7) / 0.3);
        carrier.position
          .copy(pos)
          .addScaledVector(axis, travel * slide)
          .lerp(socket, home);
        carrier.quaternion.copy(tilt).slerp(this.a.identity(), home);
      }
      if (free)
        for (let i = 0; i < 4; i++) rig.orient(chain[i], free, this.before[i]);
      const turn = hand
        .getWorldQuaternion(this.b)
        .invert()
        .multiply(hip.getWorldQuaternion(this.a));
      if (catchGrip === 1) bone.position.copy(palm);
      else bone.position.copy(hand.worldToLocal(hip.localToWorld(pos)));
      bone.quaternion.copy(turn).multiply(tilt).multiply(stow);
      if (w < 0.8)
        power.draw(
          rig,
          bone.quaternion,
          catchGrip * (1 - ease((w - 0.64) / 0.16)),
        );
      if (free) {
        // Outside of the right arm, away from face and skirt.
        this.guide.setFromAxisAngle(Y, 1.38).multiply(stow).premultiply(turn);
        this.q.copy(this.guide).slerp(grip, free);
        bone.quaternion.slerp(this.guide, free).slerp(this.q, free);
        power.finish(rig);
      } else return;
    }
    if (!m.spiral.planted) {
      bone.getWorldPosition(this.origin);
      this.axis.copy(Y).applyQuaternion(bone.getWorldQuaternion(this.q));
      const max = phys.ray(this.origin, this.axis, 1.105);
      bone.scale.y = Math.max(0.15, (max - 0.02) / 1.085);
    }
  }
}
