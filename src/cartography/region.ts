import type { Feature, Point } from "./layout";
import type { Layer } from "../core/protocol";

// The core knows only survey data. Strokes, templates, catalogs and authoring
// history live under studio/ and are never imported from the game entry.
export type Bounds = [number, number, number, number]; // minX, minZ, maxX, maxZ
export const paints = {
  grass: 0x8abc6c,
  rock: 0x838094,
  earth: 0xc59768,
  sand: 0xf1d298,
};
export type Surface = keyof typeof paints;
export type Field = {
  bounds: Bounds;
  heights: (number | null)[];
  tints: Record<number, number>;
};
export type Way = {
  /** An opt-in footpath baked into the existing metre field, not a deck. */
  surface?: "earth-v1";
  /** Opt-in exterior timber profile; indices into this Way's own centreline. */
  span?: { profile: "bank-truss-v1"; ends: number[] };
  drape?: boolean;
  id: string;
  title: string;
  kind: "mountain" | "paving" | "path" | "timber" | "stone" | "suspension";
  width: number;
  color: number;
  support: number;
  points: Point[];
};
export type Structure = {
  id: string;
  title: string;
  kind: "inn" | "hall" | "lamp" | "platform";
  at: Point;
  scale: number;
  yaw: number;
  color: number;
};
export type Light = {
  at: Point;
  color: number;
  range: number;
  intensity: number;
};
export type Atmosphere = {
  layer: Layer;
  fogColor: number;
  fog: number;
  ambient: number;
  strength: number;
  lights: Light[];
};
export type District = {
  exterior?: import("./exterior").Exterior & {
    /** Trial-only terrain survey, NOT API-1 content-pack water. */
    tributary?: import("./water/tributary").Tributary;
  };
  caveStudy?: import("./geology").Study;
  id: string;
  title: string;
  start: Point;
  field: Field;
  features: Feature[];
  ways: Way[];
  structures: Structure[];
  atmosphere: Atmosphere[];
};
export function within(b: Bounds, x: number, z: number, pad = 0) {
  return (
    x >= b[0] + pad && z >= b[1] + pad && x <= b[2] - pad && z <= b[3] - pad
  );
}
export function indexOf(b: Bounds, x: number, z: number) {
  return (z - b[1]) * (b[2] - b[0] + 1) + x - b[0];
}
export function sample(
  field: Field,
  x: number,
  z: number,
  base: (x: number, z: number) => number,
) {
  const b = field.bounds;
  if (!within(b, x, z)) return base(x, z);
  const a = Math.floor(x),
    c = Math.floor(z),
    i = indexOf(b, a, c),
    w = b[2] - b[0] + 1;
  if (x === a && z === c) return field.heights[i] ?? base(x, z);
  const dx = x - a,
    dz = z - c;
  const h = (u: number, v: number) =>
    field.heights[i + u + w * v] ?? base(a + u, c + v);
  // Match Three.PlaneGeometry and the triangulated portal terrain, including
  // the diagonal; a bilinear interpolation would put props above sharp creases.
  return dx + dz <= 1
    ? h(0, 0) * (1 - dx - dz) + h(1, 0) * dx + h(0, 1) * dz
    : h(1, 1) * (dx + dz - 1) + h(1, 0) * (1 - dz) + h(0, 1) * (1 - dx);
}
