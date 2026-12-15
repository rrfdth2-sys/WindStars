// M02-04: additive Forge registration. No terrain coordinates, storage writes,
// route search, collision, asset mounting or mechanical approval originate here.
import {
  WORLD,
  LAYERS,
  MAX_REGIONS,
  check,
  fields,
  hash,
  text,
  type Layer,
} from "../core/protocol";
import { compileRailAtlas, type RailAtlas } from "./rail-atlas";
import { compileFixedRailLane, type RailEdge, type RailVec } from "./rail-line";

const schema = "windstars.rail.region.v1";
const portSchema = "windstars.rail.port.v1";
const stable = /^[a-z][a-z0-9.-]{0,63}$/;
const validId = (id: unknown): id is string =>
  typeof id === "string" && stable.test(id);
const finite = (v: unknown, min: number, max: number): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
type Scope = "preview" | "world";
type RunSpec = Readonly<{
  id: string;
  layer: Layer;
  /** Local two-way track chart support, not movement authority. Exported
   * regional joins are still directed tail-to-head. Defaults to forward. */
  direction?: 1 | "both";
  gaugeM: number;
  maxGrade: number;
  minRadiusM: number;
  maxBankDeg?: number;
  edges: readonly RailEdge[];
}>;
type Located = Readonly<{ id: string; runId: string; sM: number }>;
type StopSpec = Located & Readonly<{ title: string }>;
type DeviceSpec = Located &
  Readonly<{
    kind: "turnout" | "rotary" | "lift";
    resources: readonly string[];
  }>;
type LineSpec = Readonly<{
  id: string;
  title: string;
  runs: readonly string[];
}>;
type PortSpec = Readonly<{ id: string; runId: string; end: "start" | "end" }>;
export type RailPortPin = Readonly<{
  regionId: string;
  portId: string;
  revision: number;
  fingerprint: string;
}>;
export type RailBoundarySpec = Readonly<{
  id: string;
  from: RailPortPin;
  to: RailPortPin;
}>;
export type RailRegionSpec = Readonly<{
  schema: typeof schema;
  id: string;
  revision: number;
  world: typeof WORLD;
  units: "m";
  north: "-Z";
  runs: readonly RunSpec[];
  stops: readonly StopSpec[];
  lines: readonly LineSpec[];
  devices: readonly DeviceSpec[];
  ports: readonly PortSpec[];
  links: readonly RailBoundarySpec[];
  resources: readonly string[];
}>;
type CompiledPort = PortSpec &
  RailPortPin &
  Readonly<{
    layer: Layer;
    gaugeM: number;
    position: RailVec;
    forward: RailVec;
  }>;
type FixedLane = ReturnType<typeof compileFixedRailLane>;
type CompiledRun = Readonly<{
  id: string;
  layer: Layer;
  gaugeM: number;
  lengthM: number;
  at: FixedLane["at"];
}>;
type AnchoredStop = StopSpec & Readonly<{ layer: Layer; position: RailVec }>;
type CompiledRegion = Readonly<{
  id: string;
  revision: number;
  fingerprint: string;
  atlas: RailAtlas;
  runs: readonly CompiledRun[];
  stopAnchors: readonly AnchoredStop[];
  ports: readonly CompiledPort[];
  lines: readonly LineSpec[];
  devices: readonly (DeviceSpec & { layer: Layer; position: RailVec })[];
  resources: readonly string[];
}>;
type Boundary = Readonly<{
  owner: string;
  id: string;
  from: CompiledPort;
  to: CompiledPort;
  gapM: number;
  tangentDot: number;
}>;
export type RegionalRailIndex = Readonly<{
  schema: "windstars.rail.regional-index.v1";
  scope: Scope;
  fingerprint: string;
  /** In-memory publication generation, never persisted to a player save. */
  generation: number;
  regions: readonly CompiledRegion[];
  links: readonly Boundary[];
}>;
type RuntimeGate = Readonly<{
  /** Authorization must have been granted for the mounted index being queried. */
  indexFingerprint: string;
  indexGeneration: number;
  regionReady: (id: string) => boolean;
  permitsBoundary: (link: Boundary) => boolean;
}>;

const serial = (obj: unknown): string => {
  if (Array.isArray(obj)) return "[" + obj.map(serial).join(",") + "]";
  if (obj && typeof obj === "object")
    return (
      "{" +
      Object.entries(obj)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([k, v]) => JSON.stringify(k) + ":" + serial(v))
        .join(",") +
      "}"
    );
  return JSON.stringify(obj);
};
const vector = (p: RailVec): RailVec => Object.freeze([...p]) as RailVec;
const list = <T>(xs: readonly T[]): readonly T[] => Object.freeze([...xs]);
function unique<T>(values: readonly T[], name: string, id: (v: T) => string) {
  const result = new Set<string>();
  for (const v of values) {
    const k = id(v);
    check(validId(k) && !result.has(k), "无效或重复铁路" + name + "：" + k);
    result.add(k);
  }
  return result;
}
const idsOf = (values: readonly string[], name: string) =>
  unique(values, name, (x) => x);
const quality = (a: RailVec, b: RailVec) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const dot = (a: RailVec, b: RailVec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

async function compileRegion(
  q: RailRegionSpec,
  scope: Scope,
): Promise<CompiledRegion> {
  fields(
    q,
    "schema id revision world units north runs stops lines devices ports links resources",
  );
  check(
    q?.schema === schema &&
      q.world === WORLD &&
      q.units === "m" &&
      q.north === "-Z",
    "区域铁路坐标、单位或合同版本不匹配",
  );
  check(
    validId(q.id) && Number.isSafeInteger(q.revision) && q.revision > 0,
    "无效的区域铁路身份或版本",
  );
  for (const a of [
    q.runs,
    q.stops,
    q.lines,
    q.devices,
    q.ports,
    q.links,
    q.resources,
  ])
    check(Array.isArray(a) && a.length <= 256, "区域铁路分组缺失或超出预算");
  check(q.runs.length > 0, "区域铁路没有实轨");
  const regionResources = idsOf(q.resources, "资源");
  unique(q.runs, "线路段", (r) => r.id);
  unique(q.stops, "站点", (r) => r.id);
  unique(q.lines, "线路", (r) => r.id);
  unique(q.devices, "设备", (r) => r.id);
  unique(q.ports, "接驳口", (r) => r.id);
  unique(q.links, "跨区接驳", (r) => r.id);
  const edges = new Map<string, string>();
  let edgeCount = 0;
  const lanes = new Map(
    q.runs.map((r) => {
      check(
        LAYERS.includes(r.layer) &&
          (r.direction === undefined ||
            r.direction === 1 ||
            r.direction === "both") &&
          finite(r.gaugeM, 0.5, 1.6) &&
          finite(r.maxGrade, 0.02, 0.18) &&
          finite(r.minRadiusM, 2.5, 60) &&
          (r.maxBankDeg === undefined || finite(r.maxBankDeg, 0, 12.8)) &&
          Array.isArray(r.edges) &&
          r.edges.length <= 128,
        "无效的铁路线路段：" + r.id,
      );
      edgeCount += r.edges.length;
      check(edgeCount <= 512, "一个铁路区的轨段过多，请拆成地区");
      for (const edge of r.edges) {
        check(edge && validId(edge.id), "无效的物理钢轨标识");
        const signature = serial({ layer: r.layer, gaugeM: r.gaugeM, edge });
        const seen = edges.get(edge.id);
        check(
          seen === undefined || seen === signature,
          "物理钢轨 ID 被不同轨段复用：" + edge.id,
        );
        edges.set(edge.id, signature);
      }
      return [
        r.id,
        {
          spec: r,
          lane: compileFixedRailLane(
            "main",
            r.edges,
            r.maxGrade,
            r.minRadiusM,
            0,
            r.maxBankDeg,
          ),
        },
      ];
    }),
  );
  const location = ({ runId, sM }: Located) => {
    const r = lanes.get(runId);
    check(r && finite(sM, 0, r.lane.lengthM), "铁路锚点不在对应线路：" + runId);
    return { layer: r.spec.layer, position: vector(r.lane.at(sM).position) };
  };
  const positions = q.stops.map((s): AnchoredStop => {
    text(s.title);
    return Object.freeze({
      id: s.id,
      title: s.title,
      runId: s.runId,
      sM: s.sM,
      ...location(s),
    });
  });
  const lines = q.lines.map((l) => {
    text(l.title);
    check(
      Array.isArray(l.runs) &&
        l.runs.length > 0 &&
        l.runs.every((r) => lanes.has(r)),
      "线路缺失或引用陌生轨段：" + l.id,
    );
    idsOf(l.runs, "线路轨段");
    return Object.freeze({ id: l.id, title: l.title, runs: list(l.runs) });
  });
  const devices = q.devices.map((d) => {
    check(
      ["turnout", "rotary", "lift"].includes(d.kind) &&
        Array.isArray(d.resources),
      "未知铁路设备：" + d.id,
    );
    idsOf(d.resources, "设备资源");
    check(
      d.resources.every((r) => regionResources.has(r)),
      "设备资源未在区域注册：" + d.id,
    );
    // Registered location only. Never interpret a device entry as traversable.
    return Object.freeze({
      id: d.id,
      kind: d.kind,
      runId: d.runId,
      sM: d.sM,
      resources: list(d.resources),
      ...location(d),
    });
  });
  const physicalPorts = new Set<string>();
  const ports = await Promise.all(
    q.ports.map(async ({ id, runId, end }): Promise<CompiledPort> => {
      const found = lanes.get(runId);
      const key = runId + ":" + end;
      check(
        found && (end === "start" || end === "end") && !physicalPorts.has(key),
        "缺失或重复的实际铁路轨口：" + id,
      );
      physicalPorts.add(key);
      const { spec, lane } = found;
      const at = lane.at(end === "start" ? 0 : lane.lengthM);
      const position = vector(at.position),
        forward = vector(at.tangent);
      const contract = {
        schema: portSchema,
        world: WORLD,
        units: "m",
        north: "-Z",
        regionId: q.id,
        portId: id,
        revision: q.revision,
        runId,
        end,
        // Bind exact authoring geometry, not platform-specific arc/tangent
        // floats. Node Forge and WebView can verify the same pin; geometric
        // continuity below still uses the actual sampled physical frames.
        geometry: spec.edges,
        gaugeM: spec.gaugeM,
        layer: spec.layer,
      };
      const fingerprint = await hash(serial(contract));
      return Object.freeze({
        id,
        runId,
        end,
        regionId: q.id,
        portId: id,
        revision: q.revision,
        gaugeM: spec.gaugeM,
        layer: spec.layer,
        position,
        forward,
        fingerprint,
      });
    }),
  );
  const fingerprint = await hash(serial(q));
  const runs = [...lanes].map(([id, { spec, lane }]) =>
    Object.freeze({
      id,
      layer: spec.layer,
      gaugeM: spec.gaugeM,
      lengthM: lane.lengthM,
      at: lane.at,
    }),
  );
  const atlas = compileRailAtlas({
    id: q.id,
    scope,
    revision: fingerprint,
    runs: [...lanes].map(([id, { spec, lane }]) => ({
      id,
      lengthM: lane.lengthM,
      direction: spec.direction ?? 1,
      at: lane.at,
      spans: lane.edges.map((e) => ({
        id: e.id,
        layer: spec.layer,
        fromM: e.s0,
        toM: e.s1,
      })),
    })),
    stops: positions,
  });
  return Object.freeze({
    id: q.id,
    revision: q.revision,
    fingerprint,
    atlas,
    runs: list(runs),
    stopAnchors: list(positions),
    ports: list(ports),
    lines: list(lines),
    devices: list(devices),
    resources: list(q.resources),
  });
}

/** Compute immutable port pins before making a link request. Coordinates and
 * tangents come from real Bézier/arc samples, never external survey guesses. */
export async function surveyRailRegion(
  input: RailRegionSpec,
  scope: Scope = "preview",
) {
  check(scope === "preview" || scope === "world", "未知铁路注册范围");
  const q = structuredClone(input);
  return compileRegion(q, scope);
}
async function index(
  scope: Scope,
  regions: readonly CompiledRegion[],
  links: readonly Boundary[],
  generation: number,
): Promise<RegionalRailIndex> {
  const fingerprint = await hash(
    serial({
      scope,
      regions: regions.map((r) => [r.id, r.fingerprint]),
      links: links.map((l) => [
        l.owner,
        l.id,
        l.from.fingerprint,
        l.to.fingerprint,
      ]),
    }),
  );
  return Object.freeze({
    schema: "windstars.rail.regional-index.v1",
    scope,
    fingerprint,
    generation,
    regions: list(regions),
    links: list(links),
  });
}
export async function emptyRailRegions(scope: Scope = "preview") {
  check(scope === "preview" || scope === "world", "未知铁路注册范围");
  return index(scope, [], [], 0);
}
const keyOf = (p: RailPortPin) => p.regionId + ":" + p.portId;
export function railPortPin(p: RailPortPin): RailPortPin {
  return Object.freeze({
    regionId: p.regionId,
    portId: p.portId,
    revision: p.revision,
    fingerprint: p.fingerprint,
  });
}
function pinned(regions: readonly CompiledRegion[], claim: RailPortPin) {
  fields(claim, "regionId portId revision fingerprint");
  check(
    claim &&
      validId(claim.regionId) &&
      validId(claim.portId) &&
      /^[0-9a-f]{64}$/.test(claim.fingerprint),
    "跨区接驳口缺少身份或内容指纹",
  );
  const port = regions
    .find((r) => r.id === claim.regionId)
    ?.ports.find((p) => p.id === claim.portId);
  check(
    port &&
      port.fingerprint === claim.fingerprint &&
      port.revision === claim.revision,
    "未注册、已失效或版本不匹配的轨口：" + keyOf(claim),
  );
  return port;
}

/** Compare-and-swap candidate. Only the incoming region is compiled. Any
 * mismatch rejects the whole append; the caller retains the original index. */
export async function registerRailRegion(
  base: RegionalRailIndex,
  input: RailRegionSpec,
  expected: string,
) {
  check(base.fingerprint === expected, "铁路注册快照已过期");
  const q = structuredClone(input);
  check(
    q &&
      !base.regions.some((r) => r.id === q.id) &&
      base.regions.length < MAX_REGIONS,
    "区域铁路已存在，V1 不覆盖已注册地区",
  );
  const added = await compileRegion(q, base.scope);
  const regions = [...base.regions, added];
  const occupied = new Set(
    base.links.flatMap((l) => [keyOf(l.from), keyOf(l.to)]),
  );
  const links = q.links.map((l) => {
    const from = pinned(regions, l.from),
      to = pinned(regions, l.to);
    check(
      from.regionId !== to.regionId &&
        (from.regionId === q.id || to.regionId === q.id),
      "新地区不得重连两处既有区域：" + l.id,
    );
    check(
      from.end === "end" &&
        to.end === "start" &&
        from.layer === to.layer &&
        Math.abs(from.gaugeM - to.gaugeM) <= 1e-6,
      "跨区轨口方向、图层或轨距不一致：" + l.id,
    );
    const gapM = quality(from.position, to.position),
      tangentDot = dot(from.forward, to.forward);
    check(
      gapM < 0.001 && tangentDot > 0.99985,
      "跨区轨口位置或切向不连续：" + l.id,
    );
    check(
      !occupied.has(keyOf(from)) && !occupied.has(keyOf(to)),
      "轨口已有连接，不能绕过道岔接第二条线：" + l.id,
    );
    occupied.add(keyOf(from));
    occupied.add(keyOf(to));
    return Object.freeze({ owner: q.id, id: l.id, from, to, gapM, tangentDot });
  });
  return index(
    base.scope,
    regions,
    [...base.links, ...links],
    base.generation + 1,
  );
}

/** No persistence or asset destruction. Refuse to strand dependent regions. */
export async function removeRailRegion(
  base: RegionalRailIndex,
  regionId: string,
  expected: string,
) {
  check(
    base.fingerprint === expected &&
      base.regions.some((r) => r.id === regionId),
    "撤回铁路区的身份或快照无效",
  );
  check(
    !base.links.some(
      (l) =>
        l.owner !== regionId &&
        (l.from.regionId === regionId || l.to.regionId === regionId),
    ),
    "另一区域仍引用该铁路，请先撤回依赖区域",
  );
  return index(
    base.scope,
    base.regions.filter((r) => r.id !== regionId),
    base.links.filter((l) => l.owner !== regionId),
    base.generation + 1,
  );
}

/** Optional mount-side staging pointer. No successor pointer changes before
 * every check succeeds; an async build that lost its base cannot publish. */
export function railRegistry(initial: RegionalRailIndex) {
  let snapshot = initial;
  const transact = async (
    next: (base: RegionalRailIndex) => Promise<RegionalRailIndex>,
  ) => {
    const old = snapshot;
    const candidate = await next(old);
    check(snapshot === old, "注册期间铁路快照已发生变化");
    snapshot = candidate;
    return candidate;
  };
  return Object.freeze({
    read: () => snapshot,
    register: (input: RailRegionSpec, expected: string) =>
      transact((base) => registerRailRegion(base, input, expected)),
    remove: (id: string, expected: string) =>
      transact((base) => removeRailRegion(base, id, expected)),
  });
}

/** Inform the existing region loader of what may be needed. This layer does
 * not fetch resources or admit an asset merely because its ID was declared. */
export function railRegionLoadPlan(base: RegionalRailIndex, id: string) {
  const region = base.regions.find((r) => r.id === id);
  if (!region) return;
  const neighbours = new Set(
    base.links.flatMap((l) =>
      l.from.regionId === id
        ? [l.to.regionId]
        : l.to.regionId === id
          ? [l.from.regionId]
          : [],
    ),
  );
  return Object.freeze({
    regionId: id,
    fingerprint: region.fingerprint,
    resources: region.resources,
    peers: list(
      base.regions
        .filter((r) => neighbours.has(r.id))
        .map((r) =>
          Object.freeze({
            regionId: r.id,
            fingerprint: r.fingerprint,
            resources: r.resources,
          }),
        ),
    ),
  });
}

/** Staging data for the existing navigation host. An exactly matched dry
 * join is not movement authority. No region is loaded by querying this. */
export function railBoundarySuccessors(
  base: RegionalRailIndex,
  regionId: string,
  runId: string,
  gate?: RuntimeGate,
): readonly Boundary[] {
  if (
    !gate ||
    gate.indexFingerprint !== base.fingerprint ||
    gate.indexGeneration !== base.generation
  )
    return [];
  return base.links.filter((l) => {
    if (l.from.regionId !== regionId || l.from.runId !== runId) return false;
    try {
      return (
        gate.regionReady(l.from.regionId) === true &&
        gate.regionReady(l.to.regionId) === true &&
        gate.permitsBoundary(l) === true
      );
    } catch {
      return false;
    }
  });
}

export function railRegionReceipt(base: RegionalRailIndex) {
  return {
    schema: base.schema,
    scope: base.scope,
    fingerprint: base.fingerprint,
    regions: base.regions.map((r) => ({
      id: r.id,
      revision: r.revision,
      fingerprint: r.fingerprint,
      atlasStops: r.atlas.stops,
      runs: r.runs.map(({ id, layer, lengthM }) => ({ id, layer, lengthM })),
      ports: r.ports,
      lines: r.lines,
      devices: r.devices,
      resources: r.resources,
    })),
    links: base.links.map((l) => ({
      id: l.id,
      owner: l.owner,
      clearance: "requires-host-grant",
      from: keyOf(l.from),
      to: keyOf(l.to),
      gapM: l.gapM,
      tangentDot: l.tangentDot,
    })),
  };
}
