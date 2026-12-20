import { withBrowser } from "./browser.mjs";
import { pilot } from "./network-controls.mjs";
import { wetAtlas } from "./v01-f-wet-atlas.mjs";
import { trailPixels } from "./v01-f-trails.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
import fs from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
const read = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const digest = (o) =>
  createHash("sha256").update(JSON.stringify(o)).digest("hex");
const base = read(
  process.env.V01_B24 || ".studio-build/production-probe/districts.json",
);
assert.equal(
  digest(base),
  "928ce5750be753d9886bc13ffe125608511c950004550ea55b5514970ea1b080",
);
const { previewExterior } = await loadForge("/studio/forge/exterior-layout.ts");
const { height } = await loadForge("/src/land.ts");
const plan = read("studio/examples/creekwind-layout.json");
if (process.env.V01_DRAPE_HOLD === "1") delete plan.surface;
const { district } = previewExterior(
  read(process.env.V01_RECIPE || "studio/examples/creekwind-boundary.json"),
  plan,
);
const wet = !!district.exterior?.tributary;
const control = read(
  "checks/v01-f/e/legacy-" +
    (plan.surface ? "earth-walk" : "drape-hold") +
    ".json",
);
const dry = structuredClone(district);
delete dry.exterior.tributary;
assert.equal(digest(dry), control.district);
const start =
  process.env.V01_START === "district"
    ? district.start
    : [240, height(240, 132), 132, "L0"];
const cfg = {
  id: "windstars-underground-review",
  districts: [...base, district],
  start,
  weather: 0,
  hour: 10.5,
};
const out =
  process.env.V01_OUTPUT ||
  ".studio-build/v01-e" +
    (!plan.surface ? "-drape" : start[0] !== 240 ? "-start" : "");
fs.mkdirSync(out, { recursive: true });
const result = {
  source:
    "F: A R4 + C S4 (optional) + D maps + E earth, studio=2 / real pilot keyboard + Adventure 60Hz simulation and Rapier; not display FPS",
  status: "HOLD",
  b24: digest(base),
  district: digest(district),
  districts: digest([district]),
  matchedDryReference: control.district,
  surface: plan.surface || "legacy-drape",
  s4: wet ? "registered tributary" : "off",
  start,
  android: "NOT RUN",
  dynamicWater: "NOT RUN",
  bridge: "NOT RUN",
  buildings: "NOT RUN",
  coldReload: "NOT RUN",
  legs: [],
};
function save() {
  fs.writeFileSync(out + "/walk.json", JSON.stringify(result, null, 2) + "\n");
}
save();
try {
  await withBrowser(async (page) => {
    page.setDefaultTimeout(180000);
    await page.addInitScript((cfg) => {
      sessionStorage.setItem("windstars.studio.trial.2", JSON.stringify(cfg));
      localStorage.setItem("windstars.save.2", "b24-guard");
    }, cfg);
    const { drive, go, shot, state } = await pilot(page, {
      url: "/?studio=2",
      start: [start[0], start[2]],
      prefix: "v01-e-",
    });
    await drive(35);
    result.scene = await page.evaluate(async () => {
      const { p, phys, game, world, scene, waters } = debug;
      const active = await import("/src/cartography/active.ts");
      const { onSpan } = await import("/src/cartography/paths.ts");
      const district = active.districts.find((d) => d.id === "creekwind");
      const { height } = await import("/src/land.ts");
      const { paints, indexOf } = await import("/src/cartography/region.ts");
      const { LEGACY_EDGE } = await import("/src/cartography/exterior.ts");
      let stamps = 0,
        paintCount = 0,
        stationGap = 0;
      const terrainY = new Map();
      const stream = district.exterior.tributary;
      const registration = stream
        ? stream.points.map(([x, y, z]) => {
            const h = waters.surface(x, z, 0);
            if (!h || Math.abs(h.surfaceY - y) > 0.001 || h.depth <= 0)
              throw Error("lost S4 station");
            return h.body.id;
          })
        : [];
      const earth = district.ways.every((w) => w.surface === "earth-v1");
      if (earth) {
        const { bounds, tints } = district.field;
        const covered = new Set();
        scene.traverse((o) => {
          if (!o.isMesh || o.material?.name !== "valley-floor") return;
          const g = o.geometry.attributes;
          for (let i = 0; i < g.position.count; i++) {
            const x = g.position.getX(i),
              z = g.position.getZ(i),
              y = g.position.getY(i);
            if (
              x < bounds[0] ||
              x > bounds[2] ||
              z < bounds[1] ||
              z > bounds[3]
            )
              continue;
            terrainY.set(x + "," + z, y);
            const j = indexOf(bounds, x, z);
            if (tints[j] !== paints.earth) continue;
            if (
              !(
                g.color.getX(i) > g.color.getY(i) &&
                g.color.getY(i) > g.color.getZ(i)
              ) ||
              Math.abs(y - height(x, z)) > 0.00001 ||
              active.pigment(x, z) !== paints.earth
            )
              throw Error("terrain paint mismatch " + [x, z, y]);
            covered.add(j);
          }
        });
        stamps = Object.values(tints).filter((t) => t === paints.earth).length;
        paintCount = covered.size;
        if (!stamps || paintCount !== stamps)
          throw Error("missing terrain vertices " + [paintCount, stamps]);
      }
      // Read the full-detail render triangles. The geometry positions for old
      // LOD pairs already include their tile offset, cancelled by their parents.
      function drawnY(x, z) {
        const i = Math.floor(x),
          k = Math.floor(z),
          u = x - i,
          v = z - k;
        const h = (a, b) => terrainY.get(i + a + "," + (k + b));
        const y =
          u + v <= 1
            ? h(0, 0) * (1 - u - v) + h(1, 0) * u + h(0, 1) * v
            : h(1, 1) * (u + v - 1) + h(1, 0) * (1 - v) + h(0, 1) * (1 - u);
        if (!Number.isFinite(y))
          throw Error("missing drawn terrain at " + [x, z]);
        return y;
      }
      // Static batches erase object names: compare actual rendered triangles and
      // Rapier vertices with the surveyed strip, not the pre-batch names.
      const { ribbon } = await import("/src/cartography/roads.ts");
      const key = (v, i) => v[i] + "," + v[i + 1] + "," + v[i + 2];
      const batches = new Set(),
        instances = new Set(),
        colliders = [];
      for (const o of scene.children) {
        if (o.isInstancedMesh && o.name.startsWith("cc0/")) {
          const name = o.name.split("/")[1];
          const mat = o.instanceMatrix.array;
          for (let i = 0; i < o.count; i++)
            instances.add(name + "@" + key(mat, 16 * i + 12));
        }
        if (
          earth ||
          !o.isMesh ||
          o.isInstancedMesh ||
          o.geometry.index ||
          !o.material?.vertexColors
        )
          continue;
        const p = o.geometry.attributes.position?.array;
        if (p)
          for (let i = 0; i < p.length; i += 9)
            if (p[i] > 248)
              batches.add(
                key(p, i) + ";" + key(p, i + 3) + ";" + key(p, i + 6),
              );
      }
      phys.world.colliders.forEach((c) => {
        if (c.shapeType() === 6 && c.translation().x === 0)
          colliders.push({ vertices: c.vertices(), indices: c.indices() });
      });
      const paths = district.ways.map((w) => {
        const { geometry: g, indices, positions } = ribbon(w);
        g.dispose();
        const v = new Float32Array(positions);
        let ok = 0;
        for (let j = 0; j < indices.length; j += 3) {
          const triangle = indices
            .slice(j, j + 3)
            .map((i) => key(v, 3 * i))
            .join(";");
          if (batches.has(triangle)) ok++;
        }
        const hit = colliders.some(
          (c) =>
            c.vertices.length === v.length &&
            c.indices?.length === indices.length &&
            v.every((n, i) => n === c.vertices[i]) &&
            indices.every((n, i) => n === c.indices[i]),
        );
        if (earth) {
          if (hit) throw Error("duplicate strip " + w.id);
          for (const [x, y, z] of w.points) {
            const gap = Math.abs(y - drawnY(x, z));
            if (gap > 0.00051 || active.pigment(x, z) !== paints.earth)
              throw Error("centre mismatch " + [w.id, x, y, z, gap]);
            stationGap = Math.max(stationGap, gap);
          }
          return {
            id: w.id,
            stations: w.points.length,
            render: "terrain",
            duplicateRapier: hit,
          };
        }
        if (ok !== indices.length / 3 || !hit)
          throw Error(
            "mesh/Rapier mismatch " + [w.id, ok, indices.length / 3, hit],
          );
        return { id: w.id, triangles: ok, rapier: hit };
      });
      const unmatched = district.features.filter(
        (f) =>
          f.kind === "model" &&
          !instances.has(
            f.model + "@" + key(f.points[0].slice(0, 3).map(Math.fround), 0),
          ),
      );
      if (unmatched.length)
        throw Error(
          "missing plant transforms: " + unmatched.map((f) => f.id).join(),
        );
      const dryPlantCount = district.features.filter(
        (f) =>
          f.kind === "model" &&
          !waters.surface(f.points[0][0], f.points[0][2], 0),
      ).length;
      if (dryPlantCount !== district.features.length)
        throw Error("plant under water");
      const trace = (window.eTrace = {
        steps: 0,
        crossings: 0,
        forbidden: 0,
        flight: 0,
        climb: 0,
        air: 0,
        aboveWater: 0,
        swim: 0,
        warp: 0,
        maxStep: 0,
        maxSurfaceError: 0,
        maxChunks: 0,
        firstProblem: null,
        maxRenderRapier: 0,
        readbacks: 0,
      });
      let lane;
      window.eSelect = (id) => {
        lane = district.ways.find((w) => w.id === id);
      };
      const oldWarp = game.warp.bind(game);
      game.warp = (...args) => {
        trace.warp++;
        return oldWarp(...args);
      };
      const oldTick = game.tick.bind(game);
      game.tick = (...args) => {
        const last = p.clone();
        oldTick(...args);
        trace.steps++;
        if (p.x > LEGACY_EDGE !== last.x > LEGACY_EDGE) trace.crossings++;
        if (!active.withinWorld(p.x, p.z)) trace.forbidden++;
        if (game.climb) trace.climb++;
        if (game.fly) trace.flight++;
        if (game.swim) trace.swim++;
        if (waters.surface(p.x, p.z, 0)) trace.aboveWater++;
        if (!phys.grounded) trace.air++;
        const step = last.distanceTo(p);
        const ground = phys.surface(p.x, p.y, p.z),
          floor = Math.abs(ground - p.y);
        if (
          !trace.firstProblem &&
          (step > 0.25 || floor > 0.05 || !phys.grounded)
        )
          trace.firstProblem = {
            i: trace.steps,
            p: p.toArray(),
            step,
            floor,
            ground: phys.grounded,
          };
        trace.maxStep = Math.max(trace.maxStep, step);
        trace.maxSurfaceError = Math.max(trace.maxSurfaceError, floor);
        trace.maxChunks = Math.max(trace.maxChunks, phys.chunks.size);
        if (lane) {
          if (earth) {
            const e = Math.abs(drawnY(p.x, p.z) - ground);
            trace.maxRenderRapier = Math.max(trace.maxRenderRapier, e);
            trace.readbacks++;
          }
          let nearest = Infinity;
          for (let i = 1; i < lane.points.length; i++)
            nearest = Math.min(
              nearest,
              onSpan(p.x, p.z, lane.points[i - 1], lane.points[i]).d,
            );
          trace.lateral = Math.max(trace.lateral || 0, nearest);
          if (nearest > lane.width / 2) trace.offWay = (trace.offWay || 0) + 1;
        }
      };
      return {
        districts: active.districts.map((d) => d.id),
        ways: paths,
        dryPlantCount,
        registration,
        stamps,
        paintCount,
        stationGap,
        features: district.features.length,
        colliders: phys.world.colliders.len(),
      };
    });
    if (wet)
      assert.deepEqual(
        result.scene.registration,
        district.exterior.tributary.points.map((_, i, a) =>
          i === a.length - 1
            ? district.exterior.tributary.flowTo
            : district.exterior.tributary.id,
        ),
      );
    const visit = async (tag) => {
      const row = await page.evaluate((tag) => {
        const { world, p, phys, game, renderer } = debug;
        const loc = world.locate(p, 0),
          restored = world.restore(loc);
        return {
          tag,
          region: loc.region,
          xyz: p.toArray().map((v) => +v.toFixed(4)),
          errorMm: restored
            ? +(restored.distanceTo(p) * 1000).toFixed(3)
            : null,
          ready:
            phys.grounded &&
            !game.air &&
            !game.fly &&
            !game.swim &&
            !game.climb,
          steps: eTrace.steps,
          previousRender: {
            frame: renderer.info.render.frame,
            calls: renderer.info.render.calls,
            triangles: renderer.info.render.triangles,
          },
        };
      }, tag);
      result.legs.push(row);
      result.trace = await page.evaluate(() => eTrace);
      save();
      assert(
        row.ready && row.errorMm !== null && row.errorMm <= 50,
        JSON.stringify(row),
      );
      assert.equal(
        row.xyz[0] > 248,
        row.region === "windstars.base.network.creekwind",
      );
    };
    const walk = async (id, points, tag) => {
      const end = points.at(-1);
      await page.evaluate(
        ({ points, id }) => {
          const { p, game } = debug;
          eSelect(id);
          // Steer the real keyboard along the Forge polyline. No body writes.
          for (const [x, , z] of points.slice(0, -1)) {
            let left = 110;
            while (Math.hypot(x - p.x, z - p.z) > 0.34) {
              if (--left <= 0)
                throw Error(
                  "blocked " + id + ": " + [x, z] + " from " + p.toArray(),
                );
              const dx = x - p.x - game.v.x * 0.05,
                dz = z - p.z - game.v.z * 0.05;
              const keys = [];
              if (Math.abs(dx) > 0.09) keys.push(dx < 0 ? "KeyA" : "KeyD");
              if (Math.abs(dz) > 0.09) keys.push(dz < 0 ? "KeyW" : "KeyS");
              pilot.drive(2, keys);
            }
          }
        },
        { points, id },
      );
      await go(end[0], end[2], "L0");
      await visit(tag);
      await page.evaluate(() => eSelect(""));
    };
    const line = (id) => district.ways.find((w) => w.id === id).points;
    const split = (arr, pt) => {
      const i = arr.findIndex(([x, , z]) => x === pt[0] && z === pt[1]);
      assert(i >= 0);
      return [arr.slice(0, i + 1), arr.slice(i)];
    };
    const main = line("cw-main"),
      ring = line("cw-ring"),
      west = line("cw-west"),
      east = line("cw-east");
    const splitAt = (arr, spur) => split(arr, [spur[0][0], spur[0][2]]);
    const [outer, inner] = splitAt(main, west),
      [first, last] = splitAt(ring, east);
    const reverse = (a) => a.slice().reverse();
    if (start[0] !== 240) {
      await visit("native start");
      await go(246, 132, "L0");
      await go(240, 132, "L0");
    }
    await visit("B24");
    await go(246, 132, "L0");
    await go(main[0][0], main[0][2], "L0");
    await visit("new bank");
    await walk("cw-main", outer, "main fork");
    await walk("cw-west", west, "west lookout");
    await shot("west");
    await walk("cw-west", reverse(west), "back to fork");
    await walk("cw-main", inner, "village entrance");
    await shot("approach");
    // A real stop between the two trails. Test maps *before* continuing the
    // same route, without resetting the camera, body, route or exploration.
    if (wet && plan.surface) {
      const pos = () =>
        page.evaluate(() => ({
          xyz: debug.p.toArray(),
          visits: debug.world.save.visits,
        }));
      const before = await pos();
      await page.tap("#map");
      assert.equal(
        await page.locator("#chartAll").getAttribute("aria-pressed"),
        "true",
      );
      const capture = (name, bytes) => {
        fs.writeFileSync(out + "/" + name + ".png", bytes);
        result.frames ??= {};
        result.frames[name] = createHash("sha256").update(bytes).digest("hex");
      };
      for (const id of ["atlas", "radar"]) {
        const data = await page
          .locator("#" + id)
          .evaluate((c) => c.toDataURL());
        capture(id, Buffer.from(data.split(",")[1], "base64"));
      }
      result.trailPixels = await trailPixels(page, district.ways);
      save();
      assert.equal(result.trailPixels.length, 4);
      assert(
        result.trailPixels.every(
          (row) =>
            row.probes.length === 6 &&
            row.probes.every((q) => q.map && q.radar && q.dry),
        ),
        JSON.stringify(result.trailPixels),
      );
      result.waterMap = await wetAtlas(
        page,
        district.exterior.tributary,
        (bytes) => capture("zoom", bytes),
      );
      save();
      for (const area of [result.waterMap.full, result.waterMap.panned]) {
        for (const key of ["old", "apron", "brook"]) {
          const r = area[key];
          assert(
            r.count > 0 &&
              !r.fieldMiss &&
              !r.chartMiss &&
              r.maxHeadError < 0.001,
            JSON.stringify(area),
          );
        }
        assert(area.radar.count > 0 && !area.radar.chartMiss);
        assert(area.dry.every((s) => s.dry && !s.blue));
        assert(area.pin.pixels > 10 && area.pin.errorPx < 1);
      }
      await page.tap("#close");
      assert.deepEqual(await pos(), before);
    }
    await walk("cw-ring", first, "ring fork");
    await walk("cw-east", east, "dry bank only");
    await shot("bank");
    await walk("cw-east", reverse(east), "rejoin ring");
    await walk("cw-ring", last, "loop closed");
    await walk("cw-main", reverse(main), "return via main");
    await go(246, 132, "L0");
    await go(240, 132, "L0");
    await visit("B24 returned");
    result.end = await state();
    result.guard = await page.evaluate(
      () => localStorage.getItem("windstars.save.2") === "b24-guard",
    );
    const t = result.trace;
    assert(result.guard);
    assert.equal(t.crossings, start[0] === 240 ? 2 : 3);
    if (plan.surface)
      assert(t.readbacks > 0 && t.maxRenderRapier < 0.001, JSON.stringify(t));
    assert.equal(
      t.forbidden +
        t.air +
        t.flight +
        t.swim +
        t.aboveWater +
        t.climb +
        t.warp +
        (t.offWay || 0),
      0,
      JSON.stringify(t),
    );
    assert(
      t.maxStep < 0.25 && t.maxChunks <= 9 && t.maxSurfaceError <= 0.05,
      JSON.stringify(t),
    );
  });
  result.status = "PASS";
} catch (e) {
  result.failure = e.message;
  throw e;
} finally {
  save();
  console.log(result.status, result.trace, result.scene);
}
