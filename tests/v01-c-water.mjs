// Real B24 Web client and S4/Rapier ownership. No W11 in this test.
import assert from "node:assert/strict";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { loadForge } from "../tools/forge-loader.mjs";
import { manual, ready, withBrowser } from "./browser.mjs";
import { pilot } from "./network-controls.mjs";
const read = (path) => JSON.parse(fs.readFileSync(path));
const digest = (v) =>
  createHash("sha256").update(JSON.stringify(v)).digest("hex");
const { compile, assertReady } = await loadForge();
const { height } = await loadForge("/src/land.ts");
const baseline = read(
    process.env.V01_B24 || ".studio-build/production-probe/districts.json",
  ),
  ext = assertReady(
    compile(
      read(process.env.V01_RECIPE || "studio/examples/creekwind-boundary.json"),
    ),
  );
assert.equal(
  digest(baseline),
  "928ce5750be753d9886bc13ffe125608511c950004550ea55b5514970ea1b080",
);
const cfg = {
  id: "windstars-underground-review",
  districts: [...baseline],
  start: [240, height(240, 132), 132, "L0"],
  weather: 0,
  hour: 10.5,
};
const out = process.env.V01_WATER_REPORT || "checks/v01-c/water.json";
const report = {
  stage: "Opt-in parameterized S4 field, unchanged B24 player and physics",
  b24: digest(baseline),
  district: digest(ext),
  result: "HOLD",
  W11Dynamic: "NOT RUN",
  Android: "NOT RUN",
  render: "separate gate",
};
const save = () =>
  fs.writeFileSync(out, JSON.stringify(report, null, 2) + "\n");
save();
const setup = (cfg) => {
  sessionStorage.setItem("windstars.studio.trial.2", JSON.stringify(cfg));
  localStorage.setItem("windstars.save.2", "b24-guard");
};
const reference = async (page) =>
  page.evaluate(async () => {
    const { waters: w } = debug;
    const rows = [],
      ids = {};
    const sample = (x, y, z) => {
      if (Math.max(Math.abs(x), Math.abs(z)) > 248) return;
      const c = w.sample({ x, y, z }, 3.14);
      if (c) ids[c.body.id] = (ids[c.body.id] || 0) + 1;
      rows.push(
        c
          ? [
              c.body.id,
              c.bedY,
              c.surfaceY,
              c.depth,
              c.current.x,
              c.current.y,
              c.current.z,
              c.energy,
              c.impact,
            ]
          : null,
      );
    };
    for (let z = -248; z <= 248; z += 4)
      for (let x = -248; x <= 248; x += 4) sample(x, 0, z);
    for (const b of w.plan.bodies)
      for (const [x, y, z] of b.points)
        for (const d of [0, -0.12, -0.8, -1.6, -5]) sample(x, y + d, z);
    for (const {
      at: [x, y, z],
    } of [...w.plan.habitats, ...w.plan.landmarks])
      sample(x, y, z);
    const hash = async (data) =>
      Array.from(
        new Uint8Array(
          await crypto.subtle.digest(
            "SHA-256",
            new TextEncoder().encode(JSON.stringify(data)),
          ),
        ),
        (b) => b.toString(16).padStart(2, "0"),
      ).join("");
    return {
      plan: await hash(w.plan),
      rows: await hash(rows),
      n: rows.length,
      ids,
    };
  });
try {
  await withBrowser(async (page, context) => {
    page.setDefaultTimeout(180000);
    const base = await context.newPage();
    await manual(base);
    await base.addInitScript(setup, cfg);
    await base.goto("/?studio=2");
    await ready(base);
    report.control = await reference(base);
    const before = await base.evaluate(() => [
      debug.waters.exterior.length,
      debug.waters.sample({ x: 266, z: 15.301, y: 0 })?.body.id,
      debug.waters.surface(334, 64)?.body.id ?? null,
    ]);
    assert.deepEqual(before, [0, "ravine", null]);
    await base.close();
    const wet = { ...cfg, districts: [...baseline, ...ext] };
    await page.addInitScript(setup, wet);
    const { go, state, drive } = await pilot(page, {
      url: "/?studio=2",
      start: [240, 132],
    });
    report.oldWorld = await reference(page);
    assert.deepEqual(report.oldWorld, report.control);
    save();
    report.channel = await page.evaluate(async () => {
      const { waters: w } = debug;
      const { height } = await import("/src/land.ts");
      const { createField } = await import("/src/cartography/water/field.ts");
      const { surveyedBed } = await import("/src/cartography/water/map.ts");
      const [b] = w.exterior;
      if (
        w.exterior.length !== 1 ||
        b.id !== "creekwind-brook" ||
        b.next !== "ravine"
      )
        throw Error("no unique link");
      const [port] = w.ports;
      const negative = [];
      for (const [key, f] of Object.entries({
        duplicate: () => createField(w.plan, surveyedBed, [port, port]),
        dryTarget: () => createField(w.plan, () => 2, [port]),
      })) {
        let rejected = false;
        try {
          f();
        } catch {
          rejected = true;
        }
        if (!rejected) throw Error("Accepted " + key);
        negative.push(key);
      }
      const result = {
        samples: 0,
        maxSurfaceError_m: 0,
        minDepth_m: Infinity,
        minForward_ms: Infinity,
        minCos: 1,
        at: [],
        probes: [],
        negative,
      };
      const brief = (x, z) => {
        const c = w.surface(x, z);
        return c
          ? {
              xz: [x, z],
              id: c.body.id,
              surface: c.surfaceY,
              bed: c.bedY,
              depth: c.depth,
              current: c.current,
            }
          : { xz: [x, z], id: null };
      };
      for (let i = 1; i < b.points.length; i++) {
        const [x, y, z] = b.points[i - 1],
          [a, h, k] = b.points[i],
          l = Math.hypot(a - x, k - z),
          n = Math.ceil(l * 4);
        for (let j = 0; j <= n; j++) {
          const t = j / n,
            X = x + t * (a - x),
            Z = z + t * (k - z),
            Y = y + t * (h - y),
            c = w.surface(X, Z),
            below = w.sample({ x: X, y: Y - 0.2, z: Z });
          const expected = i === b.points.length - 1 && j === n ? b.next : b.id;
          if (
            !c ||
            c.body.id !== expected ||
            below?.body.id !== expected ||
            w.sample({ x: X, y: Y + 0.2, z: Z }) ||
            w.sample({ x: X, y: c.bedY - 0.21, z: Z }) ||
            Math.abs(height(X, Z) - c.bedY) > 1e-8
          )
            throw Error(
              "Invalid stacked ownership: " + JSON.stringify(brief(X, Z)),
            );
          const forward = (c.current.x * (a - x) + c.current.z * (k - z)) / l;
          if (i === 1 || j > 0) result.samples++; // Adjacent arcs share one end; test both forward directions.
          result.maxSurfaceError_m = Math.max(
            result.maxSurfaceError_m,
            Math.abs(c.surfaceY - Y),
          );
          result.minDepth_m = Math.min(result.minDepth_m, c.depth);
          result.minForward_ms = Math.min(result.minForward_ms, forward);
          result.minCos = Math.min(
            result.minCos,
            forward / Math.hypot(c.current.x, c.current.z),
          );
          if (j === 0 || (j === n && i === b.points.length - 1))
            result.at.push(brief(X, Z));
        }
      }
      for (const [x, z] of [
        [266, 15.301],
        [344, 85],
        [350.4, 72.2],
        [355.8, 61.4],
        [315, 94],
        [345, 50],
        [365, 80],
        [248, 14.711],
        [330, 62],
        [256, 15.301],
        [257, 15.301],
        [358, 76],
        [358, 92],
        [0, 0],
      ])
        result.probes.push(brief(x, z));
      const gaps = {
        lines: 0,
        maxBedGap_m: 0,
        maxSurfaceGap_m: 0,
        maxCurrentGap_ms: 0,
      };
      const [x, , z] = port.target.points[0];
      for (let i = -20; i <= 20; i++) {
        const t = z + 0.25 * i,
          A = w.surface(x, t),
          B = w.surface(x + 1e-4, t);
        if (A?.body.id !== "ravine" || B?.body.id !== b.id)
          throw Error("Broken transverse port " + i);
        gaps.lines++;
        gaps.maxBedGap_m = Math.max(
          gaps.maxBedGap_m,
          Math.abs(B.bedY - A.bedY),
        );
        gaps.maxSurfaceGap_m = Math.max(
          gaps.maxSurfaceGap_m,
          Math.abs(B.surfaceY - A.surfaceY),
        );
        gaps.maxCurrentGap_ms = Math.max(
          gaps.maxCurrentGap_ms,
          Math.hypot(B.current.x - A.current.x, B.current.z - A.current.z),
        );
      }
      if (
        w.surface(266, 15.301)?.body.id !== "creekwind-brook" ||
        w.surface(315, 94) ||
        w.surface(358, 92)
      )
        throw Error("Dry mask/ghost cap failure");
      result.port = gaps;
      // E's candidate bridge span: actual first and last wet S4 samples at 1 cm.
      const span = { first: null, last: null, n: 0, deepest: 0, dryBreaks: 0 };
      let ended = false;
      for (let i = 0; i <= 2640; i++) {
        const X = 344 + (i * 0.01) / Math.sqrt(5),
          Z = 85 - (i * 0.02) / Math.sqrt(5),
          c = w.surface(X, Z);
        if (c?.body.id === b.id) {
          if (ended) span.dryBreaks++;
          ended = false;
          span.n++;
          span.deepest = Math.max(span.deepest, c.depth);
          span.first ??= brief(X, Z);
          span.last = brief(X, Z);
        } else if (span.n) ended = true;
      }
      result.bridgeCandidate = span;
      return result;
    });
    save();
    const c = report.channel;
    assert.equal(c.samples, 486);
    assert.ok(
      c.minDepth_m > 1 && c.minForward_ms > 0 && c.maxSurfaceError_m < 1e-8,
    );
    assert.ok(
      c.port.maxBedGap_m < 0.001 &&
        c.port.maxSurfaceGap_m < 0.001 &&
        c.port.maxCurrentGap_ms < 0.05,
    );
    await page.evaluate(() => {
      const { game: g, phys, p, waters } = debug;
      // The direct initial placement is a diagnostic fixture, not village entry.
      const c = waters.surface(264, 17.1);
      g.warp(264, c.surfaceY - 1.15, 17.1, 0);
      const trace = (window.probe = {
        steps: 0,
        swim: 0,
        moves: 0,
        warps: 0,
        ids: [],
        fail: [],
        jumpMax: 0,
      });
      const wrap = (o, n, fn) => {
        const call = o[n].bind(o);
        o[n] = (...args) => fn(call, args);
      };
      wrap(g, "warp", (f, a) => {
        trace.warps++;
        return f(...a);
      });
      wrap(g.traversal, "step", (f, a) => {
        if (a[3] === "swim") trace.swim++;
        return f(...a);
      });
      wrap(phys, "move", (f, a) => {
        trace.moves++;
        return f(...a);
      });
      wrap(g, "tick", (f, a) => {
        const before = p.clone();
        const result = f(...a);
        trace.steps++;
        const col = waters.sample(p, g.time);
        if (col?.body.id !== (p.x > 256 ? "creekwind-brook" : "ravine"))
          throw Error("unexpected owner at " + p.x);
        if (col?.body.id !== trace.ids.at(-1)?.id)
          trace.ids.push({
            id: col?.body.id,
            position: p.toArray(),
            step: trace.steps,
          });
        trace.jumpMax = Math.max(trace.jumpMax, before.distanceTo(p));
        if (
          (!col || trace.moves !== trace.steps || trace.steps !== trace.swim) &&
          trace.fail.length < 5
        )
          trace.fail.push({
            step: trace.steps,
            xyz: p.toArray(),
            swimming: g.swim,
          });
        return result;
      });
    });
    report.journey = {
      method:
        "Single diagnostic placement in creek then host keyboard, 60Hz Adventure.tick, no transfer",
      stops: [],
    };
    for (const [x, z] of [
      [260, 15.85],
      // Do not command a stop on the ownership plane: target both banks.
      [252, 15.019],
      [247, 15],
      [252, 15.019],
      // Do not command a stop on the ownership plane: target both banks.
      [260, 15.85],
      [264, 17.1],
    ])
      report.journey.stops.push(await go(x, z, "L0"));
    report.journey.trace = await page.evaluate(() => window.probe);
    const tr = report.journey.trace;
    save();
    assert.deepEqual(
      tr.ids.map((v) => v.id),
      ["creekwind-brook", "ravine", "creekwind-brook"],
    );
    assert.equal(tr.warps, 0);
    assert.equal(tr.steps, tr.swim);
    assert.equal(tr.moves, tr.steps);
    assert.equal(tr.fail.length, 0);
    assert.ok(tr.jumpMax < 0.2);
    report.saveGuard = await page.evaluate(
      () => localStorage.getItem("windstars.save.2") === "b24-guard",
    );
    assert.ok(report.saveGuard);
  });
  report.result = "PASS";
  save();
  console.log(report.result, report.channel.port, report.journey.trace);
} catch (e) {
  report.problem = String(e).slice(0, 600);
  save();
  throw e;
}
