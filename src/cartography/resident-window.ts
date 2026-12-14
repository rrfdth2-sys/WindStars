import { edgeDistance, insideRing, type Exterior } from "./exterior";
import type { WorldCore } from "../world/world";

type Focus = { x: number; z: number };
type Slot = { release: () => void; mayRelease: () => boolean };
type Policy = Readonly<{
  version: 1;
  approachM: number;
  releaseM: number;
  requiredM: number;
  graceS: number;
}>;

// Off-map tests only. These are physical margins to a district contour, not
// a new play boundary or a replacement for world.restore. Background hydration
// begins before the L0 radar (80 m radius), including free-camera approaches.
export const locality: Policy = {
  version: 1,
  approachM: 160,
  releaseM: 208,
  requiredM: 80,
  graceS: 2,
};

export function perimeterDistance(footprint: Exterior, point: Focus) {
  const { x, z } = point;
  if (!Number.isFinite(x) || !Number.isFinite(z))
    throw Error("Invalid residency focus");
  return insideRing(footprint.ring, x, z)
    ? 0
    : edgeDistance(footprint.ring, x, z);
}

export function residentWindow(
  footprint: Exterior,
  open: () => Promise<Slot>,
  fail: (error: unknown) => void,
  policy: Policy = locality,
) {
  if (
    footprint.version !== 1 ||
    footprint.ring.length < 3 ||
    !footprint.ring.every(
      ([x, z]) => Number.isFinite(x) && Number.isFinite(z),
    ) ||
    policy.version !== 1 ||
    ![policy.approachM, policy.releaseM, policy.requiredM, policy.graceS].every(
      Number.isFinite,
    ) ||
    !(
      policy.graceS > 0 &&
      policy.releaseM > policy.approachM &&
      policy.approachM > policy.requiredM &&
      policy.requiredM >= 80
    )
  )
    throw Error("Invalid residency policy");

  let live: Slot | undefined;
  let pending: Promise<boolean> | undefined;
  let faulted = false,
    distant = 0;
  function fault(reason: unknown) {
    if (faulted) return;
    faulted = true;
    fail(reason);
  }
  function request() {
    distant = 0;
    if (faulted || live) return;
    // A distant map open and a camera crossing can be coalesced. Re-check
    // the generation after the asynchronous payload finishes, even on fault.
    return (pending ??= Promise.resolve()
      .then(open)
      .then(
        (slot) => {
          pending = undefined;
          if (faulted) {
            slot.release();
            return false;
          }
          live = slot;
          return true;
        },
        (error) => {
          pending = undefined;
          fault(error);
          return false;
        },
      ));
  }
  function monitor(
    body: Focus,
    eye: Focus | undefined,
    dt: number,
    dialog: boolean,
  ) {
    if (faulted) return false;
    const d = Math.min(
      perimeterDistance(footprint, body),
      eye ? perimeterDistance(footprint, eye) : Infinity,
    );
    if (!live) {
      if (d <= policy.approachM) void request();
      // Never present missing proxies as safe passage, freeze the avatar
      // invisibly, or substitute a wall. A missed preload deadline is a
      // terminal, visible trial failure, not a successful traversal.
      if (d <= policy.requiredM) {
        fault(Error("区域资源未在可见范围前就绪"));
        return false;
      }
    } else if (!dialog && d > policy.releaseM) {
      distant += Math.min(Math.max(dt, 0), 0.1);
      if (distant >= policy.graceS) {
        distant = 0;
        if (live.mayRelease()) {
          const old = live;
          live = undefined;
          old.release();
        }
      }
    } else distant = 0;
    return true;
  }
  return {
    request,
    monitor,
    phase: () =>
      faulted ? "fault" : live ? "active" : pending ? "pending" : "cold",
    async beforeRestore(point?: Focus) {
      // Unrecognised region IDs take the original eager rejection path.
      if (!point || perimeterDistance(footprint, point) <= policy.approachM) {
        await request();
        if (!live || faulted) throw Error("无法装入已有存档对应的区域");
      }
    },
  };
}

export type ResidentWindow = ReturnType<typeof residentWindow>;
export const atlasResidents = __WS_NEAR_FIELD__
  ? new WeakMap<WorldCore, ResidentWindow>()
  : undefined;
