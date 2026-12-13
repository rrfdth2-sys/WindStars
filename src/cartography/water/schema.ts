// S4-W / API 1. Authored coordinates are absolute metres, local gravity is -Y.
// Data only: no callbacks, module names, URLs or content-pack interpretation.
export type XYZ = [number, number, number];
export type Bounds = [number, number, number, number];
export type Position = { x: number; y: number; z: number };
export const kinds = [
  "lake",
  "river",
  "creek",
  "waterfall",
  "underground",
  "pond",
  "sky",
] as const;
export type Body = {
  id: string;
  title: string;
  kind: (typeof kinds)[number];
  layer: "L-2" | "L-1" | "L0" | "L+1" | "L+2";
  // Downstream centreline, horizontal basin outline, or lip and impact.
  points: XYZ[];
  width: number;
  depth: number;
  bed: "terrain" | "gallery" | "profile" | "flat";
  speed: number;
  direction: [number, number];
  clarity: number;
  turbidity: number;
  wave: number;
  ecology: "spring" | "shoal" | "glow" | "none";
  next?: string;
  obstacles?: XYZ[]; // x,z,radius of submerged obstacles
  wall?: { drop: number; radius: number; offset: number }; // fall deflector
  density?: number;
};
export type Habitat = {
  id: string;
  body: string;
  at: XYZ;
  radius: number;
  fish: number;
  plants: number;
  glow?: boolean;
};
export type Relief = {
  id: string;
  body: string;
  width: number;
  shoulder: number;
  points: XYZ[];
};
export type Vault = {
  id: string;
  body: string;
  width: number;
  rise: number;
  stone: number;
  points: XYZ[];
};
export type Landmark = {
  id: string;
  body: string;
  title: string;
  kind: "entry" | "ruin" | "grotto" | "lookout";
  at: XYZ;
};
export type WaterPlan = {
  schema: 1;
  world: "windstars";
  bounds: Bounds;
  seed: number;
  bodies: Body[];
  habitats?: Habitat[];
  relief?: Relief[];
  vaults?: Vault[];
  landmarks?: Landmark[];
};
export const basin = (b: Body) => b.kind === "lake" || b.kind === "pond";
const keys = (v: unknown, names: string) =>
  v &&
  typeof v === "object" &&
  !Array.isArray(v) &&
  Object.keys(v).every((k) => names.split(" ").includes(k));
const num = (x: number, a: number, b: number) =>
  Number.isFinite(x) && x >= a && x <= b;
const tuple = (v: unknown, n: number): v is number[] =>
  Array.isArray(v) && v.length === n && v.every(Number.isFinite);
const idOK = (s: unknown) =>
  typeof s === "string" && /^[a-z][a-z0-9-]{0,47}$/.test(s);
export function readWater(value: unknown): WaterPlan {
  const d = value as WaterPlan;
  if (
    !keys(
      d,
      "world schema bounds seed bodies habitats relief vaults landmarks",
    ) ||
    d.world !== "windstars" ||
    d.schema !== 1 ||
    !tuple(d.bounds, 4) ||
    d.bounds.some((v) => !num(v, -260, 260)) ||
    d.bounds[0] >= d.bounds[2] ||
    d.bounds[1] >= d.bounds[3] ||
    !Number.isSafeInteger(d.seed) ||
    !num(d.seed, 0, 4294967295) ||
    !Array.isArray(d.bodies) ||
    d.bodies.length > 48
  )
    throw Error("水域版本、范围或预算无效");
  const ids = new Set<string>();
  let nodes = 0;
  const [x0, z0, x1, z1] = d.bounds;
  const within = (x: number, z: number) => num(x, x0, x1) && num(z, z0, z1);
  for (const b of d.bodies) {
    if (
      !keys(
        b,
        "id title kind layer points width depth bed speed direction clarity turbidity wave ecology next obstacles wall density",
      ) ||
      !idOK(b.id) ||
      ids.has(b.id) ||
      typeof b.title !== "string" ||
      b.title.length < 1 ||
      b.title.length > 40 ||
      !kinds.includes(b.kind) ||
      !["L-2", "L-1", "L0", "L+1", "L+2"].includes(b.layer) ||
      !["terrain", "gallery", "profile", "flat"].includes(b.bed) ||
      !["spring", "shoal", "glow", "none"].includes(b.ecology) ||
      !num(b.speed, 0, 3) ||
      !num(b.depth, 0.015, 35) ||
      !num(b.width, 0.2, 180) ||
      !tuple(b.direction, 2) ||
      !num(Math.hypot(...b.direction), 0.001, 128) ||
      ![b.clarity, b.turbidity, b.wave, b.density ?? 1].every((v) =>
        num(v, 0, 1),
      ) ||
      !Array.isArray(b.points) ||
      b.points.length < (basin(b) ? 3 : 2) ||
      b.points.length > 256 ||
      (nodes += b.points.length) > 1536 ||
      (b.next !== undefined && !idOK(b.next))
    )
      throw Error("水体字段、稳定 ID 或节点无效");
    ids.add(b.id);
    for (const [i, p] of b.points.entries()) {
      if (!tuple(p, 3) || !within(p[0], p[2]) || !num(p[1], -34, 151))
        throw Error(b.id + " 节点越界");
      const q = b.points[i - 1];
      if (q && (basin(b) ? q[1] !== p[1] : q[1] < p[1] - 0.00001))
        throw Error(b.id + " 水面非水平或逆坡");
      if (
        q &&
        b.kind !== "waterfall" &&
        Math.hypot(q[0] - p[0], q[2] - p[2]) < 0.02
      )
        throw Error(b.id + " 重复节点");
    }
    if (
      b.obstacles !== undefined &&
      (!Array.isArray(b.obstacles) ||
        b.obstacles.length > 64 ||
        b.obstacles.some(
          (v) => !tuple(v, 3) || !within(v[0], v[1]) || !num(v[2], 0.1, 12),
        ))
    )
      throw Error(b.id + " 障碍物无效");
    if (
      b.wall !== undefined &&
      (b.kind !== "waterfall" ||
        !keys(b.wall, "drop radius offset") ||
        !num(b.wall.drop, 0.25, b.points[0][1] - b.points[1][1] - 0.1) ||
        !num(b.wall.radius, 0.2, b.width) ||
        !num(b.wall.offset, -b.width, b.width))
    )
      throw Error(b.id + " 岩壁无效");
    if (
      b.kind === "waterfall" &&
      (b.points.length !== 2 ||
        b.points[0][1] - b.points[1][1] < 0.3 ||
        !b.next)
    )
      throw Error(b.id + " 落差或受水区无效");
  }
  for (const b of d.bodies)
    if (b.next && (!ids.has(b.next) || b.next === b.id))
      throw Error(b.id + " 受水区不存在");
  if (d.habitats !== undefined) {
    if (!Array.isArray(d.habitats) || d.habitats.length > 64)
      throw Error("生态区域预算无效");
    const seen = new Set<string>();
    let fish = 0,
      plants = 0;
    for (const h of d.habitats) {
      if (
        !keys(h, "id body at radius fish plants glow") ||
        !idOK(h.id) ||
        seen.has(h.id) ||
        !ids.has(h.body) ||
        !tuple(h.at, 3) ||
        !within(h.at[0], h.at[2]) ||
        !num(h.at[1], -34, 151) ||
        !num(h.radius, 0.6, 32) ||
        !Number.isInteger(h.fish) ||
        !num(h.fish, 0, 32) ||
        !Number.isInteger(h.plants) ||
        !num(h.plants, 0, 196) ||
        (h.glow !== undefined && typeof h.glow !== "boolean") ||
        (fish += h.fish) > 420 ||
        (plants += h.plants) > 2100
      )
        throw Error("生态对象、坐标或预算错误");
      seen.add(h.id);
    }
  }
  const siteIds = new Set<string>();
  const unique = (s: { id: string; body: string }) => {
    if (!idOK(s.id) || siteIds.has(s.id) || !ids.has(s.body))
      throw Error("水下地点 ID 错误");
    siteIds.add(s.id);
  };
  for (const collection of [d.relief, d.vaults, d.landmarks])
    if (
      collection !== undefined &&
      (!Array.isArray(collection) || collection.length > 32)
    )
      throw Error("水下地点预算错误");
  const bounded = (v: XYZ) =>
    tuple(v, 3) && within(v[0], v[2]) && num(v[1], -34, 151);
  for (const f of [...(d.relief ?? []), ...(d.vaults ?? [])]) {
    if (
      !keys(f, "id body width points shoulder rise stone") ||
      !num(f.width, 3, 42) ||
      !Array.isArray(f.points) ||
      f.points.length < 2 ||
      f.points.length > 80 ||
      f.points.some(
        (v, i) =>
          !bounded(v) ||
          (i &&
            Math.hypot(v[0] - f.points[i - 1][0], v[2] - f.points[i - 1][2]) <
              0.1),
      )
    )
      throw Error("水下路径错误");
    unique(f);
  }
  for (const f of d.relief ?? [])
    if (!num(f.shoulder, 0, 5) || !keys(f, "id body width points shoulder"))
      throw Error("峡谷边坡错误");
  for (const f of d.vaults ?? [])
    if (
      !num(f.rise, 2.5, 20) ||
      !num(f.stone, 0.3, 6) ||
      !keys(f, "id body width rise stone points")
    )
      throw Error("洞室尺度错误");
  for (const f of d.landmarks ?? []) {
    if (
      !keys(f, "id body title kind at") ||
      !bounded(f.at) ||
      typeof f.title !== "string" ||
      f.title.length < 1 ||
      f.title.length > 28 ||
      !["entry", "ruin", "grotto", "lookout"].includes(f.kind)
    )
      throw Error("水下地标错误");
    unique(f);
  }
  return d;
}
