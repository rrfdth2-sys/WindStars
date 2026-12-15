// L1 exact surveyed geometry, regional append and existing map projection.
// No actual driving, scene mount, collision, save IO or Android in this test.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createServer } from "vite";
import { loadForge } from "../tools/forge-loader.mjs";

const [geoFile, groundFile, districtFile, chartRoot] = process.argv.slice(2);
assert(
  geoFile && groundFile && districtFile && chartRoot,
  "pass exact route.json, ground.json, districts.json, and 6965ad9 source directory",
);
const geoBytes = readFileSync(geoFile);
const groundBytes = readFileSync(groundFile);
const districtBytes = readFileSync(districtFile);
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const source = {
  layoutCommit: "e5ed20bcabccc4795ea0f006b32beaf653a67fcd",
  surveyCommit: "6166eb447a26746c6ee05341615f94bf82228b2e",
  registrySeedCommit: "67f39ce8c9977cb3629163ad5bf27284ed8eec83",
  worldCommit: "6965ad94cb706f301705201e1b56b5284c541cb5",
  geometrySha256:
    "709f87093f31bee1e0dc2e3f3937dfc63fe3c111c0e22048d203bce4b7a13f6e",
  surveySha256:
    "6317fece0d0b6c827297a9e04008c3c19b948421abeb7408705c46f3e4b5ce8a",
  districtsSha256:
    "5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4",
};
assert.equal(sha(geoBytes), source.geometrySha256);
assert.equal(sha(groundBytes), source.surveySha256);
assert.equal(sha(districtBytes), source.districtsSha256);
const { map: exact, construction } = JSON.parse(geoBytes);
const evidence = JSON.parse(groundBytes);
const districts = JSON.parse(districtBytes);
const mouths = districts.filter((d) => d.exterior).map((d) => d.exterior);
assert.equal(evidence.inputs.terrainSource, source.worldCommit);
assert.equal(evidence.inputs.geometrySha256, source.geometrySha256);
assert.equal(evidence.inputs.districtsSha256, source.districtsSha256);
assert.equal(evidence.stage, "AUTHORIZED_ISOLATED_CANDIDATE");

const f = await loadForge("/src/cartography/rail-region.ts");
const { railAtlasStops, projectRailAtlas } = await loadForge(
  "/src/cartography/rail-atlas.ts",
);
const { compileFixedRailLane } = await loadForge(
  "/src/cartography/rail-line.ts",
);
const root = resolve(chartRoot);
const chart = await createServer({
  root,
  appType: "custom",
  logLevel: "error",
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
});
try {
  const { project, unproject, fit } = await chart.ssrLoadModule(
    "/src/cartography/surface-chart.ts",
  );
  const { oldWorld, insideWorld, insideRing, LEGACY_EDGE } =
    await chart.ssrLoadModule("/src/cartography/exterior.ts");
  assert.equal(LEGACY_EDGE, 248);
  const districtsExtension = districts.find(
    (d) => d.id === "creekwind",
  ).exterior;
  const routeId = "m02.east-meadow.creekwind-sw";
  const requiredStops = ["m02.east-meadow", "m02.creekwind-sw"];
  assert.deepEqual(
    exact.stops.map((s) => s.id),
    requiredStops,
  );
  assert.deepEqual(
    exact.runs.map((r) => r.id),
    [routeId],
  );
  assert.deepEqual(
    construction.stops.map((x) => x.region),
    ["windstars.base.site.meadow", "windstars.base.network.creekwind"],
  );
  assert.deepEqual(
    construction.stops.map((x) => x.sM),
    exact.stops.map((x) => x.sM),
  );
  const baseSpec = {
    ...exact,
    lines: [{ id: routeId, title: "东草甸—溪风村", runs: [routeId] }],
    devices: [],
    resources: [],
  };
  const resident = await f.emptyRailRegions("world");
  const formal = await f.registerRailRegion(
    resident,
    {
      ...baseSpec,
      runs: exact.runs.map((r) => ({ ...r, direction: "both" })),
    },
    resident.fingerprint,
  );
  const sourceOnly = await f.registerRailRegion(
    resident,
    baseSpec,
    resident.fingerprint,
  );
  const region = formal.regions[0],
    run = region.runs[0],
    input = exact.runs[0];
  const lane = compileFixedRailLane(
    "main",
    input.edges,
    input.maxGrade,
    input.minRadiusM,
    0,
    input.maxBankDeg,
  );
  assert.equal(run.lengthM, lane.lengthM);
  assert(Math.abs(run.lengthM - evidence.routeMetrics.meters) < 1e-8);
  assert.equal(region.id, "m02.creekwind-south");
  assert.equal(region.atlas.schema, "windstars.rail.atlas.v1");
  assert.equal(lane.edges.length, input.edges.length);
  const routeAt = (s) => run.at(s).position;
  const span = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  const vehicleId = region.id + ".cart";
  const west = exact.stops[0].sM,
    east = exact.stops[1].sM;
  const r = [
    Math.min(-248, ...mouths.flatMap((o) => o.ring.map((p) => p[0]))),
    Math.min(-248, ...mouths.flatMap((o) => o.ring.map((p) => p[1]))),
    Math.max(248, ...mouths.flatMap((o) => o.ring.map((p) => p[0]))),
    Math.max(248, ...mouths.flatMap((o) => o.ring.map((p) => p[1]))),
  ];
  const full = fit(r);
  const view = {
    scope: "world",
    layer: "L0",
    w: 510,
    h: 510,
    project: (x, z) => project(full, x, z),
  };
  const sample = (s, destination, data = region) => {
    const { position, tangent } = run.at(s);
    return {
      id: data.id,
      revision: data.atlas.revision,
      scope: "world",
      vehicles: [
        {
          id: vehicleId,
          layer: "L0",
          position,
          forwardXZ: [tangent[0], tangent[2]],
        },
      ],
      selected:
        destination === undefined || destination === s
          ? []
          : [{ runId: routeId, fromM: s, toM: destination }],
    };
  };

  let lo = 0,
    hi = run.lengthM;
  for (let i = 0; i < 56; i++) {
    const mid = (lo + hi) / 2;
    if (routeAt(mid)[0] < LEGACY_EDGE) lo = mid;
    else hi = mid;
  }
  const boundaryS = (lo + hi) / 2,
    boundary = routeAt(boundaryS);
  assert(Math.abs(boundary[0] - 248) < 1e-10);
  assert(
    span(boundary, [
      evidence.routeMetrics.crossing.x,
      evidence.routeMetrics.crossing.y,
      evidence.routeMetrics.crossing.z,
    ]) < 0.1,
  ); // survey uses discrete sample just outside.
  const neighbour = [boundaryS - 0.05, boundaryS + 0.05].map(routeAt);
  assert(
    oldWorld(neighbour[0][0], neighbour[0][2]) &&
      !oldWorld(neighbour[1][0], neighbour[1][2]),
  );
  assert(insideRing(districtsExtension.ring, neighbour[1][0], neighbour[1][2]));
  const fullCount = Math.ceil(run.lengthM / 0.25);
  for (let i = 0; i <= fullCount; i++) {
    const s = (run.lengthM * i) / fullCount,
      [x, , z] = routeAt(s);
    assert(
      insideWorld(x, z, mouths),
      "actual rail stays inside published world",
    );
    assert.deepEqual(routeAt(s), lane.at(s).position);
  }
  let projectionErrorM = 0;
  const near = { ox: boundary[0], oz: boundary[2], zoom: 4.2 };
  const mini = {
    ...view,
    w: 280,
    h: 280,
    circle: true,
    project: (x, z) => project(near, x, z),
  };
  for (const s of [west, boundaryS - 0.05, boundaryS, boundaryS + 0.05, east]) {
    const [x, , z] = routeAt(s);
    const { vehicles, route } = projectRailAtlas(
      region.atlas,
      view,
      sample(s, east),
    );
    const v = vehicles.find((m) => m.id === vehicleId);
    const [x1, z1] = unproject(full, ...v.at);
    projectionErrorM = Math.max(projectionErrorM, Math.hypot(x - x1, z - z1));
    if (s !== east)
      assert(
        route.length > 0 &&
          route.every((st) => st.runId === routeId && st.direction === 1),
      );
    else assert.equal(route.length, 0);
    if (Math.abs(s - boundaryS) < 0.055) {
      const m = projectRailAtlas(region.atlas, mini, sample(s, east))
        .vehicles[0];
      assert.equal(m.id, vehicleId);
      const [mx, mz] = unproject(near, ...m.at);
      projectionErrorM = Math.max(projectionErrorM, Math.hypot(x - mx, z - mz));
    }
  }
  assert(projectionErrorM < 1e-9);
  const planned = projectRailAtlas(region.atlas, view, sample(east, west));
  assert(
    planned.route.length > 0 &&
      planned.route.every((st) => st.direction === -1),
  );
  assert.equal(
    projectRailAtlas(
      sourceOnly.regions[0].atlas,
      view,
      sample(east, west, sourceOnly.regions[0]),
    ).route.length,
    0,
  );
  assert.equal(
    projectRailAtlas(region.atlas, view, sample(east)).route.length,
    0,
  );
  assert.equal(
    projectRailAtlas(region.atlas, view, {
      ...sample(east, west),
      revision: "stale",
    }).route.length,
    0,
  );
  for (const wrong of ["L-2", "L-1", "L+1", "L+2"]) {
    const m = projectRailAtlas(
      region.atlas,
      { ...view, layer: wrong },
      sample(boundaryS, east),
    );
    assert(
      !m.stops.length &&
        !m.route.length &&
        !m.vehicles.length &&
        !m.network.length,
    );
  }
  const stops = railAtlasStops(region.atlas, "world").map((p, i) => {
    const original = exact.stops[i],
      [x, y, z] = routeAt(original.sM);
    assert.equal(p.id, "atlas/rail/" + exact.id + "/" + original.id);
    assert(!p.travel && p.layer === "L0");
    assert.deepEqual([p.x, p.z], [x, z]);
    return {
      id: original.id,
      atlasId: p.id,
      region: construction.stops[i].region,
      sM: original.sM,
      xyz: [x, y, z],
    };
  });

  // Expansion guard on the exact exported end. The hypothetical extra rail
  // exists only in this L1 staging preview and not in either game's map.
  const preview = await f.emptyRailRegions();
  const earlier = await f.registerRailRegion(
    preview,
    baseSpec,
    preview.fingerprint,
  );
  const fPort = earlier.regions[0].ports.find((p) => p.end === "end");
  const at = (m) => fPort.position.map((x, i) => x + m * fPort.forward[i]);
  const extension = {
    ...baseSpec,
    id: "trial.m02-expansion-proof",
    stops: [],
    lines: [],
    devices: [],
    runs: [
      {
        ...input,
        id: "future",
        edges: [
          { id: "synthetic-pinned-terminal", points: [0, 4, 8, 12].map(at) },
        ],
      },
    ],
    ports: [{ id: "in", runId: "future", end: "start" }],
    links: [],
  };
  const pin = f.railPortPin((await f.surveyRailRegion(extension)).ports[0]);
  extension.links = [
    { id: "m02-synthetic-seam", from: f.railPortPin(fPort), to: pin },
  ];
  const appended = await f.registerRailRegion(
    earlier,
    extension,
    earlier.fingerprint,
  );
  assert.equal(appended.regions[0], earlier.regions[0]);
  assert.equal(appended.regions[0].atlas, earlier.regions[0].atlas);
  assert.equal(appended.links[0].gapM, 0);
  assert.equal(f.railBoundarySuccessors(formal, exact.id, routeId).length, 0);
  assert.equal(f.railBoundarySuccessors(appended, exact.id, routeId).length, 0);
  const stale = structuredClone(extension);
  stale.links[0].from.revision += 1;
  await assert.rejects(
    f.registerRailRegion(earlier, stale, earlier.fingerprint),
    /失效/,
  );
  const restored = await f.removeRailRegion(
    appended,
    extension.id,
    appended.fingerprint,
  );
  assert.equal(restored.fingerprint, earlier.fingerprint);

  console.log(
    JSON.stringify(
      {
        schema: "windstars.m02.exact-survey-atlas/1",
        scope:
          "L1 exact surveyed data + canonical map projection/evidence; mounted game/Rapier/Android NOT RUN",
        source,
        line: routeId,
        layer: "L0",
        runLengthM: run.lengthM,
        railEdges: lane.edges.length,
        stops,
        boundary: {
          sM: boundaryS,
          xyz: boundary,
          sourceSample: evidence.routeMetrics.crossing,
          sameRunBothSides: true,
          cartMarkerId: vehicleId,
          projectionErrorM,
          continuousLegacyAndExterior: true,
        },
        map: {
          forward: 1,
          authorizedReverseFixture: -1,
          reverseOffByDefault: true,
          wrongLayersRejected: 4,
          staleAndCanceledRouteHidden: true,
          newTeleportAuthorities: 0,
        },
        expansion: {
          realDeclaredPorts: region.ports.map((p) => p.id),
          realCrossRegionLinks: 0,
          syntheticProbeGapM: appended.links[0].gapM,
          autoMovementGrants: 0,
          staleRejected: true,
          originalObjectsReused: true,
          restoredContentHashMatches: true,
        },
      },
      null,
      2,
    ),
  );
} finally {
  await chart.close();
}
