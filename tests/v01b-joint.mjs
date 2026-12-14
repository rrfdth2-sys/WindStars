// A real DEV trial: fixed-physics keyboard route, actual touch interactions, fresh game reads.
// Never call warp, switch map, set position/velocity or move a collider from the driver.
import { auditGrowth } from "./v01b-growth.mjs";
import { withBrowser } from "./browser.mjs";
import { pilot } from "./network-controls.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
import { strict as assert } from "node:assert";
import { createHash } from "node:crypto";
import fs from "node:fs";

const read = (name) => JSON.parse(fs.readFileSync(name));
const sha = (input) => createHash("sha256").update(input).digest("hex");
const h = (v) => sha(JSON.stringify(v));
const base = read(".studio-build/production-probe/districts.json");
const pair = read(
  process.env.V01_WET || ".studio-build/f/roads/paired/districts.json",
);
const layout = read("checks/v01-f/e/layout.json");
const index = read("studio/forge/rustic-probe.json");
const seats = read("studio/forge/rustic-seats.json");
const target = "windstars.base.network.creekwind";
const { height } = await loadForge("/src/land.ts");
const eaveAudit = process.env.V01_EAVES === "1";
const out = process.env.V01_OUT || ".studio-build/b-proofs/joint";
const view = process.env.V01_GUARD==="1";
const url = "/?studio=2&rusticTrial=1"+ (view?"&rusticView=1":"");
const cfg = {
  id: "windstars-underground-review",
  districts: [...base, ...pair],
  weather: 0,
  hour: 10.5,
  start: [240, height(240, 132), 132, "L0"],
};
const result = {
  schema: "windstars.rustic.joint/1",
  status: "HOLD",
  base: h(base),
  pair: h(pair),
  contracts: h(seats),
  start: cfg.start,
  host: "WindStars F02 DEV B24 + A/C/D/E + B; Chromium WebGL software, keyboard & touch, fixed 60Hz (not display FPS)",
  scope:
    "S101 ground floors, parameterized S4. No bridge, mill, W11 dynamics, admission or release.",
  admission: "HOLD",
  android: "NOT RUN",
  cold: [],
  stops: [],
  shots: {},
  negative: [],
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
  fs.writeFileSync(out + "/walk.json", JSON.stringify(result, null, 2) + "\n");
assert.equal(
  result.base,
  "928ce5750be753d9886bc13ffe125608511c950004550ea55b5514970ea1b080",
);
assert.equal(result.pair, layout.source.districts);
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
      firstIssue: null,
    };
    const tick = game.tick.bind(game),
      warp = game.warp.bind(game);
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
      if (waters.surface(p.x, p.z, 0)) trace.wet++;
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
      if (!trace.firstIssue && (!phys.grounded || gap > 0.05 || delta > 0.25)) {
        trace.firstIssue = {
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
      trace,
      queryWater,
      homes,
      select: (id) => homes.find((a) => a.plot.id === id),
    };
    return {
      water: queryWater(),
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
    const loaded = [];
    page.on("request", (r) => {
      if (r.url().includes("v01b-private"))
        loaded.push(new URL(r.url()).pathname.split("/").pop());
    });
    result.chromium = browser.version();
    const { controls, setup } = await boot(page);
    const { drive, go } = controls;
    result.assets = [...new Set(loaded)].sort();
    assert.equal(result.assets.length, 4);
    result.homes = setup.homes;
    result.stationCount = setup.water.length;
    result.water = h(setup.water);
    assert.equal(
      result.homes.reduce((n, home) => n + home.colliders, 0),
      76,
    );
    for (const home of result.homes) {
      const previous = read("checks/v01b/cleared.json").homes.find(
        (m) => m.id === home.id,
      );
      assert.deepEqual(previous.fit, home.fit);
      if (process.env.V01_CONTROL === "B06") {
        assert.equal(previous.tris, home.tris);
        assert.equal(home.finish, undefined);
      } else {
        assert.equal(previous.tris - home.tris, 16);
        assert(home.finish.envelopeUnchanged && home.finish.sides.length === 4);
      }
      assert(
        home.fit.minEmbed >= 0.02 &&
          home.fit.minFreeboard >= 0.01 &&
          home.fit.frontRise <= 0.32,
      );
    }
    result.negative = await page.evaluate(async () => {
      const { verifyGround, mountRusticLots } =
        await import("/studio/forge/rustic-lots.ts");
      const { trialSettings, exteriorDistricts } =
        await import("/src/cartography/active.ts");
      const base = trialSettings.districts.filter((d) => !d.exterior);
      const out = [];
      async function expect(label, text, fn) {
        try {
          await fn();
        } catch (e) {
          if (!e.message.includes(text)) throw e;
          out.push(label);
          return;
        }
        throw Error("unrejected " + label);
      }
      await expect("wrong base", "B24 trial mismatch", () =>
        verifyGround([], exteriorDistricts),
      );
      const other = structuredClone(exteriorDistricts);
      other[0].ways[0].points[0][1] += 0.001;
      await expect("changed road", "re-screen", () =>
        verifyGround(base, other),
      );
      await expect("duplicate trial", "duplicate rustic mount", () =>
        mountRusticLots(debug.scene, debug.phys, debug.world),
      );
      return out;
    });
    const trace = async () => {
      result.trace = await page.evaluate(() => lots.trace);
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
      const vegetation = await page.evaluate(async (label) => {
        const { inspectMeadow } = await import("/studio/forge/rustic-lots.ts");
        return inspectMeadow(debug.world).find((r) =>
          label.startsWith(r.id + "-"),
        ).tiles;
      }, label);
      const view = eaveAudit
        ? await page.evaluate((label) => {
            const { probe } = lots.homes.find((m) =>
              label.startsWith(m.plot.id + "-"),
            );
            const front = probe.anchors.collision_boxes.filter(
              (b) => b.tag === "wall_front",
            );
            const y = Math.max(...front.map((b) => b.max[1])) - 0.08,
              z = Math.max(...front.map((b) => b.max[2]));
            const x0 = Math.min(...front.map((b) => b.min[0])),
              x1 = Math.max(...front.map((b) => b.max[0]));
            const pt = (x) => probe.toWorld(debug.p.clone().set(x, y, z));
            const plane = (x) => {
              const q = pt(x).project(debug.camera);
              return [
                (1 + q.x) * innerWidth * 0.5,
                (1 - q.y) * innerHeight * 0.5,
              ];
            };
            return {
              camera: debug.camera.position.toArray(),
              player: debug.p.toArray(),
              distance: pt((x0 + x1) / 2).distanceTo(debug.camera.position),
              strip: [plane(x0), plane(x1)],
            };
          }, label)
        : undefined;
      result.shots[label] = { sha256: sha(b), ...stats, vegetation, view };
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
    const lead = process.env.V01_PASSAGE === "1" && process.env.V01_LEAD === "1";
    if(lead) await page.exposeFunction("__passageFrame", async name=>{
      assert.match(name,/^cw-(home|loft)-(in|out)$/);
      const b=await page.screenshot({path:out+"/"+name+".png"});
      return {name,sha256:sha(b)};
    });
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
      if (eaveAudit) {
        const tilt = async (delta) => {
          await page.mouse.move(352, 163);
          await page.mouse.down({ button: "right" });
          await page.mouse.move(352, 163 + delta, { steps: 12 });
          await page.mouse.up({ button: "right" });
        };
        const zoom = async (delta) => {
          await page.mouse.move(352, 163);
          await page.mouse.wheel(0, delta);
          await page.evaluate(
            () =>
              new Promise((resolve) =>
                requestAnimationFrame(() =>
                  requestAnimationFrame(() => resolve()),
                ),
              ),
          );
        };
        // Z-fighting may only occur at some camera distances. Sample both
        // ranges with their actual neighboring 14/28 cm wheel steps; include
        // every frame (not just the one worst-looking frame in the control).
        const sweep = async (label) => {
          for (const [delta, suffix] of [
            [-56, "-m28"],
            [28, "-m14"],
            [28, ""],
            [28, "-p14"],
            [28, "-p28"],
          ]) {
            await zoom(delta);
            await shot(label + suffix);
          }
          await zoom(-56);
        };
        await tilt(-36);
        await zoom(-600);
        await sweep(id + "-facade");
        // Return to the normal pitch for the longer shot. At the low pitch
        // the camera is inside a foreground patch of flowers on the outer road.
        await tilt(36);
        await zoom(960);
        await sweep(id + "-far");
        const near = result.shots[id + "-facade"].view,
          far = result.shots[id + "-far"].view;
        assert(
          far.distance - near.distance > 2.5,
          "insufficient change in physical camera distance",
        );
        await zoom(-360);
      } else await shot(id + "-facade");
      const stopM = await page.evaluate((id) => lots.select(id).stopM, id);
      const pass=async direction=>{
        if(process.env.V01_PASSAGE!=="1")return;
        const rec=await page.evaluate(async ([id,direction])=>
          (await import("/tests/v01b-passage.mjs")).passage(id,direction),[id,direction]);
        result.passage ||= [];
        result.passage.push(rec);
        publish();
        console.log("passage",id,direction,rec.rows.length,rec.maxMoveM,rec.maxBoomChangeM,rec.maxAngleDeg,rec.minDoorGapM,rec.nearHits);
      };
      if (lead) {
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
      if (process.env.V01_CAMERA === "1") {
        const station = await page.evaluate((id) => {
          const { probe } = lots.select(id);
          // Same local ground-floor stops as the pantry trial, without a single furniture proxy.
          const local = id === "cw-home" ? [0,.35,-1.005] : [-.67,.4,-1.185];
          return probe.toWorld(debug.p.clone().set(...local)).toArray();
        }, id);
        await align(station[0],station[2]);
        result.camera ||= [];
        for (let i=0; i<=8;i++) {
          const delta=i*.05;
          await orient(-angle+delta);
          await page.evaluate(()=>window.tick(performance.now()));
          const frame = await page.evaluate(async id=>(await import('/tests/v01b-camera.mjs')).capture(id),id);
          assert(frame.inside && frame.grounded && frame.door===1);
          if(i===0 || i===4) await shot(id+"-yaw"+i);
          result.camera.push({id,delta,...frame});
          console.log('camera',id,delta,frame.visual,frame.contacts,frame.faces);
        }
        publish();
        await orient(-angle);
        await along(-2.12);
      }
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
      if(lead) await pass("leave");
      await along(2.6);
      const left = await check("left");
      assert(!left.inside);
      assert.deepEqual(left.member, []);
      await orient(0);
      await go(...plot.laneXZ, "L0");
      await check("rejoined");
    };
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
    result.growth = await auditGrowth(page);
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
  }
  assert.equal(result.trace.crossings, 2);
  assert.equal(result.cold.length, 2);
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
