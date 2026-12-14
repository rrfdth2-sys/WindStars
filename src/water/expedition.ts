import * as T from "three";
import { mesh, cyl, glow } from "../art";
import { baseWater } from "../cartography/water/map";
import { bodyById } from "../cartography/water/catalog";
import type { Vault } from "../cartography/water/schema";
import { cells } from "../cartography/cells";
import { flow } from "../world/spring";
import type { Physics } from "../physics";
import { height } from "../land";
import { stoneBatch, rockIds } from "./stone";
const { sin, cos, PI, hypot, min, max } = Math;
// Sweep complementary inner and outer arch skins and seal their rims, never
// cap the doorway. Identical vertices go to Three and Rapier; no warp zones.
export function cavernSkin(c: Vault) {
  const vertices: number[] = [],
    indices: number[] = [],
    tints: number[] = [];
  const sections = 12,
    span = sections + 1;
  for (let k = 0; k < c.points.length; k++) {
    const [x, y, z] = c.points[k],
      a = c.points[max(0, k - 1)],
      b = c.points[min(c.points.length - 1, k + 1)];
    const yaw = Math.atan2(b[0] - a[0], a[2] - b[2]);
    for (let outer = 0; outer <= 1; outer++) {
      for (let i = 0; i <= sections; i++) {
        const t = (PI * i) / sections;
        const e =
          0.14 * sin(i * 1.54 + k * 2.19) + 0.11 * cos(k * 1.67 - i * 2.79);
        const r = (c.width * 0.5 + e + outer * c.stone) * cos(t);
        const h = (c.rise + 0.95 * e + outer * c.stone) * sin(t) ** 0.76;
        vertices.push(x + cos(yaw) * r, y + h, z + sin(yaw) * r);
        const color = new T.Color(outer ? 0x355f68 : 0x276579);
        color.lerp(new T.Color(outer ? 0x72987a : 0x516f98), 0.45 + e * 1.38);
        if (i === 0 || i === sections) color.multiplyScalar(0.55);
        tints.push(...color.toArray());
        const j = vertices.length / 3 - 1,
          l = span * 2;
        if (k && i) {
          if (outer) indices.push(j - l - 1, j - l, j, j - l - 1, j, j - 1);
          else indices.push(j - l - 1, j, j - l, j - l - 1, j - 1, j);
        }
        if (outer && i && (k === 0 || k === c.points.length - 1)) {
          if (!k)
            indices.push(j - span - 1, j - 1, j, j - span - 1, j, j - span);
          else indices.push(j - span - 1, j, j - 1, j - span - 1, j - span, j);
        }
        if (outer && k && (i === 0 || i === sections))
          indices.push(j - span - l, j - l, j, j - span - l, j, j - span);
      }
    }
  }
  return { vertices, indices, tints };
}
export function expedition(scene: T.Scene, phys: Physics, library: T.Object3D) {
  const stone = stoneBatch(library, scene, phys, rockIds[0]);
  const lanternSeeds: T.Matrix4[] = [];
  const glowMat = new T.MeshBasicMaterial({ color: 0x7cf9e9 });
  const mistMat = new T.MeshBasicMaterial({ color: 0x77afff });
  const barrier = (g: T.BufferGeometry) => {
    const a = g.getAttribute("position");
    const faces = g.index
      ? Array.from(g.index.array)
      : Array.from({ length: a.count }, (_, i) => i);
    phys.shell(Array.from(a.array), faces, 0);
  };
  function bloom(x: number, y: number, z: number, scale: number) {
    const probe = new T.Object3D();
    for (let j = 0; j < 6; j++) {
      const a = j * 2.4;
      probe.position.set(
        x + cos(a) * 0.25 * scale,
        y + 0.16 * scale * sin(a),
        z + sin(a) * 0.26 * scale,
      );
      probe.scale.set(
        0.123 * scale,
        (0.36 + 0.17 * cos(a)) * scale,
        0.11 * scale,
      );
      probe.rotation.set(sin(a) * 0.77, a, cos(a) * 0.75);
      probe.updateMatrix();
      lanternSeeds.push(probe.matrix.clone());
    }
    glow(scene, x, y + 0.18 * scale, z, 1.27 * scale, 0x56ffe8, 0.39);
  }
  for (const c of baseWater.vaults ?? []) {
    const { vertices, indices, tints } = cavernSkin(c);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(tints, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    phys.shell(vertices, indices, 0);
    const shell = mesh(
      scene,
      g,
      new T.MeshLambertMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        emissive: 0x071f2c,
      }),
    );
    shell.name = "s4/cavern/" + c.id;
    for (const [k, [x, y, z]] of c.points.entries()) {
      for (const s of [-1, 1]) {
        const reach = c.width * 0.44;
        const anchor = x + s * reach;
        const bed = height(anchor, z);
        const size = 0.72 + (k % 3) * 0.34;
        bloom(anchor - s * 0.16, bed + 0.5, z + 0.26 * s, size);
        stone.at(
          [x + s * (c.width * 0.5 + 0.83), y + c.rise * 0.56, z],
          [2.75, 5.34 + 0.74 * sin(k), 3.05],
          0.34 * sin(k),
          true,
          0x65a5a5,
        );
        if (k % 2)
          stone.at(
            [anchor, y + c.rise * 0.85, z],
            [2.5, 2.3, 2.99],
            0.6 * sin(k),
            true,
            0x4b8aa8,
          );
      }
      if (k % 2 === 0) {
        const q = mesh(
          scene,
          new T.OctahedronGeometry(0.17),
          mistMat,
          x,
          y + c.rise - 0.42,
          z,
        );
        q.scale.set(0.84, 2.15, 0.84);
        q.castShadow = false;
      }
    }
    const [cx, cy, cz] = c.points[Math.floor(c.points.length / 2)];
    const key = new T.PointLight(0x4bdacc, 18, 8, 1.72);
    key.position.set(cx, cy + c.rise * 0.49, cz);
    scene.add(key);
    glow(scene, cx, cy + c.rise - 0.36, cz, 1.86, 0x62e5ff, 0.37);
  }
  for (const site of baseWater.landmarks ?? []) {
    if (site.kind !== "ruin") continue;
    const [x, y, z] = site.at;
    const stone = 0x526f82,
      band = 0xc9a36c,
      verdigris = 0x287b80;
    const panel = (
      a: number,
      h: number,
      c: number,
      w: number,
      d: number,
      l: number,
      color: number,
    ) => {
      mesh(scene, new T.BoxGeometry(w, d, l), color, a, h, c);
      phys.box(a, h, c, w, d, l);
    };
    const crown = y + 2.49;
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const X = x + sign * (3.62 + j * 0.23),
          Z = z + j * 2.66;
        const bed = height(X, Z) - 0.12,
          top = j ? bed + (j === 1 ? 3.3 : 1.55) : crown;
        const H = top - bed;
        cyl(scene, stone, X, bed + H / 2, Z, 0.48, 0.68, H, 10);
        phys.disc(X, bed + H / 2, Z, 0.63, H / 2);
        for (const k of [bed + 0.35, top - 0.41, top - 0.22]) {
          cyl(scene, verdigris, X, k, Z, 0.76, 0.79, 0.21, 10);
          cyl(scene, band, X, k + 0.09, Z, 0.79, 0.82, 0.047, 10);
        }
        if (j !== 2) bloom(X, top + 0.19, Z, 1.09 - j * 0.34);
      }
    }
    panel(x, crown + 0.25, z, 9, 0.5, 1.42, stone);
    panel(x, crown + 0.5, z, 9.23, 0.12, 1.47, band);
    panel(x, crown + 0.69, z, 9.4, 0.28, 1.61, verdigris);
    for (const [r, w, col] of [
      [2.13, 0.17, band],
      [2.37, 0.07, 0x6bbabc],
    ]) {
      const g = new T.TorusGeometry(r, w, 7, 48).translate(x, y, z);
      mesh(scene, g, col);
      barrier(g);
    }
    for (let i = 0; i < 16; i++) {
      const a = (PI * i) / 8;
      const p = mesh(
        scene,
        new T.OctahedronGeometry(0.122),
        i % 4 ? mistMat : glowMat,
        x + 2.36 * cos(a),
        y + 2.36 * sin(a),
        z + 0.1,
      );
      p.rotation.z = a;
      p.scale.x = i % 4 ? 1.3 : 2.35;
      p.castShadow = false;
    }
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const a = x + sign * (0.82 + j * 1.32),
          b = z + 2.3 + j * 0.34;
        const top = height(a, b) + 0.085;
        const low = Math.min(
          top - 0.2,
          ...[-0.6, 0.6].flatMap((dx) =>
            [-0.88, 0.88].map((dz) => height(a + dx, b + dz) - 0.12),
          ),
        );
        panel(
          a,
          (top + low) / 2,
          b,
          1.2,
          top - low,
          1.76,
          j % 2 ? stone : verdigris,
        );
      }
    }
  }
  // An additional loop and flooded chamber are cut by S2-X cells. The water
  // covers exactly those cells, excluding overlap with the old river.
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = [];
  for (const c of cells.values()) {
    if (c.id !== "echo-run" && c.id !== "echo-pool") continue;
    const y = bodyById(c.id).points[0][1],
      i = pos.length / 3;
    for (const [u, v] of [
      [0, 0],
      [0, 1],
      [1, 1],
      [1, 0],
    ]) {
      pos.push(c.x + u, y, c.z + v);
      uv.push((c.z + v + 185) * 0.071, (c.x + u + 80) * 0.052);
    }
    idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  if (idx.length) {
    const sheet = new T.BufferGeometry();
    sheet.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    sheet.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    sheet.setIndex(idx);
    const film = mesh(scene, sheet, flow(false));
    film.name = "s4/echo-court";
    film.castShadow = false;
    for (let j = 0; j < 21; j++) {
      const a = (j * 2 * PI) / 21,
        x = -66 + cos(a) * 5,
        z = -179 + sin(a) * 3.38;
      if (x < -69.45) continue;
      const size = 0.61 + 0.54 * sin(a * 4) ** 2;
      stone.at(
        [x, -31.52, z],
        [1.48 * size, 1.54 * size, 1.54 * size],
        a,
        true,
        0x539ea9,
      );
      bloom(x, -30.77 + 0.23 * size, z, size);
    }
    for (const s of [-1, 1]) {
      for (const z of [-174.33, -183.61])
        // Keep the courtyard approach markers, but stop flooding the narrow run with plants that glow.
        bloom(-70, -30.72, z + s * 0.57, 0.72);
    }
  }
  stone.finish();
  const flowers = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    glowMat,
    lanternSeeds.length,
  );
  flowers.name = "s4/lantern-orchids";
  lanternSeeds.forEach((m, i) => flowers.setMatrixAt(i, m));
  flowers.computeBoundingSphere();
  scene.add(flowers);
}
