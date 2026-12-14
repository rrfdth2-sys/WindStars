// Exercise the on-disk launch file, not page.addInitScript map injection.
// DEV browser on loopback; trusted touch stick across the true map seam.
import assert from "node:assert/strict";
import { launchPath, proof } from "./v01-f-local.mjs";
import { save } from "./v01-f-bridge.mjs";
import { withBrowser, manual, ready, steps } from "./browser.mjs";
const r = {
  ...proof,
  status: "HOLD",
  admission: "HOLD",
  android: "NOT RUN",
  scope:
    "Fresh private tab launcher and trusted touch joystick, controlled real host ticks only.",
};
try {
  await withBrowser(async (page, context, baseURL, browser) => {
    r.chromium = browser.version();
    const blocked = await context.newPage();
    try {
      await blocked.goto("/__blank");
      await blocked.evaluate(() => {
        sessionStorage.setItem("windstars.studio.trial.2", "other trial");
        sessionStorage.setItem("windstars.save.2", "other progress");
      });
      await blocked.goto(launchPath);
      await blocked.waitForFunction(() =>
        document.getElementById("state")?.textContent.includes("已保留"),
      );
      const t = await blocked.evaluate(() => [
        sessionStorage.getItem("windstars.studio.trial.2"),
        sessionStorage.getItem("windstars.save.2"),
      ]);
      assert.deepEqual(t, ["other trial", "other progress"]);
      r.conflict = "preserved";
      r.protectedKeys = [];
      for (const slot of [
        "windstars.studio.trial.2",
        "windstars.save.2",
        "wind-stars-v1",
        "windstars.backup.pre2",
        "windstars.backup.import",
        "windstars.rollback",
      ]) {
        // This temporary browser context contains only test-created sentinels.
        await blocked.evaluate((slot) => {
          sessionStorage.removeItem("windstars.studio.trial.2");
          sessionStorage.removeItem("windstars.save.2");
          sessionStorage.setItem(slot, "test");
        }, slot);
        await blocked.goto(launchPath);
        await blocked.waitForFunction(() =>
          document.getElementById("state")?.textContent.includes("已保留"),
        );
        const stored = await blocked.evaluate((slot) => {
          const result = [sessionStorage.length, sessionStorage.getItem(slot)];
          sessionStorage.removeItem(slot);
          return result;
        }, slot);
        assert.deepEqual(stored, [1, "test"]);
        r.protectedKeys.push(slot);
      }
    } finally {
      await blocked.close();
    }
    const files = new Set();
    const other = [];
    page.on("request", (req) => {
      const url = new URL(req.url());
      if (url.protocol.startsWith("http") && url.origin !== baseURL)
        other.push(url.origin);
      if (
        /^\/\.studio-build\/(?:v01b-private|f04-private)\//.test(url.pathname)
      )
        files.add(url.pathname);
    });
    await page.goto("/__blank");
    await page.evaluate(() =>
      localStorage.setItem("windstars.save.2", "untouched"),
    );
    await manual(page);
    await page.goto(launchPath, { waitUntil: "commit" });
    await page.waitForURL("**/?studio=2&creekTrial=1", {
      waitUntil: "domcontentloaded",
    });
    await ready(page);
    await steps(page, 36);
    const scene = await page.evaluate(async () => {
      const { p, world, phys, game } = debug;
      const { homesOf } = await import("/studio/forge/rustic-lots.ts");
      const { settlementOf } =
        await import("/studio/forge/settlement-trial.ts");
      const { hash } = await import("/src/core/protocol.ts");
      const chart = settlementOf(world);
      const trail = {
        ticks: 0,
        legs: [],
        edges: [],
        forced: 0,
        moves: 0,
        air: 0,
        climb: 0,
        wet: 0,
        fly: 0,
        maxDelta: 0,
        maxChunks: 0,
        inputs: [],
      };
      const stick = document.getElementById("stick");
      for (const k of [
        "pointerdown",
        "pointerup",
        "pointercancel",
        "lostpointercapture",
      ])
        stick.addEventListener(k, (e) =>
          trail.inputs.push([e.type, e.pointerType, e.isTrusted]),
        );
      const warp = game.warp.bind(game),
        move = phys.move.bind(phys);
      game.warp = (...a) => {
        trail.forced++;
        return warp(...a);
      };
      phys.move = (...a) => {
        trail.moves++;
        return move(...a);
      };
      window.joystickTrace = trail;
      window.leg = ([n, coastX]) => {
        for (let i = 0; i < n; i++) {
          const v = p.clone();
          debug.simulate(1 / 60);
          trail.ticks++;
          trail.air += +!phys.grounded;
          trail.climb += +!!game.climb;
          trail.wet += +!!game.swim;
          trail.fly += +!!game.fly;
          trail.maxChunks = Math.max(trail.maxChunks, phys.chunks.size);
          trail.maxDelta = Math.max(trail.maxDelta, p.distanceTo(v));
          if (v.x > 248 !== p.x > 248)
            trail.edges.push({
              tick: trail.ticks,
              xyz: p.toArray(),
              new: p.x > 248,
            });
          // Same input duration downhill travelled ~75 cm farther than uphill.
          // Release against the live position instead. Never write actor pose.
          if (coastX !== null && p.x <= coastX) break;
        }
        trail.legs.push({
          tick: trail.ticks,
          xyz: p.toArray(),
          region: world.locate(p, 0).region,
          layer: world.layer(p),
        });
      };
      return {
        snapshot: await hash(
          sessionStorage.getItem("windstars.studio.trial.2"),
        ),
        start: p.toArray(),
        plots: homesOf(world).length,
        structures: chart.garden.info.structures,
        decodes: chart.garden.info.atlas.decoded,
      };
    });
    r.scene = scene;
    assert.equal(scene.snapshot, proof.snapshot);
    assert.equal(scene.plots, 2);
    assert.equal(scene.structures, 6);
    assert.equal(scene.decodes, 5);
    assert(
      Math.abs(scene.start[0] - proof.start[0]) < 0.1 &&
        Math.abs(scene.start[2] - proof.start[2]) < 0.1,
    );
    const cdp = await context.newCDPSession(page);
    const b = await page.locator("#stick").boundingBox();
    assert(b);
    const event = (type, dir) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints:
          dir === undefined
            ? []
            : [
                {
                  x: b.x + b.width / 2 + dir * 42,
                  y: b.y + b.height / 2,
                  id: 9,
                },
              ],
      });
    const leg = (n, coastX = null) =>
      page.evaluate((a) => window.leg(a), [n, coastX]);
    for (const dir of [1, -1]) {
      await event("touchStart", dir);
      await page.waitForFunction(
        (expected) =>
          joystickTrace.inputs.filter((e) => e[0] === "pointerdown").length ===
          expected,
        dir === 1 ? 1 : 2,
      );
      await leg(218, dir === -1 ? 240.3 : null);
      await event("touchEnd");
      await page.waitForFunction(
        (expected) =>
          joystickTrace.inputs.filter((e) => e[0] === "lostpointercapture")
            .length === expected,
        dir === 1 ? 1 : 2,
      );
      await leg(24);
    }
    await cdp.detach();
    const m = await page.evaluate(() => ({
      trace: joystickTrace,
      saved: localStorage.getItem("windstars.save.2") === "untouched",
    }));
    r.trace = m.trace;
    r.protected = m.saved;
    r.input =
      "218 uphill ticks, 24 coast, reverse up to 218 ticks releasing at x<=240.30, 24 coast";
    r.localFiles = files.size;
    r.offOrigin = other.length;
    assert.equal(files.size, 38);
    assert(m.saved && other.length === 0);
    const q = m.trace;
    assert.equal(q.ticks, q.moves);
    assert.equal(q.air + q.climb + q.fly + q.forced + q.wet, 0);
    assert(q.maxDelta < 0.25 && q.maxChunks <= 9);
    assert.deepEqual(
      q.edges.map((t) => t.new),
      [true, false],
    );
    assert(
      q.inputs.length === 6 &&
        q.inputs.every(
          ([k, t, trust]) => k !== "pointercancel" && t === "touch" && trust,
        ),
    );
    assert.equal(q.legs[1].region, "windstars.base.network.creekwind");
    assert.equal(q.legs.at(-1).region, "windstars.base.site.meadow");
    assert(
      q.legs[1].xyz[0] > 250 &&
        Math.hypot(q.legs.at(-1).xyz[0] - 240, q.legs.at(-1).xyz[2] - 132) <
          0.4,
    );
  });
  r.status = "PASS local launcher and bilateral joystick seam only";
} catch (e) {
  r.failure = e.message.split("\n")[0];
  throw e;
} finally {
  save("launch", r);
  console.log(r.status, r.failure, r.trace?.legs, r.trace?.inputs);
}
