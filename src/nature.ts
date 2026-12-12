import {plotsClear} from "./world/strata";
import { reserved } from "./land";
import * as T from "three";
import { rand, height, path, cos, sin, PI, hypot, clamp } from "./land";
import { time, day } from "./sky";
export const blockers: number[][] = [];
const rock = new T.DodecahedronGeometry(1, 1),
  leaf = new T.IcosahedronGeometry(1, 1),
  wood = new T.CylinderGeometry(0.56, 1, 1, 8);
for (let g of [leaf, rock]) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      f = 1 + 0.125 * sin(x * 34 + y * 13 + z * 9);
    p.setXYZ(i, x * f, y * f, z * f);
  }
  g.computeVertexNormals();
  if (g === leaf) {
    const n = g.attributes.normal;
    for (let i = 0; i < n.count; i++) {
      let normal = new T.Vector3()
        .fromBufferAttribute(p, i)
        .normalize()
        .lerp(new T.Vector3().fromBufferAttribute(n, i), 0.32);
      n.setXYZ(i, normal.x, normal.y, normal.z);
    }
  }
}
const mat = new T.MeshLambertMaterial();
const wind = mat.clone();
wind.onBeforeCompile = (s) => {
  s.uniforms.time = time;
  s.vertexShader =
    "uniform float time;\n" +
    s.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
transformed.x+=.034*sin(time*1.6+instanceMatrix[3].x+position.y);`,
    );
};
export function nature(scene: T.Scene) {
  let groups = new Map<
    string,
    { g: T.BufferGeometry; data: [T.Matrix4, T.Color][] }
  >();
  let sample = rand;
  function add(
    g: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    tilt = 0,
    rot = sample() * 6.28,
  ) {
    if (y < 35 && plotsClear(x,z))return;
    // Keep high canopies separate from trees in the valley below.
    let k = [
      g.id,
      Math.floor(x / 36),
      Math.floor(z / 36),
      Math.floor(y / 32),
    ].join(",");
    if (!groups.has(k)) groups.set(k, { g, data: [] });
    groups
      .get(k)!
      .data.push([
        new T.Matrix4().compose(
          new T.Vector3(x, y, z),
          new T.Quaternion().setFromEuler(new T.Euler(0, rot, tilt, "YXZ")),
          new T.Vector3(w, h, d),
        ),
        new T.Color(c).multiplyScalar(0.8 + sample() * 0.32),
      ]);
  }
  function tree(x: number, y: number, z: number, s: number, pink = false) {
    if(!plotsClear(x,z))blockers.push([x, z, 0.34 * s, y, y + 5 * s]);
    let a = sample() * 6;
    for (let k = 0; k < 5; k++) {
      const angle = a + k * 1.26;
      add(
        wood,
        x + cos(angle) * s * 0.36,
        y + 0.27 * s,
        z + sin(angle) * s * 0.36,
        0.244 * s,
        1.65 * s,
        0.23 * s,
        0x644459,
        0.94,
        -angle,
      );
    }
    add(
      wood,
      x,
      y + 2.65 * s,
      z,
      0.42 * s,
      5.8 * s,
      0.42 * s,
      0x634554,
      0.13,
      a,
    );
    let colors = pink
      ? [0xe76799, 0xff9ebc, 0xffcbd5]
      : x < -90
        ? [0x176866, 0x29977c, 0x65c282]
        : [0x286d56, 0x6eab45, 0xa6ce4e];
    for (let j = 0; j < 6; j++) {
      let t = j * 2.4 + a,
        r = j === 5 ? 0 : 2.15 * s,
        b = y + (5 + j * 0.48) * s;
      let X = x + r * cos(t),
        Z = z + r * sin(t);
      add(
        wood,
        (x + X) / 2,
        b - 1.5 * s,
        (z + Z) / 2,
        0.19 * s,
        3.8 * s,
        0.21 * s,
        0x664852,
        -0.69,
        -t,
      );
      add(leaf, X, b, Z, 2.65 * s, 1.63 * s, 2.38 * s, colors[j < 3 ? 0 : 1]);
      for (let k = 0; k < 7; k++) {
        let u = k * 2.4;
        add(
          leaf,
          X + cos(u) * 1.76 * s,
          b + (sample() * 1.8 - 0.32) * s,
          Z + sin(u) * 1.76 * s,
          (0.75 + sample() * 0.7) * s,
          0.84 * s,
          1.17 * s,
          colors[j < 2 ? 1 : 2],
        );
      }
    }
  }
  for (let i = 0; i < 1580; i++) {
    let x = rand() * 500 - 250,
      z = rand() * 500 - 250,
      y = height(x, z, true);
    if (
      y < 1 ||
      y > 58 ||
      reserved(x,z,3,true) ||
      hypot(x - 38, z - 76) < 18 ||
      hypot(x + 144, z + 25) < 9 ||
      hypot(x, z - 89) < 12 ||
      hypot(x - 107, z - 15) < 20 ||
      path(x, z) < 3 ||
      hypot(x, z - 115) < 19 ||
      hypot(x + 24, z - 85) < 14 ||
      hypot(x - 130, z + 142) < 10
    )
      continue;
    if (
      (x < -90 && z < 88) ||
      rand() < (y > 35 ? 0.12 : 0.28 + 0.16 * sin(z * 0.094) * cos(x * 0.11))
    )
      tree(x, y, z, 0.5 + rand() * 0.99, rand() < 0.13);
    else {
      let s = rand() ** 3 * 4 + 0.4;
      add(rock, x, y, z, s, s * 0.83, s * 0.72, 0x808686, 0.4);
      if (s > 0.9 && !plotsClear(x,z)) blockers.push([x, z, s * 0.8, y - 1, y + s * 0.78]);
    }
  }
  for (let [x, z, s] of [
    [23, 109, 1.35],
    [-19, 107, 1.22],
    [-42, 82, 1.3],
    [60, 80, 1.13],
    [-10, 76, 0.89],
  ])
    tree(x, height(x, z), z, s, true);
  tree(41, 36, -14, 1.18, true);
  for (let i = 0; i < 46; i++) {
    let a = i * 2.4,
      r = 310 + rand() * 93,
      x = r * cos(a),
      z = r * sin(a),
      s = 44 + rand() * 42;
    for (let j = 0; j < 4; j++)
      add(
        rock,
        x + rand() * 42,
        -20,
        z + rand() * 47,
        42 + rand() * 47,
        s * (1 - j * 0.14),
        54,
        0x55779a,
        0.13,
      );
  }
  // Sparse tuft silhouettes break up the edges of the solid foliage.
  const tex = document.createElement("canvas");
  tex.width = tex.height = 128;
  const pen = tex.getContext("2d")!;
  for (let i = 0; i < 165; i++) {
    let a = rand() * PI * 2,
      r = 54 * Math.sqrt(rand());
    pen.fillStyle = "hsl(0 0% " + (72 + rand() * 28) + "%)";
    pen.beginPath();
    pen.ellipse(
      64 + r * cos(a),
      64 + 0.82 * r * sin(a),
      4 + rand() * 3,
      9 + rand() * 6,
      a + rand(),
      0,
      PI * 2,
    );
    pen.fill();
  }
  const card = new T.MeshLambertMaterial({
    map: new T.CanvasTexture(tex),
    alphaTest: 0.47,
    side: T.DoubleSide,
  });
  card.onBeforeCompile = wind.onBeforeCompile;
  const face = new T.PlaneGeometry(3.4, 3.2, 2, 2);
  face.rotateX(-0.48);
  // Isolated sequence. Do not shift ground vegetation or later landmark seeds.
  let crownSeed = 12027;
  sample = () =>
    (crownSeed = (Math.imul(crownSeed, 1664525) + 1013904223) >>> 0) /
    4294967296;
  tree(122.2, 100, -232, 0.94, true);
  tree(138.6, 100, -235, 1.23, true);
  tree(124.9, 100, -209, 0.73, true);
  tree(135.3, 100, -210, 0.56, false);
  const lod: T.LOD[] = [];
  const rocks: T.InstancedMesh[] = [];
  const baseRock = new T.DodecahedronGeometry(1, 0);
  const cheap = new T.IcosahedronGeometry(1, 0);
  for (let { g, data } of groups.values()) {
    const m = new T.InstancedMesh(g, g === leaf ? wind : mat, data.length);
    data.forEach(([matrix, c], i) => {
      m.setMatrixAt(i, matrix);
      m.setColorAt(i, c);
    });
    m.receiveShadow = true;
    m.castShadow = g !== rock;
    if (g === rock) {
      rocks.push(m);
      scene.add(m);
      continue;
    }
    let reduced = data.filter(([matrix]) => {
      let v = new T.Vector3().setFromMatrixScale(matrix);
      return g === leaf ? v.z / v.y > 1.42 : v.y / v.x < 16 && v.y / v.x > 10;
    });
    let far = new T.InstancedMesh(g === leaf ? cheap : g, mat, reduced.length);
    reduced.forEach(([mat, c], i) => {
      far.setMatrixAt(i, mat);
      far.setColorAt(i, c);
    });
    let obj = new T.LOD(),
      v = new T.Vector3().setFromMatrixPosition(data[0][0]);
    obj.position.copy(v);
    m.position.copy(v).negate();
    far.position.copy(m.position);
    const close = new T.Group();
    close.add(m);
    if (g === leaf) {
      let tips = new T.InstancedMesh(face, card, data.length);
      data.forEach(([matrix, c], i) => {
        tips.setMatrixAt(i, matrix);
        tips.setColorAt(i, c.clone().multiplyScalar(1.37));
      });
      tips.position.copy(m.position);
      close.add(tips);
    }
    obj.addLevel(close, 0);
    obj.addLevel(far, 65);
    scene.add(obj);
    lod.push(obj);
  }
  return (cam: T.Camera, q: number) => {
    for (const m of rocks) m.geometry = q === 0 ? baseRock : rock;
    for (let o of lod) {
      o.levels[1].distance = [27, 65, 92, 125][q];
      o.visible = o.position.distanceTo(cam.position) < [182, 252, 360, 455][q];
    }
  };
}
export const gust = { value: new T.Vector4(0, 0, 0, 0) },
  walker = { value: new T.Vector3() };
export function meadow(scene: T.Scene) {
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { time, day, gust, walker },
    vertexShader: `
uniform vec4 gust;uniform vec3 walker;attribute vec3 tint;attribute float sway;uniform float time;varying vec3 v;
void main(){vec3 p=position;p.x+=sway*(sin(p.x*1.3+p.z*.7+time*2.5)*.07+.12*sin(p.z*.52+time*2.));vec2 r=p.xz-walker.xz;
p.xz+=sway*.29*r*max(0.,1.-length(r)*.65)*max(0.,1.-abs(p.y-walker.y)*.5);
vec2 d=p.xz-gust.xy;
p.xz+=sway*gust.w*.49*d/(length(d)+.01)*max(0.,1.-abs(length(d)-gust.z)*.36);
v=tint*(.92+.14*sway);
gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `
varying vec3 v;uniform float day;void main(){gl_FragColor=vec4(v*mix(vec3(.21,.29,.55),vec3(1.),day),1.);}`,
  });
  const tiles = new Map<string, T.Mesh>();
  function tile(a: number, b: number) {
    let seed = (a * 51421 + b * 7331) ^ 431;
    const rand = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const pos: number[] = [],
      cols: number[] = [],
      sway: number[] = [];
    function point(
      x: number,
      y: number,
      z: number,
      c: number[],
      f: number,
      l: number,
    ) {
      pos.push(x, y, z);
      cols.push(...c.map((n) => n * l));
      sway.push(f);
    }
    for (let i = 0; i < 970; i++) {
      let x = (a + rand()) * 10,
        z = (b + rand()) * 10,
        y = height(x, z),
        p = path(x, z);
      if (
        reserved(x, z) ||
        hypot(x - 38, z - 76) < 15 ||
        hypot(x - 130, z + 142) < 8 ||
        y < 0.58 ||
        p < 1.5 + rand() * 0.83
      )
        continue;
      let size = 0.116 + rand() * 0.223,
        bright = rand() * 0.32;
      for (let j = 0; j < 4; j++) {
        let u = rand() * 6,
          X = x + cos(u) * 0.13,
          Z = z + sin(u) * 0.13,
          h = size * (rand() * 0.6 + 0.55),
          c = [0.53 + bright, 0.77 + bright * 0.62, 0.17 + bright * 0.5];
        point(X - 0.022, y - 0.075, Z, c, 0, 0.57);
        point(X + 0.022, y - 0.075, Z + 0.037, c, 0, 0.68);
        point(
          X + cos(u) * h * 0.58,
          y + h,
          Z + sin(u) * h * 0.58,
          c,
          h * 2,
          1.14,
        );
      }
      if (rand() < 0.071 + 0.15 * sin(x * 0.65) * sin(z * 0.8)) {
        let h = size + 0.16,
          c =
            rand() < 0.36
              ? [1, 0.98, 0.84]
              : sin(x * 1.32 + z * 0.48) > 0
                ? [1, 0.64, 0.25]
                : [0.66, 0.61, 1.2];
        for (let j = 0; j < 6; j++) {
          let u = (j * PI) / 3;
          point(x, y + h, z, [1, 0.76, 0.21], 1, 1);
          for (let k of [-0.37, 0.37])
            point(
              x + cos(u + k) * 0.095,
              y + h + 0.045 + sin(u) * 0.04,
              z + sin(u + k) * 0.095,
              c,
              1,
              1.1,
            );
        }
        point(x - 0.012, y, z, [0.3, 0.5, 0.1], 0, 1);
        point(x + 0.012, y, z, [0.3, 0.6, 0.1], 0, 1);
        point(x, y + h, z, [0.6, 0.8, 0.3], 1, 1);
      }
    }
    let g = new T.BufferGeometry();
    for (let [key, arr, n] of [
      ["position", pos, 3],
      ["tint", cols, 3],
      ["sway", sway, 1],
    ] as const)
      g.setAttribute(key, new T.Float32BufferAttribute(arr, n));
    let mesh = new T.Mesh(g, material);
    scene.add(mesh);
    return mesh;
  }
  return (x: number, z: number, q: number) => {
    let radius = Math.min(4, q + 1),
      keys = new Set<string>();
    for (let i = -radius; i <= radius; i++)
      for (let j = -radius; j <= radius; j++) {
        let a = Math.floor(x / 10) + i,
          b = Math.floor(z / 10) + j,
          key = a + "," + b;
        keys.add(key);
        if (!tiles.has(key)) tiles.set(key, tile(a, b));
        let g = tiles.get(key)!.geometry;
        g.setDrawRange(
          0,
          Math.floor(
            (g.attributes.position.count / 3) *
              (q === 0 ? 0.54 : 1) *
              clamp(1.6 - hypot(i, j) * 0.48, 0.22),
          ) * 3,
        );
      }
    for (let [k, m] of tiles)
      if (!keys.has(k)) {
        scene.remove(m);
        m.geometry.dispose();
        tiles.delete(k);
      }
  };
}
