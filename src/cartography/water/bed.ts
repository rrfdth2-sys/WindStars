import { baseWater } from "./catalog";
import type { WaterPlan } from "./schema";
const { max, min, sqrt } = Math;
const ease = (x: number) => {
  const t = min(1, max(0, x));
  return t * t * (3 - 2 * t);
};
// Deform only submerged survey cells. Both land.ts display tiles and
// Physics.stream heightfields read this same height function.
export function bedBrushes(plan: WaterPlan) {
  const cuts = (plan.relief ?? []).map((c) => {
    const x = c.points.map((p) => p[0]),
      z = c.points.map((p) => p[2]),
      r = c.width / 2;
    return {
      c,
      r,
      x0: min(...x) - r,
      x1: max(...x) + r,
      z0: min(...z) - r,
      z1: max(...z) + r,
    };
  });
  return function (x: number, z: number, h: number) {
    if (h >= -0.84) return h;
    for (const { c, r, x0, x1, z0, z1 } of cuts) {
      if (x < x0 || x > x1 || z < z0 || z > z1) continue;
      let minSq = r * r,
        y = h;
      for (let j = 1; j < c.points.length; j++) {
        const [a, m, b] = c.points[j - 1],
          [u, n, v] = c.points[j];
        const dx = u - a,
          dz = v - b,
          t = min(
            1,
            max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)),
          );
        const d = (x - a - t * dx) ** 2 + (z - b - t * dz) ** 2;
        if (d < minSq) {
          minSq = d;
          y = m + (n - m) * t;
        }
      }
      const u = sqrt(minSq) / r;
      const slope = ease((u - 0.26) / 0.48),
        fade = 1 - ease((u - 0.72) / 0.28);
      const bed = y + (h + c.shoulder - y) * slope;
      h += (min(-1.12, bed) - h) * fade * ease((-h - 0.84) / 2.5);
    }
    return h;
  };
}
export const sculptBed = bedBrushes(baseWater);
