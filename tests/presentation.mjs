import assert from "node:assert/strict";
import { withBrowser, manual, ready, steps, snap } from "./browser.mjs";

await withBrowser(async (page) => {
  await manual(page);
  await page.goto("/");
  await ready(page);
  await page.keyboard.press("r");
  await page.keyboard.down("Space");
  await steps(page, 84);
  await page.keyboard.up("Space");
  await page.keyboard.down("w");
  await page.keyboard.down("d");
  await steps(page, 70);
  await snap(page, "s2-flight");
  const wing = await page.evaluate(() => {
    const { hero, game } = debug;
    return [
      hero.wingMode,
      game.traversalAnim?.mode,
      hero.actor.rotation.z,
      hero.bone("wing1").rotation.z,
      hero.bone("wing-1").rotation.z,
    ];
  });
  console.log(wing);
  assert.deepEqual(wing.slice(0, 2), ["flap", "fly"]);
  assert(wing[2] < -0.01 && Math.abs(wing[3] + wing[4]) < 1e-5);
  await page.keyboard.up("d");
  await page.evaluate(() => debug.game.warp(0, 0, 55, 0));
  await steps(page, 90);
  await page.evaluate(() => tick(performance.now()));
  const swim = await page.evaluate(() => {
    const { hero, game } = debug;
    return [
      hero.state,
      hero.last.time / hero.last.getClip().duration,
      game.traversalAnim?.strokePhase,
    ];
  });
  assert.equal(swim[0], "swim");
  assert(Math.abs(swim[1] - swim[2]) < 1e-5);
  console.log(
    "PASS C01 wing mirrors and bank, C02 stroke sync, G01 host rendering",
  );
  const mix = await page.evaluate(async () => {
    const { valleyMix } = await import("/src/sound/valley.ts");
    const { Footsteps } = await import("/src/sound/footsteps.ts");
    const f = {
      position: { x: -144, y: 9, z: -12 },
      dt: 0.1,
      speed: 5,
      grounded: true,
      suppressSteps: false,
      hour: 12,
      weather: { rain: 0, wind: 0.5 },
      surface: "grass",
      indoor: false,
    };
    const c = new Footsteps();
    const walk = (x, extra = {}) =>
      c.update({ ...f, position: { ...f.position, x }, ...extra });
    return [
      valleyMix(f).forest,
      valleyMix({ ...f, indoor: true }).forest,
      valleyMix({ ...f, hour: 0 }).forest,
      walk(0),
      walk(0.5),
      walk(1),
      walk(1.5),
      walk(125),
      walk(125.5, { grounded: false }),
      walk(126, { suppressSteps: true }),
    ];
  });
  assert(mix[0] > mix[1] && mix[0] > mix[2]);
  assert.deepEqual(mix.slice(3), [null, null, null, "grass", null, null, null]);
  console.log(
    "PASS F03 distance, warp, airborne, menu, indoor and night mix",
    mix,
  );
});
