import { baseWater, bodyById } from "./catalog";
import type { Position } from "./schema";
export const sitePrefix = "windstars.base.water.";
export const diveSites = (baseWater.landmarks ?? []).map((s) => {
  const b = bodyById(s.body);
  return {
    ...s,
    key: sitePrefix + s.id,
    depth: b.points[0][1] - s.at[1],
    layer: b.layer,
  };
});
export function siteAt(p: Position, distance = 4.5) {
  let best: (typeof diveSites)[number] | undefined;
  for (const s of diveSites) {
    const d = Math.hypot(s.at[0] - p.x, s.at[1] - p.y, s.at[2] - p.z);
    if (d < distance) {
      best = s;
      distance = d;
    }
  }
  return best;
}
export function insideVault(p: Position) {
  for (const c of baseWater.vaults ?? []) {
    for (const [x, y, z] of c.points) {
      if (
        p.y >= y &&
        p.y < y + c.rise + 0.6 &&
        Math.hypot(p.x - x, p.z - z) < c.width / 2
      )
        return true;
    }
  }
  return false;
}
