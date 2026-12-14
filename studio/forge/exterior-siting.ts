import type { Terrain } from "./terrain";
import type { Way } from "../../src/cartography/region";
import type { XZ } from "../../src/cartography/exterior";
import { onSpan } from "../../src/cartography/paths";
import type { Channel } from "./exterior";

/** Forge site screening only. No builders, mesh, colliders, savedata, or cuts.
 * All distances in metres, yaw in degrees (+Z towards +X), right-handed Y up.
 * Envelope/door dimensions come from the external asset audit, not prefab defaults. */
export interface LotShape {
  width: number;
  depth: number;
  bottom: number;
  floor: number;
  doorX: number;
  stepWidth: number;
  visibleX: number;
  visibleZ: number;
}
export type Lot = { id: string; model: string; center: XZ; yaw: number };
export const localXZ = ([cx, cz]: XZ, yaw: number) => {
  const a = (yaw * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a);
  return (x: number, z: number): XZ => [cx + c * x + s * z, cz - s * x + c * z];
};
export function roadNear(ways: Way[], x: number, z: number) {
  let best = { edge: Infinity, x: 0, z: 0, id: "" };
  for (const w of ways)
    for (let i = 1; i < w.points.length; i++) {
      const a = w.points[i - 1],
        b = w.points[i];
      const { d, t } = onSpan(x, z, a, b),
        edge = d - w.width / 2;
      if (edge < best.edge)
        best = {
          id: w.id,
          edge,
          x: a[0] + (b[0] - a[0]) * t,
          z: a[2] + (b[2] - a[2]) * t,
        };
    }
  return best;
}
/** Positive setback is outside the DESIGN bankfull envelope, not sampled S4 water. */
export function bankDistance(c: Channel, x: number, z: number) {
  let best = {
    outside: Infinity,
    distance: Infinity,
    level: 0,
    span: -1,
    half: 0,
    fraction: 0,
  };
  for (let i = 1; i < c.points.length; i++) {
    const [x0, y0, z0] = c.points[i - 1],
      [x1, y1, z1] = c.points[i];
    const { d, t } = onSpan(x, z, [x0, y0, z0, "L0"], [x1, y1, z1, "L0"]);
    const s = c.sections[i - 1],
      e = c.sections[i];
    const h = (key: keyof typeof s) => s[key] + (e[key] - s[key]) * t;
    const half = h("bottomWidth_m") / 2 + h("bankfullDepth_m") * h("sideSlope");
    if (d - half < best.outside)
      best = {
        outside: d - half,
        distance: d,
        level: h("bedY") + h("bankfullDepth_m"),
        span: i - 1,
        half,
        fraction: t,
      };
  }
  return best;
}
/** Feasible vertical interval of the unmodified building, never grading a lot.
 * Check all edges and each surface on a grid at most 25 cm apart. */
export function assessSeat(t: Terrain, lot: Lot, shape: LotShape) {
  const to = localXZ(lot.center, lot.yaw);
  const { width, depth, bottom, floor, doorX, stepWidth } = shape;
  const halfW = width / 2 + 0.08,
    halfD = depth / 2 + 0.08,
    apron = depth / 2 + 0.5,
    top = floor - 0.12;
  if (
    ![
      width,
      depth,
      bottom,
      floor,
      doorX,
      stepWidth,
      ...lot.center,
      lot.yaw,
    ].every(Number.isFinite) ||
    width <= 0 ||
    depth <= 0 ||
    stepWidth <= 0 ||
    bottom >= top ||
    Math.abs(doorX) + stepWidth / 2 > halfW
  )
    throw Error("invalid site envelope: " + lot.id);
  let lower = -Infinity,
    upper = Infinity,
    high = -Infinity,
    low = Infinity,
    samples = 0;
  let frontMin = Infinity,
    frontMax = -Infinity;
  const rect = (cx: number, w: number, z0: number, z1: number, cap: number) => {
    const nx = Math.ceil(w / 0.25),
      nz = Math.ceil((z1 - z0) / 0.25);
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const [x, z] = to(cx + w * (i / nx - 0.5), z0 + ((z1 - z0) * j) / nz);
        const y = t.y(x, z);
        samples++;
        high = Math.max(high, y);
        low = Math.min(low, y);
        upper = Math.min(upper, y - bottom - 0.02);
        lower = Math.max(lower, y - cap + 0.01);
      }
  };
  rect(0, 2 * halfW, -halfD, halfD, floor);
  rect(doorX, stepWidth, halfD, apron, top);
  const nx = Math.ceil(stepWidth / 0.25);
  for (let i = 0; i <= nx; i++) {
    const y = t.y(...to(doorX + stepWidth * (i / nx - 0.5), apron + 0.15));
    samples++;
    frontMin = Math.min(frontMin, y);
    frontMax = Math.max(frontMax, y);
    lower = Math.max(lower, y - top + 0.01);
    upper = Math.min(upper, y - top + 0.32);
  }
  const anchorY = Math.ceil((lower + 0.012) * 1000) / 1000,
    foot = to(doorX, apron + 0.15);
  return {
    fit: anchorY <= upper,
    anchorY,
    upper,
    lower,
    relief: high - low,
    samples,
    foot,
    frontRise: [anchorY + top - frontMax, anchorY + top - frontMin],
  };
}
