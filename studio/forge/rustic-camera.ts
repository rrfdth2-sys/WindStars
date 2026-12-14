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
type Dwelling = {
  inside: (p: T.Vector3) => boolean;
  leafCollider: R.Collider;
};

export function guardDoorViews(
  arm: Arm,
  homes: readonly Dwelling[],
  radiusM: number,
) {
  check(
    import.meta.env.DEV && homes.length && Number.isFinite(radiusM) && radiusM > 0,
    "invalid DEV door guard",
  );
  const { lod, player } = arm;
  const previous = lod.clearance;
  const ball = new R.Ball(radiusM);
  const rest = new T.Vector3(), rotation = new T.Quaternion();
  const eye = new T.Vector3(), point = new T.Vector3();
  const limit: Clearance = (origin, back, distance) => {
    const d = previous.call(lod, origin, back, distance);
    const house = homes.find((h) => h.inside(player));
    if (!house || d <= 0) return d;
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
    return Math.min(hard, T.MathUtils.lerp(d, range - radiusM, weight));
  };
  lod.clearance = limit;
  return () => {
    if (lod.clearance === limit) lod.clearance = previous;
  };
}
