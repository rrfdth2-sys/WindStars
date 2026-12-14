// S4 trial: retain the original mesh/material owner, but replace the
// receiving station's obsolete flat endcap with actual sampled columns.
// Generated once, indexed, in metre triangles matching the terrain diagonal.
import * as T from "three";
import { RENDER_EDGE } from "../cartography/exterior";
import type { Column, createField } from "../cartography/water/field";
type Field = ReturnType<typeof createField>;
type Point = { x: number; z: number; c: Column | null };
export function surfaceGeometry(w: Field, datum: number) {
  const edge = RENDER_EDGE,
    windows = w.ports.map((port) => {
      const span = port.target.width / 2 + 1,
        a = port.target.points[0][port.lateral];
      const ends =
          port.sign === 1 ? [port.station, edge] : [-edge, -port.station],
        spanRange = [a - span, a + span];
      const [x, z] = port.axis === 0 ? [ends, spanRange] : [spanRange, ends];
      if (
        !Number.isInteger(port.station) ||
        Math.abs(a) + span > edge ||
        Math.abs(datum - port.target.points[0][1]) > 1e-7
      )
        throw Error("Port needs a matched metre station and datum");
      return {
        x,
        z,
        port,
        inside: (u: number, v: number) =>
          u > x[0] && u < x[1] && v > z[0] && v < z[1],
      };
    });
  const verts: number[] = [],
    indices: number[] = [],
    column: number[] = [],
    mud: number[] = [];
  function emit(x: number, z: number, c: Column | null) {
    const i = verts.length / 3;
    verts.push(x, c ? c.surfaceY - datum : 0, z);
    if (c) column.push(c.current.x, c.current.z, c.depth, c.energy);
    else column.push(0, 0, -1, 0);
    mud.push(
      c?.body ? 0.58 * c.body.turbidity + 0.42 * (1 - c.body.clarity) : 0,
    );
    return i;
  }
  // Old water keeps its original shader inputs. The removal is geometric;
  // there is no second flat surface under the elevated reach.
  const sorted = (axis: "x" | "z") =>
    Array.from(new Set([-edge, edge, ...windows.flatMap((r) => r[axis])])).sort(
      (a, b) => a - b,
    );
  const xs = sorted("x"),
    zs = sorted("z");
  for (let i = 1; i < xs.length; i++)
    for (let j = 1; j < zs.length; j++) {
      const x = xs[i - 1],
        z = zs[j - 1],
        x1 = xs[i],
        z1 = zs[j];
      if (windows.some((r) => r.inside((x + x1) / 2, (z + z1) / 2))) continue;
      const a = emit(x, z, null),
        b = emit(x, z1, null),
        c = emit(x1, z, null),
        d = emit(x1, z1, null);
      indices.push(a, b, c, c, b, d);
    }
  const oldIndices = indices.length;
  let queries = 0,
    cells = 0;
  for (const { port, inside } of windows) {
    const cursor = (x: number, z: number) =>
      port.sign * (port.axis === 0 ? x : z) - port.station;
    const cache = new Map<string, Point>(),
      vertices = new Map<Point, number>(),
      bank = new Map<string, Point>(),
      visited = new Set<string>();
    function sample(x: number, z: number): Point {
      if (++queries > 120000) throw Error("Tributary probe budget");
      const q = cursor(x, z),
        col = q >= 0 ? w.surface(x, z) : null;
      return {
        x,
        z,
        c:
          col &&
          (col.body === port.body || (q === 0 && col.body === port.target))
            ? col
            : null,
      };
    }
    function grid(x: number, z: number) {
      const k = x + ":" + z;
      let p = cache.get(k);
      if (!p) {
        p = sample(x, z);
        cache.set(k, p);
      }
      return p;
    }
    function split(a: Point, b: Point) {
      let wet = a.c ? a : b,
        dry = a.c ? b : a;
      const key = [wet.x, wet.z, dry.x, dry.z].join(":");
      const old = bank.get(key);
      if (old) return old;
      for (let i = 0; i < 9; i++) {
        const middle = sample((wet.x + dry.x) / 2, (wet.z + dry.z) / 2);
        if (middle.c) wet = middle;
        else dry = middle;
      }
      bank.set(key, wet);
      return wet;
    }
    function vertex(p: Point) {
      let i = vertices.get(p);
      if (i === undefined) {
        if (
          Math.max(Math.abs(p.x), Math.abs(p.z)) < edge &&
          cursor(p.x, p.z) > 0 &&
          !inside(p.x, p.z)
        )
          throw Error("Wet mesh overlaps legacy plane");
        i = emit(p.x, p.z, p.c);
        vertices.set(p, i);
      }
      return i;
    }
    function triangle(a: Point, b: Point, c: Point) {
      if (!a.c && !b.c && !c.c) return;
      const pts = [a, b, c],
        poly: number[] = [];
      for (let i = 0; i < 3; i++) {
        const p = pts[i],
          q = pts[(i + 1) % 3];
        if (p.c) poly.push(vertex(p));
        if (!!p.c !== !!q.c) poly.push(vertex(split(p, q)));
      }
      for (let i = 2; i < poly.length; i++) {
        const u = poly[0],
          v = poly[i - 1],
          r = poly[i];
        if (u !== v && u !== r && r !== v) indices.push(u, v, r);
      }
    }
    const r = port.body.width / 2 + 1;
    for (let i = 1; i < port.body.points.length; i++) {
      const [x, , z] = port.body.points[i - 1],
        [a, , b] = port.body.points[i];
      // March one local bounding strip per segment, not an AABB for the district.
      for (let u = Math.floor(Math.min(x, a) - r); u < Math.max(x, a) + r; u++)
        for (
          let v = Math.floor(Math.min(z, b) - r);
          v < Math.max(z, b) + r;
          v++
        ) {
          if (cursor(u + 0.5, v + 0.5) < 0) continue;
          const k = u + ":" + v;
          if (visited.has(k)) continue;
          visited.add(k);
          if (++cells > 48000) throw Error("Tributary geometry budget");
          const p = grid(u, v),
            q = grid(u, v + 1),
            s = grid(u + 1, v),
            t = grid(u + 1, v + 1);
          triangle(p, q, s);
          triangle(s, q, t);
        }
    }
  }
  const mesh = new T.BufferGeometry();
  mesh.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  mesh.setAttribute("channel", new T.Float32BufferAttribute(column, 4));
  mesh.setAttribute("sediment", new T.Float32BufferAttribute(mud, 1));
  mesh.setIndex(indices);
  mesh.userData.s4 = {
    cells,
    queries,
    vertices: verts.length / 3,
    channelTriangles: (indices.length - oldIndices) / 3,
    baseTriangles: oldIndices / 3,
  };
  return mesh;
}
