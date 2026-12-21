import { Euler, MathUtils, Object3D, Quaternion, Vector3 } from "three";
import { clamp } from "../land";

// Clip sampling owns the base pose. Restore it before AnimationMixer.update:
// Three may skip writing an unchanged track (including held one-shots).
export class Pose {
  private bones = new Map<string, Object3D>();
  private saved = new Map<Object3D, Quaternion>();
  private target = new Quaternion();
  private angles = new Euler();
  private base = new Vector3();
  readonly ankleHeight: number;
  constructor(actor: Object3D) {
    actor.traverse((n) => {
      if (n.name) this.bones.set(n.name, n);
    });
    this.base.copy(this.get("pelvis").position);
    // Bind pose, before the mixer adds pelvis bounce or IK.
    this.ankleHeight = this.base.y + this.get("thigh1").position.y
      + this.get("calf1").position.y + this.get("foot1").position.y;
  }
  find(name:string){ return this.bones.get(name); }
  get(name: string) {
    const joint = this.bones.get(name);
    if (!joint) throw Error("Missing Liora joint " + name);
    return joint;
  }
  restore() {
    for (const [bone, q] of this.saved) bone.quaternion.copy(q);
    this.get("pelvis").position.copy(this.base);
  }
  sample() {
    this.base.copy(this.get("pelvis").position);
    for (const [bone, q] of this.saved) q.copy(bone.quaternion);
  }
  rotate(name: string, w: number, x: number, y = 0, z = 0) {
    this.orient(name,w,this.target.setFromEuler(this.angles.set(x,y,z)));
  }
  orient(name:string,w:number,target:Quaternion) {
    if (w <= 0) return;
    const bone = this.get(name);
    if (!this.saved.has(bone)) this.saved.set(bone, bone.quaternion.clone());
    bone.quaternion.slerp(target,clamp(w));
  }
}

export const ease = (v: number) => MathUtils.smoothstep(v, 0, 1);
export const sides = [-1, 1] as const;
