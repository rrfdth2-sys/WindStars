import {
  basin,
  type Body,
  type Position,
  type WaterPlan,
  type XYZ,
} from "./schema";
const { min, max, hypot, sin, cos, sqrt, abs } = Math;
const sat = (x: number) => max(0, min(1, x));
const ease = (x: number) => {
  let t = sat(x);
  return t * t * (3 - 2 * t);
};
export const gravity = 9.81;
export const windX = (time: number, z: number) =>
  sin(time * 0.7 + z * 0.07) * 1.75;
export function dropAt(b: Pick<Body,"points">, fraction: number) {
  const [[x, y, z], [X, Y, Z]] = b.points,
    t = sat(fraction),
    height = y - Y;
  const duration = sqrt((2 * height) / gravity),
    elapsed = t * duration;
  return {
    x: x + (X - x) * t,
    y: y - height * t * t,
    z: z + (Z - z) * t,
    elapsed,
    duration,
    velocity: {
      x: (X - x) / duration,
      y: -gravity * elapsed,
      z: (Z - z) / duration,
    },
  };
}
export function inside(x: number, z: number, points: XYZ[]) {
  let hit = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [a, , b] = points[i],
      [u, , v] = points[j];
    if (b > z !== v > z && x < ((u - a) * (z - b)) / (v - b) + a) hit = !hit;
  }
  return hit;
}
type Section = {
  dx: number;
  dz: number;
  l: number;
  a: XYZ;
  b: XYZ;
  grade: number;
  turn: number;
};
function sections(b: Body) {
  const r: Section[] = [];
  for (let i = 1; i < b.points.length; i++) {
    const a = b.points[i - 1],
      p = b.points[i],
      ux = p[0] - a[0],
      uz = p[2] - a[2],
      l = hypot(ux, uz);
    r.push({
      dx: ux / l,
      dz: uz / l,
      l,
      a,
      b: p,
      grade: (a[1] - p[1]) / l,
      turn: 0,
    });
  }
  for (const [i, s] of r.entries()) {
    const f = r[max(i - 1, 0)],
      g = r[min(i + 1, r.length - 1)];
    s.turn = f.dx * g.dz - f.dz * g.dx;
  }
  return r;
}
export type Column = {
  body: Body;
  surfaceY: number;
  bedY: number;
  depth: number;
  current: Position;
  energy: number;
  impact: number;
};
export type ResolveBed = (b: Body, x: number, z: number) => number | undefined;
// Polyline current is projected into local tangent/normal coordinates.
// Prevent sampling a river from a tunnel, or a lake from the island overhead.
export function createField(
  plan: WaterPlan,
  resolve: ResolveBed = () => undefined,
) {
  const falls = plan.bodies.filter((b) => b.kind === "waterfall");
  const zones = plan.bodies
    .filter((b) => b.kind !== "waterfall")
    .map((body) => {
      const r = basin(body) ? 0 : body.width * 0.5;
      const xs = body.points.map((p) => p[0]),
        zs = body.points.map((p) => p[2]),
        ys = body.points.map((p) => p[1]);
      return {
        body,
        r,
        arcs: r ? sections(body) : [],
        x0: min(...xs) - r,
        x1: max(...xs) + r,
        z0: min(...zs) - r,
        z1: max(...zs) + r,
        y0: min(...ys) - body.depth - 0.55,
        y1: max(...ys),
        hits: falls.filter((f) => f.next === body.id),
      };
    });
  function sample(p: Position, time = 0, above = 0.1): Column | null {
    const { x, y, z } = p;
    if (!Number.isFinite(x + y + z + time + above)) return null;
    for (const { body: b, r, arcs, x0, x1, z0, z1, y0, y1, hits } of zones) {
      if (x < x0 || x > x1 || z < z0 || z > z1 || y < y0 || y > y1 + above)
        continue;
      let surfaceY = b.points[0][1],
        dx = b.direction[0],
        dz = b.direction[1],
        along = 1,
        bank = 0,
        grade = 0,
        bend = 0;
      if (r) {
        let best = Infinity,
          arc: Section | undefined,
          t = 0;
        for (const s of arcs) {
          const ux = x - s.a[0],
            uz = z - s.a[2],
            len = sat((s.dx * ux + s.dz * uz) / s.l);
          const d = (ux - len * s.l * s.dx) ** 2 + (uz - len * s.l * s.dz) ** 2;
          if (d < best) {
            arc = s;
            best = d;
            t = len;
          }
        }
        if (!arc || best > r * r) continue;
        surfaceY = arc.a[1] + (arc.b[1] - arc.a[1]) * t;
        bank = ((z - arc.a[2]) * arc.dx - (x - arc.a[0]) * arc.dz) / r;
        grade = arc.grade;
        bend = arc.turn * bank;
        dx = arc.dx;
        dz = arc.dz;
        if (b.next && arc === arcs[arcs.length - 1])
          along = 0.14 + 0.86 * ease((1 - t) * 1.45);
      } else if (!inside(x, z, b.points)) continue;
      if (y > surfaceY + above) continue;
      const bedY =
        resolve(b, x, z) ??
        surfaceY - b.depth * (b.bed === "profile" ? 1 - 0.78 * bank * bank : 1);
      const depth = surfaceY - bedY;
      if (!Number.isFinite(depth) || depth <= 0.009 || y < bedY - 0.15)
        continue;
      const l = hypot(dx, dz);
      dx /= l;
      dz /= l;
      const depthGain = 0.25 + 0.75 * ease(depth / max(0.45, b.depth * 0.68));
      const shear = 0.63 + 0.37 * ease((y - bedY) / max(0.2, depth));
      const speed = min(
        2.05,
        (b.speed + sqrt(gravity * grade) * 0.6) *
          along *
          depthGain *
          shear *
          (1 - 0.48 * bank * bank) *
          max(0.55, 1 - 0.34 * bend),
      );
      let vx = dx * speed,
        vz = dz * speed,
        vy = 0,
        energy = abs(bend) * 0.24,
        impact = 0;
      if (!r) {
        vx += windX(time, z) * b.wave * 0.19 * shear;
        vz += cos(time * 0.8 + x * 0.3) * b.wave * 0.13;
      }
      for (const [a, c, radius] of b.obstacles ?? []) {
        const u = x - a,
          v = z - c,
          d = max(0.001, hypot(u, v)),
          gain = 1 - ease((d - radius) / (radius * 2.85));
        if (!gain) continue;
        const toward = (vx * u + vz * v) / d,
          wake = max(0, (dx * u + dz * v) / d);
        const swirl = sin(time * 2.8 + d * 4) * 0.23 * gain * wake;
        vx -= (gain * toward * u) / d + dz * swirl;
        vz -= (gain * toward * v) / d - dx * swirl;
        energy += gain * (0.3 + 0.65 * wake);
      }
      for (const f of hits) {
        const [a, , c] = f.points[1],
          u = x - a,
          v = z - c,
          d = hypot(u, v),
          m = max(0.25, d);
        const [ox, oz] = f.direction,
          len = hypot(ox, oz);
        const wash = 1 - ease(d / (f.width * 2.7));
        const strength = wash * min(1.55, f.speed) * (0.4 + 0.6 * shear);
        vx += strength * ((0.55 * u) / m + (0.76 * ox) / len);
        vz += strength * ((0.55 * v) / m + (0.76 * oz) / len);
        impact = max(impact, 1 - ease(d / (f.width * 0.72)));
        vy -= 0.72 * impact * ease((y - bedY) / 2);
        energy += wash;
      }
      const k = min(1, 2.1 / max(0.001, hypot(vx, vz)));
      return {
        body: b,
        surfaceY,
        bedY,
        depth,
        current: { x: vx * k, y: max(-0.72, vy), z: vz * k },
        energy: sat(energy),
        impact,
      };
    }
    return null;
  }
  return { plan, sample, falls };
}
