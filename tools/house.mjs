import { asset } from "./model.mjs";
import * as T from "three";
const { doc, scene, acc, write } = asset();
const pos = [],
  col = [],
  norm = [],
  idx = [],
  V = T.Vector3;
function add(g, c, x, y, z, r = 0) {
  g.rotateY(r).translate(x, y, z);
  let p = g.attributes.position,
    n = g.attributes.normal,
    k = pos.length / 3;
  for (let i = 0; i < p.count; i++) {
    pos.push(p.getX(i), p.getY(i), p.getZ(i));
    norm.push(n.getX(i), n.getY(i), n.getZ(i));
    col.push(...new T.Color(c).toArray());
  }
  for (let i = 0; i < (g.index?.count ?? p.count); i++)
    idx.push(k + (g.index?.getX(i) ?? i));
}
const wood = 0x763932,
  ink = 0x284253,
  roof = 0x317082,
  brass = 0xffbc59;
function box(x, y, z, w, h, d, c, r) {
  add(new T.BoxGeometry(w, h, d), c, x, y, z, r);
}
function line(p, c, r) {
  add(
    new T.TubeGeometry(
      new T.CatmullRomCurve3(p.map((v) => new V(...v))),
      12,
      r,
      6,
    ),
    c,
    0,
    0,
    0,
  );
}
box(0, -0.86, 0, 8, 2, 8, 0x889298);
for (let j = 0; j < 2; j++) {
  let y = j * 4.8,
    s = 1 - j * 0.16;
  box(0, y + 1.74, 0, 6 * s, 3.64, 6 * s, 0xffe8c0);
  box(0, y + 0.15, 0, 7.8 * s, 0.32, 7.8 * s, wood);
  for (let i = 0; i < 4; i++) {
    let a = (i * Math.PI) / 2;
    const at = (x, z) => [
      x * Math.cos(a) + z * Math.sin(a),
      z * Math.cos(a) - x * Math.sin(a),
    ];
    function panel(x, h, z, w, H, d, c) {
      let [X, Z] = at(x * s, z * s);
      box(X, h + y, Z, w * s, H, d * s, c, a);
    }
    for (let k = -1; k <= 1; k++) {
      panel(2 * k, 1.85, 3.07, 1.68, 2.2, 0.18, wood);
      panel(2 * k, 2.03, 3.19, 1.37, 1.51, 0.07, 0xffc472);
      for (let u = -2; u <= 2; u++)
        panel(2 * k + u * 0.266, 2.03, 3.26, 0.043, 1.62, 0.06, wood);
      for (let h of [1.63, 2.52])
        panel(2 * k, h, 3.26, 1.41, 0.073, 0.081, wood);
    }
    for (let x of [-3.4, -1, 1, 3.4]) {
      panel(x, 1.91, 3.42, 0.24, 3.62, 0.24, wood);
      panel(x, 3.13, 3.42, 0.39, 0.18, 0.39, brass);
    }
    panel(0, 3.29, 3.46, 7.69, 0.27, 0.35, wood);
    panel(0, 3.51, 3.65, 8.09, 0.19, 0.57, brass);
    for (let x of [-2.7, 2.7]) {
      let [X, Z] = at(x * s, 3.83 * s);
      add(
        new T.SphereGeometry(0.29, 10, 9).scale(1, 1.47, 1),
        0xe44425,
        X,
        y + 2.71,
        Z,
      );
      panel(x, 2.19, 3.83, 0.081, 0.34, 0.081, brass);
    }
    const point = (u, t) => {
      let w = (4.88 - (j ? 4.62 : 2.36) * t) * s,
        [X, Z] = at(u * w, w);
      return [
        X,
        y + 3.51 + t ** 2 * (j ? 2.62 : 1.44) + 0.89 * u ** 4 * (1 - t),
        Z,
      ];
    };
    const g = new T.BufferGeometry(),
      P = [],
      I = [];
    for (let z = 0; z <= 10; z++)
      for (let x = 0; x <= 24; x++) {
        P.push(...point(x / 12 - 1, z / 10));
        let k = z * 25 + x;
        if (x * z) I.push(k - 26, k - 25, k, k - 26, k, k - 1);
      }
    g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    add(g, roof, 0, 0, 0);
    for (let k = -12; k <= 12; k++)
      line(
        [0, 0.25, 0.5, 0.75, 1].map((t) => point(k / 12, t)),
        k % 12 === 0 ? brass : ink,
        k % 12 === 0 ? 0.082 : 0.039,
      );
    line(
      Array.from({ length: 17 }, (_, k) => point(k / 8 - 1, 0)),
      ink,
      0.148,
    );
  }
}
add(new T.CylinderGeometry(0.013, 0.34, 2.24, 12), brass, 0, 11.74, 0);
const primitive = doc
  .createPrimitive()
  .setAttribute("POSITION", acc("VEC3", pos))
  .setAttribute("NORMAL", acc("VEC3", norm))
  .setAttribute("COLOR_0", acc("VEC3", col))
  .setIndices(acc("SCALAR", idx, Uint32Array))
  .setMaterial(doc.createMaterial().setDoubleSided(true).setMetallicFactor(0));
scene.addChild(
  doc.createNode("Pavilion").setMesh(doc.createMesh().addPrimitive(primitive)),
);
await write("public/pavilion.glb");
const { MeshoptSimplifier } = await import("meshoptimizer");
await MeshoptSimplifier.ready;
let [low] = MeshoptSimplifier.simplify(
  new Uint32Array(idx),
  new Float32Array(pos),
  3,
  Math.floor(idx.length / 42) * 3,
  0.03,
  [],
);
console.log(idx.length, low.length);
primitive.setIndices(acc("SCALAR", low, Uint32Array));
await write("public/pavilion-far.glb");
