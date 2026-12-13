import * as T from "three";
import { cells, cellAt } from "./cells";
import { height } from "../land";
import { cyl, glow, mesh, group } from "../art";
import type { Physics } from "../physics";
export function excavation(scene: T.Scene, phys: Physics) {
  if (!cells.size) return;
  const pos: number[] = [],
    idx: number[] = [],
    colors: number[] = [];
  function face(
    a: number[],
    b: number[],
    c: number[],
    d: number[],
    tint: number,
  ) {
    const i = pos.length / 3;
    for (const v of [a, b, c, d]) {
      pos.push(...v);
      colors.push(...new T.Color(tint).toArray());
    }
    idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  for (const cell of cells.values()) {
    const { x, z, floor, open, exit, shaft } = cell;
    const corners = [
      [x, z],
      [x, z + 1],
      [x + 1, z + 1],
      [x + 1, z],
    ];
    const bottom = corners.map(([u, v]) => [u, floor(u, v), v]);
    const top = bottom.map(([u, y, v]) => [
      u,
      open ? Math.max(y, height(u, v)) : y + cell.height,
      v,
    ]);
    face(
      bottom[0],
      bottom[1],
      bottom[2],
      bottom[3],
      (x + z) % 2 ? 0x61768c : 0x718598,
    );
    if (!open) face(top[3], top[2], top[1], top[0], 0x38435b);
    const dirs = [
      [-1, 0],
      [0, 1],
      [1, 0],
      [0, -1],
    ];
    dirs.forEach(([dx, dz], i) => {
      const n = cellAt(x + dx, z + dz),
        j = (i + 1) % 4;
      if (n) {
        if (open && !n.open) {
          const rim = [i, j].map((k) => {
            const [a, , b] = top[k];
            return [a, n.floor(a, b) + n.height, b];
          });
          face(rim[0], rim[1], top[j], top[i], 0x394c64);
        }
        return;
      }
      if (
        exit ||
        (x === -134 &&
          dx === -1 &&
          ((z >= -103 && z < -79) || (z >= -206 && z < -189)))
      )
        return;
      face(bottom[i], bottom[j], top[j], top[i], shaft ? 0x533e48 : 0x445570);
      if (!open && (x + z) % 7 === 0) {
        const [a, y, b] = bottom[i],
          u = a + (bottom[j][0] - a) * 0.5 - dx * 0.12,
          v = b + (bottom[j][2] - b) * 0.5 - dz * 0.12;
        const o = group(scene, u, y, v);
        cyl(o, 0x324963, 0, cell.height * 0.5, 0, 0.17, 0.23, cell.height, 8);
        for (const h of [0.3, 1.58, cell.height - 0.25])
          cyl(o, 0xe3b466, 0, h, 0, 0.26, 0.26, 0.12, 8);
        mesh(
          o,
          new T.OctahedronGeometry(0.18),
          new T.MeshBasicMaterial({
            color: cell.layer === "L-1" ? 0x68faff : 0xffbd75,
          }),
          -dx * 0.22,
          1.9,
          -dz * 0.22,
        ).scale.y = 1.65;
        glow(
          o,
          -dx * 0.3,
          1.9,
          -dz * 0.3,
          2.45,
          cell.layer === "L-1" ? 0x42efff : 0xff9b4c,
          0.76,
        );
      }
    });
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const surface = mesh(
    scene,
    geo,
    new T.MeshLambertMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      emissive: 0x091329,
    }),
  );
  surface.name = "network/rock";
  phys.shell(pos, idx, 0);
}
