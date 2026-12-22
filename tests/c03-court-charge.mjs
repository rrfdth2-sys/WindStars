import { withBrowser, manual } from "./browser.mjs";
import assert from "node:assert/strict";
process.env.VITE_C03_COURT = "1";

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
  const tap = (id) => page.locator("#" + id).tap();
  const shot = async (name) => {
    await page.evaluate(() => tick((now += 0.01)));
    await page.screenshot({
      path: (process.env.OUT || "v03-shots") + "/touch-" + name + ".png",
      timeout: 90000,
    });
    const info = await page.evaluate(() => {
      const { game: g, hero, phys, camera } = debug;
      const point = (n, y = 0) =>
        hero.bone(n).localToWorld(g.p.clone().set(0, y, 0));
      const tip = point("blade", 1.085);
      const clip = tip.clone().project(camera);
      return {
        anim: g.anim,
        lock: g.foes.findIndex((f) => f.root === g.assist.target),
        button: document.querySelector("#Q").title,
        pos: g.p.toArray(),
        level: g.chargeStage,
        power: g.motion.power,
        label: document.querySelector("#charge-meter").dataset.stage,
        wave: g.fx.ripple.visible,
        draw: g.motion.draw,
        trace: g.fx.swing.visible,
        fly: g.fly,
        air: g.air,
        ground: phys.grounded,
        height: g.p.y - 78,
        velocity: g.v.y,
        yaw: g.yaw,
        inversion: g.motion.spiral.invert,
        turns: g.motion.spiral.turns,
        head: point("head").y - g.p.y,
        boot: point("foot1").y - g.p.y,
        tip: tip.y - g.p.y,
        clip: clip.toArray(),
        hits: document.querySelector("#en").textContent,
      };
    });
    console.log(name, JSON.stringify(info));
    return info;
  };
  await tap("home");
  await go(16);
  const start = await shot("lock");
  assert.equal(start.lock, 0);
  assert.equal(start.button, "突进");
  await tap("Q");
  await go(22);
  const dash = await shot("dash");
  assert.equal(dash.button, "直刺");
  assert.match(dash.hits, /命中 1/);
  assert.equal(dash.anim, "lunge");
  await tap("Q");
  await go(20);
  const stab = await shot("thrust");
  assert.equal(stab.anim, "thrust");
  assert.match(stab.hits, /命中 2/);
  await tap("E");
  await go(28);
  const rise = await shot("rise");
  assert(rise.air && rise.button === "追斩");
  assert.match(rise.hits, /命中 3/);
  await tap("Q");
  await go(13);
  assert.equal(await page.evaluate(() => debug.game.action), "chase");
  assert.match(await page.locator("#en").innerText(), /命中 4/);
  console.log("PASS touch lock, Q Q E Q");
  await tap("home");
  await go(16);
  const b = await page.locator("#attack").boundingBox();
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2, id: 7 }],
  });
  for (const [n, level] of [
    [32, 1],
    [35, 2],
    [43, 3],
  ]) {
    await go(n);
    const state = await shot("hold-" + level);
    assert.equal(state.anim, "charge");
    assert.match(state.hits, /命中 0/);
    assert.equal(state.level, level);
    assert.equal(state.label, String(level));
  }
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await go(31);
  const hit = await shot("burst");
  assert(hit.wave && hit.trace && hit.power === 3 && hit.anim === "heavy");
  assert.match(hit.hits, /命中 1/);
  await go(136);
  const end = await shot("return");
  assert.equal(end.draw, 0);
  assert.match(end.hits, /命中 1/);
  assert(!end.wave && !end.trace);
  console.log("PASS touch hold 1/2/3, finisher, sheathe");
});
