// V01-D, schema 1. A searchable map index, not another map raster, route planner,
// teleport list, or source of save IDs. Positions are world metres, +X east, -Z north.
import { WORLD, LAYERS, check, text, type Layer } from "../core/protocol";
import { insideRing, oldWorld } from "./exterior";
import { isBridge } from "./paths";
import type { District } from "./region";
import { project, type Frame } from "./surface-chart";
import { basin, type Body, type XYZ } from "./water/schema";
import type { createField } from "./water/field";

// [priority, minimum logical px/metre]. The focused target wins over these
// thresholds, not over layer or view clipping. Unlocked sites outrank locked.
export const atlasStyle = {
  site: [90, 0],
  region: [86, 0],
  station: [82, 0],
  entry: [75, 0.95],
  marker: [72, 1],
  dive: [68, 1.7],
  bridge: [60, 1.25],
  water: [56, 1.25],
  building: [52, 2],
  road: [35, 3],
} as const;
export type AtlasKind = keyof typeof atlasStyle;
export type AtlasSource = Readonly<{
  id: string;
  title: string;
  kind: AtlasKind;
  layer: Layer;
  x: number;
  z: number;
}>;
export type AtlasItem = AtlasSource &
  Readonly<{
    priority: number;
    minZoom: number;
    // A hint for the existing travel list only. NEVER a destination XYZ.
    travel?: Readonly<{ buttonId: string; unlocked: boolean }>;
  }>;
export type AtlasCatalog = Readonly<{
  schema: 1;
  world: typeof WORLD;
  units: "m";
  north: "-Z";
  items: readonly AtlasItem[];
}>;

export function indexAtlas(
  survey: readonly AtlasSource[],
  buttons: ReadonlyMap<string, NonNullable<AtlasItem["travel"]>> = new Map(),
): AtlasCatalog {
  const ids = new Set<string>();
  const items = survey.map(({ id, title, x, z, kind, layer }): AtlasItem => {
    text(id, 256);
    text(title);
    check(
      !ids.has(id) &&
        id.trim() &&
        title.trim() &&
        LAYERS.includes(layer) &&
        Object.hasOwn(atlasStyle, kind) &&
        Number.isFinite(x) &&
        Number.isFinite(z),
      "无效或重复的星图项：" + id,
    );
    ids.add(id);
    const [rank, threshold] = atlasStyle[kind];
    // Deep layers have no region overview labels. Keep surveyed landmarks
    // discoverable when zoomed out; the ordinary collision budget still applies.
    const minZoom = kind === "marker" && layer.startsWith("L-") ? 0 : threshold;
    const travel = buttons.get(id);
    if (travel)
      check(
        ["site", "entry", "marker", "station", "dive"].includes(kind),
        "测绘项不可传送",
      );
    return Object.freeze({
      id,
      title,
      x,
      z,
      kind,
      layer,
      minZoom,
      priority: rank - (travel && !travel.unlocked ? 12 : 0),
      ...(travel && { travel: Object.freeze({ ...travel }) }),
    });
  });
  // Depend on stable identity, never JSON insertion order or locale-specific ICU.
  items.sort(
    (a, b) =>
      b.priority - a.priority || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
  return Object.freeze({
    schema: 1,
    world: WORLD,
    units: "m",
    north: "-Z",
    items: Object.freeze(items),
  });
}

// Operate directly on assertReady(compile(project)) or on the mounted snapshot.
// No planned lot, storage rectangle, placeholder light or editor-only resource
// gets a map icon. Multi-layer Ways use actual samples on each layer only.
export function districtAtlas(districts: readonly District[]): AtlasSource[] {
  const out: AtlasSource[] = [];
  for (const d of districts) {
    const add = (
      key: string,
      title: string,
      kind: AtlasKind,
      [x, , z, layer]: District["start"],
    ) => {
      if (d.exterior)
        check(
          layer === "L0" && insideRing(d.exterior.ring, x, z),
          "星图项不在扩展轮廓内：" + key,
        );
      const id = "atlas/" + d.id + "/" + key;
      out.push({ id, title, kind, x, z, layer });
    };
    // A cave study start is a harness location, NOT an in-game region.
    // Underground way goals stay under CaveGuide/waySlice.
    if (!d.caveStudy) add("region", d.title, "region", d.start);
    for (const s of d.structures)
      if (s.kind === "hall" || s.kind === "inn")
        add("structure/" + s.id, s.title, "building", s.at);
    for (const way of d.ways) {
      for (const layer of new Set(way.points.map((p) => p[3]))) {
        const line = way.points.filter((p) => p[3] === layer);
        const p = line[Math.floor(line.length / 2)];
        add(
          "way/" + way.id + "/" + layer,
          way.title,
          isBridge(way) ? "bridge" : "road",
          p,
        );
      }
    }
  }
  return out;
}

// Read only active S4 bodies. A terrain recipe cannot make a dry tributary
// appear, nor can an L0 depth at the same XZ bless an underground body.
type Water = Pick<
  ReturnType<typeof createField>,
  "plan" | "exterior" | "sample" | "surface"
>;
function* probes(b: Body): Generator<XYZ> {
  const p = b.points;
  if (basin(b)) {
    const [x, z] = p.reduce(([sx, sz], [u, , v]) => [sx + u, sz + v], [0, 0]);
    const mid: XYZ = [x / p.length, p[0][1], z / p.length];
    yield mid;
    for (const [u, y, v] of p) yield [(mid[0] + u) / 2, y, (mid[2] + v) / 2];
  } else {
    // Prefer the body interior; never use a naked AABB centre.
    const m = Math.floor(p.length / 2);
    for (let i = 0; i < p.length; i++) {
      const k = m + (i % 2 ? -(i + 1) / 2 : i / 2);
      // Both endpoints of a wet section can be dry (L−2 has exactly this case).
      if (k > 0) {
        const [x, y, z] = p[k - 1],
          [u, v, w] = p[k];
        yield [(x + u) / 2, (y + v) / 2, (z + w) / 2];
      }
      yield p[k];
    }
  }
}
export function waterAtlas(
  field: Water,
  districts: readonly District[],
): AtlasSource[] {
  const out: AtlasSource[] = [];
  const inside = (b: Body, x: number, z: number) =>
    oldWorld(x, z) ||
    (b.layer === "L0" &&
      districts.some((d) => d.exterior && insideRing(d.exterior.ring, x, z)));
  for (const b of [...field.plan.bodies, ...field.exterior]) {
    // A fall is not a third water column. Mark only its lip and only when
    // both the named upstream and receiving S4 bodies are wet and connected.
    if (b.kind === "waterfall") {
      const [[x, y, z], [u, v, w]] = b.points;
      const lip = field.sample({ x, y, z }, 0),
        drop = field.sample({ x: u, y: v, z: w }, 0);
      if (
        inside(b, x, z) &&
        lip &&
        drop &&
        lip.body.layer === b.layer &&
        lip.body.next === b.id &&
        drop.body.id === b.next &&
        lip.depth > 0 &&
        drop.depth > 0 &&
        lip.surfaceY > drop.surfaceY
      )
        out.push({
          id: "atlas/water/" + b.id,
          title: b.title,
          kind: "water",
          x,
          z,
          layer: b.layer,
        });
      continue;
    }
    for (const [x, y, z] of probes(b)) {
      if (!inside(b, x, z)) continue;
      const col =
        b.layer === "L0"
          ? field.surface(x, z, 0)
          : field.sample({ x, y, z }, 0);
      if (
        col &&
        col.body.id === b.id &&
        col.body.layer === b.layer &&
        Number.isFinite(col.depth) &&
        col.depth > 0 &&
        col.surfaceY > col.bedY
      ) {
        out.push({
          id: "atlas/water/" + b.id,
          title: b.title,
          kind: "water",
          x,
          z,
          layer: b.layer,
        });
        break;
      }
    }
  }
  return out;
}

type DisplayOptions = {
  size?: number;
  circle?: boolean;
  targetId?: string;
  maxIcons?: number;
  maxLabels?: number;
  measureLabel?: (title: string) => number;
};
export type VisibleAtlasItem = AtlasItem & {
  u: number;
  v: number;
  label: boolean;
};

// Coordinates relative to canvas centre, never CSS, client or backing pixels.
// Label contract: centred at (u,v+20), 16 logical px high. Suppress rather
// than translate map features; a label never hides a higher-ranked icon.
export function visibleAtlasItems(
  catalog: AtlasCatalog,
  layer: Layer,
  frame: Frame,
  options: DisplayOptions = {},
): VisibleAtlasItem[] {
  const {
    size = 510,
    circle = size === 280,
    targetId,
    maxIcons = circle ? 10 : 32,
    maxLabels = circle ? 2 : 9,
    measureLabel = (t) => 16 * Array.from(t).length,
  } = options;
  check(
    catalog.schema === 1 &&
      catalog.world === WORLD &&
      catalog.units === "m" &&
      catalog.north === "-Z" &&
      LAYERS.includes(layer) &&
      [size, frame.zoom].every((n) => Number.isFinite(n) && n > 0) &&
      [frame.ox, frame.oz].every(Number.isFinite) &&
      [maxLabels, maxIcons].every((n) => Number.isSafeInteger(n) && n >= 0),
    "无效的星图投影",
  );
  const half = size / 2,
    limit = circle ? half - 16 : half - 3;
  const inside = (x: number, y: number) =>
    (circle ? Math.hypot(x, y) : Math.max(Math.abs(x), Math.abs(y))) <= limit;
  const chosen: VisibleAtlasItem[] = [];
  const selected = targetId && catalog.items.find((p) => p.id === targetId);
  const candidates = selected
    ? [selected, ...catalog.items.filter((q) => q !== selected)]
    : catalog.items;
  for (const p of candidates) {
    if (chosen.length >= maxIcons) break;
    if (p.layer !== layer || (p !== selected && frame.zoom < p.minZoom))
      continue;
    const [u, v] = project(frame, p.x, p.z);
    if (
      !inside(Math.abs(u) + 8, Math.abs(v) + 8) ||
      chosen.some((a) => Math.hypot(u - a.u, v - a.v) < 22)
    )
      continue;
    chosen.push({ ...p, u, v, label: false });
  }
  type Box = { u: number; v: number; w: number; h: number };
  const boxes: Box[] = chosen.map(({ u, v }) => ({ u, v, w: 9, h: 9 }));
  let labels = 0;
  for (const p of chosen) {
    if (labels === maxLabels) break;
    const w = measureLabel(p.title) / 2 + 4,
      u = p.u,
      v = p.v + 20,
      h = 9;
    if (
      !Number.isFinite(w) ||
      w <= 4 ||
      !inside(Math.abs(u) + w, Math.abs(v) + h) ||
      boxes.some(
        (b) => Math.abs(b.u - u) < b.w + w && Math.abs(b.v - v) < b.h + h,
      )
    )
      continue;
    boxes.push({ u, v, w, h });
    p.label = true;
    labels++;
  }
  return chosen;
}
