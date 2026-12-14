// Tests the actual window policy separately from the real Rapier terrain lease.
// No app tick here; see production walk and cold-reload gates for end-to-end.
import assert from "node:assert/strict";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { Vector3 } from "three";
import { createServer } from "vite";
const [run] = process.argv.slice(2);
assert(/^[a-z0-9][a-z0-9_-]{1,48}$/.test(run));
const root = ".studio-build/f/production/" + run;
const read = (name) => JSON.parse(fs.readFileSync(root + "/" + name + ".json"));
const summary = read("summary"),
  survey = read("districts");
assert.equal(summary.residency, "near-1");
assert.equal(
  createHash("sha256").update(JSON.stringify(survey)).digest("hex"),
  summary.embedded,
);
const { exterior } = survey.find((d) => d.exterior);
assert(exterior);
const server = await createServer({
  appType: "custom",
  // Same ESM build consumed by Vite (the package main is marked CJS).
  resolve: {
    alias: [
      {
        find: /^@dimforge\/rapier3d-compat$/,
        replacement: "@dimforge/rapier3d-compat/rapier.es.js",
      },
    ],
  },
  logLevel: "error",
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
  define: { __WS_NEAR_FIELD__: "true" },
});
const report = {
  schema: "windstars.region-window/1",
  scope:
    "control tests and real Rapier terrain lease, no gameplay or device claim",
  web: summary.web,
  results: [],
  admission: "HOLD",
  android: "NOT RUN",
};
const ok = (label) => report.results.push(label);
try {
  const { residentWindow, locality, perimeterDistance } =
    await server.ssrLoadModule("/src/cartography/resident-window.ts");
  const far = new Vector3(0, 0, 115),
    near = new Vector3(240, 0, 132),
    eye = new Vector3(90, 0, 68);
  const immediate = async () => ({ release() {}, mayRelease: () => true });
  const unexpected = (err) => {
    throw err;
  };
  assert.equal(perimeterDistance(exterior, far), 248);
  assert.equal(perimeterDistance(exterior, near), 8);
  assert.equal(perimeterDistance(exterior, eye), 158);
  assert.equal(perimeterDistance(exterior, { x: 310, z: 106 }), 0);
  assert(perimeterDistance(exterior, { x: 378, z: -17 }) > 0);
  assert.throws(() => perimeterDistance(exterior, { x: NaN, z: 5 }));
  ok("actual irregular perimeter / non-finite rejected");
  for (const bad of [
    { approachM: 80 },
    { releaseM: 160 },
    { requiredM: 79 },
    { graceS: 0 },
    { version: 2 },
    { releaseM: Infinity },
  ])
    assert.throws(() =>
      residentWindow(exterior, immediate, unexpected, { ...locality, ...bad }),
    );
  ok("six invalid policies refused");
  let started = 0,
    closed = 0,
    atRest = true;
  const w = residentWindow(
    exterior,
    async () => {
      started++;
      return {
        release() {
          closed++;
        },
        mayRelease() {
          return atRest;
        },
      };
    },
    unexpected,
  );
  const tick = (where, frameN, dialog = false) => {
    for (let i = 0; i < frameN; i++)
      assert.equal(w.monitor(where, undefined, 0.1, dialog), true);
  };
  await w.beforeRestore(far);
  tick(far, 26);
  assert.equal(w.phase(), "cold");
  assert.equal(started, 0);
  w.monitor(far, eye, 0.1, false);
  assert.equal(w.phase(), "pending");
  const gate = w.request();
  assert.equal(gate, w.request());
  await gate;
  assert.equal(started, 1);
  assert.equal(w.phase(), "active");
  ok("dormant distant boot, camera threshold and map requests coalesced");
  tick(far, 18);
  tick(eye, 1);
  tick(far, 17);
  tick(far, 25, true);
  tick({ x: 45, z: 68 }, 23);
  assert.equal(w.phase(), "active");
  assert.equal(closed, 0);
  atRest = false;
  tick(far, 25);
  assert.equal(closed, 0);
  atRest = true;
  tick(far, 25);
  assert.equal(closed, 1);
  assert.equal(w.phase(), "cold");
  await w.request();
  assert.equal(started, 2);
  ok(
    "hysteresis, modal and moving door retained, closed retirement and single re-entry",
  );
  const boot = residentWindow(exterior, immediate, unexpected);
  await boot.beforeRestore(near);
  assert.equal(boot.phase(), "active");
  const unknown = residentWindow(exterior, immediate, unexpected);
  await unknown.beforeRestore();
  assert.equal(unknown.phase(), "active");
  ok("near and unknown-origin eager verification");
  const wait = Promise.withResolvers(),
    blocked = [];
  const late = residentWindow(
    exterior,
    () => wait.promise,
    (e) => blocked.push(e.message),
  );
  const stale = late.request();
  assert.equal(late.monitor(near, undefined, 0.1, false), false);
  wait.resolve({ release: () => closed++, mayRelease: () => true });
  assert.equal(await stale, false);
  assert.equal(closed, 2);
  assert.equal(late.phase(), "fault");
  assert.equal(late.request(), undefined);
  assert.equal(late.monitor(far, undefined, 0.1, false), false);
  assert.deepEqual(blocked, ["区域资源未在可见范围前就绪"]);
  ok(
    "delayed completion retired once after deadline fault; no retry or traversal",
  );
  const missing = residentWindow(
    exterior,
    () => Promise.reject(Error("test missing")),
    (e) => blocked.push(e.message),
  );
  await assert.rejects(missing.beforeRestore(near));
  assert.equal(missing.phase(), "fault");
  assert.equal(blocked.length, 2);
  ok("missing region during restore stops before save and stays failed");
  const { Physics, initPhysics } =
    await server.ssrLoadModule("/src/physics.ts");
  const { holdTerrain, releaseTerrain } = await server.ssrLoadModule(
    "/studio/forge/hold-terrain.ts",
  );
  const { height } = await server.ssrLoadModule("/src/land.ts");
  await initPhysics();
  const p = new Physics(),
    player = new Vector3(82, height(82, 68), 68),
    focus = new Vector3(-120, height(-120, 121), 121);
  try {
    p.stream(player);
    const origin = [...p.chunks.entries()];
    const retained = () =>
      origin.every(
        ([key, cs]) => cs === p.chunks.get(key) && cs.every((c) => c.isValid()),
      );
    const saved = new Vector3().copy(p.body.translation()),
      token = new Vector3();
    const signature = () => ({
      center: p.center,
      n: p.chunks.size,
      colliders: p.world.colliders.len(),
      resident: p.lease?.keep.size ?? 0,
      bodyStationary: new Vector3().copy(p.body.translation()).equals(saved),
    });
    const points = [signature()];
    assert.equal(points[0].n, 9);
    holdTerrain(p, focus, player, token);
    assert(retained());
    points.push(signature());
    assert.equal(p.chunks.size, 18);
    assert.equal(points[1].center, points[0].center);
    assert.throws(() => holdTerrain(p, far, player, new Vector3()));
    releaseTerrain(p, new Vector3());
    assert(retained());
    assert.equal(p.chunks.size, 18);
    const checkSurface = (point) =>
      assert(Math.abs(p.surface(point.x, point.y, point.z) - point.y) < 0.002);
    checkSurface(player);
    checkSurface(focus);
    player.set(99, height(99, 68), 68);
    p.stream(player);
    checkSurface(player);
    checkSurface(focus);
    points.push(signature());
    const active = [...p.chunks.entries()].filter(
      ([key]) => !p.lease.keep.has(key),
    );
    releaseTerrain(p, token);
    releaseTerrain(p, token);
    checkSurface(player);
    points.push(signature());
    assert(
      active.every(
        ([key, cs]) => cs === p.chunks.get(key) && cs.every((c) => c.isValid()),
      ),
    );
    assert.equal(p.chunks.size, 9);
    assert.equal(p.lease, undefined);
    holdTerrain(p, player, player, token);
    assert.equal(p.chunks.size, 9);
    points.push(signature());
    releaseTerrain(p, token);
    assert(points.every((q) => q.bodyStationary));
    report.terrain = {
      source: "unmodified host base surface, moving query window only",
      points,
    };
    ok(
      "actual host Rapier: paired and overlapping neighbourhoods, duplicate/stale ownership, player chunk handoff, unchanged body",
    );
  } finally {
    p.world.free();
  }

  {
    // Recreate the local pre-existing scenery recipe in the host collider
    // stream. This is an isolated causal control, not a production launch.
    const { blockers } = await server.ssrLoadModule("/src/nature.ts");
    const { plotsClear } = await server.ssrLoadModule("/src/world/strata.ts");
    const plots = JSON.parse(fs.readFileSync("src/world/plots.json"));
    const affected = plots.stones.filter(
      ([x, z, s]) =>
        s > 0.9 &&
        !plotsClear(x, z) &&
        Math.hypot(x - 82, z - 68) < 0.8 * s + 0.289,
    );
    assert.equal(affected.length, 1);
    const [x, z, s] = affected[0],
      y = height(x, z);
    const blocked = new Vector3(82, height(82, 68), 68),
      clear = new Vector3(82, height(82, 72), 72);
    const before = blockers.length,
      blocker = [x, z, s * 0.8, y - 1, y + s * 0.78];
    const probe = (include) => {
      if (include) blockers.push(blocker);
      const q = new Physics();
      try {
        return { test: q.canStand(blocked), control: q.canStand(clear) };
      } finally {
        q.world.free();
        blockers.length = before;
      }
    };
    const bare = probe(false),
      obstructed = probe(true);
    assert.deepEqual(bare, { test: true, control: true });
    assert.deepEqual(obstructed, { test: false, control: true });
    report.stone = {
      source:
        "src/world/plots.json via src/world/scenery.ts: local blocker only",
      sha: createHash("sha256")
        .update(fs.readFileSync("src/world/plots.json"))
        .digest("hex"),
      point: blocked.toArray(),
      control: clear.toArray(),
      blocker,
      distance: Math.hypot(x - 82, z - 68),
      combined: 0.8 * s + 0.289,
      bare,
      obstructed,
    };
    ok(
      "pre-existing scenery stone alone blocks F06a synthetic point; alternate point remains standable",
    );
  }
  report.status = "PASS scoped";
  console.log(JSON.stringify(report, null, 2));
} finally {
  await server.close();
}
