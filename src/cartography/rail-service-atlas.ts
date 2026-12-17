// Read-only composition of already registered full runs. No physical link,
// route, vehicle or stop is created here. Tracking remains a host decision.
import { check } from "../core/protocol";
import type { RailAtlas, RailAtlasLive } from "./rail-atlas";
import type { RegionalRailIndex } from "./rail-region";

type Link = RegionalRailIndex["links"][number];
type Marker = RailAtlas["stops"][number];
type Selected = NonNullable<RailAtlasLive["selected"]>[number];
type Ref = Readonly<{ regionId: string; runId: string }>;
type Leg = Ref &
  Readonly<{
    s0: number;
    s1: number;
    lengthM: number;
    direction: 1 | -1 | "both";
  }>;
type Join = Readonly<{ sM: number; link: Link }>;
type Berth = Readonly<{
  id: string;
  regionId: string;
  runId: string;
  localM: number;
  cumulativeM: number;
  marker: Marker;
}>;
export type RailServiceAtlas = Readonly<{
  atlas: RailAtlas;
  indexFingerprint: string;
  indexGeneration: number;
  lengthM: number;
  legs: readonly Leg[];
  joins: readonly Join[];
  stops: readonly Berth[];
}>;
type ServiceGate = Readonly<{
  indexFingerprint: string;
  indexGeneration: number;
  regionReady(id: string): boolean;
  /** A reverse display needs the host's own explicit permission, not the
   * existence of a forward physical seam or the 'both' display metadata. */
  permitsBoundary(link: Link, direction: 1 | -1): boolean;
}>;
const list = <T>(items: readonly T[]): readonly T[] =>
  Object.freeze([...items]);

/** Align chart spans and station objects with the same immutable regional
 * registrations. Call once at mount, not in the draw/physics loop. */
export function composeRailServiceAtlas(
  index: RegionalRailIndex,
  order: readonly Ref[],
): RailServiceAtlas {
  check(order.length > 0, "铁路地图没有线路");
  const runs: RailAtlas["runs"][number][] = [];
  const stops: Berth[] = [],
    legs: Leg[] = [],
    joins: Join[] = [];
  const runIds = new Set<string>(),
    spanIds = new Set<string>(),
    silhouettes = new Set<string>(),
    stopIds = new Set<string>();
  let lengthM = 0;
  for (const { regionId, runId } of order) {
    const region = index.regions.find((r) => r.id === regionId);
    const run = region?.atlas.runs.find((r) => r.id === runId);
    check(
      region && run && !runIds.has(runId),
      "铁路地图线路未登记或重名：" + runId,
    );
    runIds.add(runId);
    const before = legs.at(-1);
    if (before) {
      const matches = index.links.filter(
        (link) =>
          link.from.regionId === before.regionId &&
          link.from.runId === before.runId &&
          link.to.regionId === regionId &&
          link.to.runId === runId,
      );
      check(
        matches.length === 1,
        "铁路地图不能补画不存在的边界连接：" + before.runId + " / " + runId,
      );
      joins.push(Object.freeze({ sM: lengthM, link: matches[0] }));
    }
    for (const s of run.spans) {
      // Two registrations with an alias of a full centreline must not paint
      // or count that line twice. This is not a wheel/obstruction check.
      const xy = s.samples.map(
        ({ x, z }) => Number(x.toFixed(5)) + "," + Number(z.toFixed(5)),
      );
      const a = xy.join(";"),
        b = xy.reverse().join(";");
      const slice = s.layer + ":" + (a < b ? a : b);
      check(
        !spanIds.has(s.id) && !silhouettes.has(slice),
        "重复铁路图层轨段：" + s.id,
      );
      spanIds.add(s.id);
      silhouettes.add(slice);
    }
    for (const s of region.stopAnchors.filter((s) => s.runId === runId)) {
      const marker = region.atlas.stops.find(
        (p) => p.id === "atlas/rail/" + regionId + "/" + s.id,
      );
      check(marker && !stopIds.has(s.id), "重复或无地图锚点的车站：" + s.id);
      stopIds.add(s.id);
      stops.push(
        Object.freeze({
          id: s.id,
          regionId,
          runId,
          localM: s.sM,
          cumulativeM: lengthM + s.sM,
          marker,
        }),
      );
    }
    runs.push(run);
    const s0 = lengthM;
    lengthM += run.lengthM;
    legs.push(
      Object.freeze({
        regionId,
        runId,
        s0,
        s1: lengthM,
        lengthM: run.lengthM,
        direction: run.direction,
      }),
    );
  }
  const first = index.regions.find((r) => r.id === order[0].regionId)!;
  const atlas = Object.freeze({
    ...first.atlas,
    revision: index.fingerprint,
    runs: list(runs),
    stops: list(stops.map((s) => s.marker)),
  });
  return Object.freeze({
    atlas,
    lengthM,
    stops: list(stops),
    legs: list(legs),
    joins: list(joins),
    indexFingerprint: index.fingerprint,
    indexGeneration: index.generation,
  });
}

/** Slice an already accepted itinerary into the chart's local measures.
 * No sorting coordinates in the output: decreasing values mean westbound
 * (or whatever direction that canonical underlying track actually faces). */
export function railServicePlan(
  service: RailServiceAtlas,
  fromM: number,
  toM: number | null,
  gate?: ServiceGate,
): readonly Selected[] {
  if (
    toM === null ||
    !Number.isFinite(fromM) ||
    !Number.isFinite(toM) ||
    fromM === toM ||
    Math.min(fromM, toM) < 0 ||
    Math.max(fromM, toM) > service.lengthM
  )
    return [];
  const direction = fromM < toM ? 1 : -1;
  const lo = Math.min(fromM, toM),
    hi = Math.max(fromM, toM);
  const crossed = service.joins.filter((j) =>
    direction === 1 ? fromM <= j.sM && toM > j.sM : fromM >= j.sM && toM < j.sM,
  );
  if (
    (crossed.length > 0 && !gate) ||
    (gate &&
      (gate.indexFingerprint !== service.indexFingerprint ||
        gate.indexGeneration !== service.indexGeneration))
  )
    return [];
  try {
    if (
      gate &&
      crossed.some(
        (j) =>
          gate.regionReady(j.link.from.regionId) !== true ||
          gate.regionReady(j.link.to.regionId) !== true ||
          gate.permitsBoundary(j.link, direction) !== true,
      )
    )
      return [];
    const planned: Selected[] = [];
    for (const leg of direction === 1
      ? service.legs
      : [...service.legs].reverse()) {
      const a = Math.max(leg.s0, lo),
        b = Math.min(leg.s1, hi);
      if (b <= a) continue;
      if (
        (leg.direction !== "both" && leg.direction !== direction) ||
        (gate && gate.regionReady(leg.regionId) !== true)
      )
        return [];
      // Keep the exact local end even if cumulative addition/subtraction
      // loses an ulp. The original atlas rejects >length positions.
      const local = (s: number) =>
        s === leg.s1
          ? leg.lengthM
          : Math.min(leg.lengthM, Math.max(0, s - leg.s0));
      planned.push(
        Object.freeze({
          runId: leg.runId,
          fromM: local(direction === 1 ? a : b),
          toM: local(direction === 1 ? b : a),
        }),
      );
    }
    return list(planned);
  } catch {
    // A detached host/region is not a route.
    return [];
  }
}

/**
 * A private through service may stop at a berth which is already charted
 * by an ordinary service. Reuse the *registered* marker, never infer one
 * from screen proximity. Originating region and saved marker ID stay fixed;
 * sharing a platform is not permission to move or exchange passengers.
 */
export function shareRegisteredBerths(
  guest: RegionalRailIndex["regions"][number],
  donors: readonly RegionalRailIndex["regions"][number][],
  charted: readonly RailAtlas[],
) {
  check(guest.atlas.scope === "world" && guest.stopAnchors.length > 0, "缺少共站服务");
  const sources = donors.flatMap((region) =>
    region.stopAnchors.map((stop) => ({ region, stop })),
  );
  const display: Marker[] = [];
  const berths = guest.stopAnchors.map((at) => {
    const found = sources.filter((q) => q.stop.id === at.id);
    check(found.length === 1, "原站缺失或归属冲突：" + at.id);
    const { region, stop } = found[0];
    const marker = region.atlas.stops.find(
      (m) => m.id === "atlas/rail/" + region.id + "/" + at.id,
    );
    const gapM = Math.hypot(...stop.position.map((x, i) => x - at.position[i]));
    check(
      region.id !== guest.id && region.atlas.scope === "world" &&
      marker && marker.title === at.title && marker.layer === at.layer &&
      marker.x === stop.position[0] && marker.z === stop.position[2] &&
      gapM <= .001,
      "共站位置、层或名称不符：" + at.id,
    );
    const shown = charted.filter((atlas) => atlas.stops.some((s) => s.id === marker.id));
    check(shown.length <= 1, "原站已被重复绘制：" + at.id);
    if (shown.length) {
      const view = shown[0].stops.find((s) => s.id === marker.id)!;
      check(
        shown[0].scope === "world" && view.layer === marker.layer &&
        view.title === marker.title && view.x === marker.x && view.z === marker.z,
        "原线站台已漂移：" + at.id,
      );
    } else display.push(marker);
    return Object.freeze({
      id: at.id, markerId: marker.id, regionId: region.id,
      position: stop.position, layer: stop.layer, gapM,
      services: list([...shown.map((q) => q.id), guest.id]),
      transferGranted: false,
    });
  });
  return Object.freeze({
    atlas: Object.freeze({ ...guest.atlas, stops: list(display) }),
    ownership: Object.freeze({
      schema: "windstars.rail.shared-berths.v1", units: "m", berths: list(berths),
    }),
  });
}
