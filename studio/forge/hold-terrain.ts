import type { Physics } from "../../src/physics";
import type { Vector3 } from "three";
import { check } from "../../src/core/protocol";

// Borrow the actual host terrain stream for an asynchronous support survey.
// No second terrain mesh, guessed heights or actor displacement. Keep the
// player's live chunks in the query world while discovering the second set,
// then keep just that set in addition to the player's moving neighbourhood.
export function holdTerrain(
  phys: Physics,
  focus: Vector3,
  player: Vector3,
  token: Vector3,
) {
  check(!phys.lease, "duplicate terrain lease");
  const reset = () => {
    phys.center = "";
    phys.stream(player);
  };
  const lease = {
    keep: new Set(phys.chunks.keys()),
    observed: new Set<string>(),
    token,
    release() {
      if (phys.lease !== this) return;
      delete phys.lease;
      reset();
    },
  };
  phys.lease = lease;
  try {
    phys.center = "";
    phys.stream(focus);
    check(
      lease.observed.size > 0 && lease.observed.size <= 9,
      "invalid terrain lease",
    );
    lease.keep = lease.observed;
    reset();
  } catch (error) {
    lease.release();
    throw error;
  }
}
export function releaseTerrain(phys: Physics, token: Vector3) {
  if (phys.lease?.token === token) phys.lease.release();
}
