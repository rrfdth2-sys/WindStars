import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { withBrowser, manual, ready, snap } from "./browser.mjs";

// Requires the exact existing production S6-B data; never use a player's slot.
const districts = JSON.parse(readFileSync(process.argv[2], "utf8"));
assert.equal(
  createHash("sha256").update(JSON.stringify(districts)).digest("hex"),
  "b4e220f71a96198847bc65f1c12e15695af24d393f420ec1dbd66537fce0ae76",
);
const trial = districts.find((d) => d.id === "windstars-underground-review");
assert(trial);
const prefix = "windstars.base.network.",
  slot = "windstars.save.2";
const marker = "intact-original-slot-wayfinding-test";
const start = [-113, -9.7, -90.4, "L-1"];
async function seed(page, spawn = start) {
  await page.addInitScript(
    ({ districts, trial, start, marker, slot }) => {
      if (localStorage.getItem(slot) === null)
        localStorage.setItem(slot, marker);
      sessionStorage.setItem(
        "windstars.studio.trial.2",
        JSON.stringify({
          districts,
          id: trial,
          start,
          hour: 10.5,
          weather: 0,
        }),
      );
    },
    { districts, trial: trial.id, start: spawn, slot, marker },
  );
  await manual(page);
  await page.goto("/?studio=2");
  await ready(page);
  await page.evaluate(() => {
    window.wayQA = {
      frames: 0,
      swim: 0,
      maxDelta: 0,
      layers: [],
      trace: [],
      lastNode: null,
    };
    window.guideUpdate = () => {
      const { wayfinding, p, world, game, camera, simulate } = debug;
      const layer = world.layer(p);
      wayfinding.update(p, layer, game.swim, camera, false);
      const plan = wayfinding.plan;
      if (wayQA.layers.at(-1) !== layer) wayQA.layers.push(layer);
      if (plan?.nextId && wayQA.lastNode !== plan.nextId) {
        wayQA.trace.push({
          id: plan.nextId,
          label: plan.label,
          at: p.toArray(),
          layer,
        });
        wayQA.lastNode = plan.nextId;
      }
      return {
        p: p.toArray(),
        y: layer,
        v: game.v.toArray(),
        plan,
        frames: wayQA.frames,
        swim: wayQA.swim,
      };
    };
    window.guideStep = (n) => {
      const { p, game, simulate } = debug;
      for (let i = 0; i < n; i++) {
        const [x, y, z] = p.toArray();
        simulate(1 / 60);
        const d = Math.hypot(p.x - x, p.y - y, p.z - z);
        if (d > 1.1 || game.fly)
          throw Error(
            "nonphysical walk " + JSON.stringify({ d, p: p.toArray() }),
          );
        wayQA.maxDelta = Math.max(wayQA.maxDelta, d);
        wayQA.frames++;
        if (game.swim) wayQA.swim++;
      }
      return guideUpdate();
    };
  });
}
async function choose(page, layer, id, fromCanvas = false) {
  const before = await page.evaluate(() => debug.p.toArray());
  await page.tap("#map");
  assert(await page.locator("dialog[open]").isVisible());
  assert(await page.locator('#wayNavigate[aria-pressed="true"]').isVisible());
  await page.tap('[data-layer="' + layer + '"]');
  if (fromCanvas) {
    const canvas = page.locator("#atlas");
    const b = await canvas.boundingBox();
    assert(b);
    // Number 5, fixed existing S6-B balcony at (-94,-160), chart marker leader.
    await page.touchscreen.tap(
      b.x + (((-94 + 118) * 3.65 + 23 + 255) / 510) * b.width,
      b.y + (((-160 + 170) * 3.65 - 10 + 255) / 510) * b.height,
    );
  } else await page.locator('[data-way-goal="' + id + '"]').tap();
  assert(await page.locator("dialog").isHidden());
  assert.deepEqual(
    await page.evaluate(() => debug.p.toArray()),
    before,
    "picking a map mark did not move the player",
  );
  assert.equal(await page.evaluate(() => debug.wayfinding.target.id), id);
  return page.evaluate(() => guideUpdate());
}
async function touchPilot(page, context) {
  const client = await context.newCDPSession(page);
  const b = await page.locator("#stick").boundingBox();
  assert(b);
  const center = [b.x + b.width / 2, b.y + b.height / 2];
  let held = false,
    previous = [];
  async function touch(dx, dz) {
    const xy = [center[0] + dx, center[1] + dz];
    if (held && Math.hypot(xy[0] - previous[0], xy[1] - previous[1]) < 0.5)
      return;
    await client.send("Input.dispatchTouchEvent", {
      type: held ? "touchMove" : "touchStart",
      touchPoints: [{ x: xy[0], y: xy[1], id: 40, radiusX: 3, radiusY: 3 }],
    });
    held = true;
    previous = xy;
  }
  async function end() {
    if (held) {
      await client.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      held = false;
    }
  }
  async function moveToward(p, goal, v) {
    const dx = goal.x - p[0] - 0.09 * v[0],
      dz = goal.z - p[2] - 0.09 * v[2];
    const m = Math.min(38, Math.hypot(dx, dz) * 22),
      len = Math.hypot(dx, dz) || 1;
    await touch((m * dx) / len, (m * dz) / len);
  }
  async function follow(expect, max = 5900) {
    let s = await page.evaluate(() => guideUpdate()),
      endAt = s.frames + max;
    let orphan = 0,
      last;
    while (s.frames < endAt && s.plan?.state !== expect) {
      if (s.plan?.state !== "walk" || !s.plan.next) {
        if (++orphan > 25) throw Error("no path: " + JSON.stringify(s));
        await end();
      } else {
        orphan = 0;
        await moveToward(s.p, s.plan.next, s.v);
        if (!last || last !== s.plan.nextId) {
          last = s.plan.nextId;
          console.log(
            "follow",
            last,
            s.y,
            s.p.map((v) => v.toFixed(2)).join(","),
            s.plan.label,
          );
        }
      }
      s = await page.evaluate(() => guideStep(13));
    }
    await end();
    assert.equal(s.plan?.state, expect, JSON.stringify(s));
    assert.equal(s.swim, 0, JSON.stringify(s));
    console.log(expect, s.plan.label, s.y, s.p, s.frames, s.swim);
    return s;
  }
  async function steer(x, z) {
    let s = await page.evaluate(() => guideUpdate());
    const limit = s.frames + 2000;
    while (s.frames < limit && Math.hypot(s.p[0] - x, s.p[2] - z) > 0.38) {
      await moveToward(s.p, { x, z }, s.v);
      s = await page.evaluate(() => guideStep(12));
    }
    await end();
    assert(Math.hypot(s.p[0] - x, s.p[2] - z) < 0.45, JSON.stringify(s));
    return s;
  }
  return { follow, steer, end };
}
const canTouch = async (page, selector) => {
  const b = await page.locator(selector).boundingBox();
  assert(b && Math.min(b.width, b.height) >= 44, selector + JSON.stringify(b));
  return b;
};
if (!["lift", "pins", "moon"].includes(process.env.WS_WAY_CASE))
  await withBrowser(async (page, context) => {
    await seed(page);
    assert(
      await page.evaluate(
        () =>
          !!debug.renderer.getContext() &&
          !debug.renderer.getContext().isContextLost(),
      ),
    );
    const radar = await canTouch(page, "#map");
    assert(radar.x < 32 && radar.y < 32);
    const stick = await canTouch(page, "#stick");
    assert(
      radar.y + radar.height + 22 < stick.y,
      "map must not overlap lower joystick",
    );
    const initial = await page.evaluate(() => debug.p.toArray());
    await page.tap("#map");
    await canTouch(page, "#close");
    await canTouch(page, "#wayFast");
    await page.tap('[data-layer="L+2"]');
    assert.match(await page.innerText("#wayList"), /没有已验证/);
    const legacy = page.locator("#wayList summary");
    await legacy.tap();
    await page.locator('[data-way-unsurveyed*="zenith"]').tap();
    assert.match(await page.innerText("#wayDetails"), /暂无核验/);
    await page.tap("#close");
    assert.deepEqual(
      await page.evaluate(() => debug.p.toArray()),
      initial,
      "map browse/back cannot teleport",
    );
    await page.tap("#map");
    await page.tap('[data-layer="L-2"]');
    await snap(page, "wayfinding-01-landscape-map");
    await page.tap("#close");
    const selection = await choose(page, "L-2", prefix + "cascade", true);
    assert.equal(selection.plan.state, "walk", JSON.stringify(selection));
    const ride = await touchPilot(page, context);
    const gallery = await ride.follow("arrived");
    assert.equal(gallery.y, "L-2");
    const outTrace = await page.evaluate(() => wayQA.trace);
    assert(outTrace.some((x) => x.id === "ring-west"));
    assert(outTrace.some((x) => x.id === "fork"));
    assert(outTrace.some((x) => x.id === "balcony-fork"));
    assert(outTrace.some((x) => x.label.includes("→ L-2")));
    await snap(page, "wayfinding-02-balcony-arrival");
    const a = await choose(page, "L-2", prefix + "tide");
    assert(
      a.plan.line.some((q) => q.x <= -102),
      JSON.stringify(a.plan),
    );
    await ride.follow("arrived");
    await choose(page, "L-2", "windstars.base.strata.vault");
    await ride.follow("arrived");
    // Clear without toggling physical orientation, then use the sign-coded
    // west return. This plays the dry alternative with NO map open or guide.
    await page.tap("#map");
    await page.tap("#wayClear");
    await page.tap("#close");
    assert.equal(await page.evaluate(() => debug.wayfinding.target), undefined);
    assert(await page.locator("#way-hud").isHidden());
    await ride.steer(-144, -200);
    await ride.steer(-106, -200);
    await snap(page, "wayfinding-03-physical-sign");
    await ride.steer(-106, -166);
    await page.evaluate(() => tick(performance.now()));
    assert.match(await page.innerText("#route"), /干路到祭场/);
    assert.match(await page.innerText("#route"), /观景|悬瀑望台/);
    const routeNoMap = await page.evaluate(() => {
      const b = debug.scene.getObjectByName("wayfinding/waterfall-fork");
      return {
        visible: b.visible,
        texture: !!b.material.map,
        planes: b.geometry.index.count / 3,
        registered: !!debug.scene.getObjectByName("network/rock"),
        locals: localStorage.getItem("windstars.save.2"),
        fish: debug.waters.falls.map((b) => b.id),
        frames: wayQA.frames,
        swim: wayQA.swim,
        layers: wayQA.layers,
        maxDelta: wayQA.maxDelta,
      };
    });
    assert(routeNoMap.visible && routeNoMap.texture && routeNoMap.registered);
    assert.equal(routeNoMap.planes, 2);
    assert.equal(routeNoMap.swim, 0);
    assert.equal(routeNoMap.locals, marker);
    assert.deepEqual(routeNoMap.fish, ["star-fall"]);
    assert.deepEqual(routeNoMap.layers, ["L-1", "L-2"]);
    console.log(
      "PASS untouched original slot, physical sign dry return, real touch joystick",
      JSON.stringify(routeNoMap),
    );
    await choose(page, "L0", prefix + "fern-mouth");
    const back = await ride.follow("arrived");
    assert.equal(back.y, "L0", JSON.stringify(back));
    const trace = await page.evaluate(() => ({
      trace: wayQA.trace,
      layers: wayQA.layers,
      save: debug.world.locate(debug.p, 0),
    }));
    assert.deepEqual(trace.layers, ["L-1", "L-2", "L-1", "L0"]);
    assert(trace.trace.some((x) => x.label.includes("→ L-1")));
    await page.evaluate(() => debug.save());
    await page.reload();
    await ready(page);
    assert.equal(
      await page.evaluate(() => debug.wayfinding.target.id),
      prefix + "fern-mouth",
    );
    assert.equal(
      await page.locator("#way-hud").getAttribute("data-state"),
      "arrived",
    );
    const rb = await page.evaluate(() => debug.world.locate(debug.p, 0));
    assert.equal(rb.region, trace.save.region);
    assert.equal(rb.layer, trace.save.layer);
    assert(Math.hypot(...rb.xyz.map((x, i) => x - trace.save.xyz[i])) < 0.11);
    await page.tap("#map");
    await page.tap("#waySigns");
    await page.tap("#wayClear");
    await page.tap("#close");
    await page.reload();
    await ready(page);
    assert(await page.locator("#way-hud").isHidden());
    assert.equal(await page.evaluate(() => debug.wayfinding.signs), false);
    assert.equal(
      await page.evaluate(() => localStorage.getItem("windstars.save.2")),
      marker,
    );
    await page.setViewportSize({ width: 393, height: 852 });
    const narrow = await canTouch(page, "#map");
    assert(narrow.width < radar.width);
    await page.tap("#map");
    await canTouch(page, "#close");
    await page.tap('[data-layer="L-1"]');
    await canTouch(page, '[data-way-goal="' + prefix + 'prism"]');
    await snap(page, "wayfinding-04-portrait-map");
    await canTouch(page, "#wayReturn");
    await page.tap("#wayReturn");
    await ride.end();
    console.log(
      "PASS touch resize",
      JSON.stringify({
        radar,
        narrow,
        refreshDrift: Math.hypot(
          ...rb.xyz.map((x, i) => x - trace.save.xyz[i]),
        ),
        trace: trace.trace.map((t) => t.id),
      }),
    );
  });

// One confined synthetic spawn on the existing track. This route uses normal
// joystick, call/board/interact and real moving rigid bodies in both directions.
if (!["dry", "pins", "moon"].includes(process.env.WS_WAY_CASE))
  await withBrowser(async (page, context) => {
    await seed(page, [-94, -9.7, -91, "L-1"]);
    const driver = await touchPilot(page, context);
    await choose(page, "L0", prefix + "ore-lift-1");
    let s = await driver.follow("lift", 650);
    assert.match(s.plan.label, /上|↑/);
    await driver.steer(-86, -87.55);
    await driver.steer(-86, -84);
    await page.evaluate(() => tick(performance.now()));
    const aboard = async () =>
      page.evaluate(() => {
        const { phys, p } = debug,
          c = phys.carriers.find((c) => c.line?.id === "ore-lift");
        return {
          aboard: c.aboard(p),
          moving: c.moving,
          station: c.station,
          plan: guideUpdate().plan,
          p: p.toArray(),
        };
      });
    async function transit(destination) {
      const start = await aboard();
      assert(start.aboard && !start.moving, JSON.stringify(start));
      assert.match(start.plan.label, /已登梯/);
      await page.tap("#F");
      await page.evaluate(() => guideStep(20));
      const mid = await aboard();
      assert(
        mid.aboard && mid.moving && mid.plan.state === "riding",
        JSON.stringify(mid),
      );
      await page.evaluate(() => guideStep(310));
      const end = await aboard();
      assert(
        end.aboard && !end.moving && end.station === destination,
        JSON.stringify(end),
      );
      assert.match(end.plan.label, /向北走回候台/);
      return end;
    }
    await transit(1);
    await driver.steer(-86, -87.55);
    s = await page.evaluate(() => guideUpdate());
    assert.equal(s.plan.state, "arrived", JSON.stringify(s));
    await choose(page, "L-1", prefix + "prism");
    s = await driver.follow("lift", 400);
    assert.match(s.plan.label, /下|↓/);
    await driver.steer(-86, -84);
    await page.evaluate(() => tick(performance.now()));
    await transit(0);
    await driver.steer(-86, -87.55);
    await driver.steer(-86, -91);
    const end = await driver.follow("arrived", 850);
    assert.equal(end.y, "L-1");
    assert.equal(end.swim, 0);
    const stats = await page.evaluate(() => ({
      frames: wayQA.frames,
      layers: wayQA.layers,
      maxDelta: wayQA.maxDelta,
    }));
    assert.deepEqual(stats.layers, ["L-1", "L0", "L-1"]);
    console.log(
      "PASS lift guide physical up and down, touch interact not teleport",
      JSON.stringify(stats),
    );
  });

// Fast screen gate for the two neighboring map pins, before a long route.
if (process.env.WS_WAY_CASE === "pins")
  await withBrowser(
    async (page) => {
      await seed(page);
      const pos = await page.evaluate(() => debug.p.toArray());
      const goals = [
        ["fork", 48, 11, -113],
        ["dry-descent", 8, -28, -120],
      ];
      for (const [id, dx, dy, z] of goals) {
        await page.tap("#map");
        await page.tap('[data-layer="L-1"]');
        const b = await page.locator("#atlas").boundingBox();
        await page.touchscreen.tap(
          b.x + (((-106 + 118) * 3.65 + dx + 255) / 510) * b.width,
          b.y + (((z + 96) * 3.65 + dy + 255) / 510) * b.height,
        );
        assert.equal(
          await page.evaluate(() => debug.wayfinding.target.id),
          prefix + id,
        );
        assert.deepEqual(await page.evaluate(() => debug.p.toArray()), pos);
      }
      await page.tap("#map");
      await canTouch(page, "#wayReturn");
      await snap(page, "wayfinding-05-portrait-pins");
      await page.tap("#wayReturn");
      assert(await page.locator("dialog").isHidden());
      console.log(
        "PASS two distinct direct portrait pin hits and lower return, no displacement",
      );
    },
    { viewport: { width: 393, height: 852 } },
  );

// The older exit follows uneven original terrain and still has a real slope.
if (!process.env.WS_WAY_CASE || process.env.WS_WAY_CASE === "moon")
  await withBrowser(async (page, context) => {
    await seed(page);
    const driver = await touchPilot(page, context);
    const legacy = "windstars.base.strata.adit";
    await choose(page, "L0", legacy);
    const exit = await driver.follow("arrived", 2700);
    assert.equal(exit.y, "L0");
    await choose(page, "L-1", prefix + "prism");
    const down = await driver.follow("arrived", 2700);
    assert.equal(down.y, "L-1");
    const stats = await page.evaluate(() => ({
      frames: wayQA.frames,
      layers: wayQA.layers,
      swim: wayQA.swim,
      maxDelta: wayQA.maxDelta,
    }));
    assert.deepEqual(stats.layers, ["L-1", "L0", "L-1"]);
    assert.equal(stats.swim, 0);
    console.log(
      "PASS legacy moon slope still supports both dry directions",
      JSON.stringify(stats),
    );
  });
