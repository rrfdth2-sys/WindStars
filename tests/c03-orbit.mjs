import { withBrowser, manual } from "./browser.mjs";
import assert from "node:assert/strict";
process.env.VITE_C03_COURT = "1";
const before = !!process.env.BEFORE;
await withBrowser(async (page) => {
  await manual(page);
  await page.goto("/", { timeout: 300000 });
  await page.waitForFunction(() => window.debug && window.tick, null, {
    timeout: 300000,
  });
  await page.evaluate(() => {
    window.now = performance.now();
    tick(now);
  });
  await page.waitForFunction(() => document.body.dataset.ready === "1");
  // Drive the real render loop one fixed interval at a time. Only skip
  // GPU submission on intermediate frames, keeping all skin and effect updates.
  const go = (n) =>
    page.evaluate((n) => {
      const r = debug.renderer,
        render = r.render;
      try {
        r.render = () => {};
        for (let i = 0; i < n; i++) tick((now += 1000 / 60));
      } finally {
        r.render = render;
      }
    }, n);
  const cdp = await page.context().newCDPSession(page);
  const drag = async (dx) => {
    for (const [type, x] of [
      ["touchStart", 100],
      ["touchMove", 100 + dx],
      ["touchEnd", 0],
    ])
      await cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: x ? [{ x, y: 100 }] : [],
      });
  };
  const tap = async (id) => page.locator("#" + id).tap();
  const shot = async (name) => {
    await page.evaluate(() => tick((now += 0.01)));
    await page.screenshot({
      path: "v03-shots/" + (before ? "old-" : "new-") + name + ".png",
      timeout: 90000,
    });
  };
  const state = () =>
    page.evaluate(() => ({
      actor: debug.game.yaw,
      look: debug.game.look.toArray(),
      action: debug.game.action,
      hits: document.querySelector("#en").textContent,
      eye: debug.camera.position.toArray(),
    }));
  for (const [name, px] of [
    ["front", 628],
    ["side", 314],
  ]) {
    await tap("home");
    await go(20);
    await drag(px);
    await go(6);
    await shot(name + "-ready");
    await tap("attack");
    await go(14);
    await shot(name + "-cut");
    const s = await state();
    console.log(name, JSON.stringify(s));
    assert.equal(s.action, "slash1");
    assert(name === "front" ? s.eye[2] < 107 : s.eye[0] < 32);
    if (!before) {
      assert(Math.abs(s.actor) < 0.001);
      assert.match(s.hits, /命中 1/);
    } else assert(Math.abs(s.actor) > 1.4);
  }
  if (before) return;
  await tap("home");
  await go(18);
  await drag(460);
  await go(3);
  await tap("E");
  await go(14);
  await shot("rise");
  await go(9);
  assert(await page.locator("#Q.available").count());
  await shot("lift");
  await tap("Q");
  await go(12);
  await shot("chase");
  const s = await state();
  console.log("air", JSON.stringify(s));
  assert.equal(s.action, "chase");
  await go(5);
  assert.match((await state()).hits, /命中 2/);
  await shot("hit");
  await go(120);
  assert(!(await page.evaluate(() => debug.game.air)));
  console.log("PASS touch orbit and dual skill");
  await tap("home");
  await go(16);
  await drag(245);
  await go(3);
  await tap("E");
  await go(26);
  await shot("high");
  await tap("Q");
  await go(16);
  await shot("finish");
  assert.match((await state()).hits, /命中 2/);
  console.log("PASS second approach");
  if (!process.env.CHAIN) return;
  await tap("home");
  await go(18);
  await drag(210);
  await go(2);
  for (const [button, frames, phase] of [
    ["E", 22, "launch"],
    ["Q", 19, "first"],
    ["Q", 19, "second"],
    ["Q", 17, "spin"],
    [null, 10, "overhead"],
    [null, 14, "slam"],
  ]) {
    if (button) await tap(button);
    await go(frames);
    await shot(phase);
    console.log(phase, JSON.stringify(await state()));
  }
  await go(48);
  const end = await state();
  const [z, air, index] = await page.evaluate(() => [
    debug.game.p.z,
    debug.game.air,
    debug.game.airIndex,
  ]);
  assert.match(end.hits, /命中 5/);
  assert(z < 103.3 && !air && !index && Math.abs(end.actor) < 0.001);
  console.log("PASS touch chain", JSON.stringify({ end, z, air, index }));
});
