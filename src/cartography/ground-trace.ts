// Static, trial-only L0 survey. Bind a mounted model and its real box proxies;
// a reserved lot, a catalogue model or a hand-drawn outline isn't enough.
import * as T from "three";
import type R from "@dimforge/rapier3d-compat";
import type { WorldCore } from "../world/world";
import type { District } from "./region";
import { check } from "../core/protocol";
import { insideRing, oldWorld, type XZ } from "./exterior";

type XYZ = [number, number, number];
export type GroundTrace = {
  version: 1;
  id: string; // stable instance, not template
  root: T.Group;
  parts: readonly {
    role: "foundation" | "threshold";
    bounds: { min: XYZ; max: XYZ }; // real model local box, in metres
    collider: R.Collider;
  }[];
};
type Face = { role: "foundation" | "threshold"; corners: XZ[] };
type Trace = { area: District; id: string; faces: Face[]; live: () => boolean };
const registry = (import.meta.env.DEV || __WS_PRIVATE_CREEK__)
  ? new WeakMap<WorldCore, Map<string, Trace>>()
  : undefined;
const eps = 0.002;
// Keep this map consumer independent of the Rapier runtime. Pin the ABI
// using its actual enum member type (also exercised by isolated tests).
const boxType: R.ShapeType.Cuboid = 1;
const active = (c: R.Collider) =>
  c.isValid() &&
  c.isEnabled() &&
  !c.isSensor() &&
  c.shapeType() === boxType &&
  (!c.parent() || c.parent()!.isFixed());

export function bindGroundTrace(
  world: WorldCore,
  scene: T.Scene,
  physics: R.World,
  area: District,
  input: GroundTrace,
) {
  const { id, root, parts } = input;
  check(
    registry &&
      input.version === 1 &&
      id.trim() &&
      area.exterior &&
      parts.filter((q) => q.role === "foundation").length === 1,
    "bad ground trace",
  );
  const store = registry.get(world) ?? new Map<string, Trace>();
  const key = area.id + "/" + id;
  check(
    !store.has(key) &&
      new Set(parts.map((p) => p.collider)).size === parts.length,
    "duplicate ground trace",
  );
  let visible = 0;
  root.traverseVisible((o) => {
    if (o instanceof T.Mesh && o.geometry.attributes.position?.count > 0)
      visible++;
  });
  root.updateWorldMatrix(true, false);
  const pose = root.matrixWorld.clone();
  check(
    visible &&
      root.parent === scene &&
      scene.visible &&
      new T.Vector3(0, 1, 0).transformDirection(pose).y > 0.999999 &&
      new T.Vector3()
        .setFromMatrixScale(pose)
        .distanceTo(new T.Vector3(1, 1, 1)) < 1e-6 &&
      Math.abs(pose.determinant() - 1) < 1e-6,
    "unmounted or rescaled trace",
  );
  const guards: (() => boolean)[] = [];
  const faces = parts.map(({ role, collider: c, bounds: { min, max } }) => {
    check(
      (role === "foundation" || role === "threshold") &&
        min.length === 3 &&
        max.length === 3 &&
        min.every(
          (a, i) => Number.isFinite(a) && Number.isFinite(max[i]) && a < max[i],
        ),
      "bad trace box",
    );
    check(
      c && physics.getCollider(c.handle) === c && active(c),
      "missing static proxy",
    );
    const point = new T.Vector3().copy(c.translation()),
      rotation = new T.Quaternion().copy(c.rotation()).normalize(),
      half = new T.Vector3().copy(c.halfExtents());
    const corners: XZ[] = [];
    const inverse = rotation.clone().invert();
    // The COL exporter may permute axes. Check all eight exterior corners
    // in the actual proxy frame, including vertical fit and handedness.
    const matches = new Set<number>();
    for (const y of [min[1], max[1]])
      for (const [x, z] of [
        [min[0], min[2]],
        [max[0], min[2]],
        [max[0], max[2]],
        [min[0], max[2]],
      ]) {
        const v = new T.Vector3(x, y, z).applyMatrix4(pose);
        check(
          !oldWorld(v.x, v.z) && insideRing(area.exterior!.ring, v.x, v.z),
          "trace outside extension",
        );
        if (y === max[1]) corners.push([v.x, v.z]);
        v.sub(point).applyQuaternion(inverse);
        check(
          Math.max(
            Math.abs(Math.abs(v.x) - half.x),
            Math.abs(Math.abs(v.y) - half.y),
            Math.abs(Math.abs(v.z) - half.z),
          ) <= eps,
          "static proxy mismatch",
        );
        matches.add((v.x > 0 ? 1 : 0) + (v.y > 0 ? 2 : 0) + (v.z > 0 ? 4 : 0));
      }
    check(matches.size === 8, "degenerate static proxy");
    guards.push(
      () =>
        active(c) &&
        physics.getCollider(c.handle) === c &&
        point.equals(c.translation()) &&
        half.equals(c.halfExtents()) &&
        Math.abs(rotation.dot(new T.Quaternion().copy(c.rotation()))) >
          0.999999,
    );
    return { role, corners };
  });
  const trace: Trace = {
    id,
    area,
    faces,
    live: () => {
      if (!root.visible || root.parent !== scene || !scene.visible)
        return false;
      root.updateWorldMatrix(true, false);
      return root.matrixWorld.equals(pose) && guards.every((g) => g());
    },
  };
  check(trace.live(), "stale ground trace");
  store.set(key, trace);
  registry.set(world, store);
  return () => {
    if (store.get(key) === trace) store.delete(key);
  };
}

// Called inside the existing district clip in backdrop(), shared by both views.
// No survey tile invalidation, duplicate coordinate conversion or travel marker.
export function drawGroundTraces(
  c: CanvasRenderingContext2D,
  world: WorldCore,
  area: District,
) {
  const traces = registry?.get(world);
  if (!traces) return;
  for (const trace of traces.values()) {
    if (trace.area !== area || !trace.live()) continue;
    for (const { role, corners } of trace.faces) {
      c.fillStyle = role === "foundation" ? "#b86951" : "#e7c38a";
      c.beginPath();
      for (const [x, z] of corners) c.lineTo(x, z);
      c.closePath();
      c.fill();
    }
  }
}

// Read-only map labels for mounted geometry. Recheck the same renderer and
// collider handles as drawGroundTraces; don't leak mutable trace data/handles.
export function liveFoundations(world: WorldCore, area: District) {
  const out: {id: string; x: number; z: number}[] = [];
  const traces = registry?.get(world);
  if (traces) for (const trace of traces.values()) {
    if (trace.area !== area || !trace.live()) continue;
    const { corners } = trace.faces.find(f => f.role === "foundation")!;
    const [a,,b] = corners;
    out.push({id: trace.id, x: (a[0]+b[0])/2, z:(a[1]+b[1])/2});
  }
  return out;
}
