import { R, T } from "./m01p-host-deps.ts";

// A convex solid may only replace the closed faces of one existing convex head.
// In particular, never take the convex hull of the whole buffer or its struts:
// that would silently bridge the cavity between the two head faces.
function closed(points, faces) {
  const edges = new Map();
  for (let k = 0; k < faces.length; k += 3) {
    const [a, b, c] = faces.slice(k, k + 3);
    for (const [u, v] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      const id = Math.min(u, v) + ":" + Math.max(u, v);
      edges.set(id, (edges.get(id) || 0) + 1);
    }
    const plane = new T.Plane().setFromCoplanarPoints(
      points[a],
      points[b],
      points[c],
    );
    const dist = points.map((p) => plane.distanceToPoint(p));
    if (plane.normal.lengthSq() < 0.999999 || !dist.every(Number.isFinite))
      throw Error("DEGENERATE_HEAD");
    if (Math.min(...dist) < -2e-6 && Math.max(...dist) > 2e-6)
      throw Error("NON_CONVEX_HEAD");
  }
  if (
    [...edges.values()].some((n) => n !== 2) ||
    points.length - edges.size + faces.length / 3 !== 2
  )
    throw Error("OPEN_HEAD");
}
export function sameHead(raw, indices) {
  const ids = new Map(),
    points = [];
  const faces = indices.map((i) => {
    const p = new T.Vector3().fromArray(raw, i * 3),
      key = p.toArray().join(":");
    if (!ids.has(key)) {
      ids.set(key, points.length);
      points.push(p);
    }
    return ids.get(key);
  });
  closed(points, faces);
  const source = new Float32Array(points.flatMap((p) => p.toArray()));
  const desc = R.ColliderDesc.convexHull(source);
  if (!desc) throw Error("HEAD_SOLID_FAILED");
  const inset = points.map((p) => p.clone());
  const left = Math.min(...points.map((p) => p.z));
  const cap = points.filter((p) => Math.abs(p.z - left) < 2e-6);
  const center = cap
    .reduce((sum, p) => sum.add(p), new T.Vector3())
    .multiplyScalar(1 / cap.length);
  const centerIdx = points.findIndex((p) => p.distanceTo(center) < 2e-6);
  if (centerIdx < 0) throw Error("MISSING_HEAD_CENTER");
  inset[centerIdx].z += 0.006;
  const negative = [
    [points, faces.slice(3)],
    [inset, faces],
  ].map(([p, f]) => {
    try {
      closed(p, f);
      return "FALSE_PASS";
    } catch (e) {
      return e.message;
    }
  });
  return {
    desc,
    evidence: {
      vertices: points.length,
      triangles: faces.length / 3,
      negative,
    },
  };
}
