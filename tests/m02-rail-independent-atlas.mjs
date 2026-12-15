import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createServer } from "vite";
import { loadForge } from "../tools/forge-loader.mjs";

// Usage: node tests/m02-rail-independent-atlas.mjs old.route.json extension.route.json jade.route.json world-root
const [legacyPath, extensionPath, jadePath, worldRoot] = process.argv.slice(2);
assert(worldRoot, "pass the original, extension and Jade route files and the world chart source root");
const fixtures = [
  [legacyPath, "01af9ed62078c029e11bfd8a07ad72c369e1d1c43675b3fe5d9fff90faa91c0f"],
  [extensionPath, "38688031419c1266e03eb84ab7a70798e562a23efe082bebdae180f27cfdde1e"],
  [jadePath, "237d6e3c65f05d909bd05c1368dfd6e29682e9cdbc2180e6f21c576946f86f9a"],
];
const [legacy, extension, jade] = fixtures.map(([path, hash]) => {
  const bytes = readFileSync(path);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), hash);
  return JSON.parse(bytes).map;
});
const creek = {
  ...legacy, runs: legacy.runs.map((r) => ({ ...r, direction: "both" })),
  lines: [{ id: legacy.runs[0].id, title: "东草甸—溪风村", runs: [legacy.runs[0].id] }],
  devices: [], resources: [],
};
const order = (...regions) => regions.map((r) => ({ regionId: r.id, runId: r.runs[0].id }));
const cOrder = order(creek, extension), jOrder = order(jade);
const { emptyRailRegions, registerRailRegion, removeRailRegion, railBoundarySuccessors } =
  await loadForge("/src/cartography/rail-region.ts");
const { composeRailServiceAtlas, railServicePlan } =
  await loadForge("/src/cartography/rail-service-atlas.ts");
const { projectRailAtlas, railAtlasStops } =
  await loadForge("/src/cartography/rail-atlas.ts");
let base = await emptyRailRegions("world");
for (const r of [creek, extension]) base = await registerRailRegion(base, r, base.fingerprint);
const joint = await registerRailRegion(base, jade, base.fingerprint);
const legacyService = composeRailServiceAtlas(base, cOrder);
const c = composeRailServiceAtlas(joint, cOrder);
const j = composeRailServiceAtlas(joint, jOrder);
assert.equal(j.lengthM, 31.5);
assert(Math.abs(c.lengthM - 91.3809343795015) < 1e-9);
assert.deepEqual(j.stops.map((s) => s.localM), [3.6, 27.9]);
assert(j.atlas.runs.every((r) => r.spans.every((s) => s.layer === "L0")));
assert.equal(joint.regions.length, 3);
assert.deepEqual(joint.links, base.links);
for (const [i, r] of base.regions.entries()) assert.equal(r, joint.regions[i]);
for (const [i, s] of legacyService.stops.entries()) assert.equal(s.marker, c.stops[i].marker);
const markers = [...railAtlasStops(c.atlas, "world"), ...railAtlasStops(j.atlas, "world")];
assert.equal(new Set(markers.map((m) => m.id)).size, 5);
assert(markers.every((m) => !m.travel));

const gate = {
  indexFingerprint: joint.fingerprint, indexGeneration: joint.generation,
  regionReady: () => true, permitsBoundary: () => true,
};
assert.deepEqual(railBoundarySuccessors(joint, jade.id, jOrder[0].runId, gate), []);
assert.throws(() => composeRailServiceAtlas(joint, [...cOrder, ...jOrder]), /边界连接/);
assert.throws(() => composeRailServiceAtlas(joint, [...jOrder, ...cOrder]), /边界连接/);

const server = await createServer({
  root: resolve(worldRoot), appType: "custom", logLevel: "error",
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
});
try {
  const { project } = await server.ssrLoadModule("/src/cartography/surface-chart.ts");
  const view = { scope: "world", layer: "L0", w: 510, h: 510,
    project: (x, z) => project({ ox: 245, oz: 164, zoom: 2 }, x, z) };
  const render = ({ atlas }, selected, mapView = view) =>
    projectRailAtlas(atlas, mapView, { id: atlas.id, revision: atlas.revision,
      scope: atlas.scope, vehicles: [], selected });
  const servicePlan = (s, reverse = false) =>
    railServicePlan(s, s.stops.at(reverse ? -1 : 0).cumulativeM,
      s.stops.at(reverse ? 0 : -1).cumulativeM, gate);
  const creekOnly = render(c, servicePlan(c));
  const jadeOnly = render(j, servicePlan(j));
  assert.equal(creekOnly.network.length, 10);
  assert.equal(jadeOnly.network.length, 1);
  assert.deepEqual([creekOnly.stops.length, jadeOnly.stops.length], [3, 2]);
  for (const s of [c, j]) {
    assert(render(s, servicePlan(s)).route.every((a) => a.direction === 1));
    assert(render(s, servicePlan(s, true)).route.length > 0);
    assert(render(s, servicePlan(s, true)).route.every((a) => a.direction === -1));
    assert.equal(render(s, [], { ...view, layer: "L-1" }).network.length, 0);
  }
  assert(creekOnly.route.length > 0 && jadeOnly.route.length > 0);
  assert.equal(render(c, servicePlan(j)).route.length, 0);
  assert.equal(render(j, servicePlan(c)).route.length, 0);

  const unmounted = await removeRailRegion(joint, jade.id, joint.fingerprint);
  assert.equal(unmounted.fingerprint, base.fingerprint);
  assert.deepEqual(unmounted.regions, base.regions);
  assert.throws(() => composeRailServiceAtlas(unmounted, jOrder), /未登记/);
  assert.deepEqual(railServicePlan(composeRailServiceAtlas(unmounted, cOrder),
    c.stops[0].cumulativeM, c.stops.at(-1).cumulativeM, gate), []);
  const removedExtension = await removeRailRegion(joint, extension.id, joint.fingerprint);
  const withoutCreek = await removeRailRegion(removedExtension, creek.id, removedExtension.fingerprint);
  assert.equal(withoutCreek.regions[0], joint.regions.find((r) => r.id === jade.id));
  const jadeAlone = composeRailServiceAtlas(withoutCreek, jOrder).atlas;
  assert.equal(jadeAlone.id, j.atlas.id);
  assert.notEqual(jadeAlone.revision, j.atlas.revision); // Reject live overlays from earlier mount.
  assert.equal(jadeAlone.runs[0], j.atlas.runs[0]);
  for (const [i, marker] of jadeAlone.stops.entries()) assert.equal(marker, j.atlas.stops[i]);
  assert.equal(projectRailAtlas(jadeAlone, view, {
    id: j.atlas.id, revision: j.atlas.revision, scope: j.atlas.scope,
    selected: servicePlan(j), vehicles: [],
  }).route.length, 0);
  console.log(JSON.stringify({
    schema: "windstars.m02.independent-atlas.v1", scope: "L1 actual route data; no game, ride, collision, Android or signing",
    inputSHA256: fixtures.map(([, hash]) => hash),
    routeSource: "90b4782b37d6bcd1b4d1f48fd3e4e0e2e26495a79f0262",
    layer: view.layer, markers: markers.map((m) => m.id),
    services: [c, j].map((s) => ({ lengthM: s.lengthM, stops: s.stops.map((p) => p.id) })),
    visibleSpans: [creekOnly.network.length, jadeOnly.network.length],
    foreignPlanRejected: true, directions: [1, -1], bidirectionalCrossServiceRejected: true,
    oldMarkerIdentityPreserved: true, independentUnmount: true, exactRollback: true,
  }, null, 2));
} finally {
  await server.close();
}
