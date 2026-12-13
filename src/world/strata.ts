import { cleared } from "../cartography/active";
import { cablePlaza, cellAt, underground } from "../cartography/cells";
import type { Layer } from "../core/protocol";
export type Position = { x: number; y: number; z: number };
export const lodge = { x: 61, y: 6.5, z: 107 };
export const mineX = -144;
export const poolY = -27;
export const mouth = (x: number, z: number) =>
  !!cellAt(x, z)?.open || (Math.abs(x - mineX) < 3 && z < -38 && z > -56);
export const atMouth = (x: number, z: number) =>
  Math.abs(x - mineX) < 5 && z < -36 && z > -58;
export const plotsClear = (x: number, z: number) =>
  cablePlaza(x, z) ||
  cleared(x, z) ||
  !!cellAt(x, z)?.open ||
  lane(x, z) < 2.4 ||
  atMouth(x, z) ||
  (Math.abs(x - lodge.x) < 8.7 && Math.abs(z - lodge.z) < 9.5);
// South to north cross-section, distance north of z=0, walking surface and half width.
export const sections = [
  [38, 8.3, 3],
  [56, -0.7, 3],
  [74, -9.7, 3],
  [79, -9.7, 10],
  [103, -9.7, 10],
  [108, -9.7, 4],
  [142, -26, 4],
  [147, -26, 10],
  [161, -33, 10],
  [175, -33, 10],
  [189, -26, 10],
  [206, -26, 10],
] as const;
export function depthRegion(p: Position): Layer | null {
  const link = underground(p);
  if (link) return link.layer;
  const d = -p.z;
  if (d < 38 || d > 206.2 || Math.abs(p.x - mineX) > 10.2) return null;
  for (let i = 1; i < sections.length; i++) {
    const [a, h, w] = sections[i - 1],
      [b, k, v] = sections[i];
    if (d > b + 0.01) continue;
    const t = (d - a) / (b - a);
    if (
      Math.abs(p.x - mineX) > w + (v - w) * t + 0.1 ||
      p.y < h + (k - h) * t - 0.5
    )
      return null;
    const ceiling =
      d < 56
        ? 8.29
        : d < 74
          ? 5.6
          : d < 108
            ? 1.1
            : d < 142
              ? h + (k - h) * t + 7
              : -14;
    if (p.y >= ceiling) return null;
    return d >= 126 ? "L-2" : "L-1";
  }
  return null;
}
export function pool(p: Position) {
  // Authored river volume, not a global Y-plane: surface players directly overhead stay dry.
  const c = cellAt(p.x, p.z);
  if (
    c?.id === "drowned-river" &&
    c.floor(p.x, p.z) <= poolY &&
    p.y >= c.floor(p.x, p.z) - 0.12 &&
    p.y <= poolY + 0.1
  )
    return { surfaceY: poolY };
  return p.y <= poolY + 0.1 &&
    p.y >= -33.1 &&
    p.z <= -149 &&
    p.z >= -187 &&
    Math.abs(p.x - mineX) <= 10
    ? { surfaceY: poolY }
    : null;
}
export const belowIds = {
  "L-1": "windstars.base.selenite",
  "L-2": "windstars.base.abyss",
} as const;
export const homeId = "windstars.base.hearth";
export function below(p: Position) {
  const layer = depthRegion(p);
  return layer === "L-1" || layer === "L-2" ? belowIds[layer] : null;
}
// Set out the village lane independently of the original tree distribution.
const waypoints = [
  [39, 86],
  [47, 96],
  [50, 110],
  [53, 116],
  [82, 116],
];
export function lane(x: number, z: number) {
  if (x < 35 || x > 86 || z < 82 || z > 120) return Infinity;
  let best = Infinity;
  for (let i = 1; i < waypoints.length; i++) {
    const [a, b] = waypoints[i - 1],
      u = waypoints[i][0] - a,
      v = waypoints[i][1] - b;
    const t = Math.max(
      0,
      Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v)),
    );
    best = Math.min(best, Math.hypot(x - a - u * t, z - b - v * t));
  }
  return best;
}
