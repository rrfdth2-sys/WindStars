// L1: exact author geometry, registration and map only; no ride samples.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, relative, resolve, sep } from "node:path";
import { createServer } from "vite";
import { loadForge } from "../tools/forge-loader.mjs";

const [
  originalPath,
  extensionPath,
  chartRoot,
  extensionSha256,
  extensionCommit,
  geographyReceiptCommit,
] = process.argv.slice(2);
assert(
  originalPath &&
    extensionPath &&
    chartRoot &&
    /^[0-9a-f]{64}$/.test(extensionSha256) &&
    /^[0-9a-f]{40}$/.test(extensionCommit) &&
    /^[0-9a-f]{40}$/.test(geographyReceiptCommit),
  "pass first leg, measured extension, map source root, the verified extension SHA-256/local commit and published geography receipt commit",
);
const digest = (raw) => createHash("sha256").update(raw).digest("hex");
const legacyBytes = readFileSync(originalPath),
  nextBytes = readFileSync(extensionPath);
const source = {
  legacyProduction: "4c0353758b948edb98e2626a6760630800d4077d",
  legacySha256:
    "01af9ed62078c029e11bfd8a07ad72c369e1d1c43675b3fe5d9fff90faa91c0f",
  extensionSha256,
  extensionCommit,
  geographyReceiptCommit,
};
assert.equal(digest(legacyBytes), source.legacySha256);
assert.equal(digest(nextBytes), source.extensionSha256);
const geoRoot = execFileSync(
  "git",
  ["-C", dirname(resolve(extensionPath)), "rev-parse", "--show-toplevel"],
  { encoding: "utf8" },
).trim();
const geoRel = relative(geoRoot, resolve(extensionPath)).split(sep).join("/");
const committed = execFileSync("git", [
  "-C",
  geoRoot,
  "show",
  extensionCommit + ":" + geoRel,
]);
assert.equal(digest(committed), source.extensionSha256); // Pin the exact committed survey.

const { map: m } = JSON.parse(legacyBytes),
  geo = JSON.parse(nextBytes);
assert.equal(geo.baseline.productionWeb, source.legacyProduction);
assert.equal(geo.baseline.routeSha256, source.legacySha256);
assert.equal(geo.stage, "PRIVATE_GEOMETRY_ONLY");
assert.equal(geo.interface.authority, "NOT_GRANTED");
assert.equal(geo.interface.beyondNewEastPort, "CLOSED");
const original = {
  ...m,
  runs: m.runs.map((r) => ({ ...r, direction: "both" })),
  lines: [{ id: m.runs[0].id, title: "东草甸—溪风村", runs: [m.runs[0].id] }],
  devices: [],
  resources: [],
};
const appended = geo.map,
  origRun = original.runs[0].id,
  newRun = appended.runs[0].id;
const ordered = [
  { regionId: original.id, runId: origRun },
  { regionId: appended.id, runId: newRun },
];
const {
  emptyRailRegions,
  registerRailRegion,
  removeRailRegion,
  railPortPin,
  surveyRailRegion,
  railBoundarySuccessors,
} = await loadForge("/src/cartography/rail-region.ts");
const { composeRailServiceAtlas, railServicePlan } = await loadForge(
  "/src/cartography/rail-service-atlas.ts",
);
const { projectRailAtlas, railAtlasStops } = await loadForge(
  "/src/cartography/rail-atlas.ts",
);
const server = await createServer({
  root: resolve(chartRoot),
  appType: "custom",
  logLevel: "error",
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
});
try {
  const { project } = await server.ssrLoadModule(
    "/src/cartography/surface-chart.ts",
  );
  const empty = await emptyRailRegions("world"),
    base = await registerRailRegion(empty, original, empty.fingerprint);
  const index = await registerRailRegion(base, appended, base.fingerprint);
  assert.equal(index.regions.length, 2);
  assert.equal(index.regions[0], base.regions[0]);
  const oldPort = base.regions[0].ports.find((p) => p.end === "end");
  const newPort = index.regions[1].ports.find((p) => p.end === "start");
  assert.deepEqual(oldPort.position, newPort.position);
  assert.deepEqual(oldPort.position, [305, 20.42, 121.15]);
  assert.equal(index.links[0].gapM, 0);
  assert(index.links[0].tangentDot > 0.999999999);
  assert.deepEqual(railPortPin(oldPort), appended.links[0].from);
  assert.deepEqual(railPortPin(newPort), appended.links[0].to);
  const service = composeRailServiceAtlas(index, ordered),
    legacy = composeRailServiceAtlas(base, ordered.slice(0, 1));
  const mid = service.legs[0].s1;
  assert(Math.abs(mid - 72.33603589196898) < 1e-9);
  assert(service.legs[1].lengthM > 0);
  assert.equal(service.legs[1].lengthM, index.regions[1].runs[0].lengthM);
  assert.equal(service.stops.length, 3);
  const [west, formerTerminal, newTerminus] = service.stops;
  assert.deepEqual(
    service.stops.map((s) => s.id),
    ["m02.east-meadow", "m02.creekwind-sw", "m02.village-south"],
  );
  assert.equal(service.atlas.runs[0], base.regions[0].atlas.runs[0]);
  for (const [i, s] of legacy.stops.entries()) {
    assert.equal(s.marker, service.stops[i].marker);
    assert.equal(s.cumulativeM, service.stops[i].cumulativeM);
    assert.equal(s.localM, service.stops[i].localM);
  }
  assert.equal(formerTerminal.cumulativeM, mid - 3.6);
  assert.equal(newTerminus.localM, appended.stops[0].sM);
  assert.equal(newTerminus.cumulativeM, mid + appended.stops[0].sM);
  assert.equal(railAtlasStops(service.atlas, "world").length, 3);
  assert(railAtlasStops(service.atlas, "world").every((s) => !s.travel));
  assert.throws(() => composeRailServiceAtlas(base, ordered), /未登记/);
  assert.throws(
    () => composeRailServiceAtlas(index, [...ordered].reverse()),
    /边界连接/,
  );
  assert.throws(
    () => composeRailServiceAtlas(index, [...ordered, ordered[1]]),
    /重名/,
  );

  const gate = {
    indexGeneration: index.generation,
    indexFingerprint: index.fingerprint,
    regionReady: () => true,
    permitsBoundary: () => true,
  };
  const forth = railServicePlan(
    service,
    west.cumulativeM,
    newTerminus.cumulativeM,
    gate,
  );
  const back = railServicePlan(
    service,
    newTerminus.cumulativeM,
    west.cumulativeM,
    gate,
  );
  assert.deepEqual(
    forth.map((l) => l.runId),
    [origRun, newRun],
  );
  assert.deepEqual(
    back.map((l) => l.runId),
    [newRun, origRun],
  );
  assert(forth.every((l) => l.fromM < l.toM));
  assert(back.every((l) => l.fromM > l.toM));
  assert.equal(forth[0].toM, mid);
  assert.equal(forth[1].fromM, 0);
  assert.equal(back[0].toM, 0);
  assert.equal(back[1].fromM, mid);
  assert.equal(
    railServicePlan(service, 0, service.lengthM, gate)[1].toM,
    index.regions[1].runs[0].lengthM,
  );
  assert.equal(
    railServicePlan(service, west.cumulativeM, formerTerminal.cumulativeM)
      .length,
    1,
  );
  assert.equal(
    railServicePlan(service, formerTerminal.cumulativeM, mid).length,
    1,
  );
  assert.equal(
    railServicePlan(service, mid, newTerminus.cumulativeM).length,
    0,
  );
  assert.equal(
    railServicePlan(service, mid, formerTerminal.cumulativeM).length,
    0,
  );
  assert.deepEqual(railServicePlan(service, west.cumulativeM, null, gate), []);
  assert.deepEqual(
    railServicePlan(service, NaN, newTerminus.cumulativeM, gate),
    [],
  );
  const blocked = [
    undefined,
    { ...gate, indexGeneration: base.generation },
    { ...gate, indexFingerprint: base.fingerprint },
    { ...gate, regionReady: (id) => id !== appended.id },
    { ...gate, permitsBoundary: () => false },
    { ...gate, permitsBoundary: () => 1 },
    {
      ...gate,
      permitsBoundary: () => {
        throw Error("interlock query detached");
      },
    },
  ];
  for (const invalid of blocked)
    assert.deepEqual(
      railServicePlan(
        service,
        west.cumulativeM,
        newTerminus.cumulativeM,
        invalid,
      ),
      [],
    );
  const forwardOnly = { ...gate, permitsBoundary: (_b, dir) => dir === 1 };
  assert.equal(
    railServicePlan(
      service,
      west.cumulativeM,
      newTerminus.cumulativeM,
      forwardOnly,
    ).length,
    2,
  );
  assert.deepEqual(
    railServicePlan(
      service,
      newTerminus.cumulativeM,
      west.cumulativeM,
      forwardOnly,
    ),
    [],
  );
  assert.deepEqual(
    railBoundarySuccessors(index, appended.id, newRun, gate),
    [],
  ); // Display never grants a reverse movement edge.

  const view = {
    scope: "world",
    layer: "L0",
    w: 510,
    h: 510,
    project: (x, z) => project({ ox: 278, oz: 129, zoom: 4 }, x, z),
  };
  const cartId = original.id + ".cart";
  const left = base.regions[0].runs[0].at(mid - 0.02),
    right = index.regions[1].runs[0].at(0.02);
  const live = (sample, selected) => ({
    id: service.atlas.id,
    revision: service.atlas.revision,
    scope: "world",
    vehicles: [
      {
        id: cartId,
        layer: "L0",
        position: sample.position,
        forwardXZ: [sample.tangent[0], sample.tangent[2]],
      },
    ],
    selected,
  });
  const a = projectRailAtlas(service.atlas, view, live(left, forth)),
    b = projectRailAtlas(service.atlas, view, live(right, back));
  assert.equal(a.stops.length, 3);
  assert.equal(a.vehicles.length, 1);
  assert.equal(b.vehicles.length, 1);
  assert.equal(a.vehicles[0].id, b.vehicles[0].id);
  assert(
    Math.hypot(...a.vehicles[0].at.map((n, i) => n - b.vehicles[0].at[i])) / 4 <
      0.041,
  );
  const n = service.atlas.runs.reduce((n, r) => n + r.spans.length, 0);
  assert.equal(a.network.length, n);
  assert.equal(b.network.length, n);
  assert(a.route.length > 0 && a.route.every((r) => r.direction === 1));
  assert(b.route.length > 0 && b.route.every((r) => r.direction === -1));
  assert.equal(
    projectRailAtlas(service.atlas, view, live(right, [])).route.length,
    0,
  );

  const stale = structuredClone(appended);
  stale.links[0].from.revision += 1;
  await assert.rejects(
    registerRailRegion(base, stale, base.fingerprint),
    /失效/,
  );
  const alias = structuredClone(appended);
  alias.runs[0].edges[0].id = original.runs[0].edges[0].id;
  alias.links[0].to = railPortPin(
    (await surveyRailRegion(alias)).ports.find((p) => p.end === "start"),
  );
  const aliasIndex = await registerRailRegion(base, alias, base.fingerprint);
  assert.throws(
    () => composeRailServiceAtlas(aliasIndex, ordered),
    /重复铁路图层/,
  );
  // A redundant draw alias with a distinct claimed ID is also caught;
  // this is malformed map input, not a made-up branch added to the rail graph.
  const nextRegion = index.regions[1],
    nextRun = nextRegion.atlas.runs[0];
  const dupShape = {
    ...index,
    regions: [
      index.regions[0],
      {
        ...nextRegion,
        atlas: {
          ...nextRegion.atlas,
          runs: [
            {
              ...nextRun,
              spans: [
                {
                  ...index.regions[0].atlas.runs[0].spans[0],
                  id: "bad.map-alias",
                },
              ],
            },
          ],
        },
      },
    ],
  };
  assert.throws(
    () => composeRailServiceAtlas(dupShape, ordered),
    /重复铁路图层/,
  );
  const copied = structuredClone(appended);
  copied.stops[0].id = formerTerminal.id;
  const duplicateStop = await registerRailRegion(
    base,
    copied,
    base.fingerprint,
  );
  assert.throws(
    () => composeRailServiceAtlas(duplicateStop, ordered),
    /重复或无地图锚点/,
  );
  const rollback = await removeRailRegion(
    index,
    appended.id,
    index.fingerprint,
  );
  assert.equal(rollback.fingerprint, base.fingerprint);
  assert.equal(rollback.regions[0], base.regions[0]);
  const remount = await registerRailRegion(
    rollback,
    appended,
    rollback.fingerprint,
  );
  const recompile = composeRailServiceAtlas(remount, ordered);
  assert.equal(remount.fingerprint, index.fingerprint);
  assert.deepEqual(
    railServicePlan(recompile, west.cumulativeM, newTerminus.cumulativeM, gate),
    [],
  );

  console.log(
    JSON.stringify(
      {
        schema: "windstars.m02.service-atlas.v1",
        scope:
          "L1 exact survey inputs; movement/collision/Web game/Android/signing NOT RUN",
        source,
        oldRun: origRun,
        newRun,
        oldRegionRevision: original.revision,
        newRegionRevision: appended.revision,
        lengthsM: {
          legacy: mid,
          extension: service.legs[1].lengthM,
          total: service.lengthM,
        },
        link: {
          id: index.links[0].id,
          at: oldPort.position,
          gapM: index.links[0].gapM,
          tangentDot: index.links[0].tangentDot,
          revision2Pin: oldPort.fingerprint,
          extensionPin: newPort.fingerprint,
        },
        stops: service.stops.map((s) => ({
          id: s.id,
          atlasId: s.marker.id,
          localM: s.localM,
          cumulativeM: s.cumulativeM,
          x: s.marker.x,
          z: s.marker.z,
        })),
        sameOldObjects: true,
        canceledTraceEmpty: true,
        oneCartMarker: true,
        drawnSpans: n,
        forwardAtlas: forth.map((x) => x.runId),
        westboundAtlas: back.map((x) => x.runId),
        rejected: {
          unknownOrStaleGate: blocked.length,
          unadmittedReverse: true,
          absentOrReversedLink: true,
          stalePort: true,
          duplicateSpan: true,
          duplicateSilhouette: true,
          duplicateStop: true,
          remountOldAuthority: true,
        },
        rollbackExact: true,
      },
      null,
      2,
    ),
  );
} finally {
  await server.close();
}
