// L1 including real Forge track recipe and controller state, but no game host,
// obstacle probe, Rapier collision, mobile UI or release evidence.
// Run on the unified tree, or pass the independent M01 network worktree.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { createServer } from "vite";
import { loadForge } from "../tools/forge-loader.mjs";

const root = resolve(process.argv[2] ?? ".");
const files = [
  "src/cartography/rail-line.ts",
  "src/cartography/rail-lift.ts",
  "src/cartography/rail-cart.ts",
  "src/cartography/rail-rotary.ts",
  "src/cartography/rail-network-recipe.ts",
  "src/cartography/rail-network.ts",
  "studio/examples/m01-network-batch.json",
];
const fingerprint = () =>
  Object.fromEntries(
    files.map((f) => [
      f,
      createHash("sha256")
        .update(readFileSync(join(root, f)))
        .digest("hex"),
    ]),
  );
const git = (...args) =>
  execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
const source = {
  head: git("rev-parse", "HEAD"),
  workingFiles: git("status", "--porcelain", "--", ...files)
    .split("\n")
    .filter(Boolean),
  files: fingerprint(),
};
const { compileRailAtlas, railAtlasStops, projectRailAtlas } = await loadForge(
  "/src/cartography/rail-atlas.ts",
);
const { project, unproject } = await loadForge(
  "/src/cartography/surface-chart.ts",
);
const vite = await createServer({
  root,
  appType: "custom",
  logLevel: "error",
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
});
try {
  const { ridgeNetwork: net } = await vite.ssrLoadModule(
    "/src/cartography/rail-network-recipe.ts",
  );
  const { createRailNetworkCart } = await vite.ssrLoadModule(
    "/src/cartography/rail-network.ts",
  );
  // Clear L1 probe to isolate atlas routing and motion visibility.
  const cart = createRailNetworkCart((a, b) => ({
    freeM: Math.abs(a - b),
    blockerId: null,
  }));
  const layer = "L+2"; // explicit layer of this preview chart only
  const identity = {
    id: net.id,
    revision: source.files[files[4]],
    scope: "preview",
  };
  const shared = new Set();
  const runs = Object.entries(net.paths).map(([id, p]) => ({
    id,
    at: p.at,
    lengthM: p.lengthM,
    direction: 1,
    spans: p.edges
      .filter((e) => !net.hidden.has(e.id))
      .map((e) => {
        shared.add(e.id);
        return { id: e.id, layer, fromM: e.s0, toM: e.s1 };
      }),
  }));
  const stationLanes = {
    home: "outbound",
    arrival: "return",
    ridge: "ridge",
    junction: "fanout",
  };
  const names = { home: net.names.start, ...cart.state().stationNames };
  const stops = Object.entries(stationLanes).map(([id, lane]) => ({
    id,
    title: names[id],
    layer,
    position: net.paths[lane].at(net.stops[id]).position,
  }));
  const surveyed = compileRailAtlas({ ...identity, runs, stops });
  const frame = { ox: 45, oz: 7, zoom: 3 };
  const view = {
    scope: "preview",
    layer,
    w: 340,
    h: 190,
    project: (x, z) => project(frame, x, z),
  };
  const acceptedSnapshot = () => {
    const s = cart.state(),
      { position, tangent } = cart.at(1);
    return {
      ...identity,
      vehicles: [
        {
          id: "actual-cart",
          layer,
          position,
          forwardXZ: [tangent[0], tangent[2]],
        },
      ],
      selected: s.plan.map((runId, i) => {
        const fromM = i === 0 ? cart.view().s : 0;
        const toM =
          i === s.plan.length - 1 && s.target
            ? net.stops[s.target]
            : net.paths[runId].lengthM;
        return { runId, fromM, toM };
      }),
    };
  };

  const baseline = projectRailAtlas(surveyed, view, acceptedSnapshot());
  assert.equal(baseline.network.length, shared.size);
  assert.equal(baseline.stops.length, 4);
  assert.deepEqual(railAtlasStops(surveyed, "world"), []);
  assert(!surveyed.runs.some((r) => r.spans.some((s) => net.hidden.has(s.id))));
  assert.equal(baseline.route.length, 0);
  assert(net.paths.outbound.at(3).tangent[0] > 0.99);
  assert(net.paths.return.at(net.stops.arrival).tangent[0] < -0.99);
  // Fixed position at the opening berth, not a path inferred from a stop name.
  assert.deepEqual(
    baseline.vehicles[0].at,
    project(frame, ...cart.at(1).position.filter((_, i) => i !== 1)),
  );
  assert(cart.destination("ridge", true));
  assert.deepEqual(cart.state().plan, [
    "outbound",
    "fanout",
    "toLift",
    "ridge",
  ]);
  const auto = projectRailAtlas(surveyed, view, acceptedSnapshot());
  assert.deepEqual(
    [...new Set(auto.route.map((s) => s.runId))],
    cart.state().plan,
  );
  const last = auto.route.at(-1);
  const [x, z] = unproject(frame, ...last.points.at(-1));
  const [X, , Z] = net.paths.ridge.at(net.stops.ridge).position;
  assert(Math.hypot(x - X, z - Z) < 0.001);
  for (let i = 0; i < 120; i++) {
    assert.equal(cart.updateAuto(true), "drive");
    cart.input("power");
    cart.step(1 / 120, true);
  }
  const moving = projectRailAtlas(surveyed, view, acceptedSnapshot());
  const [x1, z1] = unproject(frame, ...moving.vehicles[0].at);
  const [rx, , rz] = cart.at(1).position;
  assert(Math.hypot(rx - x1, rz - z1) < 1e-12);
  assert(
    Math.hypot(
      ...moving.vehicles[0].at.map((v, i) => v - auto.vehicles[0].at[i]),
    ) > 1,
  );
  assert(cart.cancel());
  assert.equal(
    projectRailAtlas(surveyed, view, acceptedSnapshot()).route.length,
    0,
  );

  assert.equal(git("rev-parse", "HEAD"), source.head);
  assert.deepEqual(fingerprint(), source.files); // receipt pins exact inputs
  console.log(
    JSON.stringify(
      {
        schema: "windstars.rail.atlas.forge-input/1",
        scope:
          "L1 actual compiled recipe and controller with open probe; WebGL/Rapier/Android NOT RUN",
        source,
        network: net.id,
        lanes: runs.length,
        chartedSections: baseline.network.length,
        stations: baseline.stops.map(({ id, title, x, z }) => ({
          id,
          title,
          x,
          z,
        })),
        target: [X, Z],
        selectedLegs: [...new Set(auto.route.map((s) => s.runId))],
        positionChangeM:
          Math.hypot(
            ...moving.vehicles[0].at.map((v, i) => v - auto.vehicles[0].at[i]),
          ) / frame.zoom,
        clearedAfterCancel: true,
      },
      null,
      2,
    ),
  );
} finally {
  await vite.close();
}
