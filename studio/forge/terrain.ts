import {
  indexOf,
  paints,
  sample,
  within,
  type Field,
  type Surface,
} from "../../src/cartography/region";
import { sculptExterior } from "./exterior";
import { edgeDistance,insideRing,LEGACY_EDGE } from "../../src/cartography/exterior";
import { height } from "../../src/land";
import type { Area, Brush } from "./spec";
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => v * v * (3 - 2 * v);
export const mm = (v: number) => Math.round(v * 1000) / 1000;
export function sculpt(area: Area, base = height) {
  const bounds = area.bounds,
    [left, north, right, south] = bounds;
  const field: Field = {
    bounds,
    heights: Array((right - left + 1) * (south - north + 1)).fill(null),
    tints: {},
  };
  const exterior=area.exterior;
  if (exterior) sculptExterior(exterior,area.seed,field,base);
  const inside=(x:number,z:number,r=0)=>within(bounds,x,z,r) && (!exterior ||
    (insideRing(exterior.ring,x,z)&&(!r||edgeDistance(exterior.ring,x,z)>=r)));
  const y = (x: number, z: number) => sample(field, x, z, base);
  const material = (x: number, z: number): Surface => {
    const tint = field.tints[indexOf(bounds, Math.round(x), Math.round(z))];
    return (
      (Object.keys(paints) as Surface[]).find((k) => paints[k] === tint) ??
      (y(x, z) < 2 ? "sand" : "grass")
    );
  };
  const grade = (x: number, z: number) =>
    Math.hypot(y(x + 0.5, z) - y(x - 0.5, z), y(x, z + 0.5) - y(x, z - 0.5));
  function stroke(b: Brush) {
    const { x: a, z: c, value: v, radius: r, inner = 0, kind } = b;
    const [u, w] = b.end ?? [a, c],
      dx = u - a,
      dz = w - c;
    const angle = ((b.angle ?? 0) * Math.PI) / 180,
      ca = Math.cos(angle),
      sa = Math.sin(angle);
    const stretch = b.stretch ?? 1,
      span = Math.ceil(r * Math.max(1, stretch));
    const pending = new Map<number, number>();
    for (
      let z = Math.max(north + 1, Math.floor(Math.min(c, w) - span));
      z <= Math.min(south - 1, Math.ceil(Math.max(c, w) + span));
      z++
    ) {
      for (
        let x = Math.max(left + 1, Math.floor(Math.min(a, u) - span));
        x <= Math.min(right - 1, Math.ceil(Math.max(a, u) + span));
        x++
      ) {
        // The original seam, shading samples and perimeter apron are immutable.
        if(exterior && (!inside(x,z) || Math.max(Math.abs(x),Math.abs(z))<=LEGACY_EDGE+2))continue;
        const t = clamp(
          ((x - a) * dx + (z - c) * dz) / (dx * dx + dz * dz || 1),
        );
        const X = x - a - t * dx,
          Z = z - c - t * dz,
          along = X * ca + Z * sa;
        const d = Math.hypot(along / stretch, Z * ca - X * sa) / r;
        if (d >= 1) continue;
        const i = indexOf(bounds, x, z),
          h = y(x, z);
        const alpha = ease(clamp((1 - d) / (1 - inner)));
        let goal = h;
        switch (kind) {
          case "raise":
          case "hill":
            goal = h + v;
            break;
          case "lower":
          case "basin":
            goal = h - Math.abs(v);
            break;
          case "level":
            goal = v;
            break;
          case "smooth":
            goal =
              h +
              (0.25 * (y(x + 1, z) + y(x - 1, z) + y(x, z + 1) + y(x, z - 1)) -
                h) *
                clamp(v);
            break;
          case "peak":
            goal =
              h +
              v *
                (1 - d) *
                (1 + 0.09 * Math.cos(x * 0.71 + z * 0.31) * Math.sin(z * 0.4));
            break;
          case "gorge":
            goal = h - Math.abs(v) * ease(clamp((1 - d) * 2));
            break;
          case "cliff":
            goal = h + v * ease(clamp(along / 2 + 0.5));
            break;
          case "slope":
            goal = h + v * (b.end ? t : along / r);
            break;
          // The world already has a water plane at Y=0. Excavate the bank
          // rather than spawning a second water simulation.
          case "lake":
          case "river":
            goal = Math.min(h, -Math.abs(v));
            break;
          case "shore":
            goal = v;
            break;
        }
        if (kind !== "paint") pending.set(i, mm(h + (goal - h) * alpha));
        const mat =
          b.material ??
          (kind === "shore"
            ? "sand"
            : kind === "gorge" || kind === "cliff"
              ? "rock"
              : undefined);
        if (mat && alpha >= 0.24) field.tints[i] = paints[mat];
      }
    }
    for (const [i, n] of pending) field.heights[i] = n;
  }
  for (const b of area.strokes) stroke(b);
  return {
    field,
    y,
    material,
    grade,
    inside,
  };
}
export type Terrain = ReturnType<typeof sculpt>;
