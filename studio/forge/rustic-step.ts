// Walked S101 outer-tread recovery. This opt-in Forge rule consumes a *successful*
// native restore; it never widens identity, bounds, water or other native checks.
import * as T from "three";
import type { Location } from "../../src/core/save";
import type { Physics } from "../../src/physics";
import type { WorldCore } from "../../src/world/world";
import type { mountDwelling } from "./rustic-probe";

type Probe = Awaited<ReturnType<typeof mountDwelling>>;
const V = T.Vector3;
const Q = { x: 0, y: 0, z: 0, w: 1 };
const down = { x: 0, y: -1, z: 0 };
const RESIDUAL = 0.019; // fit to existing walking skin + fixed-step rounding; not save tolerance

/** Bound only the hash-pinned contact geometry of this isolated lot. */
export function surveyedOuterTread(
  world: WorldCore,
  phys: Physics,
  probe: Probe,
) {
  const tread = probe.anchors.collision_boxes.find(
    (x) => x.tag === "entry_step_0",
  );
  if (!tread || probe.id !== "ws_v01b_cottage_loft_s101") return undefined;
  const lo = new V().fromArray(tread.min),
    hi = new V().fromArray(tread.max);
  const mid = probe.toWorld(lo.clone().lerp(hi, 0.5));
  const half = hi.clone().sub(lo).multiplyScalar(0.5);
  const fits = probe.colliders.filter((c) => {
    // A private COL cannot quietly substitute a false support.
    const p = c.translation(),
      e = c.halfExtents();
    return !!e && mid.distanceTo(p) < 0.00015 && half.distanceTo(e) < 0.00015;
  });
  if (fits.length !== 1) return undefined;
  const collider = fits[0],
    halo = phys.capsule.radius(),
    offset = phys.controller.offset();
  const center = halo + phys.capsule.halfHeight(),
    clearance = halo + offset;
  const seatWorld = probe.toWorld(new V((lo.x + hi.x) / 2, hi.y, hi.z + 0.1));
  const seat = world.locate(seatWorld, 0);
  return (location: Location, original: T.Vector3 | null) => {
    if (
      !original ||
      location.region !== seat.region ||
      location.layer !== seat.layer ||
      !Number.isFinite(location.yaw) ||
      !location.xyz.every(Number.isFinite) ||
      phys.world.getCollider(collider.handle) !== collider
    )
      return original;
    const look = probe.toLocal(original);
    const outside = look.z - hi.z;
    if (
      look.x < lo.x + 0.08 ||
      look.x > hi.x - 0.08 ||
      outside <= 0.002 ||
      outside >= halo * 0.8
    )
      return original;

    // Restore uses the world's existing origin. Recover the real height from the
    // unchanged identity, never lift a save whose position was unavailable.
    const returned = world.locate(original, location.yaw);
    if (
      returned.region !== location.region ||
      returned.layer !== location.layer ||
      Math.abs(returned.xyz[0] - location.xyz[0]) > 0.00001 ||
      Math.abs(returned.xyz[2] - location.xyz[2]) > 0.00001
    )
      return original;
    const drop = location.xyz[1] - returned.xyz[1];
    if (drop <= 0.035 || drop > 0.2) return original;
    const saved = original.clone();
    saved.y += drop;

    // The downward center ray missed the outer edge, but the rounded toe must
    // have a support established independently by both a profile and Rapier.
    const local = probe.toLocal(saved);
    const predicted =
      hi.y + Math.sqrt(clearance * clearance - outside * outside) - halo;
    if (Math.abs(predicted - local.y) > RESIDUAL || !phys.canStand(saved))
      return original;
    const from = saved.clone();
    const lift = 0.075;
    from.y += center + lift;
    const h = phys.world.castShape(
      from,
      Q,
      down,
      phys.capsule.shape,
      offset,
      0.14,
      true,
      undefined,
      undefined,
      phys.capsule,
    );
    if (
      h?.collider.handle !== collider.handle ||
      Math.abs(h.time_of_impact - lift) > RESIDUAL ||
      Math.abs(h.normal1.y) < 0.6
    )
      return original;
    // A saved walking foot includes the controller's contact skin, while the
    // native restore contract returns bare geometry before its startup lift.
    // Returning the saved Y itself would double-count the skin at a cold boot.
    const bare = phys.world.castShape(
      from,
      Q,
      down,
      phys.capsule.shape,
      0,
      0.14,
      true,
      undefined,
      undefined,
      phys.capsule,
    );
    if (bare?.collider.handle !== collider.handle) return original;
    const corrected = saved.clone();
    corrected.y = from.y - center - bare.time_of_impact;
    const skin = saved.y - corrected.y;
    if (
      skin <= 0 ||
      skin > 0.028 ||
      !phys.canStand(corrected) ||
      world.identify(corrected) !== seat.region ||
      world.layer(corrected) !== seat.layer
    )
      return original;
    return corrected;
  };
}
