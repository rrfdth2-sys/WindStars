// Render-only detail adapter for the reviewed, indexed S101 shells. The rim
// beam and outer plaster originally occupy the same plane. Keep the beam, end
// the wall finish at its underside, omit only the duplicate end-cap triangles.
// No offset/draw-order hack, change to bearing members, widening, or COL edits.
import * as T from "three";
import { check } from "../../src/core/protocol";
type Bounds = { tag: string; min: number[]; max: number[] };
type Face = {
  g: T.BufferGeometry;
  start: number;
  ids: number[];
  min: number;
  max: number;
  bottom: number;
  wood: boolean;
};
const close = (a: number, b: number) => Math.abs(a - b) < 1e-5;
const v = (g: T.BufferGeometry, i: number) =>
  new T.Vector3().fromBufferAttribute(g.getAttribute("position"), i);
type Axis = "x" | "z";

// Preflight every wall and every patch before touching any geometry.
export function finishEaves(shell: T.Object3D, boxes: readonly Bounds[]) {
  const wall = boxes.filter((b) =>
    /^wall_(front|back|left|right)$/.test(b.tag),
  );
  check(new Set(wall.map((b) => b.tag)).size === 4, "missing outer faces");
  const bounds = new T.Box3();
  for (const b of wall)
    for (const p of [b.min, b.max])
      bounds.expandByPoint(new T.Vector3().fromArray(p));
  const top = bounds.max.y;
  const geo = new Map<T.BufferGeometry, boolean>();
  shell.traverse((o) => {
    if (
      !(o instanceof T.Mesh) ||
      Array.isArray(o.material) ||
      !/^mat_(wood_dark|plaster_wall|rammed_earth)$/.test(o.material.name)
    )
      return;
    const g = o.geometry as T.BufferGeometry;
    check(
      g.index && g.index.count % 6 === 0 && g.getAttribute("uv") && !geo.has(g),
      "unsupported facade topology",
    );
    geo.set(g, o.material.name === "mat_wood_dark");
  });
  const cuts: { g: T.BufferGeometry; high: number; low: number; y: number }[] =
    [];
  const ends = new Map<T.BufferGeometry, Set<number>>();
  const sides = [];
  for (const plane of ["x", "z"] as const) {
    const axis: Axis = plane === "x" ? "z" : "x";
    for (const side of ["min", "max"] as const) {
      const at = bounds[side][plane];
      const faces: Face[] = [];
      for (const [g, wood] of geo) {
        const index = g.index!;
        for (let start = 0; start < index.count; start += 6) {
          const ids = [
            ...new Set(
              Array.from({ length: 6 }, (_, i) => index.getX(start + i)),
            ),
          ];
          if (ids.length !== 4) continue;
          const pts = ids.map((i) => v(g, i));
          if (
            !pts.every((p) => close(p[plane], at)) ||
            !close(Math.max(...pts.map((p) => p.y)), top)
          )
            continue;
          const bottom = Math.min(...pts.map((p) => p.y)),
            min = Math.min(...pts.map((p) => p[axis])),
            max = Math.max(...pts.map((p) => p[axis]));
          check(
            max > min &&
              bottom < top &&
              pts.every(
                (p) =>
                  (close(p.y, bottom) || close(p.y, top)) &&
                  (close(p[axis], min) || close(p[axis], max)),
              ),
            "irregular outer face",
          );
          faces.push({ g, start, ids, min, max, bottom, wood });
        }
      }
      const long = faces.filter(
        (f) =>
          f.wood &&
          close(f.min, bounds.min[axis]) &&
          close(f.max, bounds.max[axis]),
      );
      const caps = faces.filter((f) => f.wood && f !== long[0]);
      const panels = faces.filter((f) => !f.wood).sort((a, b) => a.min - b.min);
      check(
        long.length === 1 && caps.length === 2 && panels.length,
        "ambiguous exterior beam",
      );
      const beam = long[0],
        y = beam.bottom;
      check(
        top - y < 0.3 &&
          top - y > 0.05 &&
          caps.every(
            (c) =>
              close(c.bottom, y) &&
              c.max - c.min < 0.5 &&
              (close(c.max, beam.max) || close(c.min, beam.min)),
          ),
        "unexpected end cap",
      );
      let edge = beam.min;
      for (const p of panels) {
        check(
          close(p.min, edge) && p.bottom < y,
          "partial or duplicate wall finish",
        );
        edge = p.max;
        const highs = p.ids.filter((i) => close(v(p.g, i).y, top));
        check(highs.length === 2, "non-rectangular panel");
        for (const high of highs) {
          const point = v(p.g, high);
          const low = p.ids.find(
            (i) =>
              close(v(p.g, i).y, p.bottom) &&
              close(v(p.g, i)[axis], point[axis]),
          );
          check(low !== undefined, "wall UV reference missing");
          const idx = p.g.index!;
          for (let k = 0; k < idx.count; k++)
            if (idx.getX(k) === high)
              check(
                k >= p.start && k < p.start + 6,
                "shared structural vertex",
              );
          cuts.push({ g: p.g, high, low, y });
        }
      }
      check(close(edge, beam.max), "finish span drift");
      for (const c of caps) {
        if (!ends.has(c.g)) ends.set(c.g, new Set());
        ends.get(c.g)!.add(c.start);
      }
      sides.push({
        plane,
        at,
        first: beam.min,
        last: beam.max,
        top,
        y,
        panels: panels.length,
        ends: caps.length,
      });
    }
  }
  const old = new Map(
    [...geo.keys()].map((g) => {
      g.computeBoundingBox();
      return [g, g.boundingBox!.clone()] as const;
    }),
  );
  for (const { g, high, low, y } of cuts) {
    const pos = g.getAttribute("position"),
      uv = g.getAttribute("uv");
    const a = (y - pos.getY(low)) / (pos.getY(high) - pos.getY(low));
    uv.setXY(
      high,
      T.MathUtils.lerp(uv.getX(low), uv.getX(high), a),
      T.MathUtils.lerp(uv.getY(low), uv.getY(high), a),
    );
    pos.setY(high, y);
    uv.needsUpdate = pos.needsUpdate = true;
  }
  for (const [g, skip] of ends) {
    const idx = g.index!,
      ids = [];
    for (let start = 0; start < idx.count; start += 6)
      if (!skip.has(start))
        for (let j = 0; j < 6; j++) ids.push(idx.getX(start + j));
    g.setIndex(ids);
  }
  for (const [g, before] of old) {
    g.computeBoundingBox();
    check(before.equals(g.boundingBox!), "changed outer envelope");
  }
  return {
    sides,
    trimmedVertices: cuts.length,
    removedTriangles: 2 * [...ends.values()].reduce((n, s) => n + s.size, 0),
    envelopeUnchanged: true,
  };
}
