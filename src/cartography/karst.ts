// A thin parametric boundary of the existing tunnel union, not a new grid.
// Same shell triangles go to the renderer and Rapier. Authoring can use this
// module headlessly; no Three.js, DOM, collision world or timers here.
import { cellAt } from "./cells";
import { insideWestSeat,splitWestSeat,westStraightSeat,densityStraightSeat,densitySeatAt } from "./straight-roof-seat";
import { fitMine } from "./mine-kit";
import { footprintAt, walkingBand, isWestRaisedHeaderRecord,isStraightDensityV1 } from "./geology";
import { wallMount } from "./wall-mount";
import type { Bed, Study } from "./geology";
import type { Feature } from "./layout";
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
export function shapeRock(plan: Study, models: Feature[] = []) {
  const { seed, keep, preserveLegacy } = plan;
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
    skerries: 0,
    tiebacks: 0,
    braces: 0,
    sidings: 0,
    lamps: 0,
    lowpoint: Infinity,
    minSpan: Infinity,
    maxSpan: 0,
  };
  const droplets: Seep[] = [],
    gems: Gem[] = [];
  const joints = new Map<string, Ridge>();
  // Reserve columns and cart sidings before the geological scatter.
  const fittings = (plan.fittings ?? []).filter(f=>!isStraightDensityV1(f)).flatMap((f) => footprintAt(f));
  const mask = (x: number, z: number) => {
    let distance = 4;
    for (const [a, b, r] of keep)
      distance = min(distance, hypot(x - a, z - b) - r);
    for (const [a, b] of fittings)
      distance = min(distance, hypot(x - a, z - b) - 0.26);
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
        if (!own(other)) {
          stop = true;
          // End the vault on the lower of the surveyed lintels, rather
          // than exposing the rectangular step between them. Leave the
          // host's open shafts, floor and ramp profile entirely alone.
          if (!other.open && !other.shaft)
            height = min(
              height,
              max(3.1, other.height + other.floor(x, z) - c.floor(x, z)),
            );
        }
        incident.push(other);
        u += dx;
        v += dz;
        count++;
      }
    if (incident.length) {
      const edge = incident.reduce((a, b) => (b.height < a.height ? b : a));
      if (!stop) {
        height = edge.height;
        bed = own(edge)!;
      } else
        for (const side of incident)
          if (own(side)) height = min(height, side.height);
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
    const j = count === 4 ? 0.293 * open : 0;
    const roof = [
      x + side * u + j * (hash(x, z, seed + 12) - 0.5),
      c.floor(x, z) + span,
      z + side * v + j * (hash(x, z, seed + 19) - 0.5),
    ];
    const point = { x, z, u, v, open, room, bed, roof, loose };
    joints.set(key, point);
    return point;
  }
  // Keep knee-level talus in a narrow margin. Above the shoulders, deep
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
    // Break the ruler-straight foot seam with a weathered toe. The wider
    // shoulder and crest remain above a standing capsule. Offset is inward
    // only; a recess outside the survey would permit losing the region.
    const k = noise(x * 0.31 + 26, z * 0.33 - 4, seed + 131);
    const toe =
      (i === 1 ? 0.66 : i === 2 ? 0.51 : 0.29) * (0.28 + k * 0.57 + m * 0.46) +
      (m - 0.46) * 0.26;
    const thickness = min(
      0.91,
      max(0.018, mix(toe, 0.48 * swell + undercut + 0.15, reach)),
    );
    const drift =
      weight *
      (hash(x + 17 * i, z, seed + 312) - 0.5) *
      (u * v === 0 ? 0.26 : 0.024);
    // The inward limit prevents neighboring corners of a metre-square
    // from folding over one another at a dead end.
    const w = u * v === 0 ? thickness : min(0.49, thickness);
    if (preserveLegacy) {
      // Preserve the entire old capsule-swept envelope, not just the tested
      // points. All lower strata recede outwards; use an explicit junction
      // at walkingBand so interpolation cannot tilt into the safety band.
      // At corner joins the incident-cell normal points out of the grid.
      const seam = 5;
      const bridge = rows[seam];
      if (i <= seam) {
        const rise = i === seam ? walkingBand : walkingBand * t / bridge;
        const relief = i === seam ? 0 : weight * (0.024 + 0.085 * k) * sin(Math.PI * r / bridge);
        return [x - u * relief, y + rise, z - v * relief];
      }
      return [
        x + weight * u * w - v * drift,
        y + walkingBand + (h - walkingBand) * (t - bridge) / (1 - bridge),
        z + weight * v * w + u * drift,
      ];
    }
    return [
      x + weight * u * w - v * drift,
      y + t * h,
      z + weight * v * w + u * drift,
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
  const sourceLimits = { tapers: 195, clusters: 64, drips: 18, skerries: 236 };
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
    const quad=[top[3],top[2],top[1],top[0]];
    let seats=[] as (typeof densityStraightSeat)[];
    if(preserveLegacy&&c.id==="miners-loop"){
     if(plan.fittings?.some(isWestRaisedHeaderRecord))seats.push(westStraightSeat);
     for(const f of plan.fittings??[])if(isStraightDensityV1(f))seats.push(densitySeatAt(f.at,f.along));
    }
    const split=seats.map(s=>splitWestSeat(quad,s)).find(v=>v!==null);
    if(split)for(const tri of split){
      const i=pos.length/3;tri.forEach(q=>vertex(q,bed,2,.9));indices.push(i,i+1,i+2);
    }else patch(quad,bed,2,.9);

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
    if(seats.some(s=>insideWestSeat(core[0],core[2],.40,s)))return top;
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
  // Weathered breccia grows from the rock face. Embed the root, step up
  // two broken fracture shelves, and close the crown. This shares the
  // same block, lighting and collision budget as the parent wall.
  function skerry(
    x: number,
    y: number,
    z: number,
    dx: number,
    dz: number,
    len: number,
    depth: number,
    h: number,
    bed: Bed,
    salt: number,
  ) {
    if (stats.skerries >= sourceLimits.skerries) return;
    const sides = 6,
      start = pos.length / 3;
    const k = hash(salt, 2, seed + 1);
    const rings = [
      [-0.06, 0.84, 0],
      [0.24, 1, 0.11],
      [0.74, 0.72, -0.17],
      [1, 0.28, -0.29],
    ];
    for (let j = 0; j < rings.length; j++) {
      const [level, r, inset] = rings[j];
      for (let i = 0; i < sides; i++) {
        const a = (i * Math.PI) / 3 + k + 0.089 * j;
        const along =
          len *
          (r * cos(a) * (0.76 + hash(salt, i, seed) * 0.31) +
            0.37 * level * (k - 0.43));
        const into =
          depth *
          (r * sin(a) * (0.67 + hash(salt, i, seed + 23) * 0.44) + inset);
        const e = vertex(
          [
            x - dx * into + dz * along,
            y +
              h *
                (level +
                  (0.03 + 0.17 * level) *
                    (hash(salt + i, j, seed + 171) - 0.5)),
            z - dz * into - dx * along,
          ],
          bed,
          1,
          0.57 + 0.5 * level,
        );
        if (j > 0) {
          const next = e + (i === sides - 1 ? 1 - sides : 1);
          indices.push(e - sides, next - sides, next, e - sides, next, e);
        }
      }
    }
    const end = start + (rings.length - 1) * sides;
    for (let j = 1; j < sides - 1; j++)
      indices.push(start, start + j + 1, start + j, end, end + j, end + j + 1);
    stats.skerries++;
  }
  const protectedProp = (x: number, z: number, r: number) =>
    models.some(
      (f) =>
        f.kind === "model" &&
        Math.hypot(x - f.points[0][0], z - f.points[0][2]) < r,
    );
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
      mask(x, z) < 0.86 ||
      protectedProp(x, z, 1.45) ||
      Math.min(p.open, q.open) < 0.44
    )
      return;
    const pile = noise(x * 0.39 - 2.9, z * 0.33 + 8.9, seed + 201);
    const wallHeight = min(p.roof[1], q.roof[1]) - y;
    const shaftBand = preserveLegacy ? walkingBand + 0.15 : 0;
    const safeHeight = (h: number) => preserveLegacy
      ? min(h, max(0.1, wallHeight - shaftBand - 0.05)) : h;
    const salt = (u * 1024 + v) * 17;
    if (hash(u, v, seed + 191) < bed.relief * (0.16 + pile * 0.51)) {
      const k = hash(u, v, seed + 192);
      skerry(
        x - dx * 0.33,
        y + shaftBand,
        z - dz * 0.33,
        dx,
        dz,
        0.45 + k * 0.57,
        0.31 + pile * 0.39,
        safeHeight(0.36 + 1.08 * k * (0.46 + pile)),
        bed,
        salt,
      );
      if (k > 0.31) {
        const side = (pile > 0.46 ? 1 : -1) * (0.31 + k * 0.23);
        skerry(
          x - dx * 0.67 + dz * side,
          y + shaftBand,
          z - dz * 0.67 - dx * side,
          dx,
          dz,
          0.25 + k * 0.22,
          0.23 + pile * 0.23,
          safeHeight(0.13 + 0.29 * pile),
          bed,
          salt + 1,
        );
      }
    }
    if (
      stats.geodes >= sourceLimits.clusters ||
      hash(u, v, seed + 80) > (0.19 + 0.14 * pile) * bed.clusters
    )
      return;
    const n = hash(u, v, seed + 9);
    let tall = (bed.preset === "crystal" ? 1.9 : 1.07) * (0.6 + n * 0.56);
    const elevated = hash(u, v, seed + 79) > 0.63;
    const py = preserveLegacy
      ? y + walkingBand + 0.40 + hash(u, v, seed + 29) * min(0.65, max(0, wallHeight - 3.1))
      : y + (elevated ? 1.16 : 0.24) + hash(u, v, seed + 29) * 0.84;
    if (preserveLegacy) tall = min(tall, max(0.30, wallHeight - (py-y) + 0.15));
    const k = 2 + floor(4 * hash(u, v, seed + 39));
    for (let i = 0; i < k; i++) {
      const s = i === 0 ? 1 : 0.39 + 0.37 * hash(u, v, seed + 56 + i),
        t = i === 0 ? 0 : (i / (k - 1) - 0.58) * 1.24;
      const flare = i === 0 ? (hash(u, v, seed + 179) - 0.5) * 0.76 : t * 0.66;
      const reach =
        min(0.87, 0.53 + tall * 0.14 + 0.18 * hash(u, v, seed + 102 + i)) *
        (0.78 + 0.31 * s);
      const lift = Math.min(0.92, hash(u, v, seed + 152 + i) * 0.43 + 0.52) * s;
      spindle(
        [x - dx * 0.066 + t * dz, py - 0.29 * s, z - dz * 0.066 - t * dx],
        [-dx * reach + dz * flare, tall * lift, -dz * reach - dx * flare],
        (0.13 + 0.17 * n) * (0.5 + 0.56 * s),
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
  // A dye-only tieback for the first four metres of an unchanged,
  // adjoining, closed drift. Only substitute the host's original quads;
  // the contour, physical coordinates and aperture are left unchanged.
  function tieback(c: Cell) {
    if (c.shaft || c.open || c.exit || c.layer !== "L-1" || own(c)) return;
    for (let i = 1; i <= 4; i++)
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const next = cellAt(c.x + dx * i, c.z + dz * i);
        if (!next || !own(next)) continue;
        let valid = true;
        for (let k = 1; k < i; k++)
          if (cellAt(c.x + dx * k, c.z + dz * k)?.id !== c.id) valid = false;
        if (valid) {
          stats.tiebacks++;
          return own(next);
        }
      }
  }
  // Existing collection props keep their proper box colliders. When lifted,
  // the approved rocks and crates sit on surveyed stone brackets; no foyer
  // model is made transparently non-solid to pass the compatibility check.
  function shelf(f: Feature) {
    if (f.kind !== "model" || !f.solid) return;
    const [x, y, z] = f.points[0];
    const c = cellAt(x, z);
    if (!c || !own(c)) return;
    const anchor = wallMount(x,z, (cell) => !!own(cell));
    if (!anchor || y - c.floor(x,z) < walkingBand + 0.19) return;
    const { dx, dz, distance } = anchor;
    const bed = own(c)!;
    const width = Math.min(0.81, Math.max(0.38, (f.scale ?? 1) * 1.5));
    const rock = (u: number, v: number, h: number) => [x + u*dx + v*dz, y+h, z + u*dz - v*dx];
    const front = -width, back = distance + 0.30;
    const bank = [
      rock(front, -width * .72, -.025),
      rock(front * .94, width, -.013),
      rock(back, width * .65, .021),
      rock(back, -width, .012),
      rock(front * .29, -width * .48, -.16),
      rock(front * .15, width * .59, -.21),
      rock(back, width * .52, -.20),
      rock(back, -width * .74, -.23),
    ];
    for (const face of [[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]])
      patch(face.map((i)=>bank[i]),bed,1,0.92);
  }
  function measuredWall(span: number) {
    stats.edges++;
    stats.minSpan = min(stats.minSpan, span);
    stats.maxSpan = max(stats.maxSpan, span);
  }
  const fixedPatches = {
    face: (pts: V[], tag: number, tint: number, bed: Bed) => {
      const start = pos.length / 3;
      for (const p of pts) {
        pos.push(...p.map(uv));
        for (const k of [16, 8, 0]) colors.push(ref(tint, k));
        traits.push(tag, bed.shade);
      }
      indices.push(start,start+1,start+2,start,start+2,start+3);
    },
    glaze: (at: V, color: number, r: number) => {
      stats.lamps++;
      gems.unshift({at,color,r});
    },
    ore: (at: V, d: V, r: number, i: number, bed: Bed) => {
      spindle(at, d, r, bed, false, seed + i);
    },
  };
  function finish() {
    if (preserveLegacy) for (const f of models) shelf(f);
    for (const f of plan.fittings ?? []) {
      if(isStraightDensityV1(f))continue;
      const c = cellAt(...f.at)!,
        bed = own(c)!;
      fitMine(f, c.floor(...f.at), bed, {
        face: (pts, tag, tint) => fixedPatches.face(pts,tag,tint,bed),
        glow: fixedPatches.glaze,
        ore: (at, d, r, i) => fixedPatches.ore(at,d,r,i,bed),
      }, preserveLegacy, preserveLegacy && isWestRaisedHeaderRecord(f));
      if (f.kind === "brace") stats.braces++;
      else stats.sidings++;
    }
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
    tieback,
    patch,
    measuredWall,
    fixedPatches,
    rockTip(base: V, direction: V, radius: number, bed: Bed, salt: number, floor: number) {
      stats.stalactites++;
      const tip=spindle(base,direction,radius,bed,true,salt);
      stats.lowpoint=min(stats.lowpoint,tip[1] - floor);
      return tip;
    },
    addFrame() { stats.braces++; },
    finish,
    roof: (cell: Cell, x: number, z: number) => joint(cell, x, z).roof,
  };
}
