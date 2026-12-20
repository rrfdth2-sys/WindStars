import { withBrowser, ready, snap } from "./browser.mjs";
import { pilot } from "./network-controls.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
import { runtimeId } from "../tools/forge-runtime.mjs";
import { example, digest } from "../tools/forge.mjs";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
const read = (f) => JSON.parse(readFileSync(f, "utf8"));
export async function runTrial(
  file = example,
  itinerary = "studio/examples/jade-tour.json",
  out = ".studio-build",
) {
  const { compiler, assertReady, layout } = await loadForge();
  const doc = read(file),
    tour = read(itinerary),
    build = compiler()(doc),
    districts = assertReady(build);
  const d = districts.find((d) => d.id === tour.area);
  assert(
    d &&
      Array.isArray(tour.steps) &&
      tour.steps.length &&
      tour.steps.length <= 200,
    "Provide valid area + 1..200 steps",
  );
  const id = d.id,
    start = tour.start ?? d.start;
  assert(start.length === 4 && start.slice(0, 3).every(Number.isFinite));
  const data = {
    id,
    start,
    districts,
    weather: tour.weather ?? 0,
    hour: tour.hour ?? 10.5,
  };
  const stats = {
    walk: 0,
    lines: [],
    ride: 0,
    recall: 0,
    saves: [],
    shots: [],
    frames: 0,
  };
  const begin = Date.now(),
    engine = runtimeId();
  await withBrowser(
    async (page) => {
      page.setDefaultTimeout(100000);
      page.on("pageerror", (e) => console.error("trial", e.message));
      await page.addInitScript((data) => {
        sessionStorage.setItem(
          "windstars.studio.trial.2",
          JSON.stringify(data),
        );
        localStorage.setItem("windstars.save.2", "guard-original");
      }, data);
      const { state, go, drive, use, shot } = await pilot(page, {
        url: "/?studio=2",
        start: [start[0], start[2]],
        prefix: "studio-",
      });
      await drive(50);
      // Preserve the exact starting sightline; use the renderer and real
      // model matrices rather than a blank screenshot-size heuristic.
      stats.startCamera = await page.evaluate(() => {
        const { camera, p } = debug;
        return {
          xyz: camera.position.toArray(),
          actor: p.toArray(),
          range: camera.position.distanceTo(p),
        };
      });
      const check = async () =>
        page.evaluate(() => {
          const { world, p, phys, game, scene } = debug;
          const save = world.locate(p, 0),
            restored = world.restore(save);
          return {
            region: save.region,
            layer: save.layer,
            position: p.toArray(),
            distance: restored?.distanceTo(p),
            grounded: phys.grounded,
            flight: game.fly,
            collisionCount: phys.world.colliders.len(),
            prompt: world.interact(p)?.prompt,
          };
        });
      const carrier = async (id) =>
        page.evaluate((id) => {
          const { world, p, phys } = debug,
            c = phys.carriers.find((c) => c.line?.id === id);
          if (!c) return null;
          return {
            id,
            on: c.aboard(p),
            moving: c.moving,
            station: c.station,
            destination: c.destination,
            restorable: !!world.restore(world.locate(p, 0)),
          };
        }, id);
      for (const s of tour.steps) {
        if (s.shot)
          assert(/^[a-z0-9-]{1,64}$/.test(s.shot), "unsafe shot path");
        if (s.go) {
          assert(
            Array.isArray(s.go) &&
              s.go
                .slice(0, 2)
                .every((x) => Number.isFinite(x) && Math.abs(x) <= 240),
          );
          await go(...s.go);
          stats.walk++;
        }
        if (s.use) {
          const c = await check();
          assert(c.prompt?.includes(s.use), JSON.stringify(c));
          await use(110);
        }
        if (s.ride || s.recall) {
          const line = s.ride ?? s.recall,
            before = await carrier(line);
          assert(
            before && !before.moving && before.on === !!s.ride,
            JSON.stringify(before),
          );
          await use(7);
          await drive(70);
          const mid = await carrier(line);
          assert(
            mid.moving && mid.on === !!s.ride && mid.restorable,
            JSON.stringify(mid),
          );
          if (s.shot) await shot(s.shot);
          const frames = await page.evaluate(
            ({ line, rider }) => {
              const c = debug.phys.carriers.find((c) => c.line?.id === line);
              let n = 0;
              while (c.moving && n++ < 5000) {
                pilot.drive(1);
                if (c.aboard(debug.p) !== rider)
                  throw Error("lost rider or swept pier: " + line);
              }
              return n;
            },
            { line, rider: !!s.ride },
          );
          const after = await carrier(line);
          assert(
            after.station === s.to && !after.moving && after.on === !!s.ride,
            JSON.stringify(after),
          );
          stats.lines.push({
            id: line,
            passenger: !!s.ride,
            from: before.station,
            to: after.station,
            midSave: mid.restorable,
          });
          if (s.ride) stats.ride++;
          else stats.recall++;
          console.log(
            "PASS",
            s.ride ? "ride" : "recall",
            line,
            "station",
            after.station,
            "remaining physical steps",
            frames,
            "safe berth",
            mid.restorable,
          );
        } else if (s.shot) await shot(s.shot);
        if (s.shot && !process.env.FAST) stats.shots.push(s.shot);
        if (s.checkpoint) {
          const c = await check();
          assert(
            !c.flight && c.grounded && c.distance < 0.2,
            JSON.stringify(c),
          );
          console.log(
            "PASS restore",
            s.checkpoint,
            c.region,
            c.distance.toFixed(4),
            "m",
          );
          stats.saves.push({ tag: s.checkpoint, ...c });
        }
      }
      const final = await state();
      stats.frames = final.frames;
      const verification = await page.evaluate(
        ({ d, expected }) => {
          const { phys, world, ground, scene, p } = debug;
          const zone = world.locate(p, 0).region;
          const visibleLamps = [],
            markIds = world.markers.map((m) => m.id),
            instances = new Set();
          scene.traverse((o) => {
            if (o.isPointLight) visibleLamps.push(o.intensity);
            if (o.isInstancedMesh && o.name.startsWith("cc0/"))
              instances.add(o.name.split("/")[1]);
          });
          const misses = d.features
            .filter((f) => f.kind === "model" && !instances.has(f.model))
            .map((f) => f.id);
          const marks = d.features
            .filter(
              (f) =>
                f.kind === "mark" &&
                !markIds.includes("windstars.base.network." + f.id),
            )
            .map((f) => f.id);
          const lines = d.features
            .filter(
              (f) =>
                ["lift", "boat", "cable"].includes(f.kind) &&
                !phys.carriers.find((c) => c.line?.id === f.id),
            )
            .map((f) => f.id);
          return { misses, marks, lines, zone, lights: visibleLamps.length };
        },
        { d },
      );
      assert.deepEqual(verification.misses, []);
      assert.deepEqual(verification.marks, []);
      assert.deepEqual(verification.lines, []);
      stats.registry = verification;
      console.log(
        "PASS registered models, markers & carriers",
        JSON.stringify(verification),
      );
      console.log("FINISH", JSON.stringify(final));
      assert(stats.walk > 0, "test must contain walking");
      const probes = await page.evaluate(
        async ({ district, legacy }) => {
          const { phys, world, p, ground } = debug;
          const [x0, z0, x1, z1] = district.field.bounds;
          const { height } = await import("/src/land.ts"),
            { cleared } = await import("/src/cartography/active.ts");
          const { mouth } = await import("/src/world/strata.ts");
          const [lo, hi] = [0.008, 0.055],
            totals = {
              samples: 0,
              aligned: 0,
              obstructed: [],
              mismatched: [],
              untested: 0,
              maxError: 0,
              legacy: null,
            };
          const step = Math.max(2, Math.ceil(Math.max(x1 - x0, z1 - z0) / 10));
          for (let x = x0 + 2; x < x1 - 1; x += step)
            for (let z = z0 + 2; z < z1 - 1; z += step) {
              const idx = (z - z0) * (x1 - x0 + 1) + (x - x0),
                y = district.field.heights[idx];
              if (
                y === null ||
                cleared(x, z) ||
                mouth(x, z) ||
                Math.abs(height(x, z) - y) > lo
              ) {
                totals.untested++;
                continue;
              }
              phys.stream(p.clone().set(x, y, z));
              const top = phys.surface(x, y, z);
              if (Math.abs(top - y) > hi)
                totals.obstructed.push({ x, z, target: y, hit: top });
              // Query the *terrain* collider only; an overhanging rock, the
              // cabin or a tree is a valid first hit but not the heightfield.
              const collider = phys.chunks.get(
                Math.floor(x / 32) + "," + Math.floor(z / 32),
              )[0];
              const toi = collider.castRay(
                {
                  origin: p.clone().set(x, y + 1, z),
                  dir: p.clone().set(0, -1, 0),
                },
                2,
                true,
              );
              const h = y + 1 - toi,
                err = Math.abs(h - y);
              totals.samples++;
              if (err > hi) totals.mismatched.push({ x, z, target: y, hit: h });
              else {
                totals.aligned++;
                totals.maxError = Math.max(totals.maxError, err);
              }
            }
          if (legacy) {
            const o = world.origins.get(legacy.id),
              at = legacy.at;
            if (!o) throw Error("legacy site not found");
            const saved = {
              region: legacy.id,
              layer: legacy.layer,
              xyz: at.map((v, i) => v - o.toArray()[i]),
              yaw: 0,
            };
            const result = world.restore(saved);
            totals.legacy = result
              ? {
                  old: legacy.id,
                  next: world.identify(result),
                  at: result.toArray(),
                }
              : null;
          }
          phys.stream(p);
          return totals;
        },
        { district: d, legacy: tour.legacy },
      );
      stats.terrain = probes;
      console.log("PROBE", JSON.stringify(probes));
      if (tour.legacy) assert(probes.legacy, "old save projection failed");
      if (probes.samples > 0)
        assert(
          probes.aligned === probes.samples,
          "excessive terrain mismatch; inspect probe results",
        );
      const before = await page.evaluate(() => {
        debug.save();
        return [
          debug.p.toArray(),
          localStorage.getItem("windstars.save.2"),
          !!sessionStorage.getItem("windstars.save.2"),
        ];
      });
      assert.equal(before[1], "guard-original");
      assert(before[2]);
      await page.reload();
      await ready(page);
      const diff = await page.evaluate((v) => {
        for (let i = 0; i < 55; i++) debug.simulate(1 / 60);
        return Math.hypot(...debug.p.toArray().map((u, i) => u - v[i]));
      }, before[0]);
      stats.reload = diff;
      assert(diff < 0.36, "session reload error " + diff);
      console.log(
        "PASS isolated tab reload",
        diff.toFixed(4),
        "m; guarded original untouched",
      );
    },
    {
      viewport: process.env.FAST
        ? { width: 730, height: 410 }
        : { width: 1366, height: 768 },
      isMobile: false,
      hasTouch: false,
    },
  );
  assert.equal(runtimeId(), engine, "Engine changed during playtest");
  const receipt = {
    engine,
    kind: "windstars.studio.trial.2",
    area: id,
    base: digest(layout),
    project: digest(doc),
    districts: digest(districts),
    itinerary: digest(tour),
    stats,
    ms: Date.now() - begin,
    ranAt: new Date().toISOString(),
    runtime: "Chromium / WebGL / Rapier",
  };
  mkdirSync(out, { recursive: true });
  writeFileSync(
    join(out, "trial-" + id + ".json"),
    JSON.stringify(receipt, null, 2) + "\n",
  );
  writeFileSync(
    join(out, "tour-" + id + ".json"),
    JSON.stringify(tour, null, 2) + "\n",
  );
  console.log(
    "PASS",
    id,
    "frames",
    stats.frames,
    "wall ms",
    receipt.ms,
    "sha256",
    receipt.districts,
  );
  return receipt;
}
if (import.meta.main) await runTrial(...process.argv.slice(2));
