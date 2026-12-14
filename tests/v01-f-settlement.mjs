// F04d: actual joint B24/A/C/D/E/B06/G6b/F03 route. Reuse the screen-space
// keyboard pilot, riser support and door sweep controls from B06 b3a7c9a, finish-only B07 aaeb73b;
// retain F03's two-way bridge and seam observer. No warp or body writes.
import { withBrowser } from "./browser.mjs";
import { pilot } from "./network-controls.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
import { strict as assert } from "node:assert";
import { createHash } from "node:crypto";
import fs from "node:fs";

const read = (name) => JSON.parse(fs.readFileSync(name));
const sha = (input) => createHash("sha256").update(input).digest("hex");
const h = (v) => sha(JSON.stringify(v));
import { d, base, way, cfg as defaults, out } from "./v01-f-bridge.mjs";

const pair = [d];
const layout = read("checks/v01-f/e/layout.json");
const index = read("studio/forge/rustic-probe.json");
const seats = read("studio/forge/rustic-seats.json");
const target = "windstars.base.network.creekwind";
const { height } = await loadForge("/src/land.ts");
const pressure = process.env.V01_PORTAL === "1";
const camera = pressure || process.env.V01_ARM === "1";
const url = "/?studio=2&creekTrial=1" + (camera ? "&rusticView=1" : "");
const telemetry = {
  source: "0156d9a5cf2ff2ab874b84483c44b507fb80a78c",
  pressure,
  passages: [],
  floors: {},
  admission: "HOLD",
  android: "NOT RUN",
};
const observe = async (page, k) => {
  if (!camera) return;
  const m = await page.evaluate(() => lots.floor);
  telemetry.floors[k] = m;
  writePressure();
};
const writePressure = () =>
  fs.writeFileSync(
    out + "/threshold.json",
    JSON.stringify(telemetry, null, 2) + "\n",
  );
const cfg = { ...defaults, start: [240, height(240, 132), 132, "L0"] };
const result = {
  schema: "windstars.settlement.walk/1",
  status: "HOLD",
  base: h(base),
  pair: h(pair),
  contracts: h(seats),
  start: cfg.start,
  host: "B24 + A/C/D/E + F03 bridge, B07 two cottages, G6b small garden; 60 Hz pilot, real keyboard events / touch and WebGL (not device FPS)",
  scope:
    "Single fixed studio trial; dry walk over static S4, not W11. No functional irrigation, art clearance or release.",
  admission: "HOLD",
  android: "NOT RUN",
  cold: [],
  stops: [],
  shots: {},
};
const route = pair[0],
  get = (id) => route.ways.find((r) => r.id === id).points;
const nearest = (line, [x, z]) =>
  line
    .map(([u, , v], i) => ({ d: Math.hypot(u - x, v - z), i }))
    .sort((a, b) => a.d - b.d)[0];
const single = layout.plots.find((p) => p.model === "cottage_single"),
  loft = layout.plots.find((p) => p.model === "cottage_loft");

const publish = () =>
  fs.writeFileSync(
    out + "/settlement.json",
    JSON.stringify(result, null, 2) + "\n",
  );
assert.equal(
  h([d]),
  "47f1c86bd5605bd794e6134624a39ff098246f1a4c58fb667ef2e914a176e75b",
);
assert.equal(h([{ ...d, ways: d.ways.slice(0, -1) }]), layout.source.districts);
assert.equal(pair.length, 1);
assert(index.rows.every((r) => !r.approved));
for (const row of index.rows)
  for (const part of ["lod0", "col"]) {
    const b = fs.readFileSync(
      ".studio-build/v01b-private/" + row.id + "_" + part + ".glb",
    );
    assert.equal(sha(b), row[part + "Sha"]);
  }
fs.mkdirSync(out, { recursive: true });
publish();
async function boot(page, snapshot = null) {
  page.setDefaultTimeout(180000);
  await page.addInitScript(
    ({ cfg, snapshot }) => {
      sessionStorage.setItem("windstars.studio.trial.2", JSON.stringify(cfg));
      if (snapshot) sessionStorage.setItem("windstars.save.2", snapshot);
      else localStorage.setItem("windstars.save.2", "b24-guard");
    },
    { cfg, snapshot },
  );
  const loc = snapshot ? JSON.parse(snapshot).position.xyz : cfg.start;
  const controls = await pilot(page, { url, start: [loc[0], loc[2]] });
  await controls.drive(35);
  const setup = await page.evaluate(async () => {
    const { homesOf } = await import("/studio/forge/rustic-lots.ts");
    const { withinWorld, exteriorDistricts } =
      await import("/src/cartography/active.ts");
    const { LEGACY_EDGE } = await import("/src/cartography/exterior.ts");
    const { world, p, game, phys, scene, waters } = debug;
    const homes = homesOf(world);
    if (homes?.length !== 2) throw Error("expected both active");
    const { settlementOf } = await import("/studio/forge/settlement-trial.ts");
    const { spanAxes } = await import("/src/cartography/bank-span.ts");
    const { project, length } = spanAxes(
      exteriorDistricts[0].ways.find(
        (w) => w.span?.profile === "bank-truss-v1",
      ),
    );
    const { garden } = settlementOf(world);
    const gate = garden.gate;
    const water = exteriorDistricts[0].exterior.tributary;
    const queryWater = () =>
      water.points.map(([x, y, z]) => {
        const w = waters.surface(x, z, 0);
        if (!w || Math.abs(w.surfaceY - y) > 0.001 || w.depth <= 0)
          throw Error("S4 mismatch");
        return [w.body.id, w.surfaceY, w.depth];
      });
    const trace = {
      steps: 0,
      changes: [],
      moves: 0,
      wetBelow: 0,
      minWetDeck: null,
      seam: [],
      deck: [],
      maxGateMm: 0,
      maxGateAngle: 0,
      totalM: 0,
      air: 0,
      climb: 0,
      fly: 0,
      swim: 0,
      forced: 0,
      wet: 0,
      out: 0,
      crossings: 0,
      maxStep: 0,
      maxHorizontal: 0,
      maxChunks: 0,
      maxFloor: 0,
      maxPlainFloor: 0,
      maxStepSupportError: 0,
      stepSamples: 0,
      risers: [],
      maxDoorMm: 0,
      maxAngle: 0,
      firstVerticalOrMotionFlag: null,
    };
    const tick = game.tick.bind(game),
      warp = game.warp.bind(game);
    const move = phys.move.bind(phys);
    phys.move = (...args) => {
      trace.moves++;
      return move(...args);
    };
    game.warp = (...args) => {
      trace.forced++;
      return warp(...args);
    };
    game.tick = (...args) => {
      const before = p.clone();
      tick(...args);
      const delta = p.distanceTo(before),
        horizontal = Math.hypot(p.x - before.x, p.z - before.z);
      const ground = phys.surface(p.x, p.y, p.z),
        gap = Math.abs(ground - p.y);
      if (![...p.toArray(), ground].every(Number.isFinite))
        throw Error("nonfinite");
      trace.steps++;
      trace.totalM += delta;
      if (before.x > LEGACY_EDGE !== p.x > LEGACY_EDGE) trace.crossings++;
      if (!phys.grounded) trace.air++;
      if (game.climb) trace.climb++;
      if (game.fly) trace.fly++;
      if (game.swim) trace.swim++;
      const region = world.locate(p, 0).region;
      if (trace.changes.at(-1)?.region !== region)
        trace.changes.push({ region, step: trace.steps, xyz: p.toArray() });
      if (p.x > 248 !== before.x > 248)
        trace.seam.push({
          to: p.x > 248 ? "new" : "old",
          step: trace.steps,
          xyz: p.toArray(),
        });
      const [s, u] = project(p.x, p.z),
        [prior] = project(before.x, before.z);
      if (Math.abs(u) < 1.25 && s > length / 2 !== prior > length / 2) {
        trace.deck.push({
          to: s > length / 2 ? "far" : "near",
          step: trace.steps,
          xyz: p.toArray(),
          over: waters.surface(p.x, p.z, 0)?.body.id,
          ground: phys.grounded,
        });
      }
      const gatePose = gate.state();
      trace.maxGateMm = Math.max(
        trace.maxGateMm,
        gatePose.positionErrorM * 1000,
      );
      trace.maxGateAngle = Math.max(trace.maxGateAngle, gatePose.angleErrorRad);
      const sample = waters.surface(p.x, p.z, 0);
      if (sample) {
        const air = p.y - sample.surfaceY;
        if (
          s > 0 &&
          s < length &&
          Math.abs(u) < 1.25 &&
          air > 1 &&
          phys.grounded
        ) {
          trace.wetBelow++;
          trace.minWetDeck = Math.min(trace.minWetDeck ?? Infinity, air);
        } else trace.wet++;
      }
      if (!withinWorld(p.x, p.z)) trace.out++;
      trace.maxStep = Math.max(trace.maxStep, delta);
      trace.maxHorizontal = Math.max(trace.maxHorizontal, horizontal);
      trace.maxFloor = Math.max(trace.maxFloor, gap);
      trace.maxChunks = Math.max(trace.maxChunks, phys.chunks.size);
      // The vertical ray at a capsule centre can miss the tread while its
      // curved toe is bearing on the corner. Retain it, measure both, reject
      // excess outside a riser's true footprint or with no actual contact.
      const riser = homes.find(({ probe }) => {
        const local = probe.toLocal(p),
          r = phys.capsule.radius();
        const edge = probe.anchors.collision_boxes.find(
          (b) => b.tag === "entry_step_0",
        );
        return (
          local.x >= edge.min[0] &&
          local.x <= edge.max[0] &&
          local.z > edge.min[2] - r &&
          local.z < edge.max[2] + r
        );
      });
      if (!riser) trace.maxPlainFloor = Math.max(trace.maxPlainFloor, gap);
      else {
        const centre = p.clone().copy(phys.capsule.translation());
        centre.y -= phys.capsule.halfHeight();
        const hit = phys.world.projectPoint(
          centre,
          true,
          undefined,
          undefined,
          phys.capsule,
        );
        if (!hit || hit.isInside || hit.point.y >= centre.y)
          throw Error("step ungrounded");
        const distance = Math.abs(
          centre.distanceTo(hit.point) - phys.capsule.radius(),
        );
        trace.stepSamples++;
        trace.maxStepSupportError = Math.max(
          trace.maxStepSupportError,
          distance,
        );
        if (gap > 0.05) {
          let run = trace.risers.at(-1);
          if (!run || run.last !== trace.steps - 1) {
            run = {
              id: riser.plot.id,
              first: trace.steps,
              peakRay: 0,
              peakSurface: 0,
            };
            trace.risers.push(run);
          }
          run.last = trace.steps;
          run.peakRay = Math.max(run.peakRay, gap);
          run.peakSurface = Math.max(run.peakSurface, distance);
        }
      }
      if (
        !trace.firstVerticalOrMotionFlag &&
        (!phys.grounded || gap > 0.05 || delta > 0.25)
      ) {
        trace.firstVerticalOrMotionFlag = {
          step: trace.steps,
          from: before.toArray(),
          to: p.toArray(),
          delta,
          grounded: phys.grounded,
          gap,
        };
      }
      for (const { probe } of homes) {
        const s = probe.state();
        trace.maxDoorMm = Math.max(trace.maxDoorMm, s.posErrorM * 1000);
        trace.maxAngle = Math.max(trace.maxAngle, s.rotErrorRad);
      }
    };
    window.lots = {
      garden,
      trace,
      queryWater,
      homes,
      select: (id) => homes.find((a) => a.plot.id === id),
    };
    return {
      water: queryWater(),
      plotDecodes: garden.info.atlas,
      homes: homes.map(({ key, probe, plot }) => {
        const entry = probe.toWorld(probe.entry);
        if (
          !Object.isFrozen(probe.colliders) ||
          probe.colliders.length !== 38 ||
          probe.colliders.some((c) => phys.world.getCollider(c.handle) !== c)
        )
          throw Error("missing bound collider");
        if (scene.getObjectByName(probe.root.name) !== probe.root)
          throw Error("mesh missing");
        const toLine = (dist) =>
          probe
            .toWorld(probe.entry.clone().add(p.clone().set(0, 0, dist)))
            .toArray();
        let tris = 0;
        probe.root.traverse((o) => {
          if (o.isMesh)
            tris +=
              (o.geometry.index?.count ||
                o.geometry.attributes.position.count) / 3;
        });
        return {
          key,
          id: plot.id,
          fit: probe.fit,
          finish: probe.finish,
          entry: entry.toArray(),
          outer: toLine(2.6),
          colliders: probe.state().colliders,
          tris,
        };
      }),
    };
  });
  if (camera)
    await page.evaluate(async () => {
      const { attachFloorEvidence } = await import("/tests/v01-f-foot.mjs");
      lots.floor = attachFloorEvidence(debug, lots.homes);
    });
  return { controls, setup };
}
const inspect = async (page, tag, id) => {
  const snap = await page.evaluate(
    ({ tag, id }) => {
      const { p, game, phys, world } = debug,
        pose = world.locate(p, 0),
        restored = world.restore(pose);
      const local = window.lots.select(id)?.probe;
      return {
        tag,
        id,
        step: lots.trace.steps,
        xyz: p.toArray().map((n) => +n.toFixed(4)),
        region: pose.region,
        layer: pose.layer,
        grounded: phys.grounded,
        inside: world.inside(p),
        member: lots.homes
          .filter((m) => m.probe.inside(p))
          .map((m) => m.plot.id),
        rel: local
          ?.toLocal(p)
          .sub(local.entry)
          .toArray()
          .map((n) => +n.toFixed(4)),
        prompt: world.interact(p)?.prompt,
        phase: local?.state().phase,
        restoreMm: restored
          ? +(p.distanceTo(restored) * 1000).toFixed(3)
          : null,
      };
    },
    { tag, id },
  );
  console.log(
    tag,
    snap.xyz,
    snap.rel || "",
    snap.prompt || "",
    snap.phase ?? "",
  );
  return snap;
};
const allSaves = new Map();
try {
  await withBrowser(async (page, context, _, browser) => {
    const loaded = new Set();
    page.on("request", (r) => {
      if (/\.studio-build\/(?:v01b-private|f04-private)\//.test(r.url()))
        loaded.add(r.url());
    });
    result.chromium = browser.version();
    const { controls, setup } = await boot(page);
    const { drive, go } = controls;
    result.fileCount = loaded.size;
    assert.equal(result.fileCount, 38);
    result.homes = setup.homes;
    result.plotDecodes = setup.plotDecodes;
    assert.deepEqual(result.plotDecodes, {
      decoded: 5,
      bound: 5,
      wrappers: 21,
      shared: true,
      requests: 21,
    });
    result.stationCount = setup.water.length;
    result.water = h(setup.water);
    assert.equal(
      result.homes.reduce((n, home) => n + home.colliders, 0),
      76,
    );
    for (const home of result.homes) {
      assert(
        home.finish?.envelopeUnchanged &&
          home.finish.sides.length === 4 &&
          home.finish.removedTriangles === 16,
      );
      assert.equal(home.tris, home.id === "cw-home" ? 1248 : 1488);
      assert(
        home.fit.minEmbed >= 0.02 &&
          home.fit.minFreeboard >= 0.01 &&
          home.fit.frontRise <= 0.32,
      );
    }
    const trace = async () => {
      result.trace = await page.evaluate(() => lots.trace);
      await observe(page, "joint");
      publish();
    };
    const visit = async (tag, id) => {
      const row = await inspect(page, tag, id);
      result.stops.push(row);
      await trace();
      assert(
        row.grounded &&
          row.layer === "L0" &&
          row.restoreMm !== null &&
          row.restoreMm <= 50,
        JSON.stringify(row),
      );
      assert.equal(row.xyz[0] > 248, row.region === target);
      return row;
    };
    const shot = async (label) => {
      if (process.env.WS_DEBUG_NO_PICTURES) return;
      await page.waitForFunction(
        () =>
          getComputedStyle(document.querySelector("#toast")).opacity === "0",
        undefined,
        { timeout: 12000 },
      );
      await page.evaluate(() => window.tick(performance.now()));
      const b = await page.screenshot({
        path: out + "/" + label + ".png",
        timeout: 90000,
      });
      const stats = await page.evaluate(() => ({
        calls: debug.renderer.info.render.calls,
        tris: debug.renderer.info.render.triangles,
        frame: debug.renderer.info.render.frame,
      }));
      result.shots[label] = { sha256: sha(b), ...stats };
      if (!label.startsWith("cw-")) return;
      const vegetation = await page.evaluate(async (label) => {
        const { inspectMeadow } = await import("/studio/forge/rustic-lots.ts");
        return inspectMeadow(debug.world).find((r) =>
          label.startsWith(r.id + "-"),
        ).tiles;
      }, label);
      result.shots[label] = { sha256: sha(b), ...stats, vegetation };
      assert(
        vegetation.some((t) => t.removed > 0),
        "home has no applied meadow mask",
      );
    };
    const follow = async (points) => {
      await page.evaluate((points) => {
        const { p, game } = debug;
        for (const [x, , z] of points.slice(0, -1)) {
          let left = 110;
          while (Math.hypot(x - p.x, z - p.z) > 0.34) {
            if (--left <= 0)
              throw Error("blocked " + [x, z] + " from " + p.toArray());
            const dx = x - p.x - game.v.x * 0.05,
              dz = z - p.z - game.v.z * 0.05,
              keys = [];
            if (Math.abs(dx) > 0.09) keys.push(dx < 0 ? "KeyA" : "KeyD");
            if (Math.abs(dz) > 0.09) keys.push(dz < 0 ? "KeyW" : "KeyS");
            pilot.drive(2, keys);
          }
        }
      }, points);
      const [x, , z] = points.at(-1);
      await go(x, z, "L0");
    };
    const reverse = (l) => l.slice().reverse();
    let yawPx = 0;
    async function orient(target) {
      const px = Math.round(target / 0.005);
      if (px === yawPx) return;
      await page.mouse.move(352, 163);
      await page.mouse.down({ button: "right" });
      await page.mouse.move(352 + px - yawPx, 163, { steps: 12 });
      await page.mouse.up({ button: "right" });
      yawPx = px;
    }
    async function align(x, z) {
      // Brake with the same host damping. No direct input, transform or velocity writes.
      await page.evaluate(
        ([x, z, yaw]) => {
          const { p, game } = debug;
          for (let n = 0; n < 380; n++) {
            const dx = x - p.x - game.v.x * 0.063,
              dz = z - p.z - game.v.z * 0.063;
            if (
              Math.hypot(dx, dz) < 0.019 &&
              Math.hypot(game.v.x, game.v.z) < 0.14
            ) {
              pilot.drive(15);
              return;
            }
            const right = dx * Math.cos(yaw) + dz * Math.sin(yaw),
              forward = dx * Math.sin(yaw) - dz * Math.cos(yaw);
            const keys = ["ControlLeft"];
            if (Math.abs(right) > 0.011) keys.push(right < 0 ? "KeyA" : "KeyD");
            if (Math.abs(forward) > 0.011)
              keys.push(forward < 0 ? "KeyS" : "KeyW");
            pilot.drive(1, keys);
          }
          throw Error("approach blocked " + [x, z] + " from " + p.toArray());
        },
        [x, z, yawPx * 0.005],
      );
    }
    const enter = async (plot) => {
      const { id, laneXZ } = plot;
      const home = result.homes.find((a) => a.id === id);
      const check = async (label) => visit(id + " " + label, id);
      await go(...laneXZ, "L0");
      await check("lane");
      const [x, , z] = home.entry,
        angle = (plot.yaw * Math.PI) / 180;
      const along = (localZ) =>
        align(x + localZ * Math.sin(angle), z + localZ * Math.cos(angle));
      await orient(-angle);
      await along(2.6);
      await check("outside");
      await shot(id + "-facade");
      const stopM = await page.evaluate((id) => lots.select(id).stopM, id);
      const pass = async (direction) => {
        if (!pressure) return;
        const run = await page.evaluate(
          async ([id, direction]) =>
            (await import("/tests/v01b-passage.mjs")).passage(id, direction),
          [id, direction],
        );
        telemetry.passages.push(run);
        writePressure();
        console.log(
          "passage",
          id,
          direction,
          run.rows.length,
          run.maxMoveM,
          run.maxBoomChangeM,
        );
      };
      if (pressure) {
        await along(3.55);
        await pass("approach");
      }
      await along(stopM);
      const doorstep = await check("approach");
      assert.equal(doorstep.phase, 0);
      assert.equal(doorstep.prompt, "开门");
      const touch = async (phase) => {
        await page.evaluate(() => window.tick(performance.now()));
        await page.tap("#F");
        await drive(34);
        const r = await check("touch " + (phase ? "open" : "close"));
        assert.equal(r.phase, phase);
      };
      await touch(1);
      await pass("in");
      await along(-2.12);
      const interior = await check("room");
      assert(interior.inside);
      assert.deepEqual(interior.member, [id]);
      await orient(-angle + 0.95);
      await shot(id + "-room");
      await orient(-angle);
      await along(-1.56);
      await touch(0);
      const inside = await check("inside closed");
      assert(inside.inside);
      assert.deepEqual(inside.member, [id]);
      const snapshot = await page.evaluate(() => {
        debug.save();
        return sessionStorage.getItem("windstars.save.2");
      });
      assert.equal(JSON.parse(snapshot).position.region, target);
      allSaves.set(id, snapshot);
      await along(-1.03);
      const guard = await check("sweep blocked");
      assert.equal(guard.prompt, "退后开门");
      await page.tap("#F");
      await drive(34);
      const rejected = await check("sweep rejected");
      assert.equal(rejected.phase, 0);
      await along(-1.23);
      const clear = await check("clear of sweep");
      assert.equal(clear.prompt, "开门");
      await touch(1);
      await pass("out");
      await along(stopM);
      await touch(0);
      await pass("leave");
      await along(2.6);
      const left = await check("left");
      assert(!left.inside);
      assert.deepEqual(left.member, []);
      await orient(0);
      await go(...plot.laneXZ, "L0");
      await check("rejoined");
    };
    async function gardenWalk() {
      const basis = await page.evaluate(() => {
        const v = debug.p.clone().set(0, 0, 0),
          gt = lots.garden.gate;
        const origin = gt.world(v);
        const forward = gt.world(v.set(0, 0, 1)).sub(origin);
        return { origin: origin.toArray(), forward: forward.toArray() };
      });
      const {
        origin: [x, , z],
        forward: [dx, , dz],
      } = basis;
      const angle = Math.atan2(dx, dz);
      const along = (q) => align(x + q * dx, z + q * dz);
      const check = async (label) => {
        const m = await visit("garden " + label);
        const r = await page.evaluate(() => {
          const { gate } = lots.garden;
          const { phase, toggles, target, refused, reopened } = gate.state();
          return {
            phase,
            toggles,
            target,
            refused,
            reopened,
            local: gate.localOf(debug.p).toArray(),
          };
        });
        Object.assign(m, r);
        await trace();
        return m;
      };
      const touch = async (phase) => {
        await page.evaluate(() => window.tick(performance.now()));
        await page.tap("#F");
        await drive(34);
        const m = await check(phase ? "open" : "closed");
        assert.equal(m.phase, phase);
        return m;
      };
      // Follow the regular travelling controller to the outside of the stand;
      // the short precision brake assist is only for local interactions.
      await go(x + 2.6 * dx, z + 2.6 * dz, "L0");
      await orient(-angle);
      await along(2.6);
      await check("outside");
      await along(0.62);
      await drive(54, "KeyW");
      await drive(16);
      const stop = await check("physical stop");
      assert(stop.local[2] > 0.25 && stop.local[2] < 0.5 && stop.phase === 0);
      await along(0.6);
      const near = await check("handle");
      assert.equal(near.prompt, "开启");
      await touch(1);
      await along(-1.0);
      await shot("garden-gate");
      await along(-5.06);
      const inner = await check("beyond beds");
      assert(inner.local[2] <= -5 && !inner.inside);
      await orient(-angle + 0.95);
      await shot("garden-beds");
      await orient(-angle);
      result.fieldMask = await page.evaluate(() => lots.garden.cover.inspect());
      assert(
        result.fieldMask.filter((t) => t.layer === "meadow" && t.removed > 0)
          .length >= 2,
      );
      await along(0.6);
      assert.equal((await check("back")).prompt, "关闭");
      const closed = await touch(0);
      assert.equal(closed.toggles, 2);
      await along(2.6);
      await orient(0);
    }
    try {
      await visit("old B24 start");
      await go(246, 132, "L0");
      const main = get("cw-main"),
        west = get(single.to),
        ring = reverse(get(loft.to));
      const junction = main.findIndex(
        (p) => p[0] === west[0][0] && p[2] === west[0][2],
      );
      assert(junction > 0);
      const branch = (line, plot) => {
        const near = nearest(line, plot.laneXZ);
        assert(near.d <= 0.35);
        return line.slice(0, near.i + 1);
      };
      const first = branch(west, single),
        second = branch(ring, loft);
      await go(main[0][0], main[0][2], "L0");
      await visit("new shore");
      await follow(main.slice(0, junction + 1));
      await visit("west junction");
      await page.evaluate(() => tick(performance.now()));
      try {
        result.map = process.env.WS_DEBUG_NO_PICTURES
          ? { checked: false }
          : await (
              await import("./v01-f-settlement-map.mjs")
            ).traceMap(page, layout.plots, shot);
      } catch (e) {
        result.map = { checked: false, error: e.message.slice(0, 1280) };
        console.log("map HOLD", result.map.error);
        if (await page.locator("#close").isVisible()) await page.tap("#close");
      }
      await trace();
      await follow(first);
      await enter(single);
      await follow(reverse(first));
      await visit("back to junction");
      await follow(main.slice(junction));
      await visit("main to loop");
      await follow(second);
      await enter(loft);
      await follow(reverse(second));
      await visit("loop to main");
      await follow(reverse(main.slice(junction)));
      await gardenWalk();
      await follow(main.slice(junction));
      const loop = get("cw-ring"),
        east = get("cw-east");
      const split = loop.findIndex(
        ([x, , z]) => x === east[0][0] && z === east[0][2],
      );
      assert(split > 0);
      const [x, , z] = way.nodes[0],
        [X, , Z] = way.nodes.at(-1),
        L = Math.hypot(X - x, Z - z);
      const far = [X + (1.5 * (X - x)) / L, Z + (1.5 * (Z - z)) / L];
      for (const [u, , v] of [...loop.slice(1, split + 1), ...east.slice(1)])
        await go(u, v, "L0");
      await visit("near landing");
      for (const [u, , v] of way.nodes.slice(0, 2)) await go(u, v, "L0");
      await go((x + X) / 2, (z + Z) / 2, "L0");
      await visit("over brook");
      await orient(Math.atan2(X - x, z - Z));
      await shot("bridge");
      await orient(0);
      for (const [u, , v] of way.nodes.slice(2)) await go(u, v, "L0");
      await go(...far, "L0");
      await visit("beyond bridge");
      for (const [u, , v] of [
        ...reverse(way.nodes),
        ...reverse(east),
        ...loop.slice(split + 1),
      ])
        await go(u, v, "L0");
      await visit("back via loop");
      await follow(reverse(main));
      await visit("back to seam");
      await go(246, 132, "L0");
      await go(240, 132, "L0");
      await visit("B24 returned");
      const end = await page.evaluate(() => ({
        water: lots.queryWater(),
        gate: localStorage.getItem("windstars.save.2") === "b24-guard",
        toggles: lots.homes.map((m) => m.probe.state().toggles),
      }));
      assert.deepEqual(end.water, setup.water);
      assert.deepEqual(end.toggles, [4, 4]);
      assert(end.gate);
      result.oldSlot = end.gate;
      result.waterEnd = h(end.water);
      await trace();
    } finally {
      await trace();
    }
    publish();
    for (const [id, snapshot] of allSaves) {
      const cold = await context.newPage();
      const errs = [];
      cold.on("pageerror", (e) => errs.push(e.message));
      try {
        const { setup: reload, controls: c } = await boot(cold, snapshot);
        assert.deepEqual(reload, setup);
        const row = await inspect(cold, "cold " + id, id);
        const receipt = await cold.evaluate((expected) => {
          const loc = debug.world.locate(debug.p, 0);
          return {
            errMm: +(
              1000 *
              Math.hypot(...loc.xyz.map((x, i) => x - expected.position.xyz[i]))
            ).toFixed(3),
            sameProgress: [
              "unlocked",
              "stars",
              "quests",
              "visits",
              "items",
            ].every(
              (k) =>
                JSON.stringify(debug.book.data[k]) ===
                JSON.stringify(expected[k]),
            ),
            guard: localStorage.getItem("windstars.save.2") === "b24-guard",
          };
        }, JSON.parse(snapshot));
        const report = { ...row, ...receipt };
        result.cold.push(report);
        publish();
        assert(
          row.grounded &&
            row.region === target &&
            row.layer === "L0" &&
            row.inside &&
            row.phase === 0,
        );
        assert.deepEqual(row.member, [id]);
        assert(receipt.guard && receipt.sameProgress && receipt.errMm <= 50);
        // The same real post-restore camera yaw. Move up to its handle, touch, then leave.
        await c.drive(14, "KeyS", "ControlLeft");
        await c.drive(22);
        const prompt = await inspect(cold, "reopen " + id, id);
        assert.equal(prompt.prompt, "开门");
        await cold.tap("#F");
        await c.drive(34);
        await c.drive(42, "KeyS");
        await c.drive(20);
        report.exit = await inspect(cold, "post-restore exit " + id, id);
        assert(
          !report.exit.inside &&
            report.exit.phase === 1 &&
            report.exit.rel[2] > 1.2,
        );
        report.trace = await cold.evaluate(() => lots.trace);
        await observe(cold, id);
        assert.deepEqual(errs, []);
      } finally {
        await cold.close();
        publish();
      }
    }
  });
  for (const t of [result.trace, ...result.cold.map((r) => r.trace)]) {
    assert.equal(
      t.air + t.climb + t.fly + t.swim + t.forced + t.wet + t.out,
      0,
      JSON.stringify(t),
    );
    assert(
      t.maxStep < 0.25 &&
        t.maxPlainFloor <= 0.05 &&
        t.maxStepSupportError <= 0.05 &&
        t.stepSamples > 0 &&
        t.maxChunks <= 9 &&
        t.maxDoorMm < 0.05 &&
        t.maxAngle < 0.000001,
      JSON.stringify(t),
    );
    assert(t.moves === t.steps && t.maxGateMm < 0.1 && t.maxGateAngle < 0.0001);
  }
  assert.equal(result.trace.crossings, 2);
  assert.deepEqual(
    result.trace.deck.map((d) => d.to),
    ["far", "near"],
  );
  assert(
    result.trace.deck.every((d) => d.ground && d.over) &&
      result.trace.wetBelow > 0 &&
      result.trace.minWetDeck > 1,
  );
  assert(result.map.checked);
  assert(
    !process.env.WS_DEBUG_NO_PICTURES,
    "Exploratory run, formal screenshots NOT RUN",
  );
  assert.equal(result.cold.length, 2);
  if (camera) {
    const q = telemetry.floors;
    assert.deepEqual(Object.keys(q), ["joint", "cw-home", "cw-loft"]);
    for (const [id, rows] of Object.entries(q)) {
      assert.equal(rows.length, 2);
      for (const row of rows) {
        if (id === "joint" || id === row.id)
          assert(row.points > 30 && row.contacts > 0, JSON.stringify(row));
        assert.equal(row.incorrect, 0, JSON.stringify(row));
      }
    }
    telemetry.walkSteps = result.trace.steps;
    telemetry.coldSteps = result.cold.map((s) => s.trace.steps);
    telemetry.touchAndSupport = "PASS scoped only";
    writePressure();
  }
  result.status = "PASS scoped only";
  publish();
  console.log(result.status, result.trace);
} catch (err) {
  result.error = String(err.message)
    .replaceAll(process.cwd(), "project-root")
    .slice(0, 520);
  publish();
  throw err;
}
