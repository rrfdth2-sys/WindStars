// DEV trial: an opt-in straight, three-bay timber profile for the existing
// Forge Way. S in m from the first landing; U across (+Z when heading +X).
// Rendering and Rapier consume the *same indexed triangles*, including the
// underside, masonry, railings and webs. No lateral wall / floor proxy.
import * as T from "three";
import type { Way } from "./region";
import type { Point } from "./layout";
import { distance, trace } from "./paths";

export const bankProfile = "bank-truss-v1";
export const memberDepth = { board: 0.12, chord: 0.29, head: 0.24 };
const { board, chord, head } = memberDepth;
export function spanStations(nodes: Point[]) {
  if (nodes.length !== 4)
    throw Error("bank-truss-v1 needs two landings and two bearing sections");
  const points: Point[] = [[...nodes[0]]];
  const ends: number[] = [0];
  for (let i = 1; i < nodes.length; i++) {
    // Trace each straight plank run with the existing Forge sampler. No spline
    // can bend a timber to fit the ground. Only the bearing joints change grade.
    // The two-point Catmull-Rom boundary extrapolation can double back.
    // Use a collinear midpoint; both endpoint tangents then remain axial.
    const a = nodes[i - 1],
      b = nodes[i];
    const m: Point = [
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      "L0",
    ];
    points.push(...trace([a, m, b], 0.5, 0.24).slice(1));
    ends.push(points.length - 1);
  }
  return { points, span: { profile: bankProfile as typeof bankProfile, ends } };
}

export function spanAxes(way: Way) {
  const p = way.points,
    a = p[0],
    z = p.at(-1)!;
  const length = distance(a, z);
  const ix = (z[0] - a[0]) / length,
    iz = (z[2] - a[2]) / length;
  const xy = (s: number, u: number): [number, number] => [
    a[0] + s * ix - u * iz,
    a[2] + s * iz + u * ix,
  ];
  const project = (x: number, z: number): [number, number] => [
    (x - a[0]) * ix + (z - a[2]) * iz,
    (z - a[2]) * ix - (x - a[0]) * iz,
  ];
  if (
    !way.span ||
    way.span.profile !== bankProfile ||
    way.span.ends.length !== 4 ||
    way.span.ends[0] !== 0 ||
    way.span.ends[3] !== p.length - 1 ||
    way.span.ends.some(
      (v, i, ar) => !Number.isInteger(v) || (i > 0 && v <= ar[i - 1]),
    )
  )
    throw Error("invalid bearing stations");
  const nodes = way.span.ends.map((i) => p[i]);
  const ends = nodes.map((v) => project(v[0], v[2])[0]);
  const y = (s: number) => {
    const n = s <= ends[1] ? 0 : s <= ends[2] ? 1 : 2;
    return (
      nodes[n][1] +
      ((nodes[n + 1][1] - nodes[n][1]) * (s - ends[n])) /
        (ends[n + 1] - ends[n])
    );
  };
  return { xy, project, y, ends, length, ix, iz };
}

type XZ = (x: number, z: number) => number;
type Role =
  | "deck"
  | "sill"
  | "foot"
  | "pier"
  | "crosshead"
  | "stringer"
  | "upright"
  | "web"
  | "rail"
  | "toe"
  | "tie";
export function bankTimber(w: Way, ground: XZ) {
  const { ends, length, y, xy, project } = spanAxes(w);
  const radius = w.width / 2,
    uRail = radius - 0.12,
    uPier = radius - 0.3;
  const parts: { role: Role; first: number; last: number }[] = [];
  const positions: number[] = [],
    indices: number[] = [],
    shades: number[] = [];
  const pierBases: {
    s: number;
    u: number;
    ds: number;
    du: number;
    bottom: number;
    top: number;
    role: Role;
  }[] = [];
  const put = (s: number, u: number, h: number) => {
    const [x, z] = xy(s, u);
    positions.push(x, h, z);
    return positions.length / 3 - 1;
  };
  const quad = (a: number, b: number, c: number, d: number, color: number) => {
    indices.push(a, b, c, c, b, d);
    shades.push(color, color);
  };
  function section(
    s: number,
    lo: number,
    hi: number,
    left: number,
    right: number,
  ) {
    const k = put(s, left, hi);
    put(s, right, hi);
    put(s, left, lo);
    put(s, right, lo);
    return k;
  }
  const connect = (k: number, l: number, c: number) => {
    quad(k, k + 1, l, l + 1, c);
    quad(k + 2, l + 2, k + 3, l + 3, c);
    quad(k, l, k + 2, l + 2, c);
    quad(k + 1, k + 3, l + 1, l + 3, c);
  };
  const cap = (k: number, l: number, c: number) => {
    quad(k, k + 2, k + 1, k + 3, c);
    quad(l, l + 1, l + 2, l + 3, c);
  };
  // Section ends are cut square at vertical planes. Top and underside
  // elevations may differ from one end to the next; no warped timbers.
  function block(
    role: Role,
    a: number,
    b: number,
    u: number,
    width: number,
    loA: number,
    hiA: number,
    loB: number,
    hiB: number,
    c: number,
  ) {
    const first = indices.length;
    const k = section(a, loA, hiA, u - width / 2, u + width / 2),
      l = section(b, loB, hiB, u - width / 2, u + width / 2);
    connect(k, l, c);
    cap(k, l, c);
    parts.push({ role, first, last: indices.length });
  }
  function beam(
    role: Role,
    a: number,
    b: number,
    u: number,
    width: number,
    offset: number,
    height: number,
    c: number,
  ) {
    const h0 = y(a) + offset,
      h1 = y(b) + offset;
    block(role, a, b, u, width, h0, h0 + height, h1, h1 + height, c);
  }
  // One closed deck: edges shared between all board strips. Their real top
  // extends the existing Way; matching the same vertices avoids hidden lips.
  let prev = -1;
  for (const [i, p] of w.points.entries()) {
    const s = project(p[0], p[2])[0],
      h = y(s);
    const k = section(s, h - board, h, -radius, radius);
    if (prev >= 0)
      connect(prev, k, [w.color, 0xb67a48, 0xb67a49, 0x9d6239][i % 4]);
    prev = k;
  }
  cap(0, prev, 0x80452e);
  parts.push({ role: "deck", first: 0, last: indices.length });
  const masonry = (
    role: "sill" | "foot",
    s: number,
    u: number,
    ds: number,
    du: number,
    limit: number,
  ) => {
    let low = Infinity;
    for (let i = -4; i <= 4; i++)
      for (let j = -4; j <= 4; j++)
        low = Math.min(low, ground(...xy(s + (ds * i) / 4, u + (du * j) / 4)));
    const bottom = Math.min(low - 0.2, limit - 0.22);
    pierBases.push({ s, u, ds, du, bottom, top: limit, role });
    return bottom;
  };
  for (const side of [0, length]) {
    const s = side === 0 ? 0.48 : length - 0.48;
    const low = masonry(
      "sill",
      s,
      0,
      0.48,
      radius + 0.08,
      Math.min(y(s - 0.48), y(s + 0.48)) - board - chord,
    );
    block(
      "sill",
      s - 0.48,
      s + 0.48,
      0,
      w.width + 0.16,
      low,
      y(s - 0.48) - board - chord,
      low,
      y(s + 0.48) - board - chord,
      0x70635d,
    );
  }
  for (const s of ends.slice(1, 3)) {
    const capBottom = y(s) - board - chord - head;
    // Two half caps meet exactly under the change in chord grade.
    for (const [a, b] of [
      [s - 0.37, s],
      [s, s + 0.37],
    ]) {
      block(
        "crosshead",
        a,
        b,
        0,
        w.width + 0.1,
        capBottom,
        y(a) - board - chord,
        capBottom,
        y(b) - board - chord,
        0x62372a,
      );
    }
    for (const u of [-uPier, uPier]) {
      const h = capBottom - 0.24;
      const bottom = masonry("foot", s, u, 0.43, 0.4, h);
      block("foot", s - 0.43, s + 0.43, u, 0.8, bottom, h, bottom, h, 0x6e6962);
      block(
        "pier",
        s - 0.3,
        s + 0.3,
        u,
        0.58,
        h,
        capBottom,
        h,
        capBottom,
        0x877f73,
      );
    }
  }
  for (let i = 0; i < 3; i++) {
    const a = ends[i],
      b = ends[i + 1],
      bay = b - a,
      n = Math.ceil(bay / 1.86),
      high = i === 1 ? 1.46 : 1.13;
    for (const side of [-1, 1]) {
      const u = side * uRail;
      beam("stringer", a, b, u, 0.22, -board - chord, chord, 0x6b3c2c);
      beam("rail", a, b, u, 0.18, high, 0.14, 0x895337);
      // Full length, visible kickboard taller than the 0.32 m auto-step.
      // Its inner face leads the posts and webs, preventing a toe snag.
      beam("toe", a, b, u, 0.194, 0, 0.48, 0x6b3c2c);
      if (i !== 1) beam("rail", a, b, u, 0.1, 0.61, 0.1, 0x986044);
      for (let j = 0; j <= n; j++) {
        const s = a + (bay * j) / n;
        if (i === 1 || (i === 0 && j < n) || (i === 2 && j > 0)) {
          block(
            "upright",
            s - 0.08,
            s + 0.08,
            u,
            0.17,
            y(s - 0.08) - 0.03,
            y(s - 0.08) + high,
            y(s + 0.08) - 0.03,
            y(s + 0.08) + high,
            0x6d402d,
          );
        }
        if (i === 1 && j < n) {
          const t = a + (bay * (j + 1)) / n;
          const l = j % 2 ? high - 0.16 : 0.455,
            r = j % 2 ? 0.455 : high - 0.16;
          block(
            "web",
            s,
            t,
            u,
            0.13,
            y(s) + l,
            y(s) + l + 0.16,
            y(t) + r,
            y(t) + r + 0.16,
            0x986044,
          );
        }
      }
    }
    for (let j = 1; j < n; j++) {
      const s = a + (bay * j) / n;
      beam(
        "tie",
        s - 0.09,
        s + 0.09,
        0,
        2 * uRail - 0.22,
        -board - 0.18,
        0.18,
        0x75432d,
      );
    }
  }
  return { parts, positions, indices, shades, pierBases };
}
export type TimberMesh = ReturnType<typeof bankTimber>;
export function bankMesh(w: Way, data: Pick<TimberMesh,"positions"|"indices"|"shades">) {
  const source = new T.BufferGeometry();
  source.setAttribute(
    "position",
    new T.Float32BufferAttribute(data.positions, 3),
  );
  source.setIndex(data.indices);
  const g = source.toNonIndexed();
  source.dispose();
  const c = new T.Color(),
    color = new Float32Array(data.indices.length * 3);
  data.shades.forEach((shade, i) => {
    c.setHex(shade);
    for (let j = 0; j < 3; j++) c.toArray(color, 9 * i + 3 * j);
  });
  g.setAttribute("color", new T.BufferAttribute(color, 3));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  const mesh = new T.Mesh(
    g,
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.name = "network/way/" + w.id;
  mesh.userData.ref = w.id;
  return mesh;
}
