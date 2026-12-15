// L1 only. Synthetic directed paths isolate geometry, chart and scope logic.
// No gameplay/navigation success is inferred from this data or canvas ink.
import assert from "node:assert/strict";
import { loadForge } from "../tools/forge-loader.mjs";
const { compileRailAtlas, railAtlasStops, projectRailAtlas } = await loadForge(
  "/src/cartography/rail-atlas.ts",
);
const { indexAtlas } = await loadForge("/src/cartography/atlas-catalog.ts");
const { project, unproject } = await loadForge(
  "/src/cartography/surface-chart.ts",
);

const identity = { id: "fixture.rails", revision: "test-1", scope: "preview" };
const span = (id, fromM, toM, layer = "L-1") => ({ id, fromM, toM, layer });
const base = {
  id: "outbound",
  lengthM: 30,
  direction: 1,
  spans: [
    span("rail-a", 0, 12),
    // 12–18 m are routes over a moving platform's footprint, not ink.
    span("rail-b", 18, 20),
    span("rail-c", 20, 30, "L0"),
  ],
  at(s) {
    return { position: [s, s > 20 ? 0 : -12, -4] };
  },
};
const back = {
  id: "return",
  lengthM: 30,
  direction: 1,
  spans: [span("rail-return", 0, 30)],
  at(s) {
    return { position: [30 - s, -12, -8] };
  },
};
const cross = {
  ...base,
  id: "shared",
  direction: 1,
  spans: [span("rail-a", 0, 12)],
};
const stops = [
  { id: "west", title: "西洞站", layer: "L-1", position: [1, -12, -4] },
  { id: "return", title: "归谷站", layer: "L-1", position: [1, -12, -8] },
  { id: "crest", title: "高台", layer: "L0", position: [26, 0, -4] },
];
const input = { ...identity, runs: [base, back, cross], stops };
const frame = { ox: 15, oz: -4, zoom: 3 };
const v = {
  scope: "preview",
  layer: "L-1",
  w: 110,
  h: 70,
  project: (x, z) => project(frame, x, z),
};
const live = {
  ...identity,
  vehicles: [
    { id: "cart", layer: "L-1", position: [5, -11.8, -6], forwardXZ: [0, -2] },
    { id: "other-floor", layer: "L0", position: [5, 0.3, -6] },
  ],
  selected: [{ runId: "outbound", fromM: 3.5, toM: 29 }],
};
const atlas = compileRailAtlas(input);
const passed = [];
function test(name, run) {
  run();
  passed.push(name);
}
test("version_immutable_sources_and_shared_ink", () => {
  assert.equal(atlas.schema, "windstars.rail.atlas.v1");
  assert.equal(atlas.world, "windstars");
  assert.equal(atlas.units, "m");
  assert.equal(atlas.north, "-Z");
  assert(Object.isFrozen(atlas) && Object.isFrozen(atlas.runs));
  assert(Object.isFrozen(atlas.runs[0].spans[0].samples[0]));
  assert.deepEqual(
    atlas.stops,
    compileRailAtlas({ ...input, revision: "test-2" }).stops,
  );
  assert.equal(atlas.runs[0].spans[0].samples.length, 13);
  assert.equal(projectRailAtlas(atlas, v).network.length, 3);
});
test("preview_never_leaks_into_world_or_grants_travel", () => {
  assert.deepEqual(railAtlasStops(atlas, "world"), []);
  assert.deepEqual(projectRailAtlas(atlas, { ...v, scope: "world" }, live), {
    network: [],
    route: [],
    stops: [],
    vehicles: [],
  });
  const c = indexAtlas(
    railAtlasStops(atlas, "preview").map((s) => ({ ...s, kind: "station" })),
  );
  assert.equal(c.items.length, 3);
  assert(c.items.every((x) => !("travel" in x)));
});
test("north_up_two_directed_line_directions_overlay_only_real_sections", () => {
  const d = projectRailAtlas(atlas, v, live);
  assert.equal(d.network.length, 3);
  const f = d.network.find((x) => x.runId === "outbound");
  const b = d.network.find((x) => x.runId === "return");
  assert(f.points[0][0] < f.points.at(-1)[0]);
  assert(b.points[0][0] > b.points.at(-1)[0]);
  assert.equal(f.direction, 1);
  assert.equal(b.direction, 1);
  assert.equal(d.route.length, 2);
  assert.deepEqual(unproject(frame, ...d.route[0].points[0]), [3.5, -4]);
  assert.deepEqual(unproject(frame, ...d.route[0].points.at(-1)), [12, -4]);
  assert.deepEqual(unproject(frame, ...d.route[1].points[0]), [18, -4]);
  assert.deepEqual(unproject(frame, ...d.route[1].points.at(-1)), [20, -4]);
  assert.deepEqual(
    d.stops.map((s) => s.title),
    ["西洞站", "归谷站"],
  );
  assert(d.stops[1].at[1] < d.stops[0].at[1]); // North points up.
});
test("layer_picking_selects_only_explicit_registered_spans", () => {
  const d = projectRailAtlas(atlas, { ...v, layer: "L0" }, live);
  assert.equal(d.network.length, 1);
  assert.equal(d.route.length, 1);
  assert.deepEqual(unproject(frame, ...d.route[0].points.at(-1)), [29, -4]);
  assert.deepEqual(
    d.stops.map((s) => s.title),
    ["高台"],
  );
  assert.deepEqual(
    d.vehicles.map((x) => x.id),
    ["other-floor"],
  );
});
test("vehicle_display_follows_exact_live_pose_and_heading", () => {
  const a = projectRailAtlas(atlas, v, live).vehicles;
  assert.equal(a.length, 1);
  assert.deepEqual(a[0].at, project(frame, 5, -6));
  assert.equal(a[0].heading, -Math.PI / 2);
  const moved = {
    ...live,
    vehicles: [{ ...live.vehicles[0], position: [7, -11, -5] }],
  };
  assert.deepEqual(
    projectRailAtlas(atlas, v, moved).vehicles[0].at,
    project(frame, 7, -5),
  );
  assert.deepEqual(
    projectRailAtlas(atlas, v, {
      ...live,
      vehicles: [{ ...live.vehicles[0], position: [NaN, 0, 0] }],
    }).vehicles,
    [],
  );
  assert.deepEqual(projectRailAtlas(atlas, v).vehicles, []);
});
test("stale_runtime_hides_vehicles_and_route_but_keeps_survey", () => {
  for (const actual of [
    { ...live, revision: "wrong" },
    { ...live, id: "wrong" },
    { ...live, scope: "world" },
  ]) {
    const { route, network, vehicles } = projectRailAtlas(atlas, v, actual);
    assert.equal(network.length, 3);
    assert.equal(route.length, 0);
    assert.equal(vehicles.length, 0);
  }
});
test("selected_rail_is_atomic_on_invalid_slices_or_wrong_way", () => {
  for (const bad of [
    { runId: "unknown", fromM: 0, toM: 1 },
    { runId: "outbound", fromM: 9, toM: 2 },
    { runId: "return", fromM: 0, toM: 10000 },
    { runId: "return", fromM: Infinity, toM: 3 },
    { runId: "return", fromM: 3, toM: 3 },
  ]) {
    const received = { ...live, selected: [...live.selected, bad] };
    assert.deepEqual(projectRailAtlas(atlas, v, received).route, []);
    assert.equal(projectRailAtlas(atlas, v, received).vehicles.length, 1);
  }
  const allowed = compileRailAtlas({
    ...input,
    runs: [{ ...base, direction: "both" }],
  });
  assert.equal(
    projectRailAtlas(allowed, v, {
      ...live,
      selected: [{ runId: "outbound", fromM: 8, toM: 2 }],
    }).route[0].direction,
    -1,
  );
});
test("safe_bounds_filters_offscreen_points_not_crossing_lines", () => {
  const d = projectRailAtlas(
    atlas,
    {
      ...v,
      w: 46,
      h: 46,
      circle: true,
    },
    live,
  );
  assert(d.network.some((x) => x.runId === "return"));
  assert.deepEqual(d.stops, []);
  assert.deepEqual(d.vehicles, []);
  const off = projectRailAtlas(
    atlas,
    {
      ...v,
      project: (x, z) => project({ ox: 120, oz: 120, zoom: 10 }, x, z),
    },
    live,
  );
  assert.deepEqual(off, { network: [], route: [], stops: [], vehicles: [] });
});
test("malformed_surveys_and_alias_conflicts_fail_at_compile", () => {
  for (const patch of [
    { revision: undefined },
    { scope: "public" },
    { runs: [base, base] },
    { runs: [base, { ...cross, at: back.at }] },
    { runs: [{ ...base, direction: 0 }] },
    {
      runs: [
        { ...base, spans: [span("overlap", 0, 12), span("overlap-2", 11, 19)] },
      ],
    },
    { runs: [{ ...base, spans: [span("wrong-layer", 1, 4, "L+3")] }] },
    { runs: [{ ...base, at: () => ({ position: [NaN, 0, 0] }) }] },
    {
      runs: [{ ...base, lengthM: 18000, spans: [span("uncapped", 0, 17000)] }],
    },
    { stops: [stops[0], stops[0]] },
    { stops: [{ ...stops[0], position: [1, NaN, 2] }] },
  ])
    assert.throws(() => compileRailAtlas({ ...input, ...patch }));
});
console.log(
  JSON.stringify(
    {
      schema: "windstars.rail.atlas.fixture/1",
      scope: "L1 synthetic display contract only; no runtime acceptance",
      passed,
    },
    null,
    2,
  ),
);
