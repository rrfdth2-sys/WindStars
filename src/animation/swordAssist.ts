import { Vector3 } from "three";
import type { Physics } from "../physics";
import type { Group } from "three";
import { clamp } from "../land";
import { drives } from "./beats";

type Candidate = { root: Group; hp: number };
type Drive = (typeof drives)[keyof typeof drives];
const down = new Vector3(0, -1, 0);
export const lockRange = 7;

// Targeting is in the actor frame. Never read camera yaw or move the capsule.
// All checks use the live collision world, including the final damage ray.
export class SwordAssist {
  target?: Group;
  private eye = new Vector3();
  private ray = new Vector3();
  private checkAt = 0;
  private turnLeft = 0;
  private delta = 0;
  private distance = 0;
  riseScale = 1;
  reset() {
    this.target = undefined;
    this.checkAt = this.turnLeft = this.distance = 0;
  }
  scan(
    phys: Physics,
    p: Vector3,
    yaw: number,
    foes: Candidate[],
    time: number,
    stick?: Vector3,
    commit = false,
  ) {
    if (!commit && time < this.checkAt) return;
    this.checkAt = time + 0.075;
    const manual = stick && stick.lengthSq() > 0.03;
    const facing = manual ? Math.atan2(-stick.x, -stick.z) : yaw;
    const minDot = Math.cos(((manual ? 26 : 52) * Math.PI) / 180);
    const x = -Math.sin(facing),
      z = -Math.cos(facing);
    this.eye.copy(p).y += 1;
    let best: Group | undefined,
      cost = Infinity;
    for (const { root, hp } of foes) {
      if (hp <= 0) continue;
      const d = this.ray.subVectors(root.position, this.eye);
      const range = Math.hypot(d.x, d.z);
      if (range > lockRange || range < 0.08 || Math.abs(d.y) > 1.5) continue;
      const dot = (x * d.x + z * d.z) / range;
      if (dot < minDot) continue;
      // Favour an existing opponent over a marginally better one, but allow
      // the stick to select another target without orbiting the camera.
      const score =
        range +
        (1 - dot) * (manual ? 24 : 5) -
        (this.target === root && !manual ? 0.95 : 0);
      if (score >= cost) continue;
      const length = d.length();
      if (phys.ray(this.eye, d.normalize(), length) < length - 0.04) continue;
      cost = score;
      best = root;
    }
    this.target = best;
  }
  commit(p: Vector3, yaw: number, drive?: Drive) {
    const target = this.target?.position;
    const length = target
      ? Math.hypot(target.x - p.x, target.z - p.z)
      : Infinity;
    this.distance = drive ? clamp(length - drive.stop, 0, drive.reach) : 0;
    // Reserve room for the first airborne pursuit after a point-blank launch.
    this.riseScale = clamp((length - 0.42) / 1.52);
    const angle = target ? Math.atan2(p.x - target.x, p.z - target.z) - yaw : 0;
    this.delta = Math.atan2(Math.sin(angle), Math.cos(angle));
    if (Math.abs(this.delta) < 0.00001) this.delta = 0;
    this.turnLeft = drive === drives.thrust ? 0.05 : 0.1;
  }
  turn(dt: number) {
    if (this.turnLeft <= 0) return 0;
    const angle = this.delta * Math.min(1, dt / this.turnLeft);
    this.turnLeft -= dt;
    this.delta -= angle;
    return angle;
  }
  private normal = new Vector3();
  supported(phys: Physics, p: Vector3) {
    this.eye.copy(p).y += 0.03;
    return phys.swordFloor(this.eye, 0.34, this.normal) !== undefined;
  }
  speed(
    phys: Physics,
    p: Vector3,
    look: Vector3,
    drive: Drive,
    left: number,
    dt: number,
  ) {
    // Integrate a sine pulse exactly, so even a short burst stops at the
    // chosen gap. Never spend unused travel after a wall or missing floor.
    const age = drive.duration - left - drive.delay;
    const phase = (s: number) => Math.cos(Math.PI * clamp(s / drive.pulse));
    let step = this.distance * 0.5 * (phase(age - dt) - phase(age));
    if (step <= 0) return 0;
    const target = this.target?.position;
    if (target)
      step = Math.min(
        step,
        Math.max(0, this.ray.subVectors(target, p).dot(look) - drive.stop),
      );
    this.eye.copy(p).y += 0.85;
    if (phys.ray(this.eye, look, step + 0.34) < step + 0.34) {
      this.distance = 0;
      return 0;
    }
    this.eye.addScaledVector(look, step + 0.27);
    if (phys.ray(this.eye, down, 1.31) >= 1.31) {
      this.distance = 0;
      return 0;
    }
    return step / dt;
  }
}
