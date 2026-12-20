// F03: opt-in DEV bridge in a genuine B24 + R4 valley studio trial.
// The only direct placement is a separate, disclosed swim fixture after
// the *entire* uninterrupted road/bridge test. No camera or body writes.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import { withBrowser } from "./browser.mjs";
import { pilot } from "./network-controls.mjs";
import {
  cfg,
  out,
  base,
  d,
  sha,
  way,
  start,
  read,
  save,
} from "./v01-f-bridge.mjs";
const geometry = read(out + "/geometry.json");
assert.equal(geometry.districts, sha([d]));
const result = {
  status: "HOLD",
  method:
    "DEV studio trial, 844x390 touch, keyboard drive / Adventure 60Hz / Rapier, separate swim fixture",
  b24: sha(base),
  districts: sha([d]),
  start,
  steps: [],
  captures: {},
  android: "NOT RUN",
  W11: "NOT RUN",
  release: "HOLD",
};
const checkpoint = () => save("run", result);
checkpoint();
try {
  await withBrowser(async (page, context, __, browser) => {
    page.setDefaultTimeout(180000);
    result.browser = browser.version();
    await page.addInitScript((cfg) => {
      sessionStorage.setItem("windstars.studio.trial.2", JSON.stringify(cfg));
      localStorage.setItem("windstars.save.2", "b24-guard");
    }, cfg);
    const { drive, go, state } = await pilot(page, {
      url: "/?studio=2",
      start: [start[0], start[2]],
    });
    await drive(35);
    const shot = async (name, map = false) => {
      if (!map) await page.evaluate(() => tick(performance.now()));
      const b = await page.screenshot({ timeout: 120000 });
      fs.writeFileSync(out + "/" + name + ".png", b);
      result.captures[name] = {
        sha256: createHash("sha256").update(b).digest("hex"),
        ...(await page.evaluate(() => ({
          xyz: debug.p.toArray(),
          frame: debug.renderer.info.render.frame,
          calls: debug.renderer.info.render.calls,
          triangles: debug.renderer.info.render.triangles,
        }))),
      };
    };
    result.scene = await page.evaluate(async (id) => {
      const { districts } = await import("/src/cartography/active.ts");
      const { spanAxes, bankTimber } =
        await import("/src/cartography/bank-span.ts");
      const { height } = await import("/src/land.ts");
      const { game, p, waters, phys, scene } = debug;
      const w = districts.flatMap((d) => d.ways).find((w) => w.id === id);
      const { xy, ix, iz, project, y, length, ends } = spanAxes(w),
        mesh = scene.getObjectByName("network/way/" + id);
      if (
        !mesh?.visible ||
        mesh.parent !== scene ||
        !mesh.matrixWorld.equals(mesh.matrixWorld.clone().identity())
      )
        throw Error("no 1:1 world mesh");
      const wood = bankTimber(w, height);
      const vertices = new Float32Array(wood.positions),
        a = mesh.geometry.attributes.position.array;
      if (
        a.length !== wood.indices.length * 3 ||
        !a.every(
          (n, i) =>
            n === vertices[3 * wood.indices[Math.floor(i / 3)] + (i % 3)],
        )
      )
        throw Error("render mismatch");
      const colliders = [];
      phys.world.colliders.forEach((c) => {
        if (c.shapeType() !== 6 || c.translation().x !== 0) return;
        const v = c.vertices(),
          k = c.indices();
        // FIX_INTERNAL_EDGES welds duplicate vertices. Compare every actual
        // indexed triangle corner (same order, same floats) instead of allocation.
        if (
          k.length === wood.indices.length &&
          k.every(
            (n, i) =>
              v[3 * n] === a[3 * i] &&
              v[3 * n + 1] === a[3 * i + 1] &&
              v[3 * n + 2] === a[3 * i + 2],
          )
        )
          colliders.push(c);
      });
      if (colliders.length !== 1)
        throw Error(
          "expected exactly one matching Rapier mesh, got " + colliders.length,
        );
      const [span] = colliders;
      const peaks = {
        triangles: wood.indices.length / 3,
        renderFloats: a.length,
        sourceXYZ: vertices.length / 3,
        rapierXYZ: span.vertices().length / 3,
        sameIndexedColliders: colliders.length,
        terrain: 0,
        minEmbed: Infinity,
        minDryFoot: Infinity,
        wetFoot: 0,
        pierSamples: 0,
        deckSamples: 0,
        maxDeck: 0,
        voids: 0,
        overCreek: 0,
        wetUnder: 0,
        minUnderside: Infinity,
        upHits: 0,
      };
      const ground = (x, z) => {
        const c = phys.chunks.get(
          Math.floor(x / 32) + "," + Math.floor(z / 32),
        )?.[0];
        if (!c) throw Error("no local terrain");
        const d = c.castRay(
          { origin: { x, y: 24, z }, dir: { x: 0, y: -1, z: 0 } },
          20,
          false,
        );
        if (!(d >= 0)) throw Error("no terrain hit at " + [x, z]);
        return 24 - d;
      };
      for (const f of wood.pierBases) {
        for (let i = -6; i <= 6; i++)
          for (let j = -6; j <= 6; j++) {
            const [x, z] = xy(f.s + (i * f.ds) / 6, f.u + (j * f.du) / 6),
              h = ground(x, z);
            peaks.minEmbed = Math.min(peaks.minEmbed, h - f.bottom);
            if (f.role === "foot")
              peaks.minDryFoot = Math.min(peaks.minDryFoot, f.top - h);
            peaks.terrain = Math.max(peaks.terrain, Math.abs(h - height(x, z)));
            if (waters.surface(x, z, 0)) ++peaks.wetFoot;
            ++peaks.pierSamples;
          }
      }
      const up = p.clone().set(0, 1, 0);
      for (let i = 1; i < 254; i++) {
        const s = (i * length) / 254;
        for (const u of [-0.62, -0.4, 0, 0.4, 0.62]) {
          const [x, z] = xy(s, u),
            h = y(s),
            deck = phys.surface(x, h, z),
            terrain = ground(x, z);
          const e = Math.abs(deck - Math.max(h, terrain));
          peaks.maxDeck = Math.max(peaks.maxDeck, e);
          if (e > 0.05) peaks.voids++;
          ++peaks.deckSamples;
          if (waters.surface(x, z, 0)) ++peaks.overCreek;
        }
        // Across the wetted channel, rays from actual water to bottom of deck,
        // ties or stringers. Any immersed masonry or full-width slab is a failure.
        for (const u of [-1.17, -0.95, -0.6, 0, 0.6, 0.95, 1.17]) {
          const [x, z] = xy(s, u),
            col = waters.surface(x, z, 0);
          if (!col) continue;
          if (col.body.id !== "creekwind-brook") throw Error("wrong S4 owner");
          const d = phys.ray(p.clone().set(x, col.surfaceY, z), up, 8);
          if (d < 8) ++peaks.upHits;
          peaks.minUnderside = Math.min(peaks.minUnderside, d);
          ++peaks.wetUnder;
        }
      }
      const init = () => ({
        ticks: 0,
        climb: 0,
        flight: 0,
        air: 0,
        swim: 0,
        aboveWater: 0,
        moves: 0,
        warps: 0,
        maxStep: 0,
        maxFloor: 0,
        contacts: 0,
        railFrames: 0,
        swimSteps: 0,
        waterMissing: 0,
        firstProblem: null,
      });
      const b = (window.fSpan = {
        xy,
        ix,
        iz,
        project,
        y,
        length,
        ends,
        stage: "land",
        count: init(),
        init,
      });
      const wrap = (owner, name, fn) => {
        const orig = owner[name].bind(owner);
        owner[name] = (...args) => fn(orig, args);
      };
      wrap(phys, "move", (f, args) => {
        b.count.moves++;
        return f(...args);
      });
      wrap(game, "warp", (f, args) => {
        b.count.warps++;
        return f(...args);
      });
      wrap(game.traversal, "step", (f, args) => {
        if (args[3] === "swim") b.count.swimSteps++;
        return f(...args);
      });
      wrap(game, "tick", (f, args) => {
        const before = p.clone(),
          value = f(...args),
          tr = b.count,
          k = phys.controller;
        tr.ticks++;
        if (game.climb) tr.climb++;
        if (game.fly) tr.flight++;
        if (!phys.grounded) tr.air++;
        if (game.swim) tr.swim++;
        if (waters.surface(p.x, p.z, 0)) tr.aboveWater++;
        if (
          b.stage === "water" &&
          waters.sample(p, game.time)?.body?.id !== "creekwind-brook"
        )
          tr.waterMissing++;
        const delta = before.distanceTo(p);
        const floor =
          b.stage === "land" ? Math.abs(phys.surface(p.x, p.y, p.z) - p.y) : 0;
        if (
          !tr.firstProblem &&
          (delta > 0.25 ||
            floor > 0.05 ||
            game.climb ||
            game.fly ||
            (b.stage === "land" && (!phys.grounded || game.swim)))
        )
          tr.firstProblem = {
            tick: tr.ticks,
            xyz: p.toArray(),
            delta,
            floor,
            grounded: phys.grounded,
          };
        tr.maxStep = Math.max(delta, tr.maxStep);
        tr.maxFloor = Math.max(floor, tr.maxFloor);
        let lateral = false,
          touch = false;
        for (let i = 0; i < k.numComputedCollisions(); i++) {
          const h = k.computedCollision(i);
          if (h?.collider?.handle === span.handle) {
            touch = true;
            if (Math.abs(h.normal1.y) < 0.4) lateral = true;
          }
        }
        if (touch) tr.contacts++;
        if (lateral) tr.railFrames++;
        return value;
      });
      return peaks;
    }, way.id);
    console.log(result.scene);
    checkpoint();

    const here = await state();
    await page.tap("#map");
    await shot("atlas", true);
    result.map = await page.evaluate(() => {
      const { p, waters } = debug,
        b = fSpan;
      const get = (id) => {
        const c = document.getElementById(id),
          data = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
        return (u, v) => {
          const i = 4 * (Math.floor(u) + Math.floor(v) * c.width);
          return Array.from(data.slice(i, i + 4));
        };
      };
      const atlas = get("atlas"),
        radar = get("radar"),
        k = 932 / 628;
      const bridge = ([r, g, b, a]) =>
        a === 255 &&
        r >= 154 &&
        r <= 204 &&
        g <= 132 &&
        g >= 83 &&
        b < 107 &&
        r - g > 50;
      const water = ([r, g, b, a]) =>
        a === 255 && b - r > 52 && g - r > 48 && b >= 190 && g >= 151;
      return [
        [9, 0],
        [11, 0],
        [13, 0],
        [15, 0],
        [17, 0],
        [13.5, -4],
        [13.5, 4],
        [13.5, -5],
        [13.5, 5],
      ].map(([s, u]) => {
        const [x, z] = b.xy(s, u),
          a = atlas(510 + (x - 66) * k, 510 + z * k),
          r = radar(140 + (x - p.x) * 1.75, 140 + (z - p.z) * 1.75);
        const check = u === 0 ? bridge : water;
        return {
          s,
          u,
          wet: !!waters.surface(x, z, 0),
          a,
          r,
          pass: check(a) && check(r),
        };
      });
    });
    console.log(JSON.stringify(result.map.filter((o) => !o.pass)));
    await page.tap("#close");
    assert.deepEqual(await state(), here);
    checkpoint();
    await go(342, 85, "L0");
    await go(344, 85, "L0");
    await shot("landing");
    for (const [offset, press] of [
      [0, 0],
      [-0.4, 0],
      [0.4, 0],
      [-0.62, 0],
      [0.62, 0],
      [0.4, 1],
      [-0.4, -1],
    ])
      for (const dir of [1, -1]) {
        const leg = await page.evaluate(
          ({ dir, offset, press }) => {
            const { p, game } = debug,
              b = fSpan,
              { xy, ix, iz, length, project } = b;
            const point = () => project(p.x, p.z);
            const stage = dir === 1 ? -1.55 : length + 1.55;
            pilot.go(...xy(stage, offset));
            const [startS] = point(),
              begin = { ...b.count },
              xyz = p.toArray();
            let maxU = 0,
              maxError = 0,
              frames = 0;
            while (frames < 900) {
              const [s, u] = point();
              if (dir > 0 ? s > length + 1.25 : s < -1.25) break;
              const demand = press && s > 7 && s < 16 ? press * 1.35 : offset;
              const pred = u + (-iz * game.v.x + ix * game.v.z) * 0.045;
              const keys = [dir === 1 ? "KeyW" : "KeyS"];
              if ((demand - pred) * dir > 0)
                keys.push(dir === 1 ? "KeyD" : "KeyA");
              pilot.drive(1, keys);
              if (s >= 0 && s <= length) {
                maxU = Math.max(maxU, Math.abs(u));
                maxError = Math.max(maxError, Math.abs(u - offset));
              }
              frames++;
            }
            pilot.drive(20);
            const [endS] = point();
            const stats = {};
            for (const k of [
              "moves",
              "swim",
              "air",
              "climb",
              "flight",
              "contacts",
              "railFrames",
              "aboveWater",
            ])
              stats[k] = b.count[k] - begin[k];
            return {
              dir,
              offset,
              press,
              startS,
              endS,
              xyz,
              end: p.toArray(),
              complete: dir === 1 ? endS > length + 1.2 : endS < -1.2,
              maxU,
              maxError,
              frames,
              ...stats,
            };
          },
          { dir, offset, press },
        );
        result.steps.push(leg);
        result.land = await page.evaluate(() => fSpan.count);
        console.log([
          offset,
          press,
          dir,
          leg.complete,
          leg.frames,
          leg.air,
          leg.railFrames,
          leg.maxU,
          leg.maxError,
        ]);
        checkpoint();
        if (!leg.complete) throw Error("bridge stopped early");
      }
    await go(344, 85, "L0");
    // A second walk to a real deck stop. Save through the host and restore
    // in a new tab. This save is synthetic and is never persisted to B24.
    const center = await page.evaluate(() => fSpan.xy(13.53, 0));
    await go(...center, "L0");
    await shot("deck");
    const raw = await page.evaluate(() => {
      debug.save();
      return sessionStorage.getItem("windstars.save.2");
    });
    const data = JSON.parse(raw);
    assert.equal(data.position.region, "windstars.base.network.creekwind");
    const [sX, sY, sZ] = data.position.xyz;
    assert.ok(Math.hypot(sX - center[0], sZ - center[1]) < 0.56);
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
        { cfg, raw },
      );
      const reload = await pilot(cold, { url: "/?studio=2", start: [sX, sZ] });
      await reload.drive(30);
      result.cold = await cold.evaluate((expected) => {
        const { world, p, phys, waters, game, book } = debug,
          actual = world.locate(p, 0);
        return {
          region: actual.region,
          layer: actual.layer,
          grounded: phys.grounded,
          swim: game.swim,
          overWater: waters.surface(p.x, p.z, 0)?.body.id,
          distance: Math.hypot(
            ...actual.xyz.map((n, i) => n - expected.position.xyz[i]),
          ),
          progressEqual: [
            "unlocked",
            "stars",
            "quests",
            "visits",
            "items",
          ].every(
            (k) => JSON.stringify(expected[k]) === JSON.stringify(book.data[k]),
          ),
        };
      }, data);
      checkpoint();
    } finally {
      await cold.close();
    }
    await go(344, 85, "L0");

    await go(342, 85, "L0");
    await go(339, 84, "L0");
    result.land = await page.evaluate(() => fSpan.count);
    console.log("land", result.land);
    checkpoint();
    // Separate water fixture, launched only after walking back to the old trail.
    result.waterFixture = await page.evaluate(() => {
      const { game, waters } = debug,
        b = fSpan;
      const [x, z] = b.xy(13.53, 5.2),
        h = waters.surface(x, z, 0).surfaceY - 1.15;
      game.warp(x, h, z, 0);
      b.stage = "water";
      b.count = b.init();
      return [x, h, z];
    });
    await drive(15);
    result.waterStops = [];
    for (const u of [0, -5, 0, 5]) {
      const [x, z] = await page.evaluate((u) => fSpan.xy(13.53, u), u);
      // Counter-steer against current with keyboard alone. Require 20 consecutive
      // ticks inside the same 0.56 m target radius used for dry-land stops.
      const stop = await page.evaluate(
        ({ x, z }) => {
          const { p, game } = debug;
          let settled = 0,
            best = Infinity,
            worst = 0,
            steps = 0;
          while (steps++ < 600 && settled < 20) {
            const dx = x - p.x - game.v.x * 0.045,
              dz = z - p.z - game.v.z * 0.045;
            const keys = [];
            if (Math.abs(dx) > 0.02) keys.push(dx > 0 ? "KeyD" : "KeyA");
            if (Math.abs(dz) > 0.02) keys.push(dz > 0 ? "KeyS" : "KeyW");
            pilot.drive(1, keys);
            const err = Math.hypot(x - p.x, z - p.z);
            best = Math.min(best, err);
            if (err < 0.56) {
              settled++;
              worst = Math.max(worst, err);
            } else {
              settled = 0;
              worst = 0;
            }
          }
          return {
            settled,
            best,
            worst,
            steps,
            xyz: p.toArray(),
            target: [x, z],
            layer: debug.world.layer(p),
          };
        },
        { x, z },
      );
      result.waterStops.push(stop);
      result.water = await page.evaluate(() => fSpan.count);
      checkpoint();
      assert.ok(
        stop.settled === 20 && stop.layer === "L0" && stop.worst < 0.56,
      );
      if (u === -5) await shot("below");
    }
    result.water = await page.evaluate(() => fSpan.count);
    result.saveGuard = await page.evaluate(
      () => localStorage.getItem("windstars.save.2") === "b24-guard",
    );
    console.log("water", result.water);
    checkpoint();
  });
  const q = result.scene,
    l = result.land,
    h = result.water;
  assert(
    q.triangles === geometry.metrics.triangles &&
      q.deckSamples === 1265 &&
      !q.voids &&
      q.maxDeck <= 0.05 &&
      q.overCreek > 300,
  );
  assert(
    q.pierSamples === 1014 &&
      q.minEmbed >= 0.12 &&
      q.minDryFoot >= 0.02 &&
      !q.wetFoot,
  );
  assert(q.minUnderside > 0.65 && q.wetUnder > 500 && q.upHits === q.wetUnder);
  assert.equal(result.steps.length, 14);
  for (const s of result.steps)
    assert(
      s.complete &&
        s.aboveWater > 50 &&
        s.contacts > 100 &&
        (s.press ? s.railFrames >= 12 && s.maxU <= 0.8 : s.maxError < 0.18),
    );
  assert(
    l.ticks === l.moves &&
      !l.air &&
      !l.warps &&
      !l.flight &&
      !l.swim &&
      !l.climb &&
      l.maxStep < 0.25 &&
      l.maxFloor <= 0.05 &&
      !l.firstProblem,
  );
  assert(
    result.map.length === 9 &&
      result.map.every((v) => v.pass && (v.u === 0 || v.wet)),
  );
  assert(
    h.ticks === h.moves &&
      h.ticks === h.swim &&
      h.ticks === h.swimSteps &&
      !h.warps &&
      !h.waterMissing &&
      !h.flight &&
      !h.climb &&
      h.maxStep < 0.25 &&
      h.railFrames === 0,
  );
  const c = result.cold;
  assert.ok(
    c.grounded &&
      !c.swim &&
      c.distance < 0.05 &&
      c.overWater === "creekwind-brook" &&
      c.progressEqual &&
      c.layer === "L0" &&
      c.region === "windstars.base.network.creekwind",
  );
  assert(result.saveGuard);
  result.status = "PASS scoped DEV bridge";
} catch (e) {
  result.error = String(e.message).slice(0, 340);
  throw e;
} finally {
  checkpoint();
}
