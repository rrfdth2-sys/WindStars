import { withBrowser, ready, snap } from "./browser.mjs";
import { pilot } from "./network-controls.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
import fs from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
const read = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const digest = (o) =>
  createHash("sha256").update(JSON.stringify(o)).digest("hex");
const baseline = read(
  process.env.V01_B24 || ".studio-build/production-probe/districts.json",
);
assert.equal(
  digest(baseline),
  "928ce5750be753d9886bc13ffe125608511c950004550ea55b5514970ea1b080",
);
const { compile, assertReady } = await loadForge(),
  recipe = read(
    process.env.V01_RECIPE || "studio/examples/creekwind-boundary.json",
  );
const built = compile(recipe),
  ext = assertReady(built);
const { height } = await loadForge("/src/land.ts");
const approach = process.env.V01_APPROACH
  ? read(process.env.V01_APPROACH)
  : [[240, 132]];
const [sx, sz] = approach[0];
const jade = baseline[0].ways
  .find((w) => w.id === "jade-east")
  .points.find(([x, , z]) => x === sx && z === sz);
const start = jade ?? [sx, height(sx, sz), sz, "L0"];
const cfg = {
  id: "windstars-underground-review",
  districts: [...baseline, ...ext],
  start,
  weather: 0,
  hour: 10.5,
};
const out = process.env.V01_OUTPUT || ".studio-build/v01-a";
fs.mkdirSync(out, { recursive: true });
const receipt = {
  stage: "V01-A dry access only",
  b24: digest(baseline),
  exterior: digest(ext),
  source:
    "B24 browser entry /?studio=2, test-only sessionStorage, pilot keyboard + 60 Hz Adventure.tick + Rapier, no transports or warp after spawn",
  start,
  android: "NOT RUN",
  bridge: "NOT RUN",
  dynamicWater: "NOT RUN",
  clock: "simulated 60Hz, not display FPS",
  route: [],
  status: "HOLD",
};
const save = () =>
  fs.writeFileSync(out + "/walk.json", JSON.stringify(receipt, null, 2) + "\n");
save();
try {
  await withBrowser(async (page, context) => {
    page.setDefaultTimeout(180000);
    await page.addInitScript((cfg) => {
      sessionStorage.setItem("windstars.studio.trial.2", JSON.stringify(cfg));
      if (!localStorage.getItem("windstars.save.2"))
        localStorage.setItem("windstars.save.2", "b24-guard");
    }, cfg);
    const { state, go, drive, shot } = await pilot(page, {
      url: "/?studio=2",
      start: [sx, sz],
      prefix: "v01-a-",
    });
    await drive(45);
    receipt.startState = await state();
    receipt.scene = await page.evaluate(async () => {
      const { scene, phys, p, game, world, renderer } = debug;
      const land = await import("/src/land.ts"),
        active = await import("/src/cartography/active.ts");
      const trace = {
        steps: 0,
        air: 0,
        climb: 0,
        maxStep: 0,
        maxChunks: 0,
        borderViolation: 0,
        crossings: [],
        at: null,
        maxFloorDelta: 0,
        forcedMoves: 0,
      };
      window.v01Trace = trace;
      const warp = game.warp.bind(game);
      game.warp = (...args) => {
        trace.forcedMoves++;
        return warp(...args);
      };
      const oldTick = game.tick.bind(game);
      game.tick = (...args) => {
        const before = p.clone();
        oldTick(...args);
        if (!trace.gaps) trace.gaps = [];
        if (!phys.grounded || game.climb) {
          const last = trace.gaps.at(-1);
          if (!last || last.end < trace.steps - 1) {
            trace.gaps.push({
              start: trace.steps,
              end: trace.steps,
              from: p.toArray().map((v) => +v.toFixed(2)),
              to: null,
              climb: 0,
              peakGap: 0,
            });
          }
          const gap = trace.gaps.at(-1);
          gap.to = p.toArray().map((v) => +v.toFixed(2));
          gap.end = trace.steps;
          if (game.climb) gap.climb++;
          gap.peakGap = Math.max(
            gap.peakGap,
            +Math.abs(land.height(p.x, p.z) - p.y).toFixed(3),
          );
        }
        trace.steps++;
        if (!phys.grounded) trace.air++;
        if (game.climb) trace.climb++;
        if (!active.withinWorld(p.x, p.z)) trace.borderViolation++;
        trace.maxStep = Math.max(trace.maxStep, before.distanceTo(p));
        const newCell = p.x > 248;
        if (trace.at !== null && trace.at !== newCell)
          trace.crossings.push({
            step: trace.steps,
            from: before.toArray(),
            to: p.toArray(),
            id: world.identify(p),
          });
        trace.at = newCell;
        trace.maxChunks = Math.max(trace.maxChunks, phys.chunks.size);
        if (p.x > 248)
          trace.maxFloorDelta = Math.max(
            trace.maxFloorDelta,
            Math.abs(land.height(p.x, p.z) - p.y),
          );
      };
      const chunks = [];
      let triangles = 0;
      scene.traverse((o) => {
        if (o.name.startsWith("forge-exterior:")) {
          chunks.push(o.name);
          triangles += o.geometry.index.count / 3;
        }
      });
      const horizon = { bands: 0, vertices: 0, overlaps: 0 };
      scene.traverse((o) => {
        if (!o.name.startsWith("forge-horizon:")) return;
        horizon.bands++;
        const pos = o.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          horizon.vertices++;
          if (active.districtAt(pos.getX(i), pos.getZ(i))?.exterior)
            horizon.overlaps++;
        }
      });
      return {
        districts: active.districts.map((d) => d.id),
        chunks: chunks.length,
        triangles,
        horizon,
        render: {
          frame: renderer.info.render.frame,
          calls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
        },
      };
    });
    assert(
      receipt.scene.chunks > 0 && receipt.scene.triangles > 0,
      "new terrain not rendered",
    );
    assert.equal(receipt.scene.horizon.bands, 3);
    assert.equal(receipt.scene.horizon.overlaps, 0);
    const visit = async (kind) => {
      const stats = await page.evaluate(() => {
        const { world, p, phys, game, renderer } = debug;
        const saved = world.locate(p, 0);
        const restored = world.restore(saved);
        return {
          id: saved.region,
          xyz: p.toArray(),
          error: restored?.distanceTo(p) ?? null,
          ready:
            phys.grounded &&
            !game.fly &&
            !game.air &&
            !game.swim &&
            !game.climb,
          colliders: phys.world.colliders.len(),
          chunkCount: phys.chunks.size,
        };
      });
      receipt.route.push({ kind, ...stats });
      save();
      assert(
        stats.ready && stats.error !== null && stats.error < 0.05,
        JSON.stringify(stats),
      );
      if (stats.xyz[0] > 248)
        assert.equal(stats.id, "windstars.base.network.creekwind");
      else assert.notEqual(stats.id, "windstars.base.network.creekwind");
    };
    await visit("old");
    const route = [
      ...approach.slice(1),
      [246, 132],
      [250, 132],
      [260, 132],
      [265, 132],
      [282, 126],
      [296, 113],
      [315, 94],
    ];
    for (const [i, [x, z]] of route.entries()) {
      await go(x, z, "L0");
      await visit("outbound");
      const k = i - approach.length + 1;
      if (k === 1 || k === 3 || k === 6) await shot("outbound-" + k);
    }
    const outerSave = await page.evaluate(() => {
      debug.save();
      return sessionStorage.getItem("windstars.save.2");
    });
    receipt.negative = await page.evaluate(() => {
      const { world, p } = debug,
        original = world.locate(p, 0);
      return {
        spoofedLegacy:
          world.restore({
            ...original,
            region: "windstars.base.site.meadow",
          }) === null,
        notch: world.restore({ ...original, xyz: [376, 20, 123] }) === null,
        otherSide:
          world.restore({ ...original, xyz: [-249, 20, 132] }) === null,
      };
    });
    assert(Object.values(receipt.negative).every(Boolean));
    for (const [x, z] of route
      .slice(0, -1)
      .reverse()
      .concat([[sx, sz]])) {
      await go(x, z, "L0");
      await visit("return");
    }
    receipt.end = await state();
    receipt.trace = await page.evaluate(() => window.v01Trace);
    assert.equal(receipt.end.swimFrames, 0);
    assert.equal(
      receipt.trace.borderViolation +
        receipt.trace.air +
        receipt.trace.climb +
        receipt.trace.forcedMoves,
      0,
    );
    assert.equal(receipt.trace.crossings.length, 2);
    assert(
      receipt.trace.maxChunks <= 9 &&
        receipt.trace.maxStep < 0.25 &&
        receipt.trace.maxFloorDelta < 0.05,
    );
    receipt.saveGuard = await page.evaluate(
      () => localStorage.getItem("windstars.save.2") === "b24-guard",
    );
    assert(receipt.saveGuard);
    // A real cold game entry with the snapshot written at the outer waypoint.
    const cold = await context.newPage();
    try {
      await cold.addInitScript(
        ({ cfg, raw }) => {
          sessionStorage.setItem(
            "windstars.studio.trial.2",
            JSON.stringify(cfg),
          );
          sessionStorage.setItem("windstars.save.2", raw);
        },
        { cfg, raw: outerSave },
      );
      const saveData = JSON.parse(outerSave);
      assert.equal(
        saveData.position.region,
        "windstars.base.network.creekwind",
      );
      const [x, , z] = saveData.position.xyz;
      const reload = await pilot(cold, { url: "/?studio=2", start: [x, z] });
      await reload.drive(30);
      receipt.cold = await cold.evaluate((expected) => {
        const { world, p, phys } = debug;
        const actual = world.locate(p, 0);
        return {
          id: actual.region,
          layer: actual.layer,
          grounded: phys.grounded,
          distance: Math.hypot(
            ...actual.xyz.map((v, i) => v - expected.position.xyz[i]),
          ),
          progressEqual: [
            "unlocked",
            "stars",
            "quests",
            "visits",
            "items",
          ].every(
            (k) =>
              JSON.stringify(expected[k]) ===
              JSON.stringify(debug.book.data[k]),
          ),
        };
      }, saveData);
      assert.equal(receipt.cold.id, saveData.position.region);
      assert(
        receipt.cold.layer === "L0" &&
          receipt.cold.grounded &&
          receipt.cold.progressEqual &&
          receipt.cold.distance < 0.05,
      );
    } finally {
      await cold.close();
    }
  });
  receipt.status = "PASS";
} catch (e) {
  receipt.failure = e.message;
  throw e;
} finally {
  save();
  console.log(
    JSON.stringify({
      status: receipt.status,
      trace: receipt.trace,
      scene: receipt.scene,
    }),
  );
}
