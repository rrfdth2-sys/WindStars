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
      path: "v03-shots/sky-" + name + ".png",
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
        planted: g.motion.spiral.planted,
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
  await tap("R");
  await go(5);
  const b = await page.locator("#jump").boundingBox();
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 }],
  });
  await go(144);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await go(4);
  const flight = await shot("flight");
  assert(flight.fly && flight.height > 19);
  await tap("attack");
  await go(9);
  const flip = await shot("flip");
  assert(!flip.fly && flip.air && flip.anim === "plunge" && flip.inversion > 0);
  await go(13);
  const dive = await shot("dive");
  assert(
    dive.inversion === 1 && dive.head < dive.boot && dive.tip < dive.head - 1.2,
  );
  assert(Math.abs(dive.clip[1]) < 1 && Math.abs(dive.clip[0]) < 1);
  await tap("attack");
  await go(14);
  const spin = await shot("spin");
  assert(spin.turns > dive.turns + 0.45 && spin.yaw === flight.yaw);
  const left = await page.evaluate(() => {
    let steps = 0;
    const r = debug.renderer,
      render = r.render;
    try {
      r.render = () => {};
      while (
        debug.game.air &&
        !debug.game.motion.spiral.planted &&
        steps < 100
      ) {
        tick((now += 1000 / 60));
        steps++;
      }
    } finally {
      r.render = render;
    }
    return steps;
  });
  assert(left < 100);
  const plant = await shot("plant");
  assert(
    plant.planted &&
      plant.air &&
      !plant.ground &&
      plant.tip + plant.height < 0.01 &&
      plant.boot > 1.1,
  );
  assert.match(plant.hits, /命中 1/);
  await go(7);
  const vault = await shot("vault");
  assert(vault.air && vault.planted && vault.tip + vault.height < -0.07);
  await go(11);
  const land = await shot("land");
  assert(
    !land.air && land.ground && land.anim === "plungeLand" && !land.inversion,
  );
  await go(11);
  await shot("pull");
  await go(37);
  const end = await shot("recover");
  assert(end.anim === "idle" && end.ground && !end.turns);
  assert.match(end.hits, /命中 1/);
  await tap("home");
  await go(20);
  for (const [i, contact] of [15, 15, 17, 27].entries()) {
    await tap("attack");
    await go(contact);
    const hit = await shot("swing" + (i + 1));
    assert.equal(hit.anim, "slash" + (i + 1));
    assert(hit.trace);
    await go(28 - contact);
  }
  assert.match(await page.locator("#en").textContent(), /命中 4/);
  console.log("PASS four live sword ribbons");
  console.log(
    "PASS powered takeoff, held ascent, touch spiral, in-frame sword, single landing, standing recovery",
  );
});
