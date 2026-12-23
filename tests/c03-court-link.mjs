// Real multi-touch on the same responsive stick and buttons used in the APK.
// Attach both fingers together and restore the held finger between presses.
import { manual, withBrowser } from "./browser.mjs";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
process.env.VITE_C03_COURT = "1";
const out = process.env.OUT || "v03-shots/link";
mkdirSync(out, { recursive: true });
await withBrowser(async (page) => {
  await manual(page);
  await page.addInitScript(() => {
    window.pad = {
      mapping: "standard",
      index: 0,
      connected: true,
      buttons: Array.from({ length: 16 }, () => ({ pressed: false })),
      axes: [0, 0, 0, 0],
    };
    Object.defineProperty(navigator, "getGamepads", {
      value: () => [window.pad],
    });
  });
  await page.goto("/", { timeout: 300000 });
  await page.waitForFunction(() => window.debug && window.tick, null, {
    timeout: 300000,
  });
  await page.evaluate(() => {
    window.now = performance.now();
    tick(now);
  });
  await page.waitForFunction(() => document.body.dataset.ready === "1");
  const advance = async (n) =>
    page.evaluate((n) => {
      const r = debug.renderer,
        render = r.render;
      try {
        r.render = () => {};
        while (n-- > 0) tick((now += 1000 / 60));
      } finally {
        r.render = render;
      }
    }, n);
  const shot = async (name) => {
    const state = await page.evaluate(() => {
      tick((now += 0.01));
      const g = debug.game;
      return {
        actor: g.yaw,
        angle: debug.camera.position.toArray(),
        anim: g.anim,
        lock: g.foes.findIndex((f) => g.assist.target === f.root),
        position: g.p.toArray(),
        steps: g.airIndex,
        hit: document.querySelector("#en").textContent,
        follow: document.querySelector("#Q").title,
        queue: g.queue.map((q) => q.code),
        queued: document.querySelector("#skills .queued")?.id,
        ring: document.querySelector("#Q").classList.contains("follow-up"),
        combo: document.querySelector("#court-combo:not([hidden])")
          ?.textContent,
      };
    });
    console.log(name, JSON.stringify(state));
    await page.screenshot({ path: out + "/" + name + ".png", timeout: 90000 });
    return state;
  };
  const cdp = await page.context().newCDPSession(page);
  const dispatch = (type, ...touchPoints) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  const point = async (selector, id) => {
    const b = await page.locator(selector).boundingBox();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2, id };
  };
  const stick = await point("#stick", 1);
  const radius = (await page.locator("#stick").boundingBox()).width * 0.345;
  const finger = (deg) => ({
    x: stick.x + radius * Math.sin((deg * Math.PI) / 180),
    y: stick.y - radius * Math.cos((deg * Math.PI) / 180),
    id: 1,
  });
  const buttons = { E: await point("#E", 2), Q: await point("#Q", 2) };
  // Optional shot-for-shot recording. Each saved frame uses a real WebGL
  // draw and the composited touch HUD. Swipe across the canvas while the
  // same thumb keeps forward pressure on the actual movement pad.
  const orbit = !!process.env.ORBIT;
  const film = !!process.env.FILM;
  let frame = -1,
    swiping = false;
  const camera = () => ({
    x: 226 + Math.min(1, Math.max(0, (frame - 7) / 76)) * 282,
    y: 153,
    id: 3,
  });
  const hold = async (deg) => {
    swiping = orbit;
    await dispatch("touchStart", finger(deg), ...(swiping ? [camera()] : []));
  };
  const go = async (n) => {
    if (frame < 0 || (!orbit && !film)) return advance(n);
    while (n > 0) {
      const k = Math.min(n, 2 - (frame % 2));
      n -= k;
      frame += k;
      if (swiping && frame >= 7 && frame < 86)
        await dispatch("touchMove", finger(21), camera());
      if (film && frame % 2 === 0 && frame <= 172) {
        await page.evaluate((k) => tick((now += (k * 1000) / 60)), k);
        await page.screenshot({
          path: out + "/play" + String(frame / 2).padStart(3, "0") + ".jpg",
          type: "jpeg",
          quality: 96,
          timeout: 90000,
        });
      } else await advance(k);
    }
  };
  const press = async (key, deg) => {
    swiping = false;
    await dispatch("touchEnd");
    await dispatch("touchStart", finger(deg), buttons[key]);
    await go(1);
    await dispatch("touchEnd");
    await hold(deg);
  };
  await page.locator("#home").tap();
  await go(12);
  await shot("start");
  frame = 0;
  await hold(21);
  let last = 0;
  const states = {};
  for (const [n, key, name] of [
    [0, "Q"],
    [18, "Q"],
    [23, null, "first"],
    [36, "E"],
    [41, null, "second"],
    [54, "Q"],
    [63, null, "rise"],
    [72, "Q"],
    [77, null, "chase"],
    [90, "Q"],
    [94, null, "return"],
    [115, null, "wheel"],
    [142, null, "slam"],
  ]) {
    await go(n - last);
    last = n;
    if (key) {
      await press(key, 21);
      last++;
    }
    if (name) states[name] = await shot(name);
  }
  await dispatch("touchEnd");
  swiping = false;
  await go(30);
  frame = -1;
  await go(47);
  const end = await shot("end");
  await page.locator("#home").tap();
  await go(10);
  const reset = await shot("reset");
  if (process.env.REFERENCE) return;
  assert.equal(states.first.queued, "Q");
  assert(states.first.ring);
  assert.equal(states.second.queued, "E");
  assert.equal(states.chase.queued, "Q");
  assert.equal(states.slam.combo, "7连击");
  assert.equal(end.combo, undefined);
  assert.equal(reset.combo, undefined);
  assert.match(states.first.hit, /命中 1/);
  assert.match(states.second.hit, /命中 2/);
  assert.equal(states.rise.lock, 0);
  assert.equal(states.chase.lock, 0);
  assert.equal(states.chase.anim, "chase");
  assert.equal(states.return.anim, "returnCut");
  assert.equal(states.wheel.anim, "wheelCut");
  assert.match(states.slam.hit, /命中 7/);
  assert.match(end.hit, /命中 7/);
  assert.equal(end.steps, 0);
  assert.equal(end.queue.length, 0);
  assert.match(reset.hit, /命中 0/);
  console.log(
    "PASS held-stick touch link, queued indicators, streak expiry and reset",
  );
  if (orbit) {
    assert(Math.abs(states.return.actor) < 0.02);
    assert(Math.abs(states.return.angle[0] - states.return.position[0]) > 3.7);
    console.log("PASS orbit drag mid-attack without target change");
  }
  if (film) return;
  // Check the common controls through their browser event surfaces as well.
  const tally = () => page.locator("#en").textContent();
  for (const input of ["keyboard", "pad"]) {
    await page.keyboard.press("KeyT");
    await go(14);
    const button = (idx, pressed) =>
      page.evaluate(([i, p]) => (pad.buttons[i].pressed = p), [idx, pressed]);
    for (const key of "QQEQQQ") {
      if (input === "keyboard") await page.keyboard.press("Key" + key);
      else await button(key === "E" ? 4 : 7, true);
      await go(8);
      if (input === "pad") await button(key === "E" ? 4 : 7, false);
      await go(12);
    }
    await go(28);
    assert.match(await tally(), /命中 7/);
    console.log("PASS seven hits via", input);
    if (input === "pad") {
      await page.keyboard.press("KeyT");
      await go(14);
      await button(7, true);
      await go(45);
      await button(7, false);
      assert.match(await tally(), /命中 1/);
      await page.keyboard.press("KeyT");
      await go(14);
      await button(6, true);
      await go(6);
      await button(6, false);
      assert(await page.evaluate(() => debug.game.fly));
      console.log("PASS held trigger sends one press and LT starts flight");
    }
  }
  await page.keyboard.press("KeyT");
  await go(14);
  await page.evaluate(() => {
    const second = debug.game.foes[1];
    second.home.set(36, 79, 108);
    second.root.position.copy(second.home);
  });
  await page.keyboard.down("KeyZ");
  await go(108);
  await page.keyboard.up("KeyZ");
  await go(34);
  assert.match(await tally(), /命中 2/);
  assert.equal(await page.locator("#court-combo").isVisible(), false);
  console.log("PASS one heavy strike on two targets counts as one attack");
});
