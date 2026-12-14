// DEV only: keep the host's existing boom/shoulder solver, avatar visibility,
// canopy test and obstruction ray. Additional caps can only shorten its result.
import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import { check } from "../../src/core/protocol";

type Clearance = (origin: T.Vector3, back: T.Vector3, limit: number) => number;
export type Arm = {
  lod: { clearance: Clearance };
  player: T.Vector3;
};
type Lot = Awaited<ReturnType<typeof import("./rustic-probe").mountDwelling>>;
type Dwelling = Pick<Lot, "inside" | "leafCollider"> & Partial<Pick<Lot, "anchors" | "toLocal">>;

// Defaults of B24 follow(); never request a longer boom or override a ray hit.
// Portal coordinates are the actual ground interior edge, not a lot centre.
const marginM = 0.22, roomLimit = 2.82 + marginM;
const thirdPersonFloor = 1.18 + marginM + 0.04;
function portals(homes: readonly Dwelling[]) {
  return homes.flatMap(({anchors, toLocal}) => {
    const ground = anchors?.walkable_zones.find(z => z.level === "ground");
    const entry = anchors?.door_anchors[0];
    if (!anchors || !ground || !entry || entry.wall !== "front" || !toLocal) return [];
    const end = ground.max_xyz[2], width = entry.interaction_radius;
    const left = entry.opening_bounds_min[0], right = entry.opening_bounds_max[0];
    const falloff = T.MathUtils.smoothstep;
    return [(player: T.Vector3) => {
      const p = toLocal(player), forward = p.z - end;
      if (forward < 0 || forward >= 3 * width) return 0;
      const side = Math.max(0, left - p.x, p.x - right);
      const level = Math.abs(p.y - anchors.floor_y);
      return (1 - falloff(forward, 0, 3 * width)) *
        (1 - falloff(side, 0, width)) * (1 - falloff(level, 0.4, 0.7));
    }];
  });
}

export function guardDoorViews(
  arm: Arm,
  homes: readonly Dwelling[],
  radiusM: number,
) {
  check(
    (import.meta.env.DEV || __WS_PRIVATE_CREEK__) && homes.length && Number.isFinite(radiusM) && radiusM > 0,
    "invalid DEV door guard",
  );
  const { lod, player } = arm;
  const previous = lod.clearance;
  const approaches = portals(homes);
  const ball = new R.Ball(radiusM);
  const rest = new T.Vector3(), rotation = new T.Quaternion();
  const eye = new T.Vector3(), point = new T.Vector3();
  const limit: Clearance = (origin, back, distance) => {
    const d = previous.call(lod, origin, back, distance);
    const house = homes.find((h) => h.inside(player));
    if (d <= 0) return d;
    if (!house) {
      if (d <= roomLimit) return d;
      let weight = 0;
      for (const proximity of approaches) weight = Math.max(weight, proximity(player));
      return T.MathUtils.lerp(d, roomLimit, weight);
    }
    const leaf = house.leafCollider;
    const hit = leaf.castShape(rest, ball, origin, rotation, back, 0, d, false);
    const hard = hit ? Math.min(d, Math.max(0, hit.time_of_impact)) : d;
    // The shoulder alternatives must see the SAME soft envelope around the
    // player's eye axis; otherwise a near miss becomes an abrupt shoulder swap.
    // Fade from one to four capsule radii off-axis. Fade out as the player
    // approaches the door or looks away; the hard sweep still always applies.
    eye.copy(player).setY(origin.y);
    const nearest = leaf.projectPoint(eye, true);
    if (!nearest || nearest.isInside) return hard;
    point.copy(nearest.point).sub(eye);
    const range = point.length(), along = point.dot(back);
    if (along <= 0 || range <= radiusM || range - radiusM >= d) return hard;
    const offset = Math.sqrt(Math.max(0, range * range - along * along));
    const smooth = T.MathUtils.smoothstep;
    const weight = (1 - smooth(offset, radiusM, 4 * radiusM)) *
      smooth(along / range, 0, 0.5) * smooth(range, 2 * radiusM, 5 * radiusM);
    // A cosmetic easing cap must not itself turn the hero invisible. A true
    // overlap always wins, even if that means the host hides the avatar.
    const soft = Math.min(d, Math.max(thirdPersonFloor, range - radiusM));
    return Math.min(hard, T.MathUtils.lerp(d, soft, weight));
  };
  lod.clearance = limit;
  return () => {
    if (lod.clearance === limit) lod.clearance = previous;
  };
}
