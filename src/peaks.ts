import * as T from "three";
import { height, sin, cos, PI, clamp } from "./land";
import { exteriors } from "./cartography/active";
import type { Exterior } from "./cartography/exterior";

// Project only the participating angular sector. A radial lower bound is
// enough to hold every band outside the playable silhouette (including
// adjacent sample triangles); unrelated B24 sectors keep their exact radii.
export function horizonOffset(a: number, areas: readonly Exterior[]) {
  const sx = sin(a),
    sz = cos(a);
  let shift = 0;
  for (const { ring } of areas) {
    let reach = 0,
      left = Infinity,
      right = -Infinity;
    for (const [x, z] of ring) {
      const across = x * sz - z * sx;
      left = Math.min(left, across);
      right = Math.max(right, across);
      reach = Math.max(reach, x * sx + z * sz);
    }
    const beyond = Math.max(0, left, -right);
    // Full clearance at and slightly beyond the outline. Ease back into
    // unchanged vistas over 60m of sideways travel. First-band minimum:
    // r = 366 - 34 - 16 - 7 - 90 = 219m. Apply the same delta to all bands.
    const f = clamp((beyond - 12) / 60);
    shift = Math.max(shift, (reach + 12 - 219) * (1 - f * f * (3 - 2 * f)));
  }
  return shift;
}
// Silhouette ridges with independent erosion frequencies. Far terrain is not playable.
export function peaks(scene: T.Scene) {
  const range = [];
  for (let band = 0; band < 3; band++) {
    const p = [],
      c = [],
      idx = [],
      n = 640;
    for (let i = 0; i <= n; i++) {
      let a = (i * 2 * PI) / n,
        f = a + band * 1.121,
        offset = exteriors.length ? horizonOffset(a, exteriors) : 0;
      let h =
        40 +
        band * 28 +
        39 * sin(f * 7) +
        19 * cos(f * 18) +
        17 * sin(25 * f) +
        5 * cos(56 * f) +
        2 * sin(f * 173);
      let top = 35 + Math.max(-27, h) * 0.71;
      for (let j = 0; j <= 12; j++) {
        let t = j / 12,
          r =
            366 +
            band * 58 +
            34 * cos(a * 17) +
            16 * sin(31 * f) +
            7 * sin(f * 81 + t * 3) -
            90 * (1 - t) ** 1.03;
        let y =
          -24 +
          (top + 24) * t +
          sin(PI * t) * (6 * sin(27 * f + 4 * t) + 4 * cos(52 * f - 6 * t));
        p.push((r + offset) * sin(a), y, (r + offset) * cos(a));
        const tint = new T.Color(0x315581).lerp(
          new T.Color(0x83bdb1),
          0.19 + 0.17 * cos(11 * f) + 0.15 * cos(34 * f),
        );
        if (y > 90)
          tint.lerp(
            new T.Color(0xf3faff),
            clamp((y - 89 + sin(a * 227) * 6) / 21),
          );
        c.push(...tint.toArray());
        const k = i * 13 + j;
        if (i * j) idx.push(k - 14, k - 1, k, k - 14, k, k - 13);
      }
    }
    let g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    let m = new T.Mesh(
      g,
      new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }),
    );
    if (exteriors.length) m.name = "forge-horizon:" + band;
    scene.add(m);
    range.push(m);
  }
  return range;
}
