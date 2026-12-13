// A thin parametric boundary of the existing tunnel union, not a new grid.
// Same shell triangles go to the renderer and Rapier. Authoring can use this
// module headlessly; no Three.js, DOM, collision world or timers here.
import { cellAt } from "./cells";
import type { Bed, Study } from "./geology";
export type Cell = NonNullable<ReturnType<typeof cellAt>>;
type V = number[];
const { sin, cos, min, max, abs, hypot, floor } = Math;
const sat = (a: number) => min(1, max(0, a));
function ease(v: number) {
  const a = sat(v);
  return a * a * (3 - 2 * a);
}
function hash(x: number, z: number, s: number) {
  let a = Math.imul(x, 0x7feb352d) ^ Math.imul(z, 0x846ca68b) ^ s;
  a = Math.imul(a ^ (a >>> 16), 0x7feb352d);
  a = Math.imul(a ^ (a >>> 15), 0x846ca68b);
  return ((a ^ (a >>> 16)) >>> 0) / 4294967296;
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function noise(x: number, z: number, seed: number) {
  const a = floor(x),
    b = floor(z),
    u = ease(x - a),
    v = ease(z - b);
  return mix(
    mix(hash(a, b, seed), hash(a + 1, b, seed), u),
    mix(hash(a, b + 1, seed), hash(a + 1, b + 1, seed), u),
    v,
  );
}
// Host pigment and lights provide the final wash. Local tone pairs are
// sRGB swatches; emission is only painted onto crystal growths.
const chalk = {
  mine: [0x414364, 0x9991a0, 0xffac54, 0xffd59a],
  crystal: [0x303762, 0x647e9e, 0x2adfcf, 0xaffbff],
  abandoned: [0x563c4f, 0x957370, 0xf88d48, 0xffd494],
  ruins: [0x354269, 0x829697, 0x63c7c6, 0xcfefd3],
};
const ref = (p: number, c: number) => Math.pow(((p >> c) & 255) / 255, 2.2);
const uv = (v: number) => Math.round(v * 10000) / 10000;
type Ridge = {
  x: number;
  z: number;
  u: number;
  v: number;
  open: number;
  roof: V;
  room: number;
  bed: Bed;
  loose: number;
};
export type Seep = {
  x: number;
  z: number;
  y: number;
  floor: number;
  period: number;
  phase: number;
};
export type Gem = { at: V; color: number; r: number };
export function shapeRock(plan: Study) {
  const { seed, keep } = plan;
  const beds = new Map(plan.beds.map((b) => [b.target, b]));
  const own = (cell: Cell) => beds.get(cell.id);
  const current = (x: number, z: number) => {
    const near = cellAt(x, z);
    return near && own(near) ? near : undefined;
  };
  const pos: number[] = [],
    indices: number[] = [],
    colors: number[] = [],
    traits: number[] = [];
  const stats = {
    cells: 0,
    edges: 0,
    facets: 0,
    stalactites: 0,
    geodes: 0,
    lowpoint: Infinity,
    minSpan: Infinity,
    maxSpan: 0,
  };
  const droplets: Seep[] = [],
    gems: Gem[] = [];
  const joints = new Map<string, Ridge>();
  const mask = (x: number, z: number) => {
    let distance = 4;
    for (const [a, b, r] of keep)
      distance = min(distance, hypot(x - a, z - b) - r);
    return ease((distance - 0.16) / 1.15);
  };
  function joint(c: Cell, x: number, z: number) {
    const key = x + ":" + z + ":" + c.id;
    const known = joints.get(key);
    if (known) return known;
    let u = 0,
      v = 0,
      count = 0,
      stop = false;
    let height = c.height,
      bed = own(c)!;
    // A shared corner samples the same incident cells in the same order.
    // Tiebacks to untreated sloping shafts stay at their exact old height.
    const incident: Cell[] = [];
    for (const dx of [-0.5, 0.5])
      for (const dz of [-0.5, 0.5]) {
        const other = cellAt(x + dx, z + dz);
        if (!other) continue;
        if (!own(other)) stop = true;
        else incident.push(other);
        u += dx;
        v += dz;
        count++;
      }
    if (!stop && incident.length) {
      const edge = incident.reduce((a, b) => (b.height < a.height ? b : a));
      height = edge.height;
      bed = own(edge)!;
    }
    const m = hypot(u, v) || 1;
    u /= m;
    v /= m;
    const open = stop ? 0 : mask(x, z);
    // Border distance drives the cross section; coherent cells create larger
    // scallops while sub-metre fractures break up their silhouette.
    let near = 4.5;
    if (count < 4) near = 0;
    else
      for (let a = -4; a < 4; a++)
        for (let b = -4; b < 4; b++) {
          if (!current(x + a + 0.5, z + b + 0.5))
            near = min(near, max(0, hypot(a + 0.5, b + 0.5) - 0.5));
        }
    const room = ease(near / (height > 0.7 * 9 ? 4.05 : 2.65));
    const fault = noise(x * 0.235 + 2.71, z * 0.21 - 7.65, seed + 12);
    const loose = noise(x * 0.83, z * 0.71, seed + 1);
    const mantle = noise(x * 0.106, z * 0.121, seed + 76);
    const cut =
      height *
      (0.235 * (1 - room) + 0.155 * fault + 0.097 * loose + 0.095 * mantle);
    const span = height - min(height - 3.04, cut) * bed.relief * open;
    const side = (0.13 + 0.21 * fault) * bed.relief * open;
    const j = count === 4 ? 0.185 * open : 0;
    const roof = [
      x + side * u + j * (hash(x, z, seed + 12) - 0.5),
      c.floor(x, z) + span,
      z + side * v + j * (hash(x, z, seed + 19) - 0.5),
    ];
    const point = { x, z, u, v, open, room, bed, roof, loose };
    joints.set(key, point);
    return point;
  }
  // The first 1.9 metres keep the walking tube. Above the shoulders, deep
  // receding and overhanging laminae form a real concave section.
  const rows = [
    0, 0.061, 0.154, 0.28, 0.417, 0.57, 0.632, 0.715, 0.824, 0.861, 0.956, 1,
  ];
  function wallProfile(c: Cell, j: Ridge, i: number): V {
    const { x, z, u, v, roof, bed, open } = j;
    const y = c.floor(x, z);
    if (i === 0) return [x, y, z];
    if (i === rows.length - 1) return roof;
    const r = rows[i],
      h = roof[1] - y;
    const m = noise(0.41 * x + i * 0.39, 0.44 * z - i * 0.33, seed + 12);
    const d = noise(0.17 * x + 2 * r, 0.16 * z - 2 * r, seed + 52);
    const t =
      r + 0.018 * (m - 0.5) + 0.012 * sin(0.57 * x - 0.19 * z + i * 0.91);
    const reach = ease((h * t - 1.92) / 1.0);
    const weight = bed.relief * open;
    const swell = sin((r - 0.35) * Math.PI * 1.62);
    const undercut =
      (i === 6 || i === 9 ? -0.21 : 0.08) + (m - 0.5) * 0.71 + (d - 0.5) * 0.41;
    const thickness = min(
      0.91,
      max(-0.13, mix(-0.15 * m, 0.34 * swell + undercut + 0.11, reach)),
    );
    const drift = weight * (hash(x + 17 * i, z, seed + 312) - 0.5) * 0.28;
    return [
      x + weight * u * thickness - v * drift,
      y + t * h,
      z + weight * v * thickness + u * drift,
    ];
  }
  // Reuse a native color buffer + a pair of interpolated style values.
  // tag = 0: floor, 1: wall, 2: roof, 3: limestone, 4: gemstone.
  function vertex(p: V, bed: Bed, tag: number, brightness = 1, hue = 0) {
    const [x, y, z] = p;
    const at = pos.length / 3;
    pos.push(uv(x), uv(y), uv(z));
    const base = chalk[bed.preset];
    const v = noise(x * 0.23 - y * 0.09, z * 0.19 + y * 0.74, seed + 6);
    const f = noise(x * 0.62 - y * 0.65, z * 0.63 + y * 0.3, seed + 77);
    const w =
      tag === 0
        ? 0.48 + 0.46 * v
        : tag === 2
          ? 0.12 + 0.45 * v
          : tag === 3
            ? 0.46 + 0.43 * v
            : tag === 4
              ? hue
              : 0.12 + v * 0.57 + f * 0.24;
    const a = tag === 4 ? base[2] : base[0],
      b = tag === 4 ? base[3] : base[1];
    for (const c of [16, 8, 0])
      colors.push(
        mix(ref(a, c), ref(b, c), w) * brightness * (0.85 + 0.26 * f),
      );
    traits.push(tag, tag === 4 ? hue : bed.shade);
    return at;
  }
  function patch(pts: V[], bed: Bed, tag: number, br = 1) {
    const i = pos.length / 3;
    pts.forEach((p) => vertex(p, bed, tag, br));
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  // Wedges grow from the measured shell normal. Facets are shared by the
  // collision mesh; emissive surfaces and low rim lighting are shader-only.
  const sourceLimits = { tapers: 195, clusters: 70, drips: 18 };
  function spindle(
    base: V,
    direction: V,
    radius: number,
    bed: Bed,
    stone: boolean,
    salt: number,
  ) {
    const [x, y, z] = base,
      [dx, dy, dz] = direction;
    const sides = stone ? 7 : 5;
    const rings = stone
      ? [
          [0, 1.27],
          [0.14, 0.92],
          [0.36, 0.54],
          [0.74, 0.22],
          [1, 0.019],
        ]
      : [
          [0, 0.67],
          [0.15, 1],
          [0.76, 0.77],
          [1, 0.012],
        ];
    const offset = pos.length / 3;
    let j = 0;
    const phase = hash(salt, 19, seed) * Math.PI;
    for (const [t, r] of rings) {
      const bias = stone ? 0 : 0.98 * t;
      for (let i = 0; i < sides; i++) {
        const angle = phase + (i * Math.PI * 2) / sides + t * 0.23;
        const irregular = 0.79 + 0.38 * hash(i, salt, seed + 11);
        const rr = radius * r * irregular;
        const height = dy * t + 0.032 * rr * sin(i * 1.83 + phase);
        const p = [
          x + dx * t + cos(angle) * rr,
          y + height,
          z + dz * t + sin(angle) * rr,
        ];
        const k = vertex(
          p,
          bed,
          stone ? 3 : 4,
          stone ? 0.78 + 0.21 * t : 0.28 + 0.59 * t,
          bias,
        );
        if (j > 0) {
          const next = k + (i === sides - 1 ? 1 - sides : 1);
          indices.push(k - sides, next - sides, next, k - sides, next, k);
        }
      }
      j++;
    }
    for (let i = 1; i < sides - 1; i++) {
      indices.push(offset, offset + i + 1, offset + i);
      const tip = offset + (rings.length - 1) * sides;
      indices.push(tip, tip + i, tip + i + 1);
    }
    return [x + dx, y + dy, z + dz];
  }
  function surface(c: Cell, corners: V[], bottom: V[]) {
    const bed = own(c)!;
    const { x, z } = c;
    const joints = corners.map(([u, v]) => joint(c, u, v)),
      top = joints.map((j) => j.roof);
    stats.cells++;
    const f = c.floor(x + 0.5, z + 0.5);
    const heights = top.map((v) => v[1] - f);
    stats.minSpan = min(stats.minSpan, ...heights);
    stats.maxSpan = max(stats.maxSpan, ...heights);
    patch(bottom, bed, 0, 1.07);
    patch([top[3], top[2], top[1], top[0]], bed, 2, 0.9);
    const n = hash(x, z, seed + 27),
      karst = noise(x * 0.29, z * 0.25, seed + 8);
    if (
      stats.stalactites >= sourceLimits.tapers ||
      n > bed.clusters * (0.07 + 0.28 * karst) ||
      mask(x + 0.5, z + 0.5) < 0.95 ||
      joints.some((j) => j.open < 0.7)
    )
      return top;
    // The 1→3 diagonal is also the GPU/Rapier diagonal. Place the root on it.
    const core = top[1].map((q, i) => (q + top[3][i]) * 0.5);
    const len = min(
      core[1] - f - 2.85,
      (0.47 + 1.68 * karst) *
        (0.55 + 0.58 * hash(x, z, seed + 11)) *
        (c.height / 5.4),
    );
    if (len < 0.39) return top;
    const radius = min(0.53, 0.2 * len + 0.07);
    const salt = (x * 1024 + z) * 7;
    const dx = 0.24 * (hash(x, z, seed + 30) - 0.5) * len,
      dz = 0.16 * (hash(x, z, seed + 31) - 0.5) * len;
    const tip = spindle(
      [core[0], core[1] + 0.24, core[2]],
      [dx, -len - 0.24, dz],
      radius,
      bed,
      true,
      salt,
    );
    stats.stalactites++;
    stats.lowpoint = min(stats.lowpoint, tip[1] - f);
    if (
      hash(x, z, seed + 14) < bed.drips * 0.34 &&
      droplets.length < sourceLimits.drips
    ) {
      droplets.push({
        x: tip[0],
        y: tip[1] - 0.01,
        z: tip[2],
        floor: f,
        period: 1.38 + 2.7 * hash(x, z, seed + 49),
        phase: hash(x, z, seed + 50) * 4,
      });
    }
    if (len > 1.15) {
      for (let i = 1; i <= 2 && stats.stalactites < sourceLimits.tapers; i++) {
        const a = salt + i * 2.44;
        const tip = spindle(
          [
            core[0] + radius * 0.72 * cos(a),
            core[1] + 0.08,
            core[2] + radius * 0.72 * sin(a),
          ],
          [
            dx * 0.56,
            -len * (0.4 + 0.34 * hash(x, z, seed + 67 + i)),
            dz * 0.55,
          ],
          radius * 0.49,
          bed,
          true,
          salt + i,
        );
        stats.stalactites++;
        stats.lowpoint = min(stats.lowpoint, tip[1] - f);
      }
    }
    return top;
  }
  function wall(c: Cell, a: V, b: V, dx: number, dz: number) {
    const bed = own(c)!;
    const p = joint(c, a[0], a[2]),
      q = joint(c, b[0], b[2]);
    const x = (p.x + q.x) * 0.5,
      z = (p.z + q.z) * 0.5,
      y = c.floor(x, z);
    const u = p.x + p.x + q.x,
      v = p.z + p.z + q.z;
    stats.edges++;
    const left = rows.map((_, i) => wallProfile(c, p, i)),
      right = rows.map((_, i) => wallProfile(c, q, i));
    for (let i = 1; i < rows.length; i++) {
      // Two narrow recessed ledges and offset strata; no repeated columns.
      const band =
        i === 6 || i === 9
          ? 0.57
          : i === 1
            ? 0.55
            : i === 5 || i === 8
              ? 1.23
              : 0.92;
      patch(
        [left[i - 1], right[i - 1], right[i], left[i]],
        bed,
        1,
        band * (0.77 + hash(u, v, seed + i) * 0.39),
      );
    }
    if (
      stats.geodes >= sourceLimits.clusters ||
      mask(x, z) < 0.86 ||
      hash(u, v, seed + 80) > 0.29 * bed.clusters
    )
      return;
    const n = hash(u, v, seed + 9),
      tall = (bed.preset === "crystal" ? 1.9 : 1.07) * (0.6 + n * 0.56);
    const salt = (u * 1024 + v) * 17;
    // Start inside the edge of the wall. The tallest point is offset toward
    // the corridor, away from the old posts. Hard cap: 0.94m of lateral reach.
    const py = y + 0.19 + hash(u, v, seed + 29) * 1.41;
    const k = 2 + floor(3 * hash(u, v, seed + 39));
    for (let i = 0; i < k; i++) {
      const s = i === 0 ? 1 : 0.39 + 0.37 * hash(u, v, seed + 56 + i),
        t = (i / k - 0.5) * 0.89;
      const reach = min(0.78, 0.37 + tall * 0.23) * s;
      spindle(
        [x + dx * 0.135 + t * dz, py - 0.28 * s, z + dz * 0.135 - t * dx],
        [-dx * reach + dz * t * 0.35, tall * s, -dz * reach - dx * t * 0.35],
        (0.11 + 0.16 * n) * s,
        bed,
        false,
        salt + i,
      );
    }
    stats.geodes++;
    gems.push({
      at: [x - dx * 0.42, py + tall * 0.43, z - dz * 0.42],
      color: chalk[bed.preset][2],
      r: 1.1 + tall,
    });
  }
  function finish() {
    if (stats.lowpoint === Infinity) stats.lowpoint = stats.minSpan;
    stats.facets = indices.length / 3;
    if (
      stats.cells > 1400 ||
      stats.facets > 74000 ||
      stats.minSpan < 2.99 ||
      stats.lowpoint < 2.63
    )
      throw Error("洞岩面数或净空超限，须立即退回编辑器");
    return { pos, indices, colors, traits, stats, droplets, gems };
  }
  return {
    own,
    surface,
    wall,
    finish,
    roof: (cell: Cell, x: number, z: number) => joint(cell, x, z).roof,
  };
}
