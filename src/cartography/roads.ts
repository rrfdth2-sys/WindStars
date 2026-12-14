import * as T from "three";
import { mesh, cyl, glow, group, V } from "../art";
import { height } from "../land";
import { edges, isBridge } from "./paths";
import { districts } from "./active";
import type { Way } from "./region";
import { bankMesh, bankTimber } from "./bank-span";
import type { Physics } from "../physics";

// A shared continuous strip drives road geometry, editor preview and Rapier.
// Deck seams are visual only; the side rail, pier and road bed are physical.
export function ribbon(way: Way, ground = height) {
  const positions: number[] = [],
    indices: number[] = [],
    sides = edges(way);
  for (const [i, row] of sides.entries()) {
    for (const p of row) {
      if (!isBridge(way) && p[3] === "L0" && way.drape)
        p[1] = ground(p[0], p[2]) + 0.055;
      positions.push(p[0], p[1], p[2]);
    }
    if (i > 0) {
      const k = 2 * i;
      indices.push(k - 2, k - 1, k, k, k - 1, k + 1);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return { geometry, positions, indices, sides };
}
export function buildInfrastructure(
  scene: T.Scene,
  phys: Physics,
  hall: T.Group,
) {
  const brass = 0xe4ac59,
    jade = 0x326375;
  for (const d of districts) {
    for (const w of d.ways) {
      // A ground trail is the painted valley itself. A second Rapier mesh here
      // would reintroduce the 55 mm lip at forks and steep crossfalls.
      if (d.exterior && w.kind === "path" && w.surface === "earth-v1") continue;
      if (w.span) {
        if (!((import.meta.env.DEV || __WS_PRIVATE_CREEK__) && d.exterior?.tributary))
          throw Error("Trial span requires an isolated S4 district");
        const wood = bankTimber(w, height);
        scene.add(bankMesh(w, wood));
        phys.shell(wood.positions, wood.indices, 0, true);
        continue;
      }
      const { positions, indices, geometry, sides } = ribbon(w);
      const road = mesh(scene, geometry, w.color);
      road.name = "network/way/" + w.id;
      phys.shell(positions, indices, 0);
      if (!isBridge(w)) {
        if (w.kind === "paving")
          for (let i = 0; i < sides.length; i += 2) {
            const row = sides[i];
            // Fine joints accentuate the modular paving without extra collision lips.
            const a = new V(
                ...(row[0].slice(0, 3) as [number, number, number]),
              ),
              b = new V(...(row[1].slice(0, 3) as [number, number, number]));
            const beam = mesh(
              scene,
              new T.BoxGeometry(a.distanceTo(b), 0.012, 0.032),
              0x8e847e,
            );
            beam.position.lerpVectors(a, b, 0.5);
            beam.position.y += 0.006;
            beam.quaternion.setFromUnitVectors(
              new V(1, 0, 0),
              b.sub(a).normalize(),
            );
          }
        continue;
      }
      const vec = (s: number, i: number) =>
        new V(sides[i][s][0], sides[i][s][1], sides[i][s][2]);
      const beam = (
        a: T.Vector3,
        b: T.Vector3,
        width: number,
        tall: number,
        color: number,
      ) => {
        const m = mesh(
          scene,
          new T.BoxGeometry(a.distanceTo(b), tall, width),
          color,
        );
        m.position.lerpVectors(a, b, 0.5);
        m.quaternion.setFromUnitVectors(
          new V(1, 0, 0),
          b.clone().sub(a).normalize(),
        );
      };
      const step = Math.max(1, Math.round(w.support / 0.65)),
        stone = w.kind === "stone";
      for (let n = 0; n < sides.length; n++) {
        const a = vec(0, n),
          b = vec(1, n);
        a.y -= 0.055;
        b.y -= 0.055;
        beam(
          a,
          b,
          stone ? 0.074 : 0.092,
          0.135,
          stone ? 0x8b8388 : n % 2 ? 0xe1a462 : 0xc98655,
        );
        if (n % step !== 0 && n !== sides.length - 1) continue;
        const mid = w.points[n];
        if (w.kind !== "suspension" && mid[3] === "L0") {
          const w0 = stone ? 0.72 : 0.34;
          for (const s of [-1, 1]) {
            const x = mid[0] + s * (a.x - b.x) * 0.3,
              z = mid[2] + s * (a.z - b.z) * 0.3;
            // Sloping banks: each column meets its own bed, not a floating
            // projection of the centreline onto the neighbouring slope.
            const h = mid[1] - height(x, z) + 0.35;
            if (h <= 0.52) continue;
            cyl(
              scene,
              stone ? 0x777487 : 0x75473d,
              x,
              mid[1] - h / 2 - 0.1,
              z,
              w0,
              w0 + 0.1,
              h,
              8,
            );
            phys.disc(x, mid[1] - h / 2 - 0.1, z, w0, h / 2);
          }
        }
        for (const edge of [0, 1]) {
          const v = vec(edge, n);
          cyl(scene, jade, v.x, v.y + 0.56, v.z, 0.08, 0.12, 1.12, 8);
          cyl(scene, brass, v.x, v.y + 1.17, v.z, 0.14, 0.17, 0.15, 8);
          if (n === sides.length - 1) continue;
          const end = vec(edge, Math.min(sides.length - 1, n + step));
          const dx = end.x - v.x,
            dz = end.z - v.z;
          phys.box(
            (v.x + end.x) / 2,
            (v.y + end.y) / 2 + 0.48,
            (v.z + end.z) / 2,
            Math.hypot(dx, dz) + 0.04,
            1,
            0.16,
            -Math.atan2(dz, dx),
          );
          for (const h of [0.47, 1.04, -0.11]) {
            const lift = new V(0, h, 0);
            beam(
              v.clone().add(lift),
              end.clone().add(lift),
              h < 0 ? 0.2 : 0.084,
              h < 0 ? 0.29 : 0.075,
              h > 0.6 ? brass : jade,
            );
          }
        }
      }
    }
    for (const o of d.structures) {
      if (o.kind === "inn") continue; // WorldCore owns the real operable timber house
      const [x, y, z] = o.at,
        r = group(scene, x, y, z),
        s = o.scale;
      r.name = o.id;
      r.scale.setScalar(s);
      r.rotation.y = T.MathUtils.degToRad(o.yaw);
      if (o.kind === "hall") {
        const obj = hall.clone();
        r.add(obj);
        phys.box(x, y + 4 * s, z, 7.3 * s, 8 * s, 7.3 * s, r.rotation.y);
      } else if (o.kind === "lamp") {
        cyl(r, jade, 0, 1.22, 0, 0.055, 0.118, 2.44, 9);
        cyl(r, brass, 0, 2.59, 0, 0.06, 0.41, 0.3, 8);
        cyl(
          r,
          new T.MeshBasicMaterial({ color: o.color }),
          0,
          2.12,
          0,
          0.25,
          0.24,
          0.57,
          8,
        );
        glow(r, 0, 2.1, 0, 3, o.color);
        phys.disc(x, y + 1.32 * s, z, 0.13 * s, 1.32 * s);
      } else {
        mesh(r, new T.BoxGeometry(5.8, 0.32, 3.3), o.color, 0, -0.16, 0);
        phys.box(x, y - 0.16 * s, z, 5.8 * s, 0.32 * s, 3.3 * s, r.rotation.y);
      }
    }
  }
}
