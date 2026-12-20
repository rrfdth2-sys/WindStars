import { check } from "../../src/core/protocol";
import {
  areaM2,
  edgeDistance,
  insideRing,
  LEGACY_EDGE,
  RENDER_EDGE,
  type Exterior,
  type XZ,
} from "../../src/cartography/exterior";
import { indexOf, type Bounds, type Field } from "../../src/cartography/region";

type Section = {
  t: number;
  bedY: number;
  bottomWidth_m: number;
  sideSlope: number;
  bankfullDepth_m: number;
  shoulder_m: number;
};
export type Channel = {
  id: string;
  flowTo: string;
  points: [number, number, number][];
  sections: Section[];
};
export type ExteriorDesign = Exterior & {
  relief: {
    levelY: number;
    amplitudeM: number;
    blendM: number;
    ridgeHeightM: number;
    ridgeWidthM: number;
  };
  /** Optional excavation controls only. S4 owns all runtime water. */
  channel?: Channel;
  s4?: import("../../src/cartography/water/tributary").TributarySettings;
};

function fields(obj: object, required: string, optional = "") {
  const need = required.split(" "),
    keys = new Set([...need, ...optional.split(" ")]);
  check(
    !!obj &&
      typeof obj === "object" &&
      !Array.isArray(obj) &&
      need.every((k) => Object.hasOwn(obj, k)) &&
      Object.keys(obj).every((k) => k !== "" && keys.has(k)),
    "外扩合同字段错误",
  );
}
const between = (n: number, l: number, h: number) =>
  Number.isFinite(n) && n >= l && n <= h;
const eq = ([x, z]: XZ, [u, v]: XZ) => x === u && z === v;
function intersects(a: XZ, b: XZ, c: XZ, d: XZ) {
  const side = ([u, v]: XZ, [x, z]: XZ, [p, q]: XZ) =>
    (x - u) * (q - v) - (z - v) * (p - u);
  return (
    [0, 1].every(
      (i) =>
        Math.max(a[i], b[i]) >= Math.min(c[i], d[i]) &&
        Math.max(c[i], d[i]) >= Math.min(a[i], b[i]),
    ) &&
    side(a, b, c) * side(a, b, d) <= 0 &&
    side(c, d, a) * side(c, d, b) <= 0
  );
}
export function validateExterior(e: ExteriorDesign, b: Bounds) {
  fields(e, "version ring seam relief", "channel s4");
  if (e.s4 !== undefined) {
    fields(e.s4, "version source title");
    check(!!e.channel && e.s4.version === 1 && e.s4.source === "spring" &&
      typeof e.s4.title === "string" && e.s4.title.trim().length > 0 &&
      e.s4.title.length <= 40, "缺少试走水道、泉源或有效名称");
  }
  const { ring: r, seam: s, relief: q } = e;
  const valid = (p: XZ) =>
    Array.isArray(p) && p.length === 2 && p.every(Number.isInteger);
  check(
    e.version === 1 &&
      Array.isArray(r) &&
      r.length >= 6 &&
      r.length <= 128 &&
      r.every(valid) &&
      Array.isArray(s) &&
      s.length === 2 &&
      s.every(valid) &&
      eq(r[0], s[0]) &&
      eq(r.at(-1)!, s[1]),
    "外扩轮廓或接缝错误",
  );
  const axis = s[0][0] === s[1][0] ? 0 : 1;
  const edge = s[0][axis];
  check(
    Math.abs(edge) === LEGACY_EDGE &&
      s[1][axis] === edge &&
      Math.abs(s[0][1 - axis] - s[1][1 - axis]) >= 4 &&
      r.every(
        (p, i) =>
          Math.abs(p[1 - axis]) <= LEGACY_EDGE &&
          (!i || i === r.length - 1 || Math.sign(edge) * p[axis] > LEGACY_EDGE),
      ) &&
      r.some((p) => Math.sign(edge) * p[axis] > RENDER_EDGE + 4),
    "必须沿旧边界向外，禁止内填或只开放旧绘制余量",
  );
  for (const i of [0, 1]) {
    check(
      Math.min(...r.map((p) => p[i])) === b[i] &&
        Math.max(...r.map((p) => p[i])) === b[i + 2],
      "存储边界必须紧贴有效地形掩膜",
    );
  }
  const ratio = areaM2(r) / ((b[2] - b[0]) * (b[3] - b[1]));
  check(ratio > 0.2 && ratio < 0.95, "外扩不能是退化或矩形区域");
  for (let i = 0; i < r.length; i++) {
    const a = r[i],
      end = (i + 1) % r.length,
      cur = r[end];
    check(Math.hypot(cur[0] - a[0], cur[1] - a[1]) >= 2, "外扩边过短");
    for (let j = i + 1; j < r.length; j++) {
      const n = (j + 1) % r.length;
      if (j === end || i === n) continue;
      check(!intersects(a, cur, r[j], r[n]), "外扩掩膜自交");
    }
  }
  fields(q, "levelY amplitudeM blendM ridgeHeightM ridgeWidthM");
  check(
    between(q.levelY, 1, 80) &&
      between(q.amplitudeM, 0.1, 15) &&
      between(q.blendM, 8, 96) &&
      between(q.ridgeHeightM, 2, 50) &&
      between(q.ridgeWidthM, 4, 48),
    "地形配方越界",
  );
  if (e.channel) {
    const c = e.channel;
    fields(c, "id flowTo points sections");
    check(
      [c.id, c.flowTo].every(
        (id) => typeof id === "string" && /^[a-z][a-z0-9-]{0,38}$/.test(id),
      ) && c.id !== c.flowTo,
      "水道标识错误",
    );
    check(
      Array.isArray(c.points) &&
        c.points.length >= 2 &&
        c.points.length <= 128 &&
        Array.isArray(c.sections) &&
        c.sections.length === c.points.length,
      "断面数量与控制点不符",
    );
    let length = 0;
    const arc: number[] = [];
    c.points.forEach((p, i) => {
      check(
        Array.isArray(p) &&
          p.length === 3 &&
          p.every(Number.isFinite) &&
          insideRing(r, p[0], p[2]) &&
          between(p[1], -8, 120),
        "水道坐标越界",
      );
      if (i) {
        const [x, y, z] = c.points[i - 1],
          l = Math.hypot(x - p[0], z - p[2]);
        check(l >= 1 && p[1] <= y, "水道逆坡或重复节点");
        for (let j = 0; j <= Math.ceil(l); j++) {
          const t = j / Math.ceil(l);
          check(
            insideRing(r, x + (p[0] - x) * t, z + (p[2] - z) * t),
            "水道穿出有效掩膜",
          );
        }
        length += l;
      }
      arc.push(length);
    });
    c.sections.forEach((p, i) => {
      fields(p, "t bedY bottomWidth_m sideSlope bankfullDepth_m shoulder_m");
      const d = c.points[i][1] - p.bedY;
      check(
        between(p.t, 0, 1) &&
          Math.abs(arc[i] / length - p.t) < 1e-5 &&
          between(p.bedY, -9, 119) &&
          (!i || p.bedY < c.sections[i - 1].bedY) &&
          between(p.bottomWidth_m, 0.5, 18) &&
          between(p.sideSlope, 0.2, 10) &&
          between(p.bankfullDepth_m, 0.3, 12) &&
          between(p.shoulder_m, 0.5, 32) &&
          d > 0 &&
          d < p.bankfullDepth_m,
        "水道底坡、岸高或断面参数不一致",
      );
    });
  }
}

const ease = (a: number) => {
  const t = Math.min(1, Math.max(0, a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function excavate(
  c: Channel,
  x: number,
  z: number,
  terrain: number,
  join: number,
) {
  let closest = Infinity,
    value = terrain;
  for (let i = 1; i < c.points.length; i++) {
    const [a, , b] = c.points[i - 1],
      [u, , v] = c.points[i],
      dx = u - a,
      dz = v - b;
    const f = Math.max(
      0,
      Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)),
    );
    const distance = Math.hypot(x - a - dx * f, z - b - dz * f);
    if (distance >= closest) continue;
    closest = distance;
    const get = (k: keyof Section) =>
      mix(c.sections[i - 1][k], c.sections[i][k], f);
    const y = get("bedY"),
      run = get("sideSlope"),
      bank = get("bankfullDepth_m");
    const side = Math.max(0, distance - get("bottomWidth_m") / 2);
    const shore = y + Math.min(bank, side / run);
    // The terminal thalweg follows the measured receiving bed without an
    // intermediate rise to the surrounding hills. Ease only the dry shoulders.
    const blend = 1 - (1 - join) * ease(side / Math.max(1, bank * run));
    value = mix(
      terrain,
      mix(shore, terrain, ease((side - bank * run) / get("shoulder_m"))),
      blend,
    );
  }
  return value;
}

/** Preserve the old collision edge and two adjacent colour/AO samples exactly.
 * Only sample the original world as far as its last real mesh vertex.
 * The continuation beyond that is a procedural proposal, not survey data. */
export function sculptExterior(
  e: ExteriorDesign,
  seed: number,
  field: Field,
  base: (x: number, z: number) => number,
) {
  const { ring, seam, relief: r, channel: c } = e;
  const axis = seam[0][0] === seam[1][0] ? 0 : 1,
    sign = Math.sign(seam[0][axis]);
  const [left, north, right, south] = field.bounds;
  const outlet = c?.points.at(-1);
  const anchorEnd = outlet
    ? sign * outlet[axis === 0 ? 0 : 2]
    : LEGACY_EDGE + 2;
  check(
    anchorEnd >= LEGACY_EDGE + 2 && anchorEnd <= RENDER_EDGE,
    "接收水口必须落在已测绘旧边缘",
  );
  if (outlet)
    check(
      Math.abs(base(outlet[0], outlet[2]) - c!.sections.at(-1)!.bedY) <= 0.05,
      "新水道末端河床与旧水口不闭合",
    );
  const phase =
    (((Math.imul(seed, 1664525) + 1013904223) >>> 0) / 0x100000000) *
    Math.PI *
    2;
  for (let z = north; z <= south; z++)
    for (let x = left; x <= right; x++) {
      const normal = sign * (axis === 0 ? x : z);
      const side = axis === 0 ? z : x;
      const offset = normal - LEGACY_EDGE;
      const rimDistance = edgeDistance(ring, x, z, true);
      if (!insideRing(ring, x, z) && rimDistance > 2.5) continue; // ghost samples for contour edge cells only
      const old = (a: number) =>
        axis === 0 ? base(sign * a, side) : base(side, sign * a);
      const warm = old(Math.min(normal, RENDER_EDGE));
      let y = warm;
      if (normal > anchorEnd) {
        const k = ease(
          (normal - anchorEnd) /
            Math.max(8, r.blendM - (anchorEnd - LEGACY_EDGE) + 2),
        );
        const shoulders =
          Math.sin(0.068 * x + 0.041 * z + phase) +
          0.53 * Math.cos(0.087 * z - 0.053 * x - phase) +
          0.23 * Math.sin(0.176 * x - 0.13 * z);
        const ridge =
          r.ridgeHeightM *
          ease(1 - rimDistance / r.ridgeWidthM) *
          (0.89 +
            0.08 * Math.cos((x + z) * 0.23) +
            0.06 * Math.sin(0.34 * x - 0.18 * z + phase));
        // Ease the terminal slope of the surveyed apron without sampling a
        // fictional old-world height past it.
        const tangent =
          normal > RENDER_EDGE
            ? Math.max(-0.36, Math.min(0.36, warm - old(RENDER_EDGE - 1)))
            : 0;
        const anchor =
          warm +
          tangent * 7 * (1 - Math.exp(-Math.max(0, normal - RENDER_EDGE) / 7));
        y = mix(anchor, r.levelY + shoulders * r.amplitudeM + ridge, k);
        if (c) y = excavate(c, x, z, y, ease((normal - anchorEnd) / 8));
        if (normal <= RENDER_EDGE) y = mix(warm, y, ease(rimDistance / 6));
      }
      field.heights[indexOf(field.bounds, x, z)] = Math.round(y * 1000) / 1000;
    }
}
