// L1: Forge, S4 and the live-lookup boundary. No DOM, teleport or player.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { loadForge } from "../tools/forge-loader.mjs";
const sha = (x) => createHash("sha256").update(JSON.stringify(x)).digest("hex");
const f = await loadForge();
const { indexAtlas, districtAtlas } = f;
const { waterAtlas, visibleAtlasItems: visible } = await loadForge(
  "/src/cartography/atlas-catalog.ts",
);
const { atlasCatalog, resolveAtlasTravel } = await loadForge(
  "/src/cartography/atlas-host.ts",
);
const { waters } = await loadForge("/src/cartography/water/map.ts");
const { diveSites } = await loadForge("/src/cartography/water/discovery.ts");
const { stations } = await loadForge("/src/cartography/stations.ts");
const { legacyView, migrate, SITE_IDS } = await loadForge("/src/core/save.ts");
const { unproject } = await loadForge("/src/cartography/surface-chart.ts");
const passed = [];
function test(name, run) {
  run();
  passed.push(name);
}
const jade = JSON.parse(readFileSync("studio/examples/jade-valley.json"));
const districts = f.assertReady(f.compile(jade));
const frozen =
  "f66bbf1ceefa49b7f9b2aaac699fcee6c9c8ec2bd388cd4a7c9377cbe1603173";
const items = districtAtlas(districts);
const core = indexAtlas(items);
test("immutable_f05_jade", () => {
  assert.equal(sha(districts), frozen);
  assert.equal(items.length, 8);
  assert.equal(items.filter((p) => p.kind === "building").length, 2);
  assert(
    Object.isFrozen(core) &&
      Object.isFrozen(core.items) &&
      core.items.every(Object.isFrozen),
  );
  assert.deepEqual(indexAtlas(items.slice().reverse()), core);
  assert(!core.items.some((x) => x.travel));
  assert.deepEqual(f.compile(jade).rebuilt, []);
});
test("single_way_update_without_reidentification", () => {
  const edit = structuredClone(jade);
  edit.areas[0].ways[0].title = "林下小径";
  const next = indexAtlas(districtAtlas(f.assertReady(f.compile(edit))));
  assert.deepEqual(
    next.items.map((p) => p.id),
    core.items.map((p) => p.id),
  );
  assert.equal(
    next.items.filter((p, i) => p.title !== core.items[i].title).length,
    1,
  );
  assert.equal(sha(districts), frozen);
});
test("schema_and_projection_guards", () => {
  const one = items[0];
  for (const bad of [
    { x: NaN },
    { z: Infinity },
    { title: "" },
    { title: "<script>" },
    { id: "" },
    { layer: "L-3" },
    { kind: "unknown" },
  ])
    assert.throws(() => indexAtlas([{ ...one, ...bad }]));
  assert.throws(() => indexAtlas([one, one]));
  assert.throws(() =>
    indexAtlas(
      [one],
      new Map([[one.id, { buttonId: "site-0", unlocked: true }]]),
    ),
  );
  for (const [meta, frame] of [
    [{ schema: 2 }, {}],
    [{ world: "x" }, {}],
    [{ units: "km" }, {}],
    [{ north: "+Z" }, {}],
    [{}, { zoom: 0 }],
    [{}, { ox: NaN }],
  ]) {
    assert.throws(() =>
      visible({ ...core, ...meta }, "L0", { ox: 0, oz: 0, zoom: 1, ...frame }),
    );
  }
});
test("irregular_mask_and_layers_not_rectangle", () => {
  const d = {
    id: "notch",
    title: "测试",
    start: [250, 1, 1, "L0"],
    ways: [],
    structures: [],
    exterior: {
      ring: [
        [248, 0],
        [260, 0],
        [260, 3],
        [252, 3],
        [252, 8],
        [248, 8],
      ],
    },
  };
  assert.equal(districtAtlas([d]).length, 1);
  assert.throws(() => districtAtlas([{ ...d, start: [257, 1, 7, "L0"] }]));
  assert.throws(() => districtAtlas([{ ...d, start: [250, 1, 1, "L-2"] }]));
  const road = {
    id: "ramp",
    title: "坡道",
    kind: "mountain",
    points: [
      [1, 0, 1, "L0"],
      [2, -1, 1, "L-1"],
    ],
  };
  const split = districtAtlas([{ ...districts[0], ways: [road] }]).filter(
    (i) => i.kind === "road",
  );
  assert.deepEqual(
    split.map((i) => i.layer),
    ["L0", "L-1"],
  );
  assert.notEqual(split[0].id, split[1].id);
});
test("S4_wet_span_dry_and_wrong_column_rejection", () => {
  const wet = waterAtlas(waters, []);
  assert.equal(wet.length, waters.plan.bodies.length);
  assert(wet.some((i) => i.id.endsWith("/drowned-river") && i.layer === "L-2"));
  assert(wet.some((i) => i.id.endsWith("/star-fall") && i.layer === "L+2"));
  const bad = (col) => ({ ...waters, surface: () => col, sample: () => col });
  assert.deepEqual(waterAtlas(bad(null), []), []);
  for (const b of waters.plan.bodies) {
    const c = { body: b, surfaceY: 1, bedY: 0, depth: 1 };
    const query = (q) => waterAtlas({ ...bad(q), plan: { bodies: [b] } }, []);
    for (const failed of [
      { depth: 0 },
      { depth: NaN },
      { bedY: 3 },
      { body: { ...b, id: "absent" } },
      { body: { ...b, layer: b.layer === "L0" ? "L-1" : "L0" } },
    ])
      assert.deepEqual(query({ ...c, ...failed }), []);
  }
});
test("declutter_priority_bounds_focus_zoom_and_north", () => {
  const at = (id, x, z, kind = "road", layer = "L0") => ({
    id,
    title: "地标",
    kind,
    layer,
    x,
    z,
  });
  const cat = indexAtlas([
    at("low", 10, 20),
    at("high", 10, 20, "site"),
    at("wrong", 10, 20, "site", "L-1"),
    at("east", 30, 20),
    at("north", 10, 0),
    at("clip", 51, 61),
  ]);
  const frame = { ox: 10, oz: 20, zoom: 4 };
  assert.deepEqual(
    visible(cat, "L0", { ...frame, zoom: 1 }).map((p) => p.id),
    ["high"],
  );
  const group = visible(cat, "L0", frame, { size: 280, maxLabels: 1 });
  assert.deepEqual(
    group.map((p) => p.id),
    ["high", "east", "north"],
  );
  for (const p of group)
    assert.deepEqual(unproject(frame, p.u, p.v), [p.x, p.z]);
  assert.equal(group[1].u, 80);
  assert.equal(group[2].v, -80);
  assert.equal(group.filter((p) => p.label).length, 1);
  assert.equal(
    visible(cat, "L0", frame, { targetId: "low", maxIcons: 1 })[0].id,
    "low",
  );
  assert.equal(
    visible(cat, "L0", frame, { targetId: "wrong", maxIcons: 1 })[0].id,
    "high",
  );
  assert(
    visible(cat, "L0", frame, { measureLabel: () => 1e3 }).every(
      (p) => !p.label,
    ),
  );
});
const layers = ["L0", "L0", "L+2", "L+1", "L0", "L0", "L0"];
const save = migrate({ open: [1], found: [2, 5] });
const { open } = legacyView(save);
const world = { save, markers: [], points: [] };
const host = (w = world, extra = []) => atlasCatalog(w, open, layers, extra);
const live = (w, p, layer = p.layer) =>
  resolveAtlasTravel(w, open, layers, layer, p);
const pin = (w, id) => host(w).items.find((p) => p.id === id);
test("v1_to_v2_read_only_stale_unlock_and_forgery", () => {
  const before = JSON.stringify(world);
  const active = pin(world, SITE_IDS[1]),
    locked = pin(world, SITE_IDS[2]);
  assert.equal(live(world, active), "site-1");
  assert.equal(live(world, locked), undefined);
  assert.equal(
    live(world, { ...locked, travel: { buttonId: "site-2", unlocked: true } }),
    undefined,
  );
  assert.equal(live(world, active, "L-2"), undefined);
  assert.equal(live(world, { ...active, x: active.x + 1 }), undefined);
  assert.equal(
    live({ ...world, save: { ...save, unlocked: [] } }, active),
    undefined,
  );
  assert.equal(JSON.stringify(world), before);
});
test("future_rail_stop_no_automatic_authority", () => {
  // L1 stand-in from the exact existing berth. It is NOT a live railway.
  const { x, y, z, layer } = stations[0],
    id = "test.rail.one",
    title = "测试站";
  const stop = {
    x,
    z,
    layer,
    id,
    title,
    travel: { buttonId: "site-0", unlocked: true },
  };
  const item = host(world, [stop]).items.find((i) => i.id === id);
  assert.equal(item.kind, "station");
  assert.equal(item.travel, undefined);
  const w = { ...world, markers: [{ id, title, layer, at: { x, y, z } }] };
  assert.equal(
    host(w, [stop]).items.find((i) => i.id === id).travel.unlocked,
    false,
  );
  assert.throws(() => host(w, [{ ...stop, x: x + 1 }]));
  assert.throws(() => host(w, [stop, stop]));
});
test("actual_marker_dive_and_pack_revocation", () => {
  const {
    key: id,
    title,
    at: [x, y, z],
    layer,
  } = diveSites[0];
  const marker = { id, title, layer, at: { x, y, z } };
  const w = { ...world, markers: [marker], save: { ...save, visits: [id] } };
  const item = pin(w, id);
  assert.equal(item.kind, "dive");
  assert.equal(live(w, item), id);
  assert.equal(live({ ...w, save }, item), undefined);
  assert.equal(
    pin({ ...w, markers: [{ ...marker, at: { x, y: y + 7, z } }] }, id),
    undefined,
  );
  assert.equal(
    pin({ ...w, markers: [{ ...marker, layer: "L-2" }] }, id),
    undefined,
  );
  const entry = {
    id: "test.inn.entry",
    title: "试验入口",
    at: marker.at,
    layer,
    region: { layer, entryId: "test.inn.entry" },
  };
  const pack = { ...world, points: [entry] };
  const e = pin(pack, entry.id);
  assert.equal(live(pack, e), entry.id);
  assert.equal(live(world, e), undefined);
});
console.log(
  JSON.stringify(
    {
      schema: "windstars.atlas-l1/1",
      source: frozen,
      scope: "L1 only / node + Forge SSR",
      passed,
    },
    null,
    2,
  ),
);
