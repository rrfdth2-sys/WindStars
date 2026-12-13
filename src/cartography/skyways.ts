import * as T from "three";
import { V, glow, cyl, mesh, group } from "../art";
import type { Physics } from "../physics";
import type { Region } from "../core/protocol";
import { terraces } from "./stations";

export const westSpur = "windstars.aurora-garden.dew";
export function hasWestSpur(regions: Region[]) {
  return regions.some(
    ({ id, body: a }) =>
      id === westSpur &&
      a.kind === "sky-terrace" &&
      a.x === 94 &&
      a.y === 112 &&
      a.z === -132 &&
      a.r === 12,
  );
}
// One continuous triangle strip supports every slat, so crossing the sagging
// midpoint in either direction never snags the controller between boards.
export function skyways(scene: T.Scene, phys: Physics, regions: Region[]) {
  const wood = 0x9c5d41,
    brass = 0xf9c777,
    jade = 0x306c79;
  const glowstone = new T.MeshBasicMaterial({ color: 0xffda8d });
  const beam = new T.BoxGeometry();
  const bridge = (start: number, end: number, y: number, z: number) => {
    const n = Math.ceil((end - start) / 0.54),
      dx = (end - start) / n;
    // A flush, 1 m tangent landing avoids a false one-frame jump at the ramp toe.
    const floor = (t: number) =>
      y -
      1.12 *
        Math.sin(T.MathUtils.clamp((t - 0.04) / 0.92, 0, 1) * Math.PI) ** 2;
    const pos: number[] = [],
      idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const x = start + i * dx,
        h = floor(i / n);
      pos.push(x, h, z - 1.88, x, h, z + 1.88);
      if (i === n) break;
      let a = i * 2;
      idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
      const b = floor((i + 1) / n);
      const board = mesh(
        scene,
        beam,
        i % 3 === 0 ? wood : 0xbc8154,
        x + dx / 2,
        (h + b) / 2 - 0.096,
        z,
      );
      board.scale.set(Math.hypot(dx, b - h) - 0.012, 0.2, 3.76);
      board.rotation.z = Math.atan2(b - h, dx);
    }
    phys.shell(pos, idx, 0);
    for (const side of [-1, 1]) {
      const v = z + 1.74 * side;
      const outside = v + 0.13 * side;
      const count = 12;
      for (let i = 0; i <= count; i++) {
        const t = i / count,
          x = start + t * (end - start),
          h = floor(t);
        cyl(scene, jade, x, h + 0.6, v, 0.072, 0.106, 1.2, 8);
        cyl(scene, brass, x, h + 1.22, v, 0.11, 0.14, 0.1, 8);
        if (i % 3 === 0) {
          cyl(scene, glowstone, x, h + 1.43, v, 0.103, 0.145, 0.37, 8);
          glow(scene, x, h + 1.51, v, 1.95, 0xffc568, 0.72);
        }
        if (i < count) {
          const a = (end - start) / count;
          phys.box(
            x + a * 0.5,
            floor(t + 0.5 / count) + 0.52,
            v,
            a + 0.02,
            1.04,
            0.15,
          );
        }
      }
      for (const o of [0.42, 1.04, -0.18]) {
        const pts = Array.from({ length: 49 }, (_, i) => {
          const t = i / 48;
          return new V(
            start + t * (end - start),
            floor(t) + o - 0.13 * Math.sin(t * 12 * Math.PI) ** 2,
            o < 0 ? outside : v,
          );
        });
        mesh(
          scene,
          new T.TubeGeometry(
            new T.CatmullRomCurve3(pts),
            96,
            o < 0 ? 0.12 : 0.037,
            6,
          ),
          o < 0 ? jade : brass,
        );
      }
    }
  };
  const anchored = (id: string, x: number) =>
    terraces.some(
      (f) =>
        f.id === id &&
        f.points[0][0] === x &&
        f.points[0][1] === 112 &&
        f.points[0][2] === -132,
    );
  if (anchored("iris", 145) && anchored("lookout", 196))
    bridge(155.3, 184.8, 112, -132);
  if (anchored("iris", 145) && hasWestSpur(regions))
    bridge(105.4, 134.9, 112, -132);
  if (!anchored("lookout", 196)) return;
  // Open octagonal lookout: use the same cedar and jade palette as the tea
  // pavilion. Eight pillars have individual collisions; the centre is walkable.
  const x = 201.3,
    y = 112,
    z = -130,
    root = group(scene, x, y, z);
  const r = 3.12;
  cyl(root, 0xf5d59d, 0, 0.075, 0, 3.7, 3.8, 0.15, 8);
  phys.disc(x, y + 0.075, z, 3.64, 0.075);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * Math.PI) / 4,
      u = Math.cos(a) * r,
      v = Math.sin(a) * r;
    cyl(root, 0xab4e3b, u, 1.92, v, 0.126, 0.162, 3.84, 10);
    phys.disc(x + u, y + 1.92, z + v, 0.17, 1.92);
    for (const h of [0.29, 3.07, 3.49])
      cyl(root, brass, u, h, v, 0.209, 0.23, 0.13, 8);
    const px = u * 1.23,
      pz = v * 1.23;
    cyl(root, glowstone, px, 3, pz, 0.115, 0.18, 0.64, 8);
    glow(root, px, 3.12, pz, 1.88, 0xffb57c, 0.71);
  }
  for (let i = 0; i < 3; i++) {
    const R = 4.53 - 1.02 * i;
    cyl(root, jade, 0, 3.96 + i * 0.49, 0, R - 0.81, R, 0.58, 8);
    cyl(root, brass, 0, 3.68 + i * 0.49, 0, R + 0.035, R + 0.13, 0.09, 8);
  }
  cyl(root, 0x1d4a67, 0, 5.92, 0, 0.12, 2.17, 1.8, 8);
  cyl(root, brass, 0, 7, 0, 0.04, 0.24, 0.94, 8);
  for (const a of [0.26, 1.4]) {
    const ring = mesh(
      root,
      new T.TorusGeometry(0.97, 0.038, 6, 52),
      brass,
      0,
      1.76,
      0,
    );
    ring.rotation.set(a, 0.61, 0);
  }
  mesh(root, new T.OctahedronGeometry(0.36), glowstone, 0, 1.78, 0).scale.y =
    1.8;
  glow(root, 0, 1.72, 0, 3, 0xffe4a7, 0.78);
  phys.disc(x, y + 3.82, z, 4.19, 0.14);
}
