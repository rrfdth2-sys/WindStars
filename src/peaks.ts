import * as T from "three";
import { height, sin, cos, PI, clamp } from "./land";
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
        f = a + band * 1.121;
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
        p.push(r * sin(a), y, r * cos(a));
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
    scene.add(m);
    range.push(m);
  }
  return range;
}
