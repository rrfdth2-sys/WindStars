// Offline Forge review, not a world feature, save key, or traffic authority.
// One pinned commissioning profile for now. No synthetic expansion of its
// authority to an adjacent track, a coincident floor, or even the full 28 m.
import { check, fields, hash } from "../../src/core/protocol";

type XYZ = Readonly<{ x: number; y: number; z: number }>;
type Box = [number, number, number, number, number, number]; // center, full size, m
type Survey = {
  schema: string;
  frame: string;
  pin: { fixture: string; host: string };
  cartId: string;
  hardEndsM: [number, number];
  network: {
    networkId: string;
    revision: number;
    nodes: { id: string; pos: XYZ }[];
    edges: { id: string; from: string; to: string; points: XYZ[] }[];
    stations: { id: string; edgeId: string; s: number }[];
    safeAnchors: { id: string; edgeId: string; s: number; facing: number }[];
  };
  geometry: { rails: Box[]; sleepers: Box[]; bed: Box; massKg: number };
};

// Commissioned A v3 graph and C4 host pin; see docs/M01E_RAIL_REVIEW.md.
// Pin the actual partner payload, not the caller's own "passed" declaration.
const straight = {
  pinSHA: "1786d5b6e3dbcbdb164a905e17591e41e8e42ea2dbeaeffde432d4d559e39d84",
  networkSHA:
    "469f8def7d515b5268eda445f1121953561324ba49f1f05167831a27a75cdcfc",
  frame: "windstars.lab.xyz-m-y-up-north-minus-z",
  length: 28,
  mass: 280,
  pitch: 1.06,
  gauge: 1,
  headWidth: 0.06,
  steelHeight: 0.112,
  foundationY: 142,
  railTopY: 142.18,
  stationTolerance: 0.05,
  sleeper: { start: 0.25, pitch: 0.62, width: 0.24, height: 0.07, span: 1.63 },
};
// 20 µm for float32 collider coordinates at Y=142 m; never a field seam tolerance.
const epsilon = 2e-5;
const close = (a: number, b: number) => Math.abs(a - b) <= epsilon;
const box = (v: Box) =>
  Array.isArray(v) &&
  v.length === 6 &&
  Array.from(v).every(Number.isFinite) &&
  v.slice(3).every((n) => n > 0);
const top = (v: Box) => v[1] + v[4] / 2;
const foot = (v: Box) => v[1] - v[4] / 2;
const aligned = (a: Box, b: Box) => a.every((v, i) => close(v, b[i]));
const lineDistance = (a: XYZ, b: XYZ) =>
  Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);

function surveySupport(g: Survey["geometry"], start: XYZ, end: XYZ) {
  fields(g, "rails sleepers bed massKg");
  const { rails, sleepers, bed } = g,
    { length, steelHeight, headWidth, foundationY: y, sleeper: s } = straight;
  const mid = (start.x + end.x) / 2;
  check(g.massKg === straight.mass, "M01E_MASS");
  check(
    box(bed) && aligned(bed, [mid, y - 0.25, start.z, length, 0.5, 3.6]),
    "M01E_BED",
  );
  // C4 has exactly two uninterrupted cuboids, not a replaceable B2 turnout.
  check(
    Array.isArray(rails) && rails.length === 2 && Array.from(rails).every(box),
    "M01E_STOCK",
  );
  for (const b of rails) {
    check(
      close(b[0] - b[3] / 2, start.x) && close(b[0] + b[3] / 2, end.x),
      "M01E_END_GAP",
    );
    check(
      close(top(b), start.y) &&
        close(b[4], steelHeight) &&
        close(b[5], headWidth),
      "M01E_SECTION",
    );
  }
  const [left, right] = rails;
  const pitchM = right[2] - left[2],
    innerGaugeM = pitchM - (left[5] + right[5]) / 2;
  check(
    close((left[2] + right[2]) / 2, start.z) &&
      close(pitchM, straight.pitch) &&
      close(innerGaugeM, straight.gauge),
    "M01E_GAUGE",
  );
  check(
    Array.isArray(sleepers) &&
      sleepers.length === Math.ceil((length - s.start) / s.pitch),
    "M01E_SLEEPER_COUNT",
  );
  let maxGapM = 0,
    maxEmbedM = 0;
  for (const [i, tie] of sleepers.entries()) {
    check(box(tie), "M01E_SLEEPER");
    const toe = foot(tie) - top(bed);
    const joints = rails.map((b) => foot(b) - top(tie));
    maxGapM = Math.max(maxGapM, toe, ...joints);
    maxEmbedM = Math.max(maxEmbedM, -toe, ...joints.map((v) => -v));
    check(maxGapM <= epsilon, "M01E_SUPPORT_GAP");
    check(
      aligned(tie, [
        start.x + s.start + i * s.pitch,
        y + s.height / 2,
        start.z,
        s.width,
        s.height,
        s.span,
      ]),
      "M01E_SLEEPER_SEAT",
    );
    check(
      rails.every((b) => Math.abs(b[2] - tie[2]) + b[5] / 2 <= tie[5] / 2) &&
        Math.abs(tie[0] - bed[0]) + tie[3] / 2 <= bed[3] / 2,
      "M01E_FOOTPRINT",
    );
  }
  return {
    pitchM,
    innerGaugeM,
    railSeatCount: sleepers.length * 2,
    bedSeatCount: sleepers.length,
    maxGapM,
    maxEmbedM,
  };
}

function frozen<T>(x: T): Readonly<T> {
  if (x !== null && typeof x === "object") {
    for (const child of Object.values(x)) frozen(child);
    Object.freeze(x);
  }
  return x;
}

export async function compileRailReview(input: unknown) {
  // Copy before asynchronous hashing; the caller cannot rebind a checked route.
  fields(input, "schema frame pin cartId network hardEndsM geometry");
  const d = structuredClone(input) as Survey;
  check(
    d.schema === "windstars.forge.flat-survey.v1" && d.frame === straight.frame,
    "M01E_FRAME",
  );
  check(
    d.pin?.fixture === "m01p-flat-proxy" &&
      d.cartId === "p-proxy-cart" &&
      (await hash(JSON.stringify(d.pin))) === straight.pinSHA,
    "M01E_SOURCE",
  );
  // This includes IDs, revision, points, direction, traffic, legs' stations,
  // home and empty switches/lifts. A geometry alias or reversed copy is not A v3.
  const n = d.network;
  check(
    n && (await hash(JSON.stringify(n))) === straight.networkSHA,
    "M01E_GRAPH",
  );
  const edge = n.edges[0],
    [a, b] = edge.points;
  const lengthM = lineDistance(a, b);
  check(
    edge.id === d.pin.fixture &&
      b.x > a.x &&
      a.y === straight.railTopY &&
      b.y === a.y &&
      a.z === b.z &&
      lengthM === straight.length,
    "M01E_AXIS",
  );
  const [home, far] = n.stations;
  check(
    Array.isArray(d.hardEndsM) &&
      d.hardEndsM.length === 2 &&
      d.hardEndsM[0] === home.s - straight.stationTolerance &&
      d.hardEndsM[1] === far.s + straight.stationTolerance,
    "M01E_CUTOFF",
  );
  const seats = surveySupport(d.geometry, a, b);
  const key = {
    frame: d.frame,
    networkId: n.networkId,
    revision: n.revision,
    edgeId: edge.id,
  };
  // Keep A's one true metre polyline, not smoothed walkable ways or a rescaled
  // minimap. Station s is always measured from 'from', including on return.
  const route = frozen({
    key,
    from: edge.from,
    to: edge.to,
    points: edge.points,
    lengthM,
    stations: n.stations.map(({ id, s }) => ({ id, s })),
    home: n.safeAnchors[0],
    hardEndsM: d.hardEndsM,
  });
  const record = frozen({
    schema: "windstars.forge.rail-review.v1",
    status: "HOLD",
    scope: "C4_STRAIGHT_LAB_ONLY",
    geometry: "STATIC_CROSS_CHECK_ONLY",
    labMassKg: d.geometry.massKg,
    cartId: d.cartId,
    source: {
      host: d.pin.host,
      graphSHA256: straight.networkSHA,
      surveySHA256: await hash(JSON.stringify(d)),
    },
    route,
    seats,
    publishable: false,
    movementAuthority: false,
    missing: [
      "TERRAIN_AND_LAYER_OWNERSHIP",
      "FULL_STEEL_SUPPORT",
      "ROUTE_PHYSICS_ACCEPTANCE",
      "LIVE_A_AND_M2_AUTHORITY",
    ],
    productionMapRoutes: [],
    android: "NOT RUN",
  });
  type Key = typeof key;
  function matches(k: Key) {
    return (
      !!k &&
      Object.keys(k).length === 4 &&
      Object.keys(key).every((field) => Object.hasOwn(k, field)) &&
      k.frame === key.frame &&
      k.edgeId === key.edgeId &&
      k.networkId === key.networkId &&
      k.revision === key.revision
    );
  }
  function observe(k: Key, s: number) {
    if (
      !matches(k) ||
      !Number.isFinite(s) ||
      s < route.hardEndsM[0] ||
      s > route.hardEndsM[1]
    )
      return;
    const u = s / lengthM;
    return {
      x: a.x + (b.x - a.x) * u,
      y: a.y + (b.y - a.y) * u,
      z: a.z + (b.z - a.z) * u,
    };
  }
  // Caller supplies the actual host transform; no second camera or atlas.
  function projectLab(
    k: Key,
    project: (x: number, z: number) => [number, number],
  ) {
    if (!matches(k)) return;
    const draw = ({ x, z }: XYZ) => {
      const v = project(x, z);
      check(
        Array.isArray(v) &&
          v.length === 2 &&
          Array.from(v).every(Number.isFinite),
        "M01E_PROJECT",
      );
      return [v[0], v[1]] as [number, number];
    };
    return {
      key,
      points: route.points.map(draw),
      stations: route.stations.map(({ id, s }) => ({
        id,
        at: draw(observe(k, s)!),
      })),
    };
  }
  return { record, observe, projectLab };
}
