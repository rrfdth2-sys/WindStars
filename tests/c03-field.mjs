// Full streamed world. Only player controls and the visible field selector
// move the character. The test never writes transforms, enemies or physics.
import { withBrowser, manual } from "./browser.mjs";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const group = process.env.POWER_ENTRY
  ? "power-entry"
  : process.env.TOUR
    ? "tour"
    : process.env.PANEL
      ? "panel"
      : process.env.RIDGE
        ? "ridge"
        : process.env.ALTITUDE
          ? "altitude"
          : "field";
const route = process.env.BARREL
  ? "barrel"
  : process.env.FRAMING
    ? "framing"
    : process.env.LIFTOFF
      ? "liftoff"
      : group;
const out = process.env.OUT || "v03-shots/" + route;
mkdirSync(out, { recursive: true });
process.env.VITE_C03_WORLD = "1";
const inspectLake = !!process.env.WATERLINE;
const film = !!process.env.FILM || inspectLake;
await withBrowser(async (page) => {
  await manual(page);
  await page.addInitScript(() =>
    localStorage.setItem("windstars.save.2", "old-slot"),
  );
  await page.goto("/", { timeout: 300000 });
  await page.waitForFunction(
    () =>
      (window.debug && window.tick) ||
      document.querySelector("#loading")?.textContent.includes("加载失败"),
    null,
    { timeout: 300000 },
  );
  const failed = await page
    .locator("#loading")
    .textContent()
    .catch(() => "");
  assert(!failed.includes("失败"), failed);
  if (process.env.FAST)
    await page.evaluate(() => {
      debug.renderer.render = () => {};
    });
  await page.evaluate(() => {
    window.now = performance.now();
    tick(now);
  });
  await page.waitForFunction(() => document.body.dataset.ready === "1");
  const cdp = await page.context().newCDPSession(page);
  const tap = (selector) => page.locator(selector).tap({ timeout: 90000 });
  const move = async (x, y, key) => {
    const touches = [];
    if (x || y) {
      const b = await page.locator("#stick").boundingBox();
      touches.push({
        id: 1,
        x: b.x + b.width * (0.5 + x * 0.38),
        y: b.y + b.height * (0.5 - y * 0.38),
      });
    }
    if (key) {
      const b = await page.locator("#" + key).boundingBox();
      touches.push({ id: 2, x: b.x + b.width / 2, y: b.y + b.height / 2 });
    }
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: touches,
    });
  };
  const release = () =>
    cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  const waterline = inspectLake
    ? (await import("./c03-field-waterline.mjs")).observeWaterline(page, out)
    : null;
  let frame = 0;
  const go = async (n, record = false) => {
    if (!record || !film)
      return page.evaluate((n) => {
        const r = debug.renderer,
          draw = r.render;
        try {
          r.render = () => {};
          while (n-- > 0) {
            tick((now += 1000 / 60));
            window.recordFlightSample?.();
          }
        } finally {
          r.render = draw;
        }
      }, n);
    if (waterline) {
      await waterline.advance(frame, n / 2);
      frame += n / 2;
      return;
    }
    for (let i = 0; i < n; i += 2) {
      await page.evaluate(() => {
        tick((now += 1000 / 30));
        window.recordFlightSample?.();
      });
      await page.screenshot({
        path: out + "/flight" + String(++frame).padStart(3, "0") + ".jpg",
        quality: 96,
        timeout: 90000,
      });
    }
  };
  const state = () =>
    page.evaluate(() => {
      const { game: g, hero: h, p, phys, world } = debug;
      return {
        at: p.toArray(),
        layer: world.layer(p),
        yaw: g.yaw,
        speed: g.v.length(),
        vy: g.v.y,
        action: g.action,
        anim: g.anim,
        pose: h.poseState,
        air: g.air,
        ground: phys.grounded,
        fly: g.fly,
        glide: g.glide,
        climb: g.climb,
        wet: g.swim,
        wing: g.wing,
        mode: h.wingMode,
        bank: h.actor.rotation.z,
        angle: h.actor.rotation.x,
        health: g.health,
        foeHeight: g.foes.map((f) => f.root.position.y),
        sword: g.courtSkills,
        locked: !!g.assist.target,
        foes: g.foes.map((f) => f.hp),
        quest: document.getElementById("route").textContent,
        where: document.getElementById("name").textContent,
        sky: document.getElementById("en").textContent,
      };
    });
  const log = async (name) => {
    const s = await state();
    console.log(
      name,
      frame,
      JSON.stringify(s, (_, v) => (typeof v === "number" ? +v.toFixed(3) : v)),
    );
    return s;
  };
  const shot = async (name, visible = true) => {
    if (visible && !process.env.FAST && !inspectLake) {
      if (!film) await page.evaluate(() => tick((now += 0.01)));
      await page.screenshot({
        path: out + "/" + name + ".png",
        timeout: 90000,
      });
    }
    return log(name);
  };
  const menu = async () => {
    await tap("#field-open");
    await page.waitForSelector("#field-lab[open]");
  };
  const choose = async (key, skip = false) => {
    if (!skip) await menu();
    await tap('[data-spawn="' + key + '"]');
    const error = await page.evaluate(
      () =>
        document.getElementById("field-lab").open &&
        document.getElementById("field-note").textContent,
    );
    assert(!error, key + " " + error);
    await go(14);
  };
  await go(30);
  assert.equal(await page.locator("#home,#climb-trial").count(), 0);
  assert(await page.locator("#map").isVisible());
  const first = await shot("start");
  assert(first.layer === "L0" && first.ground && first.sword);
  if (process.env.POWER_ENTRY) {
    const { poweredEntry } = await import("./c03-field-entry.mjs");
    await poweredEntry({ page, go, move, release, tap, shot, out });
    if (film) assert.equal(frame, 323);
    return;
  }
  if (process.env.TOUR) {
    const { fieldTour } = await import("./c03-field-tour.mjs");
    return fieldTour({ page, cdp, go, move, release, tap, shot, state, out });
  }
  if (process.env.LIFTOFF || process.env.BARREL || process.env.FRAMING) {
    const { liftoff } = await import("./c03-field-liftoff.mjs");
    return liftoff({ page, choose, go, tap, move, release, state, shot });
  }
  if (process.env.SPOTS) {
    const { checkViews } = await import("./c03-field-views.mjs");
    await checkViews({ page, choose, shot });
    if (!process.env.DEVICES && !process.env.ALTITUDE) return;
  }
  if (process.env.DEVICES) {
    const { verifyFlightInputs } = await import("./c03-flight-inputs.mjs");
    await verifyFlightInputs(page, go, () => choose("meadow"));
    if (!process.env.ALTITUDE) return;
  }
  if (process.env.PANEL) {
    const { panel } = await import("./c03-field-panel.mjs");
    return panel({ page, choose, go, move, release, shot, menu, tap });
  }
  if (process.env.ALTITUDE) {
    const { altitude } = await import("./c03-field-altitude.mjs");
    return altitude({ page, go, move, release, tap, shot, choose });
  }
  await menu();
  await page.screenshot({ path: out + "/menu.png", timeout: 90000 });
  const count = await page.locator("#field-list button").count();
  assert.equal(count, 16);
  if (!film) {
    const before = await state();
    await go(24);
    assert.deepEqual((await state()).at, before.at);
    await tap("#field-arts");
    assert(!(await state()).sword);
    assert.equal(
      await page.locator("#Q").getAttribute("aria-label"),
      "霜星降临",
    );
    await tap("#field-arts");
    assert((await state()).sword);
    console.log("PASS pause and sword / exploration abilities");
  }
  const freeFlight = !process.env.NORMAL_WING;
  if (freeFlight) await tap("#field-refill");
  assert.equal(
    await page.locator("#field-refill").getAttribute("aria-pressed"),
    String(freeFlight),
  );
  if (!process.env.FOCUS) {
    await choose("meadow", true);
    await go(10, true);
    await tap("#R");
    await go(12, true);
    assert((await shot("launch")).fly);
    await move(0, 1, "jump");
    await go(118, true);
    await release();
    const up = await shot("rise");
    assert(up.vy > 7 && up.fly);
    assert(freeFlight ? up.wing > 0.99 : up.wing < 0.95);
    await move(0.2, 0.979);
    await go(62, true);
    await release();
    const cruise = await shot("cruise");
    assert(cruise.speed > 14 && cruise.angle < -0.9);
    await move(0.94, 0.34);
    await go(24, true);
    await release();
    const turn = await shot("bank");
    assert(Math.abs(turn.bank) > 0.12);
    await move(0.85, 0.526, "run");
    await go(44, true);
    await release();
    const dive = await shot("dive");
    assert(dive.vy < -10 && dive.pose === "dive");
    await move(0.6, 0.8, "jump");
    await go(42, true);
    await release();
    const rise = await shot("pull");
    assert(rise.vy > 4 && rise.fly);
    await move(0.6, 0.8);
    await go(22, true);
    await release();
    await tap("#R");
    await go(54, true);
    const glide = await shot("glide");
    assert(glide.glide && glide.mode === "glide");
    assert.equal(await page.locator("#jump").innerText(), "收翼");
    await tap("#jump");
    await go(28, true);
    assert(!(await shot("fold", false)).glide);
    await go(158, true);
    const landed = await shot("splash");
    assert(
      landed.wet &&
        !landed.air &&
        landed.mode === "folded" &&
        landed.at[1] < -1,
    );
    await move(1, 0, "jump");
    await go(72, true);
    await release();
    const air = await shot("resurface");
    assert(air.wet && air.at[1] > landed.at[1] + 1 && !air.fly);
    assert(
      Math.hypot(landed.at[0] - first.at[0], landed.at[2] - first.at[2]) > 42,
    );
    console.log(
      "PASS streamed flight beyond old arena radius, dive, glide, lake entry and resurface",
      frame,
    );
    if (waterline) {
      await move(1, 0);
      await go(110, true);
      await release();
      await go(242, true);
      waterline.verify();
    }
    if (film) return;
    // The route above ends in the lake. Also check a dry fall from flight.
    await choose("meadow");
    await go(60);
    await tap("#R");
    await go(58);
    assert((await state()).fly);
    await tap("#R");
    await go(9);
    await tap("#jump");
    await go(174);
    const dry = await shot("landing");
    assert(
      dry.ground && !dry.air && !dry.fly && !dry.wet && dry.mode === "folded",
    );
    console.log("PASS separate dry landing");
  } else await tap("#field-close");
  const spots = await page
    .locator("#field-list button")
    .evaluateAll((bs) =>
      bs.map((b) => [b.dataset.spawn, b.querySelector("b").textContent]),
    );
  const failures = [];
  const check = (ok, title) => {
    if (!ok) {
      console.log("FAIL", title);
      failures.push(title);
    }
  };
  for (const [key, layer] of spots) {
    await choose(key);
    const at = await shot(key, true);
    assert.equal(at.layer, layer);
    assert(at.ground && !at.fly && !at.wet);
  }
  console.log("PASS all field destinations", spots.length);
  await choose("spar");
  await go(10);
  const target = await log("target");
  await tap("#Q");
  await go(12);
  const slash = await shot("lunge");
  await tap("#Q");
  await go(27);
  const thrust = await shot("thrust");
  check(
    slash.action === "lunge" &&
      thrust.foes.some((hp, i) => hp < target.foes[i]),
    "lunge damage",
  );
  check(target.locked && slash.locked, "lunge lock");
  await go(62);
  await choose("spirit");
  await go(22);
  const victim = await log("pre-lift");
  check(
    thrust.action === "thrust" && victim.foes[0] < thrust.foes[0],
    "follow-up thrust damage",
  );
  await tap("#E");
  await go(20);
  const launch = await shot("riser");
  check(
    launch.air &&
      launch.locked &&
      launch.foes.some((hp, i) => hp < victim.foes[i]),
    "riser lock and damage",
  );
  await tap("#Q");
  await go(15);
  const pursuit = await shot("chase");
  check(pursuit.air && pursuit.action === "chase", "pursuit");
  check(
    launch.foeHeight[2] > victim.foeHeight[2] + 0.3 &&
      pursuit.foeHeight[2] > launch.foeHeight[2] &&
      pursuit.foes[2] < launch.foes[2],
    "lift the live guard and damage it a second time",
  );
  await go(140);
  const returned = await log("recovery");
  check(
    !returned.air &&
      returned.ground &&
      returned.foeHeight[2] < pursuit.foeHeight[2],
    "landing and spirit recovery",
  );
  await go(235);
  const counter = await log("counter");
  check(counter.health < pursuit.health, "live guard can fight back");
  if (!failures.length)
    console.log("PASS field attack on live enemy and airborne chain");
  for (const place of ["rock", "bluff"]) {
    await choose(place);
    const low = await state();
    await move(0, 1);
    await go(82);
    const grab = await shot("climb-" + place);
    await go(63);
    await shot("crest-" + place);
    await go(19);
    await release();
    await go(18);
    const high = await shot("top-" + place);
    check(
      grab.climb && high.ground && high.at[1] - low.at[1] > 2.2,
      "mantle " + place,
    );
    console.log(
      "climb gain",
      place,
      high.at[1] - low.at[1],
      grab.climb,
      high.ground,
    );
  }
  await choose("shore");
  await move(0, 1);
  await go(271);
  await release();
  const lake = await shot("shore-swim");
  check(lake.wet, "walk into lake");
  await choose("river");
  await move(0, 1);
  await go(428);
  await release();
  const blocked = await shot("lintel");
  check(
    blocked.wet && blocked.at[2] > -177.25 && blocked.at[2] < -175.5,
    "river lintel",
  );
  await move(0, 1, "run");
  await go(100);
  await release();
  const deep = await shot("submerged");
  check(deep.wet && deep.at[1] < -30, "river descent");
  await move(0, 1);
  await go(168);
  await release();
  await move(0, 1, "jump");
  await go(100);
  await release();
  const beyond = await shot("surface");
  check(beyond.at[2] < -184, "river exit");
  if (!failures.length) console.log("PASS swim and dive through river curtain");
  await choose("garden");
  await tap("#map");
  await page.waitForSelector("dialog.atlas-dialog[open]");
  await page.screenshot({ path: out + "/atlas.png", timeout: 90000 });
  await tap("#close");
  await go(36);
  const saved = await page.evaluate(() => {
    debug.save();
    const data = debug.book.data;
    return [
      data.position,
      localStorage.getItem("windstars.save.2"),
      !!localStorage.getItem("windstars.c03-explore.windstars.save.2"),
    ];
  });
  assert(saved[0].layer === "L+2" && saved[1] === "old-slot" && saved[2]);
  console.log("PASS L+2 map, persistent isolated v2 save", saved);
  assert.deepEqual(failures, []);
});
