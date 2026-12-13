import { routes, tunnels, type Feature } from "./layout";
import type { Layer } from "../core/protocol";

// Rasterise surveyed centre lines into metre cells. Intersections are a
// union, never two closed tubes superimposed over one another.
type Cell = {
  x: number;
  z: number;
  id: string;
  floor: (x: number, z: number) => number;
  layer: Layer;
  height: number;
  open: boolean;
  shaft?: number;
  exit?: boolean;
};
export const cells = new Map<number, Cell>();
const key = (x: number, z: number) => Math.floor(x) * 1024 + Math.floor(z);
export const cellAt = (x: number, z: number) => cells.get(key(x, z));
const groundCable = routes.find(
  (f) =>
    f.id === "ridge-cable" && f.kind === "cable" && f.points[0][3] === "L0",
)?.points[0];
export function cablePlaza(x: number, z: number, pad = 0) {
  return (
    !!groundCable &&
    Math.abs(x - groundCable[0]) < 5.6 + pad &&
    z > groundCable[2] - 9.4 - pad &&
    z < groundCable[2] + 8.3 + pad
  );
}
const cuts: { x: number; z: number; size: number; y: number }[] = [];
function add(f: Feature, i: number) {
  const [a, h, b, L] = f.points[i - 1],
    [c, k, d, M] = f.points[i],
    w = (f.width ?? 4) / 2;
  const u = Math.sign(c - a),
    v = Math.sign(d - b),
    len = Math.abs(c - a) + Math.abs(d - b);
  const fraction = (x: number, z: number) =>
    Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / len));
  const floor = (x: number, z: number) => h + (k - h) * fraction(x, z);
  const portal = f.kind === "portal";
  if (portal) cuts.push({ x: c, z: d, size: w + 1, y: k });
  for (let x = Math.min(a, c) - w; x < Math.max(a, c) + w; x++)
    for (let z = Math.min(b, d) - w; z < Math.max(b, d) + w; z++) {
      // The permanent gallery owns the west half of each junction.
      if (
        x < -134 &&
        x >= -154 &&
        ((z >= -103 && z < -79) || (z >= -206 && z < -189))
      )
        continue;
      const t = fraction(x + 0.5, z + 0.5),
        open = portal && (1 - t) * len < 16;
      const old = cellAt(x, z);
      if (old && !portal && h === k) continue;
      cells.set(key(x, z), {
        x,
        z,
        id: f.id,
        floor,
        height: f.height ?? 4.8,
        open,
        exit: portal && t === 1,
        layer: portal ? L : t < 0.5 ? L : M,
      });
    }
}
for (const f of tunnels) for (let i = 1; i < f.points.length; i++) add(f, i);
for (const f of routes)
  if (f.kind === "lift" && f.points[0][3].startsWith("L-")) {
    const [[x, y, z, l], [, top]] = f.points;
    cuts.push({ x, z, size: 5, y: top - 0.12 });
    for (let i = x - 3; i < x + 3; i++)
      for (let j = z - 2; j < z + 2; j++) {
        cells.set(key(i, j), {
          x: i,
          z: j,
          id: f.id,
          floor: () => y - 0.16,
          layer: l,
          height: top - y + 0.1,
          open: true,
          shaft: top,
        });
      }
  }
for (const f of routes)
  if (f.kind === "cable" && f.points[0][3] === "L0") {
    const [x, y, z] = f.points[0];
    cuts.push({ x, y: y - 0.19, z: z + 1.8, size: 4.2 });
    // Keep Build 9's waiting area walkable for existing ground saves.
    if (f.id === "ridge-cable")
      cuts.push({ x: 51, y: 3.23, z: 83.8, size: 4.2 });
  }
export function underground(p: { x: number; y: number; z: number }) {
  const c = cellAt(p.x, p.z);
  if (!c || c.exit) return null;
  const dy = p.y - c.floor(p.x, p.z);
  if (
    dy < -0.5 ||
    dy >=
      (c.shaft ? c.height - 0.46 : c.open ? Math.min(2.8, c.height) : c.height)
  )
    return null;
  return c;
}
export function earthwork(x: number, z: number, h: number) {
  for (const s of cuts) {
    const t = Math.max(
      0,
      Math.min(
        1,
        (Math.max(Math.abs(x - s.x), Math.abs(z - s.z)) - s.size) / 3,
      ),
    );
    if (t < 1) return s.y + (h - s.y) * t;
  }
  return h;
}
export function perforated(x: number, z: number, size: number) {
  if (x <= -147 && x + size >= -141 && z <= -38 && z + size >= -56) return true;
  for (const c of cells.values())
    if (c.open && c.x >= x && c.x < x + size && c.z >= z && c.z < z + size)
      return true;
  return false;
}
