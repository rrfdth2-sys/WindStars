import { routes } from "../cartography/layout";
import { carrier } from "../cartography/traffic";
import * as T from "three";
import type { Physics } from "../physics";
import { group, mesh, V, cyl, glow } from "../art";
import { height } from "../land";
import { terrace } from "./terrace";

const stone = 0xbfcada,
  gold = 0xf4be71,
  jade = 0x268c92;
const block = new T.BoxGeometry();
export const ridgeY = height(130, -142) + 0.05;
const lower = new V(139.3, 100, -208),
  upper = new V(159.7, 112, -208);

export function skyPass(scene: T.Scene, phys: Physics, hall: T.Group) {
  const deck = group(scene, 0, ridgeY, -140);
  // Connect the flat summit to a second overlook below the high isles.
  phys.box(143, ridgeY - 0.18, -140, 15, 0.36, 3.6);
  for (let i = 0; i < 25; i++) {
    mesh(
      deck,
      block,
      i % 2 ? 0x98624d : 0xbb7954,
      135.8 + i * 0.6,
      -0.12,
      0,
    ).scale.set(0.58, 0.24, 3.6);
  }
  for (const s of [-1, 1]) {
    // Keep the original summit guardrails, opening only the two transfer bays.
    const transfer = routes.some(
      (f) => f.id === (s === 1 ? "ridge-cable" : "azure-lift"),
    );
    if (transfer) {
      for (const [a, b] of [
        [136, 142.8],
        [147.2, 150],
      ])
        phys.box((a + b) / 2, ridgeY + 0.45, -140 + s * 1.7, b - a, 0.9, 0.14);
    } else phys.box(143, ridgeY + 0.45, -140 + s * 1.7, 14, 0.9, 0.14);
    for (let j = 0; j < 7; j++) {
      const x = 136 + 2.3 * j;
      if (transfer && j === 4) continue;
      cyl(deck, jade, x, 0.51, s * 1.7, 0.09, 0.14, 1.02);
      cyl(deck, gold, x, 1.09, s * 1.7, 0.01, 0.16, 0.22);
      if (j < 6 && !(transfer && j === 3))
        for (const h of [0.48, 0.92]) {
          const curve = new T.CatmullRomCurve3([
            new V(x, h, s * 1.7),
            new V(x + 1.15, h - 0.18, s * 1.7),
            new V(x + 2.3, h, s * 1.7),
          ]);
          mesh(deck, new T.TubeGeometry(curve, 10, 0.043, 6), gold);
        }
    }
  }
  cyl(deck, stone, 154, -0.48, 0, 5.5, 4.8, 0.96, 48);
  phys.disc(154, ridgeY - 0.48, -140, 5.5, 0.48);
  cyl(deck, 0x62758c, 154, -7, 0, 4.8, 1, 12.1);
  terrace(
    scene,
    phys,
    hall,
    { kind: "sky-terrace", x: 171, y: 112, z: -208, r: 9, hall: true },
    "windstars.base.zenith",
  );
  for (const [x, y, z, r] of [
    [154, ridgeY, -140, 4.8],
    [171, 112, -208, 7.8],
  ]) {
    const root = group(scene, x, y, z);
    for (const rad of [r - 0.42, r - 0.63, 1.92])
      mesh(
        root,
        new T.TorusGeometry(rad, 0.042, 6, 80),
        gold,
        0,
        0.04,
        0,
      ).rotation.x = Math.PI / 2;
    for (const i of [-3, -2, -1, 0, 1, 2, 3]) {
      const a = i * 0.72,
        dx = r * Math.cos(a),
        dz = r * Math.sin(a),
        h = 2.4 + 3.6 * Math.cos(i * 2.3) ** 2;
      cyl(root, stone, dx, h / 2, dz, 0.28, 0.43, h, 10);
      phys.disc(x + dx, y + h / 2, z + dz, 0.4, h / 2);
      for (const t of [0.2, h - 0.22, h])
        cyl(root, gold, dx, t, dz, 0.48, 0.47, 0.12);
      if (i % 2 === 0) {
        mesh(
          root,
          new T.OctahedronGeometry(0.36),
          jade,
          dx,
          h + 0.78,
          dz,
        ).scale.y = 1.65;
        glow(root, dx, h + 0.78, dz, 2.2, 0x6cffff);
      }
    }
  }
  // Raised lips bridge the curved banks and keep the capsule clear of the deck edge.
  for (const [x, y] of [
    [135.4, 100],
    [163.6, 112],
  ]) {
    phys.box(x, y - 0.018, -208, 3.2, 0.2, 3.6);
    for (let j = -3; j <= 3; j++)
      mesh(
        scene,
        block,
        j % 2 ? 0x8f5743 : 0xba8056,
        x + 0.455 * j,
        y - 0.018,
        -208,
      ).scale.set(0.45, 0.2, 3.6);
  }
  const ship = group(scene, ...lower.toArray());
  ship.userData.dynamic = true;
  mesh(ship, block, jade, 0, -0.21, 0).scale.set(5, 0.42, 4);
  for (let i = -5; i <= 5; i++)
    mesh(ship, block, i % 2 ? stone : 0xf2dfc3, i * 0.44, -0.032, 0).scale.set(
      0.43,
      0.07,
      3.84,
    );
  for (const s of [-1, 1]) {
    mesh(ship, block, gold, 0, -0.15, s * 1.99).scale.set(5, 0.2, 0.08);
    for (const x of [-2.24, 2.24]) {
      cyl(ship, jade, x, -0.46, s * 1.7, 0.26, 0.02, 1.24, 6);
      mesh(ship, new T.OctahedronGeometry(0.21), gold, x, 0.42, s * 1.7);
      glow(ship, x, 0.42, s * 1.7, 1.7, 0x76ffff);
    }
  }
  for (const r of [1.3, 1.5])
    mesh(
      ship,
      new T.TorusGeometry(r, 0.044, 6, 64),
      gold,
      0,
      0.04,
      0,
    ).rotation.x = Math.PI / 2;
  return carrier(phys, ship, [
    { deck: lower, call: new V(136, 100, -208), safe: new V(130, 100, -208) },
    { deck: upper, call: new V(163, 112, -208), safe: new V(167, 112, -208) },
  ]);
}
