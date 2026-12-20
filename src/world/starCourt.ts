import * as T from "three";
import { V, group, mesh, glow, cyl } from "../art";
import { cos, sin, PI, height } from "../land";
import type { Physics } from "../physics";

export const courtIsles = [
  [130, -208, 100, 7],
  [130, -233, 100, 11],
] as const;
const gold = 0xe1ac61,
  cedar = 0x854939,
  stone = 0xc8cad2,
  jade = 0x387c89;
const box = new T.BoxGeometry();
const bead = new T.SphereGeometry(1, 8, 5);
function arc(
  parent: T.Object3D,
  pts: number[][],
  radius: number,
  color: number,
) {
  const curve = new T.CatmullRomCurve3(pts.map(([x, y, z]) => new V(x, y, z)));
  return mesh(parent, new T.TubeGeometry(curve, 20, radius, 7, false), color);
}
function lantern(parent: T.Object3D, x: number, y: number, z: number) {
  const a = group(parent, x, y, z);
  cyl(a, cedar, 0, 0.48, 0, 0.016, 0.016, 0.65, 6);
  mesh(a, bead, 0xf67548).scale.set(0.19, 0.28, 0.19);
  for (const s of [-1, 1]) cyl(a, gold, 0, s * 0.24, 0, 0.13, 0.13, 0.06, 10);
  cyl(a, 0xbf4738, 0, -0.4, 0, 0.025, 0.065, 0.29, 8);
  glow(a, 0, 0, 0, 1.55, 0xffaf4c, 0.58);
}
function teaHouse(scene: T.Scene, phys: Physics) {
  const o = group(scene, 44, 3.2, 85);
  // Open pavilion with a curved, ribbed tile roof and gilt ridge caps.
  for (const x of [-2, 2])
    for (const z of [-1.65, 1.65]) {
      cyl(o, cedar, x, 1.6, z, 0.12, 0.16, 3.2);
      cyl(o, stone, x, 0.19, z, 0.23, 0.29, 0.38);
      cyl(o, gold, x, 2.73, z, 0.19, 0.17, 0.12);
      phys.box(44 + x, 4.76, 85 + z, 0.34, 3.15, 0.34);
      lantern(o, x * 1.24, 2.57, z * 1.3);
    }
  for (const s of [-1, 1]) {
    mesh(o, box, cedar, 0, 3, s * 1.65).scale.set(5, 0.27, 0.24);
    const points = (x: number) =>
      [0, 1, 1.9, 2.55].map((z, i) => [
        x,
        [4.43, 3.73, 3.37, 3.3][i] + 0.34 * (x / 3) ** 4,
        z * s,
      ]);
    for (let i = 0; i <= 36; i++) {
      const x = i / 6 - 3;
      arc(
        o,
        points(x),
        0.111,
        i === 0 || i === 36 ? gold : i % 2 ? jade : 0x286172,
      );
    }
    arc(
      o,
      [-3, -2, 0, 2, 3].map((x) => points(x)[3]),
      0.11,
      gold,
    );
  }
  arc(
    o,
    [
      [-3.15, 5, 0],
      [-2.5, 4.61, 0],
      [0, 4.51, 0],
      [2.5, 4.61, 0],
      [3.15, 5, 0],
    ],
    0.16,
    cedar,
  );
  phys.box(44, 6.76, 85, 6, 0.9, 5);
  phys.box(44, 7.44, 85, 6, 0.55, 1.55);
  mesh(o, box, cedar, 0, 0.51, -1.38).scale.set(3.55, 1, 0.65);
  phys.box(44, 3.71, 83.62, 3.55, 1, 0.65);
  for (let i = -2; i <= 2; i++) {
    cyl(o, i % 2 ? jade : stone, i * 0.55, 1.19, -1.38, 0.13, 0.17, 0.38);
    cyl(o, gold, i * 0.55, 1.4, -1.38, 0.065, 0.14, 0.09);
  }
}
function flowers(
  scene: T.Scene,
  x: number,
  y: number,
  z: number,
  r: number,
  forest = false,
) {
  // Patches cling to either edge of the path. Local sequence leaves the world seed untouched.
  for (let i = 0; i < 86; i++) {
    const a = i * 2.4,
      k = 0.6 + 0.28 * sin(i * 14.1) ** 2;
    const dx = forest ? (i % 2 ? 1 : -1) * (1.25 + 0.75 * k) : cos(a) * k * r;
    const dz = forest ? sin(a) * r : sin(a) * k * r;
    if (!forest && Math.abs(dx) < 1.65) continue;
    const fy = forest ? height(x + dx, z + dz) : y;
    const stem = group(scene, x + dx, fy, z + dz);
    const h = 0.23 + 0.24 * sin(a * 7) ** 2;
    for (const s of [-1, 1]) {
      const leaf = mesh(
        stem,
        bead,
        forest ? 0x3a9a90 : 0x78ab6a,
        s * 0.08,
        h * 0.32,
      );
      leaf.scale.set(0.038, h * 0.49, 0.074);
      leaf.rotation.z = -s * 0.66;
    }
    for (let j = 0; j < 5; j++) {
      const b = j * PI * 0.4;
      mesh(
        stem,
        bead,
        forest ? 0x83fff5 : i % 3 ? 0xcca7ff : 0xffebc6,
        0.07 * cos(b),
        h,
        0.07 * sin(b),
      ).scale.set(0.065, 0.04, 0.065);
    }
    if (i % 7 === 0)
      glow(stem, 0, h + 0.08, 0, 1.24, forest ? 0x42ffef : 0xffdd87, 0.52);
  }
}
export function starCourt(scene: T.Scene, phys: Physics) {
  teaHouse(scene, phys);
  // Lantern trail leads out of the tea square and splits at the two yards.
  const lamps = [
    [40, 90],
    [46, 92],
    [46, 101],
    [51, 105],
    [48.6, 112],
    [54, 117.8],
    [58, 114.4],
    [64, 114.4],
    [72, 117.7],
    [79, 114.5],
    [85, 114.5],
  ];
  for (const [x, z] of lamps) {
    const y = height(x, z);
    const post = group(scene, x, y, z);
    cyl(post, stone, 0, 0.07, 0, 0.23, 0.32, 0.54, 8);
    cyl(post, cedar, 0, 1.29, 0, 0.076, 0.11, 2.12, 8);
    for (const h of [0.34, 2.06, 2.24])
      cyl(post, gold, 0, h, 0, 0.126, 0.13, 0.07, 8);
    mesh(post, box, cedar, 0, 2.32, 0).scale.set(1.25, 0.1, 0.12);
    cyl(post, jade, 0, 2.54, 0, 0.04, 0.25, 0.39, 6);
    lantern(post, 0.45, 1.59, 0);
    phys.disc(x, y + 1.1, z, 0.12, 1.15);
  }
  const pine = group(scene, -144, height(-144, -90), -90);
  for (const side of [-1, 1]) {
    const x = side * 2.15,
      y = height(-144 + x, -90) - pine.position.y;
    cyl(pine, stone, x, y + 0.8, 0, 0.29, 0.42, 1.92, 8);
    cyl(pine, gold, x, y + 1.72, 0, 0.38, 0.34, 0.12);
    mesh(pine, new T.OctahedronGeometry(0.32), jade, x, y + 2.34, 0).scale.y =
      1.54;
    glow(pine, x, y + 2.34, 0, 2.5, 0x84ffed);
    phys.disc(-144 + x, pine.position.y + y + 0.92, -90, 0.34, 1);
  }
  flowers(scene, -144, 0, -32, 4, true);
  for (const [x, z, y, r] of courtIsles) {
    const root = group(scene, x, y, z);
    phys.disc(x, y - 0.72, z, r, 0.72);
    cyl(root, 0x48627b, 0, -r * 0.65, 0, r * 0.95, r * 0.16, r * 1.24, 30);
    cyl(root, 0x83ac73, 0, -0.21, 0, r, r, 0.42, 64);
    cyl(root, stone, 0, -0.06, 0, r * 0.53, r * 0.55, 0.135, 48);
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4,
        d = r * (0.56 + 0.19 * sin(i)),
        h = r * (0.62 + 0.52 * cos(a) ** 2);
      const rock = cyl(
        root,
        i % 3 ? 0x596f86 : 0x74899b,
        cos(a) * d,
        -h * 0.5 - 0.25,
        sin(a) * d,
        r * 0.245,
        0.12,
        h,
        7,
      );
      rock.rotation.z = -0.21 * cos(a);
    }
    for (const size of [r * 0.46, r * 0.51, r * 0.95]) {
      mesh(
        root,
        new T.TorusGeometry(size, 0.049, 6, 80),
        gold,
        0,
        0.035,
        0,
      ).rotation.x = PI / 2;
    }
    flowers(scene, x, y, z, r);
    for (const s of [-1, 1]) {
      for (const side of [-1, 1]) {
        const px = s * r * 0.55,
          pz = side * r * 0.44,
          h = r * 0.64;
        cyl(root, stone, px, h / 2, pz, 0.29, 0.45, h, 9);
        phys.box(x + px, y + h * 0.5, z + pz, 0.75, h, 0.75);
        for (const t of [0.05, 0.1, 0.82, 0.98])
          cyl(root, gold, px, h * t, pz, 0.51, 0.49, 0.125, 9);
        cyl(root, jade, px, h + 0.52, pz, 0.01, 0.55, 1.1, 9);
        lantern(root, px - s * 0.52, h - 0.8, pz);
      }
    }
  }
  const foot = group(scene, 130, 100, -218.5);
  // A continuous deck collider avoids capsule snags in the gaps between planks.
  phys.box(130, 99.877, -218.5, 3.05, 0.27, 14);
  for (let i = -17; i <= 17; i++)
    mesh(foot, box, i % 2 ? 0x9e6350 : 0xb77b55, 0, -0.075, i * 0.4).scale.set(
      3.08,
      0.177,
      0.384,
    );
  for (const s of [-1, 1]) {
    const x = s * 1.47;
    phys.box(130 + x, 100.49, -218.5, 0.13, 0.98, 14);
    for (let j = -3; j <= 3; j++) {
      const z = j * 2.3;
      cyl(foot, cedar, x, 0.45, z, 0.091, 0.105, 1.4, 8);
      cyl(foot, gold, x, 1.18, z, 0.06, 0.145, 0.14, 8);
      if (j % 2) lantern(foot, x + s * 0.18, 0.61, z);
      if (j < 3)
        for (const h of [0.51, 1.04])
          arc(
            foot,
            [
              [x, h, z],
              [x, h - 0.14, z + 1.15],
              [x, h, z + 2.3],
            ],
            0.028,
            gold,
          );
    }
  }
  const dial = group(scene, 130, 105.8, -235);
  dial.userData.dynamic = true;
  const bands = [2.7, 3.4, 4.1].map((r, i) => {
    const ring = group(dial);
    mesh(ring, new T.TorusGeometry(r, 0.065, 8, 90), i === 1 ? jade : gold);
    for (let j = 0; j < 12; j++) {
      const a = (PI * j) / 6;
      mesh(
        ring,
        new T.OctahedronGeometry(j % 3 ? 0.09 : 0.24),
        gold,
        r * sin(a),
        r * cos(a),
        0,
      );
    }
    ring.rotation.x = i * 0.56;
    return ring;
  });
  const core = mesh(
    dial,
    new T.OctahedronGeometry(0.89),
    new T.MeshBasicMaterial({ color: 0xffe8aa }),
  );
  core.scale.y = 1.64;
  glow(dial, 0, 0, 0, 7, 0xffdc91, 0.69);
  return (t: number) => {
    bands.forEach((b, i) => (b.rotation.y = sin(t * 0.22 + i) * 0.72));
    core.rotation.y = t * 0.54;
    dial.position.y = 105.8 + 0.23 * sin(t * 1.3);
  };
}
