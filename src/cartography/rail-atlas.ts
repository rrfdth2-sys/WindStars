// Display only. Forge steers nothing here: compilation samples existing paths;
// the host reports the chosen plan and current vehicle pose. Never infer
// service, contact, layer, a connection or teleport permission from geometry.
import { LAYERS, WORLD, check, text, type Layer } from "../core/protocol";

export type RailAtlasXYZ = readonly [number, number, number];
type Point = readonly [number, number];
type Scope = "world" | "preview";
type Direction = 1 | -1 | "both";
type Span = Readonly<{ id: string; layer: Layer; fromM: number; toM: number }>;
type Identity = Readonly<{ id: string; revision: string; scope: Scope }>;
type Run = Readonly<{
  id: string;
  lengthM: number;
  direction: Direction;
  /** Only actual chartable sections. Gaps/hidden overlaps and moving decks
   * must not be filled with a fictitious permanent rail. */
  spans: readonly Span[];
  at: (sM: number) => Readonly<{ position: RailAtlasXYZ }>;
}>;
export type RailAtlasInput = Identity &
  Readonly<{
    runs: readonly Run[];
    stops: readonly Readonly<{
      id: string;
      title: string;
      layer: Layer;
      position: RailAtlasXYZ;
    }>[];
  }>;
type SurveySample = Readonly<{ m: number; x: number; z: number }>;
type SurveySpan = Span & Readonly<{ samples: readonly SurveySample[] }>;
type Stop = Readonly<{
  id: string;
  title: string;
  layer: Layer;
  x: number;
  z: number;
}>;
type SurveyRun = Omit<Run, "at" | "spans"> &
  Readonly<{ spans: readonly SurveySpan[] }>;
export type RailAtlas = Identity &
  Readonly<{
    schema: "windstars.rail.atlas.v1";
    world: typeof WORLD;
    north: "-Z";
    units: "m";
    runs: readonly SurveyRun[];
    stops: readonly Stop[];
  }>;
type RouteLeg = Readonly<{ runId: string; fromM: number; toM: number }>;
type Vehicle = Readonly<{
  id: string;
  layer: Layer;
  /** The rendered/fixed-step pose, not a planned distance or extrapolation. */
  position: RailAtlasXYZ;
  forwardXZ?: Point;
}>;
export type RailAtlasLive = Identity &
  Readonly<{
    vehicles: readonly Vehicle[];
    /** Supply the current accepted route as slices of real runs. A proposed,
     * expired or non-existent plan should be omitted by the runtime. */
    selected?: readonly RouteLeg[];
  }>;
export type RailAtlasView = Readonly<{
  scope: Scope;
  layer: Layer;
  /** Use V01-D project(frame,x,z) or the isolated chart's camera. Coordinates
   * are logical CSS-independent pixels from the centre of the chart. */
  project: (x: number, z: number) => Point;
  w: number;
  h: number;
  circle?: boolean;
}>;

const stable = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,111}$/;
const stableId = (value: unknown) =>
  typeof value === "string" && stable.test(value);
const positionOk = (p: RailAtlasXYZ | undefined) =>
  Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);
const validLayer = (layer: Layer) => LAYERS.includes(layer);
const finiteRange = (from: number, to: number, length: number) =>
  Number.isFinite(from) &&
  Number.isFinite(to) &&
  from >= 0 &&
  to <= length &&
  from < to;

export function compileRailAtlas(input: RailAtlasInput): RailAtlas {
  const { id, revision, scope } = input;
  check(stableId(id) && stableId(revision), "无效的铁路星图标识");
  check(scope === "world" || scope === "preview", "未知的铁路星图范围");
  const ids = new Set<string>(),
    stopIds = new Set<string>();
  const shared = new Map<
    string,
    { layer: Layer; direction: Direction; samples: readonly SurveySample[] }
  >();
  let budget = 0;
  const runs = input.runs.map(({ id, lengthM, direction, spans, at }) => {
    check(stableId(id) && !ids.has(id), "重复或无效的铁路线：" + id);
    ids.add(id);
    check(
      Number.isFinite(lengthM) &&
        lengthM > 0 &&
        (direction === 1 || direction === -1 || direction === "both"),
      "无效的轨道距离或方向：" + id,
    );
    const unique = new Set<string>();
    let lastM = 0;
    const pieces = spans.map(({ id, layer, fromM, toM }) => {
      check(
        stableId(id) &&
          !unique.has(id) &&
          validLayer(layer) &&
          finiteRange(fromM, toM, lengthM) &&
          fromM >= lastM,
        "无效或重叠的轨道分段：" + id,
      );
      unique.add(id);
      lastM = toM;
      const n = Math.max(1, Math.ceil(toM - fromM - 1e-9)); // nominal 1 m along the actual 3D path.
      budget += n + 1;
      check(budget <= 16384, "铁路星图超出采样预算，请按区域分块");
      const samples = Array.from({ length: n + 1 }, (_, i): SurveySample => {
        const m = i === n ? toM : fromM + ((toM - fromM) * i) / n;
        const p = at(m).position;
        check(positionOk(p), "铁路星图采样位置无效：" + id);
        return Object.freeze({ m, x: p[0], z: p[2] });
      });
      const first = shared.get(id);
      if (first) {
        check(
          layer === first.layer &&
            direction === first.direction &&
            samples.length === first.samples.length &&
            samples.every(
              (s, i) =>
                Math.hypot(s.x - first.samples[i].x, s.z - first.samples[i].z) <
                1e-5,
            ),
          "共用轨道分段的几何、层级或方向不一致：" + id,
        );
      } else shared.set(id, { layer, direction, samples });
      return Object.freeze({
        id,
        layer,
        fromM,
        toM,
        samples: Object.freeze(samples),
      });
    });
    return Object.freeze({
      id,
      lengthM,
      direction,
      spans: Object.freeze(pieces),
    });
  });
  const stops = input.stops.map(({ id: stop, title, layer, position }) => {
    text(title);
    check(
      stableId(stop) &&
        !stopIds.has(stop) &&
        title.trim() &&
        validLayer(layer) &&
        positionOk(position),
      "无效或重复的铁路站点：" + stop,
    );
    stopIds.add(stop);
    return Object.freeze({
      id: "atlas/rail/" + id + "/" + stop,
      title,
      layer,
      x: position[0],
      z: position[2],
    });
  });
  return Object.freeze({
    schema: "windstars.rail.atlas.v1",
    world: WORLD,
    north: "-Z",
    units: "m",
    id,
    revision,
    scope,
    runs: Object.freeze(runs),
    stops: Object.freeze(stops),
  });
}

/** Input for atlasCatalog(..., otherStops). Informational only. An isolated
 * trial can never become a visible station in the permanent world chart. */
export function railAtlasStops(
  atlas: RailAtlas,
  scope: Scope,
): readonly Stop[] {
  return atlas.scope === scope ? atlas.stops : [];
}

type ChartStroke = Readonly<{
  points: readonly Point[];
  direction: Direction;
  runId: string;
}>;
export type RailAtlasProjection = Readonly<{
  network: readonly ChartStroke[];
  route: readonly ChartStroke[];
  stops: readonly (Stop & { at: Point })[];
  vehicles: readonly Readonly<{ id: string; at: Point; heading?: number }>[];
}>;

function clipSamples(
  samples: readonly SurveySample[],
  fromM: number,
  toM: number,
) {
  const point = (m: number): SurveySample => {
    const i = samples.findIndex((s) => s.m >= m);
    if (i <= 0) return i === 0 ? samples[0] : samples[samples.length - 1];
    const a = samples[i - 1],
      b = samples[i],
      t = (m - a.m) / (b.m - a.m);
    return { m, x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
  };
  return [
    point(fromM),
    ...samples.filter((s) => s.m > fromM && s.m < toM),
    point(toM),
  ];
}

/** Separate static survey and dynamic report so a reload/disconnect keeps the
 * physical paths visible but cannot keep stale cart and route data alive. */
export function projectRailAtlas(
  atlas: RailAtlas,
  view: RailAtlasView,
  actual?: RailAtlasLive,
): RailAtlasProjection {
  const blank: RailAtlasProjection = {
    network: [],
    route: [],
    stops: [],
    vehicles: [],
  };
  const { w, h, layer, project } = view;
  if (
    atlas.scope !== view.scope ||
    !validLayer(layer) ||
    !Number.isFinite(w) ||
    !Number.isFinite(h) ||
    w <= 0 ||
    h <= 0
  )
    return blank;
  const onScreen = ([x, z]: Point, margin = 0) =>
    view.circle
      ? Math.hypot(x, z) <= Math.min(w, h) / 2 - margin
      : Math.abs(x) <= w / 2 - margin && Math.abs(z) <= h / 2 - margin;
  const stroke = (
    samples: readonly SurveySample[],
    runId: string,
    direction: Direction,
  ): ChartStroke[] => {
    let west = Infinity,
      east = -Infinity,
      north = Infinity,
      south = -Infinity;
    const points = samples.map(({ x, z }) => {
      const p = project(x, z);
      west = Math.min(west, p[0]);
      east = Math.max(east, p[0]);
      north = Math.min(north, p[1]);
      south = Math.max(south, p[1]);
      return p;
    });
    // Reject control-point overflow and fully off-screen runs, without
    // rejecting a long segment whose endpoints are outside opposite edges.
    if (
      ![west, east, north, south].every(Number.isFinite) ||
      west > w / 2 ||
      east < -w / 2 ||
      north > h / 2 ||
      south < -h / 2 ||
      (east - west < 0.01 && south - north < 0.01)
    )
      return [];
    return [{ points, runId, direction }];
  };
  const surveyed = new Set<string>();
  const network = atlas.runs.flatMap(({ id, direction, spans }) =>
    spans.flatMap((s) => {
      if (s.layer !== layer || surveyed.has(s.id)) return [];
      surveyed.add(s.id);
      return stroke(s.samples, id, direction);
    }),
  );
  const stops = atlas.stops.flatMap((s) => {
    if (s.layer !== layer) return [];
    const at = project(s.x, s.z);
    return onScreen(at, 8) ? [{ ...s, at }] : [];
  });

  if (
    !actual ||
    actual.id !== atlas.id ||
    actual.revision !== atlas.revision ||
    actual.scope !== atlas.scope
  )
    return { ...blank, network, stops };
  const ids = new Set<string>();
  const vehicles = actual.vehicles.flatMap(
    ({ id, layer: shown, position, forwardXZ }) => {
      if (
        shown !== layer ||
        !stableId(id) ||
        ids.has(id) ||
        !positionOk(position)
      )
        return [];
      const [x, , z] = position;
      const at = project(x, z);
      if (!onScreen(at, 10)) return [];
      ids.add(id);
      let heading: number | undefined;
      if (forwardXZ?.length === 2 && forwardXZ.every(Number.isFinite)) {
        const [u, v] = project(x + forwardXZ[0], z + forwardXZ[1]);
        if (
          Number.isFinite(u) &&
          Number.isFinite(v) &&
          Math.hypot(u - at[0], v - at[1]) > 1e-6
        )
          heading = Math.atan2(v - at[1], u - at[0]);
      }
      return [{ id, at, heading }];
    },
  );
  const route: ChartStroke[] = [];
  for (const { runId, fromM, toM } of actual.selected ?? []) {
    const run = atlas.runs.find((r) => r.id === runId);
    const direction = fromM < toM ? 1 : -1;
    const lo = Math.min(fromM, toM),
      hi = Math.max(fromM, toM);
    // All-or-nothing on a corrupt report, so a stale plan can't appear as
    // only its first segment (especially near a double-branch entrance).
    if (
      !run ||
      !finiteRange(lo, hi, run.lengthM) ||
      (run.direction !== "both" && run.direction !== direction)
    )
      return { network, stops, vehicles, route: [] };
    for (const s of run.spans) {
      const low = Math.max(lo, s.fromM),
        high = Math.min(hi, s.toM);
      if (s.layer === layer && low < high)
        route.push(
          ...stroke(clipSamples(s.samples, low, high), runId, direction),
        );
    }
  }
  return { network, route, vehicles, stops };
}

/** Small shared ink layer. Caller owns canvas and title/glyph budget.
 * Use after terrain/water, before V01-D legend. Isolated view may draw
 * simple station dots itself; world view uses the existing legend. */
export function drawRailAtlas(
  c: CanvasRenderingContext2D,
  p: RailAtlasProjection,
  view: Pick<RailAtlasView, "w" | "h" | "circle">,
  stationDots = false,
) {
  if (
    !p.network.length &&
    !p.vehicles.length &&
    !(stationDots && p.stops.length)
  )
    return;
  const { w, h, circle } = view;
  c.save();
  c.beginPath();
  if (circle) c.arc(0, 0, Math.min(w, h) / 2, 0, Math.PI * 2);
  else c.rect(-w / 2, -h / 2, w, h);
  c.clip();
  c.lineCap = c.lineJoin = "round";
  const stroke = (
    items: readonly ChartStroke[],
    color: string,
    width: number,
  ) => {
    c.beginPath();
    for (const { points } of items) {
      c.moveTo(...points[0]);
      for (const pt of points.slice(1)) c.lineTo(...pt);
    }
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  };
  stroke(p.network, "#263646", 5);
  stroke(p.network, "#b3e1df", 2);
  stroke(p.route, "#263646", 6.5);
  stroke(p.route, "#ffca69", 3.5);
  const arrows = (items: readonly ChartStroke[], color: string) => {
    c.strokeStyle = color;
    c.lineWidth = 1.4;
    for (const { points, direction } of items) {
      if (direction === "both") continue;
      let span = 0;
      for (let i = 1; i < points.length; i++) {
        const [x, z] = points[i - 1],
          [u, v] = points[i],
          d = Math.hypot(u - x, v - z);
        span += d;
        const mx = (x + u) / 2,
          mz = (z + v) / 2;
        if (
          d < 0.2 ||
          span < 28 ||
          Math.abs(mx) > w / 2 - 8 ||
          Math.abs(mz) > h / 2 - 8
        )
          continue;
        c.save();
        c.translate(mx, mz);
        c.rotate(Math.atan2(v - z, u - x) + (direction === -1 ? Math.PI : 0));
        c.beginPath();
        c.moveTo(-4, -3);
        c.lineTo(0, 0);
        c.lineTo(-4, 3);
        c.stroke();
        c.restore();
        span = 0;
      }
    }
  };
  arrows(p.network, "#edf8f1");
  arrows(p.route, "#fff0c2");
  if (stationDots) {
    c.fillStyle = "#ffe1a3";
    c.strokeStyle = "#24374b";
    c.lineWidth = 2;
    for (const { at } of p.stops) {
      c.beginPath();
      c.arc(...at, 5, 0, 2 * Math.PI);
      c.fill();
      c.stroke();
    }
    // Preview-only small labels. World charts still use the existing V01-D
    // priorities, chart culling and accessibility directory.
    c.font = "650 12px system-ui,sans-serif";
    c.textBaseline = "middle";
    c.textAlign = "left";
    const used: { x: number; end: number; z: number }[] = [];
    for (const {
      at: [u, v],
      title,
    } of p.stops) {
      const width = c.measureText(title).width + 4;
      const x = u + 9 + width < w / 2 - 4 ? u + 9 : u - 9 - width;
      const end = x + width;
      const crosses = ([a, b]: Point) =>
        Math.abs(b - v) < 11 && a > x - 7 && a < end + 7;
      if (
        x < -w / 2 + 4 ||
        Math.abs(v) > h / 2 - 10 ||
        p.stops.some((s) => crosses(s.at)) ||
        p.vehicles.some((s) => crosses(s.at)) ||
        used.some((r) => Math.abs(r.z - v) < 15 && r.x < end && r.end > x)
      )
        continue;
      used.push({ x, end, z: v });
      c.lineWidth = 3;
      c.strokeText(title, x, v);
      c.fillText(title, x, v);
    }
  }
  for (const { at, heading } of p.vehicles) {
    c.save();
    c.translate(...at);
    c.beginPath();
    if (heading === undefined) c.arc(0, 0, 6, 0, 2 * Math.PI);
    else {
      c.rotate(heading);
      c.moveTo(8, 0);
      c.lineTo(-5, -5);
      c.lineTo(-5, 5);
      c.closePath();
    }
    c.fillStyle = "#fff7da";
    c.strokeStyle = "#304464";
    c.lineWidth = 2.5;
    c.fill();
    c.stroke();
    c.restore();
  }
  c.restore();
}
