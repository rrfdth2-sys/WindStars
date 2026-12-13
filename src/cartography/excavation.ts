import { studies } from "./active";
import { shapeRock } from "./karst";
import { mountRock } from "./rock-finish";
import * as T from "three";
import { mineStone } from "../world/caverns";
import { time } from "../sky";
import { cells, cellAt, openJoin } from "./cells";
import { height } from "../land";
import { cyl, glow, mesh, group } from "../art";
import type { Physics } from "../physics";
export function excavation(scene: T.Scene, phys: Physics) {
  if (!cells.size) return;
  const plan = studies[0]?.caveStudy,
    geology = plan?.beds.length ? shapeRock(plan, studies[0].features) : undefined;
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
    const { x, z, floor, open, shaft } = cell;
    const corners = [
      [x, z],
      [x, z + 1],
      [x + 1, z + 1],
      [x + 1, z],
    ];
    const bottom = corners.map(([u, v]) => [u, floor(u, v), v]);
    const targeted = geology?.own(cell),
      tie = geology?.tieback(cell);
    const top = targeted
      ? geology!.surface(cell, corners, bottom)
      : bottom.map(([u, y, v]) => [
          u,
          open ? Math.max(y, height(u, v)) : y + cell.height,
          v,
        ]);
    if (tie) {
      geology!.patch(bottom, tie, 0, 1.07);
      geology!.patch([top[3], top[2], top[1], top[0]], tie, 2, 0.9);
    } else if (!targeted)
      face(
        bottom[0],
        bottom[1],
        bottom[2],
        bottom[3],
        cell.layer === "L-2" ? 0x427c8b : 0x697993,
      );
    if (!open && !targeted && !tie)
      face(top[3], top[2], top[1], top[0], 0x30345a);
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
        // Seal vertical reveals once. Different room heights, a ramp meeting
        // a landing, and a shaft meeting a gallery must not leave a view out
        // of the world or add a full-height wall across the walkable opening.
        if (i === 1 || i === 2) {
          const at = (k: number) => {
            const [a, , b] = bottom[k],
              floor = n.floor(a, b);
            return [
              [a, floor, b],
              geology?.own(n)
                ? geology.roof(n, a, b)
                : [
                    a,
                    n.open ? Math.max(floor, height(a, b)) : floor + n.height,
                    b,
                  ],
            ];
          };
          const [lowA, highA] = at(i),
            [lowB, highB] = at(j);
          if (
            Math.max(
              Math.abs(lowA[1] - bottom[i][1]),
              Math.abs(lowB[1] - bottom[j][1]),
            ) > 0.001
          )
            face(bottom[i], bottom[j], lowB, lowA, 0x445570);
          if (
            Math.max(
              Math.abs(highA[1] - top[i][1]),
              Math.abs(highB[1] - top[j][1]),
            ) > 0.001
          )
            face(highA, highB, top[j], top[i], 0x394c64);
        }
        return;
      }
      if (openJoin(cell, dx)) return;
      if (targeted) {
        geology!.wall(cell, bottom[i], bottom[j], dx, dz);
        return;
      }
      if (tie)
        geology!.patch([bottom[i], bottom[j], top[j], top[i]], tie, 1, 0.91);
      else
        face(bottom[i], bottom[j], top[j], top[i], shaft ? 0x533e48 : 0x445570);
      if (!open && (x + z) % 9 === 0) {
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
  const surface = mesh(scene, geo, mineStone(time));
  surface.name = "network/rock";
  phys.shell(pos, idx, 0);
  if (geology && plan) return mountRock(scene, phys, geology.finish(), plan);
}
