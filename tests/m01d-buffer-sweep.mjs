// Compare actual LOD0 cast iron using the 280 kg bench's *shape only*.
// +X is lateral, +Z is travel, rail top 0.18 m. No physical car instantiated.
import { R, T } from "./m01p-host-deps.ts";
const V = (...args) => new T.Vector3(...args);
const Q = () => new T.Quaternion();

export function ironGeometry(visual) {
  // Coordinates relative to the asset, not the test scene or its camera.
  visual.updateMatrixWorld(true);
  const inverse = visual.matrixWorld.clone().invert();
  let geometry;
  visual.traverse((node) => {
    if (!node.isMesh || node.material.name !== "mat_cast_iron") return;
    if (geometry) throw Error("multiple iron primitives");
    const basis = inverse.clone().multiply(node.matrixWorld);
    const point = V(),
      points = [];
    const pos = node.geometry.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      point.fromBufferAttribute(pos, k).applyMatrix4(basis);
      points.push(...point.toArray());
    }
    geometry = [
      new Float32Array(points),
      new Uint32Array(node.geometry.index.array),
    ];
  });
  if (!geometry) throw Error("missing iron");
  return geometry;
}

export function ironScreen(geometry, meta) {
  const iron = new R.TriMesh(...geometry),
    r = meta.rail_spec;
  const axleQ = Q().setFromAxisAngle(V(0, 0, 1), Math.PI / 2),
    center = -2.6;
  const run = (shape, x, y, dz = 0, q = Q()) => {
    const cast = iron.castShape(
      V(),
      Q(),
      V(),
      shape,
      V(x, y, center + dz),
      q,
      V(0, 0, 1),
      0,
      4.5,
      true,
    );
    return cast
      ? +(cast.time_of_impact + center + r.cart_length_m / 2).toFixed(6)
      : null;
  };
  const halfGauge = r.gauge_m * 0.5;
  // Hull and tread origins taken from m01p-dynamic-straight.mjs
  const hull = run(
    new R.Cuboid(r.cart_width_m * 0.5, 0.34, r.cart_length_m * 0.5),
    0,
    0.805 - 0.16,
  );
  const wheels = [];
  for (const axle of [1, -1])
    for (const side of [-1, 1]) {
      const dz = (axle * r.axle_base_m) / 2,
        treadR = r.wheel_diameter_m / 2;
      const tread = run(
        new R.Cylinder(r.wheel_tread_width_m / 2, treadR),
        side * halfGauge,
        0.805 - 0.46,
        dz,
        axleQ,
      );
      const off =
        halfGauge -
        r.rail_head_width_m * 0.5 -
        r.min_flangeway_m +
        r.flange_thickness_m * 0.5;
      const flange = run(
        new R.Cylinder(r.flange_thickness_m * 0.5, treadR + r.flange_height_m),
        side * off,
        0.805 - 0.46,
        dz,
        axleQ,
      );
      wheels.push({ axle, side, tread, flange });
    }

  const headZ = [-1, 1].map((side) => {
    const z = run(
      new R.Ball(0.055),
      side * 0.35 * r.gauge_m,
      0.12 + r.rail_height_m + 0.52 * r.wheel_diameter_m,
    );
    return z == null ? null : +(z - r.cart_length_m / 2 + 0.055).toFixed(6);
  });
  if (!Number.isFinite(hull) || !headZ.every(Number.isFinite))
    return {
      hull,
      headZ,
      wheels,
      clearUntilHead: false,
      error: "HEAD_OR_HULL_MISSING",
    };
  const delta = +(hull - Math.min(...headZ)).toFixed(6);
  // Both treads and flanges must actually encounter the back support/head
  // beyond the intended stop: a missing collision cannot count as clearance.
  const clearUntilHead =
    headZ.every((z) => Math.abs(hull - z) <= 0.002) &&
    wheels.every((w) =>
      [w.tread, w.flange].every(
        (distance) => Number.isFinite(distance) && distance > hull + 0.015,
      ),
    );
  return {
    hull,
    headZ,
    wheels,
    delta,
    clearUntilHead,
    error: clearUntilHead ? null : "FRONT_INTERFERENCE",
  };
}

// Isolated fault: drop all triangles belonging to a head, not the near
// brace. No change to the source asset or the live collision fixture.
export function missingHead([p, indices], spec, side) {
  const kept = [],
    at = side * 0.35 * spec.gauge_m;
  for (let i = 0; i < indices.length; i += 3) {
    const tri = indices.subarray(i, i + 3);
    if (!tri.every((v) => Math.abs(p[v * 3] - at) < 0.095)) kept.push(...tri);
  }
  if (kept.length === indices.length) throw Error("no head removed");
  return [p, new Uint32Array(kept)];
}
