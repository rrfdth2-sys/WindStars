// A trial dwelling reserves its actual plinth and the narrow standing area at
// the entrance, not a yard-sized circle or a world-space bounding rectangle.
import * as T from "three";
import type { MeadowMask } from "../../src/nature";
import type { mountDwelling } from "./rustic-probe";
import { check } from "../../src/core/protocol";

type Home = { probe: Awaited<ReturnType<typeof mountDwelling>>; stopM: number };

export function porchMask({ probe, stopM }: Home, radius: number): MeadowMask {
  const { anchors, entry, toLocal, toWorld } = probe;
  const plinth = anchors.collision_boxes.find(
    (b) => b.tag === "foundation_plinth",
  );
  const tread = anchors.collision_boxes.find((b) => b.tag === "entry_step_0");
  check(
    plinth &&
      tread &&
      Number.isFinite(radius) &&
      radius > 0 &&
      stopM > radius &&
      stopM <= anchors.door_anchors[0].interaction_radius,
    "bad doorway dimensions",
  );
  const base = new T.Box3(
    new T.Vector3(...plinth.min),
    new T.Vector3(...plinth.max),
  );
  const apron = new T.Box3(
    new T.Vector3(...tread.min),
    new T.Vector3(...tread.max),
  );
  check(
    apron.min.x <= entry.x - radius &&
      apron.max.x >= entry.x + radius &&
      Math.abs(base.max.z - apron.min.z) < 0.001 &&
      apron.max.z < entry.z + stopM &&
      base.max.y >= apron.max.y,
    "unseated stair",
  );
  apron.max.z = entry.z + stopM + radius;
  apron.max.y = base.max.y;
  const world = new T.Box3();
  for (const box of [base, apron]) {
    for (const x of [box.min.x, box.max.x])
      for (const z of [box.min.z, box.max.z])
        world.expandByPoint(toWorld(new T.Vector3(x, 0, z)));
  }
  const point = new T.Vector3();
  return {
    bounds: [world.min.x, world.min.z, world.max.x, world.max.z],
    contains(x, z, y) {
      const local = toLocal(point.set(x, y, z));
      return base.containsPoint(local) || apron.containsPoint(local);
    },
  };
}
