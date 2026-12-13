import { CatmullRomCurve3, Vector3 } from "three";
import type { Point, Feature } from "./layout";
import type { Way } from "./region";
export const isBridge = (way: Pick<Way, "kind">) =>
  ["timber", "stone", "suspension"].includes(way.kind);
const mm = (v: number) => Math.round(v * 1000) / 1000;
export function trace(nodes: Point[], tension = 0.5, step = 0.65): Point[] {
  const curve = new CatmullRomCurve3(
    nodes.map(([x, y, z]) => new Vector3(x, y, z)),
    false,
    "catmullrom",
    tension,
  );
  const out: Point[] = [];
  // Include every surveyed node exactly, including transfer points and loops.
  for (let a = 1; a < nodes.length; a++) {
    const [x, y, z, layer] = nodes[a - 1],
      [u, v, w, l] = nodes[a],
      n = Math.max(2, Math.ceil(Math.hypot(u - x, v - y, w - z) / step));
    for (let i = 0; i < n; i++) {
      const p = curve.getPoint((a - 1 + i / n) / (nodes.length - 1));
      out.push([mm(p.x), mm(p.y), mm(p.z), i / n < 0.5 ? layer : l]);
    }
  }
  out.push([...nodes.at(-1)!]);
  return out;
}
export const distance = (a: Point, b: Point) =>
  Math.hypot(a[0] - b[0], a[2] - b[2]);
export function onSpan(x: number, z: number, a: Point, b: Point) {
  const dx = b[0] - a[0],
    dz = b[2] - a[2],
    d = dx * dx + dz * dz || 1;
  const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[2]) * dz) / d));
  return {
    d: Math.hypot(x - a[0] - dx * t, z - a[2] - dz * t),
    t,
    y: a[1] + (b[1] - a[1]) * t,
  };
}
export function track(f: Feature) {
  return f.curve !== undefined ? trace(f.points, f.curve) : f.points;
}
export function edges(way: Way) {
  return way.points.map(([x, y, z, layer], i, p) => {
    const a = p[Math.max(0, i - 1)],
      b = p[Math.min(p.length - 1, i + 1)];
    const k = (way.width * 0.5) / (distance(a, b) || 1);
    return [-1, 1].map(
      (s) =>
        [
          x - s * (b[2] - a[2]) * k,
          y,
          z + s * (b[0] - a[0]) * k,
          layer,
        ] as Point,
    );
  });
}
