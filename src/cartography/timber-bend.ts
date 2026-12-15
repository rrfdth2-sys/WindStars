import * as T from "three";
import type { Way } from "./region";
import { edges, distance } from "./paths";
import { memberDepth } from "./bank-span";

// A bend is assembled from straight cuts at adjoining survey stations. Deck
// vertices are shared; every solid member uses the same faces for Rapier and
// Three. Open space under the trestles and between rails stays open.
export function timberBend(way: Way, ground: (x: number, z: number) => number) {
  const positions: number[] = [],
    indices: number[] = [],
    shades: number[] = [];
  const feet: {
    x: number;
    z: number;
    lo: number;
    hi: number;
    bearing: number;
  }[] = [];
  const stations = edges(way),
    V = T.Vector3,
    up = new V(0, 1, 0);
  const { board, chord, head } = memberDepth;
  const pt = (v: T.Vector3) => {
    positions.push(v.x, v.y, v.z);
    return positions.length / 3 - 1;
  };
  function face(a: number, b: number, c: number, d: number, shade: number) {
    indices.push(a, b, c, c, b, d);
    shades.push(shade, shade);
  }
  function join(a: number, b: number, color: number) {
    face(a, a + 1, b, b + 1, color);
    face(a + 2, b + 2, a + 3, b + 3, color);
    face(a, b, a + 2, b + 2, color);
    face(a + 1, a + 3, b + 1, b + 3, color);
  }
  function close(a: number, b: number, color: number) {
    face(a, a + 2, a + 1, a + 3, color);
    face(b, b + 1, b + 2, b + 3, color);
  }
  const at = (i: number, u: number, lift = 0) => {
    const [a, b] = stations[i],
      t = 0.5 + u / way.width;
    return new V(
      a[0] + t * (b[0] - a[0]),
      a[1] + lift,
      a[2] + t * (b[2] - a[2]),
    );
  };
  // Right-handed material frame: first two points are the top edge.
  const box = (
    a: T.Vector3,
    b: T.Vector3,
    w: number,
    h: number,
    c: number,
    lap = 0,
  ) => {
    const dir = b.clone().sub(a).normalize();
    if (!dir.lengthSq()) throw Error("Zero timber length");
    const across =
      Math.abs(dir.y) > 0.99999
        ? new V(0, 0, 1)
        : dir.clone().cross(up).normalize();
    const normal = across.clone().cross(dir);
    const section = (p: T.Vector3, t: number) => {
      const n = positions.length / 3;
      for (const v of [1, -1])
        for (const u of [-1, 1])
          pt(
            p
              .clone()
              .addScaledVector(dir, t)
              .addScaledVector(across, (u * w) / 2)
              .addScaledVector(normal, (v * h) / 2),
          );
      return n;
    };
    const first = section(a, -lap),
      last = section(b, lap);
    join(first, last, c);
    close(first, last, c);
  };
  const r = way.width / 2,
    u = r - 0.18,
    post = r - 0.57;
  if (r < 1.2 || way.points.length < 3 || way.support < 2)
    throw Error("Invalid trestle survey");
  for (let i = 0; i < stations.length; i++) {
    const k = positions.length / 3;
    for (const h of [0, -board]) {
      pt(at(i, -r, h));
      pt(at(i, r, h));
    }
    if (i) join(k - 4, k, [way.color, 0xaf7449, 0xb37949, 0x945e39][i % 4]);
  }
  close(0, positions.length / 3 - 4, 0x764629);
  const deckIndices = indices.length;
  let span = 0;
  const bearing: number[] = [];
  const last = stations.length - 1;
  for (let i = 0; i <= last; i++) {
    if (i) {
      span += distance(way.points[i - 1], way.points[i]);
      for (const side of [-1, 1]) {
        const run = (
          offset: number,
          elevation: number,
          w: number,
          h: number,
          color: number,
        ) =>
          box(
            at(i - 1, side * offset, elevation),
            at(i, side * offset, elevation),
            w,
            h,
            color,
            0.027,
          );
        run(post, -board - chord / 2, 0.23, chord, 0x684126);
        run(u, 0.19, 0.17, 0.38, 0x6e412b);
        run(u, 0.64, 0.11, 0.1, 0xa26338);
        run(u, 1.03, 0.15, 0.14, 0xb47a46);
      }
    }
    if (i % 2 === 0 || i === last)
      for (const side of [-1, 1]) {
        box(
          at(i, side * u, -board),
          at(i, side * u, 1.04),
          0.16,
          0.16,
          0x603720,
        );
      }
    if (
      i !== 0 &&
      i !== last &&
      span + distance(way.points[i], way.points[i + 1]) <= way.support
    )
      continue;
    span = 0;
    bearing.push(i);
    const top = -board - chord;
    box(
      at(i, -r, top - head / 2),
      at(i, r, top - head / 2),
      head,
      0.26,
      0x71482d,
    );
    const pair: T.Vector3[] = [];
    for (const side of [-1, 1]) {
      const a = at(i, side * post, top - head),
        { x, z } = a;
      let lo = Infinity,
        hi = -Infinity;
      for (let m = -2; m <= 2; m++)
        for (let n = -2; n <= 2; n++) {
          const v = ground(x + m * 0.17, z + n * 0.17);
          lo = Math.min(lo, v);
          hi = Math.max(hi, v);
        }
      if (!Number.isFinite(lo + hi))
        throw Error("Missing dry or riverbed bearing");
      const bottom = Math.min(lo - 0.22, a.y - 0.32),
        foot = Math.min(a.y, Math.max(bottom + 0.48, hi + 0.24));
      const b = new V(x, foot, z);
      box(new V(x, bottom, z), b, 0.68, 0.68, 0x888079);
      if (a.y > foot + 1e-6) box(b, a, 0.31, 0.31, 0x613923);
      feet.push({ x, z, lo: bottom, hi: foot, bearing: i });
      pair.push(a);
    }
    const low = Math.max(feet.at(-1)!.hi, feet.at(-2)!.hi);
    const high = pair[0].y;
    if (high - low > 1.25) {
      const levels = Math.ceil((high - low) / 3.8);
      const leg = (s: number, level: number) =>
        pair[s].clone().setY(low + ((high - low) * level) / levels);
      for (let k = 0; k < levels; k++) {
        box(leg(0, k), leg(1, k), 0.19, 0.18, 0x754127);
        box(leg(k % 2, k), leg(1 - (k % 2), k + 1), 0.19, 0.2, 0x915a32);
      }
    }
    if (bearing.length > 1)
      for (const s of [0, 1]) {
        const prev = feet.at(s - 4)!,
          next = feet.at(s - 2)!;
        const y0 = Math.max(prev.hi, next.hi),
          y1 = Math.min(way.points[prev.bearing][1] + top - head, high);
        if (y1 - y0 < 2) continue;
        const n = Math.ceil((y1 - y0) / 4.2);
        const point = (f: typeof prev, k: number) =>
          new V(f.x, y0 + ((y1 - y0) * k) / n, f.z);
        for (let k = 0; k < n; k++) {
          const a = (k + bearing.length + s) % 2;
          box(point(prev, k + a), point(next, k + 1 - a), 0.18, 0.19, 0x8d5934);
        }
      }
  }
  return { positions, indices, shades, feet, bearing, deckIndices };
}
