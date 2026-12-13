import * as T from "three";
import type { Physics } from "../physics";
import { waters } from "../cartography/water/map";
import { stock } from "../cartography/water/habitat";
const V = T.Vector3;
type Stock = ReturnType<typeof stock>;
export function school(s: Stock, physics: Physics) {
  const center = new V(...s.h.at);
  const fish = s.fish
    .map((f) => ({
      ...f,
      p: new V(...f.at),
      v: new V(Math.cos(f.angle), 0, Math.sin(f.angle)),
      turns: 0,
    }))
    .filter((f) => physics.clearForFish(f.p));
  const seek = new V(),
    avoid = new V(),
    other = new V(),
    dir = new V(),
    probe = new V(),
    target = new V(),
    left = new V(),
    right = new V();
  let time = 0,
    acc = 0,
    moving = 0,
    deflections = 0;
  function tick(dt: number, eye: T.Vector3, q: number) {
    const d = eye.distanceTo(center);
    if (d > [20, 31, 46, 54][q]) {
      moving = 0;
      acc = 0;
      return;
    }
    moving = Math.ceil(fish.length * (d > 18 ? 0.42 : q === 0 ? 0.72 : 1));
    acc += dt;
    if (acc < (d > 18 ? 0.125 : 0.05) - 1e-8) return;
    const h = Math.min(acc, 0.13);
    acc = 0;
    time += h;
    for (let i = 0; i < moving; i++) {
      const f = fish[i],
        { p, v } = f;
      seek.set(0, 0, 0);
      avoid.set(0, 0, 0);
      let total = 0;
      for (let j = 0; j < moving; j++) {
        if (j === i) continue;
        const b = fish[j],
          d2 = p.distanceToSquared(b.p);
        if (d2 > 8.4) continue;
        other.subVectors(b.p, p);
        if (d2 < 0.57)
          avoid.addScaledVector(other, -0.79 / Math.max(0.058, d2));
        seek.addScaledVector(b.v, 0.64).addScaledVector(other, 0.26);
        total++;
      }
      const col = waters.sample(p, time),
        flow = col?.current;
      if (total) seek.divideScalar(total);
      seek.addScaledVector(v, 0.82).add(avoid);
      const radius = p.distanceTo(center),
        home = radius / s.h.radius;
      seek.addScaledVector(
        other.subVectors(center, p),
        0.035 + Math.max(0, home - 0.55) * 1.8,
      );
      if (flow) seek.addScaledVector(dir.set(flow.x, flow.y, flow.z), 0.22);
      const gap = eye.distanceTo(p);
      if (gap < 1.35)
        seek.addScaledVector(
          other.subVectors(p, eye),
          1.6 / Math.max(0.22, gap),
        );
      seek.y = (center.y - p.y) * 0.78 + Math.sin(time * 0.92 + f.phase) * 0.23;
      const speed =
        (f.special ? 0.53 : 0.83) + 0.15 * Math.sin(time * 0.67 + f.phase);
      dir.copy(v).normalize();
      const clearance = physics.ray(p, dir, 1.17);
      if (clearance < 1.16) {
        left.set(-dir.z, 0, dir.x).normalize();
        right.copy(left).negate();
        const best =
          physics.ray(p, left, 1.33) > physics.ray(p, right, 1.33)
            ? left
            : right;
        seek.addScaledVector(best, 1.9).addScaledVector(dir, -1.38);
        f.turns++;
        deflections++;
      }
      v.lerp(seek.normalize().multiplyScalar(speed), 1 - Math.exp(-h * 3.35));
      target.copy(p).addScaledVector(v, h);
      const w = waters.sample(target, time);
      if (w && w.body === s.b && w.depth > 0.97) {
        target.y = Math.max(
          w.bedY + 0.42,
          Math.min(w.surfaceY - 0.38, target.y),
        );
        other.subVectors(target, center).clampLength(0, s.h.radius);
        target.copy(center).add(other);
      }
      const valid = waters.sample(target, time);
      probe.subVectors(target, p);
      const len = probe.length();
      const blocked =
        !valid ||
        valid.body !== s.b ||
        valid.bedY > target.y - 0.34 ||
        target.y > valid.surfaceY - 0.29 ||
        valid.body.obstacles?.some(
          ([x, z, r]) => Math.hypot(x - target.x, z - target.z) < r + 0.22,
        ) ||
        !physics.clearForFish(target) ||
        (len > 0.0001 &&
          physics.ray(p, probe.normalize(), len + 0.28) < len + 0.274);
      if (blocked) {
        f.turns++;
        deflections++;
        v.set(-v.z, -0.5 * v.y, v.x)
          .addScaledVector(other.subVectors(center, p), 0.24)
          .clampLength(0, 1);
      } else p.copy(target);
    }
  }
  return {
    center,
    fish,
    tick,
    get moving() {
      return moving;
    },
    get deflections() {
      return deflections;
    },
  };
}
