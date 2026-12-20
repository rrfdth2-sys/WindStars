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
    type: "beam" | "knee" | "sill";
    cross: number;
    exposed: number;
    naturalRise: number;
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
    // +u is the bank on this oriented Way. Stop at the *first* rock
    // socket in a bounded search. Missing or flat inland faces are an
    // error, never a reason to grow a row of piles through the river.
    const bed = (p: T.Vector3) => {
      const y = ground(p.x, p.z);
      if (!Number.isFinite(y)) throw Error("Missing bank bearing");
      return y;
    };
    const exposed = way.points[i][1] - bed(at(i, -r));
    const naturalRise = bed(at(i, r + 2.6)) - bed(at(i, -r));
    const anchor = (
      u: number,
      y: number,
      type: (typeof feet)[number]["type"],
    ) => {
      const p = at(i, u, y);
      let floor = Infinity;
      for (let m = -2; m <= 2; m++)
        for (let n = -2; n <= 2; n++)
          floor = Math.min(
            floor,
            bed(new V(p.x + m * 0.17, p.y, p.z + n * 0.17)),
          );
      if (floor - p.y < 0.26) return;
      feet.push({
        x: p.x,
        z: p.z,
        lo: p.y - 0.12,
        hi: p.y + 0.12,
        bearing: i,
        type,
        cross: u,
        exposed,
        naturalRise,
      });
      return p;
    };
    if (i === 0 || i === last || exposed <= 0.75) {
      // A solid threshold across the two chords, on actual dry soil.
      box(
        at(i, -r, top - head / 2),
        at(i, r, top - head / 2),
        head,
        head,
        0x71482d,
      );
      for (const side of [-1, 1]) {
        const u = side * post;
        const threshold = at(i, u, top - head);
        let block: T.Vector3 | undefined;
        for (let drop = 0.18; !block && drop <= 1.8; drop += 0.08)
          block = anchor(u, top - head - drop, "sill");
        if (!block) throw Error("Missing sill bearing " + i);
        box(block, threshold, 0.55, 0.55, 0x888079, 0.025);
      }
      continue;
    }
    if (naturalRise < 1) throw Error("No exposed same-bank face " + i);
    let socket: T.Vector3 | undefined;
    for (let u = r + 0.1; !socket && u <= 5.6; u += 0.05)
      socket = anchor(u, top - head / 2, "beam");
    if (!socket) throw Error("Missing bank beam bearing " + i);
    box(at(i, -r, top - head / 2), socket, head, head, 0x71482d);
    // The knee is a straight timber in the same transverse frame. Its
    // lower pin must intersect dry bank rock, not the water surface.
    let pin: T.Vector3 | undefined;
    const nose = -post - 0.06;
    for (let u = 0.26; !pin && u <= 5.6; u += 0.05) {
      const dy = top - head * 0.7 - (u - nose) * 0.91;
      if (way.points[i][1] + dy < 0.48) break;
      pin = anchor(u, dy, "knee");
    }
    if (!pin) throw Error("Missing bank knee bearing " + i);
    box(at(i, nose, top - head * 0.7), pin, 0.26, 0.27, 0x865339, 0.035);
  }
  return { positions, indices, shades, feet, bearing, deckIndices };
}
