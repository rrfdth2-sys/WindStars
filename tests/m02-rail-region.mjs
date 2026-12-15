// L1 Forge/registry logical tests, NO in-game crossing, terrain or Android.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { loadForge } from "../tools/forge-loader.mjs";

const {
  surveyRailRegion,
  railPortPin,
  emptyRailRegions,
  railRegistry,
  registerRailRegion,
  removeRailRegion,
  railRegionReceipt,
  railBoundarySuccessors,
  railRegionLoadPlan,
} = await loadForge("/src/cartography/rail-region.ts");
const { railAtlasStops } = await loadForge("/src/cartography/rail-atlas.ts");
const { ridgeNetwork, networkRecipeReceipt } = await loadForge(
  "/src/cartography/rail-network-recipe.ts",
);
const { decodeSave, legacyView, migrate } =
  await loadForge("/src/core/save.ts");
const forge = await loadForge();
const sha = (x) =>
  createHash("sha256")
    .update(typeof x === "string" ? x : JSON.stringify(x))
    .digest("hex");
const {
  regions: [origin, dlc],
} = JSON.parse(readFileSync("studio/examples/m02-rail-regional-batch.json"));
const unchangedNative = sha(networkRecipeReceipt(ridgeNetwork));
const jadeProject = JSON.parse(
  readFileSync("studio/examples/jade-valley.json"),
);
const unchangedMap = sha(forge.assertReady(forge.compile(jadeProject)));
const legacy = '{"open":[0,2,6],"found":[0,4,9]}';
const payload = JSON.stringify(migrate(JSON.parse(legacy)));
const exactV2Save = JSON.stringify({
  kind: "windstars-save",
  sha256: sha(payload),
  payload,
});
const parsedBefore = await decodeSave(exactV2Save);
const unchangedSave = [sha(legacy), sha(exactV2Save)];
const empty = await emptyRailRegions();
const base = await registerRailRegion(empty, origin, empty.fingerprint);
const baseBytes = JSON.stringify(railRegionReceipt(base));
const next = await registerRailRegion(base, dlc, base.fingerprint);
const served = {
  indexFingerprint: next.fingerprint,
  indexGeneration: next.generation,
  regionReady: () => true,
  permitsBoundary: () => true,
};
const [from, to] = next.links.flatMap((l) => [l.from, l.to]);
const passed = [];
async function test(name, fn) {
  await fn();
  passed.push(name);
}
const draft = () => structuredClone(dlc);
const rePin = async (q) => {
  q.links[0].to = railPortPin(
    (await surveyRailRegion(q)).ports.find((p) => p.id === "head"),
  );
  return q;
};
await test("incremental_append_reuses_region_and_atlas_identity", async () => {
  assert.equal(next.regions.length, 2);
  assert.equal(next.regions[0], base.regions[0]);
  assert.equal(next.regions[0].atlas, base.regions[0].atlas);
  assert.deepEqual(
    next.regions.map((r) => r.atlas.stops[0].id),
    [
      "atlas/rail/trial.m02-old-region/harbor",
      "atlas/rail/trial.m02-synthetic-dlc/harbor",
    ],
  );
  assert.equal(next.regions[1].devices[0].kind, "turnout");
  assert(!next.regions[1].devices[0].authorized);
  assert.deepEqual(next.regions[1].lines[0].runs, ["main"]);
  assert.deepEqual(railAtlasStops(next.regions[1].atlas, "world"), []);
  assert.deepEqual(
    next.regions[1].atlas.stops[0].x,
    next.regions[1].runs[0].at(4.2).position[0],
  );
  assert.equal(JSON.stringify(railRegionReceipt(base)), baseBytes);
  assert(
    Object.isFrozen(next) && Object.isFrozen(next.regions[0].ports[0].position),
  );
  assert(
    railRegionReceipt(next).links.every(
      (l) => l.clearance === "requires-host-grant",
    ),
  );
  assert.equal(next.links[0].gapM, 0);
  assert.equal(next.links[0].tangentDot, 1);
});
await test("live_navigation_requires_both_residencies_and_explicit_matching_grant", async () => {
  const query = (gate) =>
    railBoundarySuccessors(next, from.regionId, from.runId, gate);
  for (const gate of [
    undefined,
    { ...served, indexFingerprint: base.fingerprint },
    { ...served, regionReady: (id) => id === origin.id },
    { ...served, permitsBoundary: () => undefined },
    { ...served, permitsBoundary: () => false },
    {
      ...served,
      permitsBoundary: () => {
        throw new Error("host detached");
      },
    },
  ])
    assert.deepEqual(query(gate), []);
  assert.deepEqual(query(served), next.links);
  assert.deepEqual(
    railBoundarySuccessors(next, to.regionId, to.runId, served),
    [],
  );
  const deps = railRegionLoadPlan(next, origin.id);
  assert.deepEqual(
    deps.peers.map((p) => p.regionId),
    [dlc.id],
  );
  assert.deepEqual(deps.peers[0].resources, dlc.resources);
  assert.equal(railRegionLoadPlan(next, "unknown"), undefined);
});
await test("refuses_stale_port_generation_content_and_base", async () => {
  const cases = [
    { ...dlc.links[0].from, revision: 2 },
    { ...dlc.links[0].from, fingerprint: "0".repeat(64) },
    { ...dlc.links[0].from, portId: "unlisted" },
    { ...dlc.links[0].from, regionId: "other-world" },
    { ...dlc.links[0].from, fingerprint: undefined },
  ];
  for (const claim of cases) {
    const q = draft();
    q.links[0].from = claim;
    await assert.rejects(
      registerRailRegion(base, q, base.fingerprint),
      /轨口|接驳口/,
    );
  }
  // Keep the physical endpoint and tangent, but alter a part of its approach
  // without changing the author version. The old fingerprint still must fail.
  const changedBase = structuredClone(origin);
  changedBase.runs[0].edges[0].points[1][0] += 0.14;
  const edited = await registerRailRegion(
    empty,
    changedBase,
    empty.fingerprint,
  );
  assert.deepEqual(edited.regions[0].ports[1].position, from.position);
  await assert.rejects(
    registerRailRegion(edited, dlc, edited.fingerprint),
    /失效/,
  );
  await assert.rejects(registerRailRegion(next, dlc, base.fingerprint), /过期/);
  await assert.rejects(
    registerRailRegion(next, origin, next.fingerprint),
    /已存在/,
  );
});
await test("geometry_and_directions_are_independent_of_valid_identity", async () => {
  for (const change of [
    (q) => {
      q.runs[0].gaugeM = 1.05;
    },
    (q) => {
      q.runs[0].layer = "L-1";
    },
    (q) => {
      q.runs[0].edges[0].points.forEach((p) => (p[0] += 0.002));
    },
    (q) => {
      q.runs[0].edges[0].points.forEach((p) => (p[0] = 2 * 425 - p[0]));
    },
    (q) => {
      q.runs[0].edges[0].points.forEach((p) => (p[1] += 0.002));
    },
  ]) {
    const q = draft();
    change(q);
    await assert.rejects(
      registerRailRegion(base, await rePin(q), base.fingerprint),
      /轨口|接驳口/,
    );
  }
  const q = draft();
  const original = q.links[0].from;
  q.links[0].from = q.links[0].to;
  q.links[0].to = original;
  await assert.rejects(registerRailRegion(base, q, base.fingerprint), /方向/);
});
await test("prevent_phantom_double_link_and_unknown_registrations", async () => {
  const double = draft();
  double.links.push({ ...double.links[0], id: "second-permission" });
  await assert.rejects(
    registerRailRegion(base, double, base.fingerprint),
    /已有连接/,
  );
  for (const change of [
    (q) => {
      q.world = "somewhere-else";
    },
    (q) => {
      q.north = "+Z";
    },
    (q) => {
      q.schema = "windstars.rail.region.v2";
    },
    (q) => {
      q.resources.length = 0;
    },
    (q) => {
      q.stops[0].sM = -1;
    },
    (q) => {
      q.lines[0].runs = ["absent"];
    },
    (q) => {
      q.ports.push({ id: "renamed-head", runId: "main", end: "start" });
    },
    (q) => {
      const copy = structuredClone(q.runs[0]);
      copy.id = "other-run";
      copy.edges[0].points.forEach((p) => (p[1] += 2));
      q.runs.push(copy); // same edge ID, different vertical geometry
    },
  ]) {
    const q = draft();
    change(q);
    await assert.rejects(registerRailRegion(base, q, base.fingerprint));
  }
});
await test("atomic_rollback_and_dependency_removal", async () => {
  const live = railRegistry(base);
  const bad = draft();
  bad.links[0].to.fingerprint = "e".repeat(64);
  await assert.rejects(live.register(bad, base.fingerprint));
  assert.equal(live.read(), base);
  const combined = await live.register(dlc, base.fingerprint);
  await assert.rejects(live.remove(origin.id, combined.fingerprint), /引用/);
  assert.equal(live.read(), combined);
  const restored = await live.remove(dlc.id, combined.fingerprint);
  assert.equal(restored.fingerprint, base.fingerprint);
  assert.equal(restored.regions[0], base.regions[0]);
  const remounted = await live.register(dlc, restored.fingerprint);
  assert.equal(remounted.fingerprint, combined.fingerprint);
  assert(remounted.generation > combined.generation);
  assert.deepEqual(
    railBoundarySuccessors(remounted, from.regionId, from.runId, served),
    [],
  );

  assert.equal(JSON.stringify(railRegionReceipt(restored)), baseBytes);
  assert.deepEqual(
    railBoundarySuccessors(restored, from.regionId, from.runId, served),
    [],
  );
  assert.equal(
    (await removeRailRegion(restored, origin.id, restored.fingerprint))
      .fingerprint,
    empty.fingerprint,
  );
});
await test("parallel_append_publishes_only_on_its_original_snapshot", async () => {
  const live = railRegistry(base);
  const unconnected = draft();
  unconnected.id = "trial.second-local.dlc";
  unconnected.links = [];
  const outcomes = await Promise.allSettled([
    live.register(dlc, base.fingerprint),
    live.register(unconnected, base.fingerprint),
  ]);
  assert.equal(outcomes.filter((x) => x.status === "fulfilled").length, 1);
  assert.equal(outcomes.filter((x) => x.status === "rejected").length, 1);
  assert.match(
    outcomes.find((x) => x.status === "rejected").reason.message,
    /快照/,
  );
  assert.equal(live.read().regions.length, 2);
  assert.equal(live.read().regions[0], base.regions[0]);
});
await test("old_qa9_map_and_save_bytes_are_invariant", async () => {
  assert.equal(sha(networkRecipeReceipt(ridgeNetwork)), unchangedNative);
  assert.equal(
    sha(forge.assertReady(forge.compile(jadeProject))),
    unchangedMap,
  );
  assert.deepEqual([sha(legacy), sha(exactV2Save)], unchangedSave);
  assert.deepEqual(await decodeSave(exactV2Save), parsedBefore);
  assert.deepEqual(legacyView(await decodeSave(legacy)), {
    open: [0, 2, 6],
    found: [0, 4, 9],
  });
});
console.log(
  JSON.stringify(
    {
      schema: "windstars.m02.region-evidence/1",
      scope:
        "L1 Forge and synthetic region registration only; real map, Rapier, save IO and Android NOT RUN",
      engine: process.version,
      graphBaseline: "5ba4fdffc9c5510cefe564d538ff3281af0eb0a2",
      passed,
      original: {
        qa9Recipe: unchangedNative,
        v01Map: unchangedMap,
        syntheticLegacySave: unchangedSave[0],
        syntheticV2Save: unchangedSave[1],
      },
      measuredJoin: {
        gapM: next.links[0].gapM,
        tangentDot: next.links[0].tangentDot,
        gaugeM: from.gaugeM,
      },
      short: {
        unchangedRegionsReused: 1,
        compiledRegionCount: 1,
        candidateInitiallyAuthorized: false,
      },
    },
    null,
    2,
  ),
);
