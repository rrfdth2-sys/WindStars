import assert from "node:assert/strict";
import { withBrowser, manual, ready, steps, snap } from "./browser.mjs";
await withBrowser(async (page) => {
  await manual(page);
  await page.goto("/");
  if (process.env.PROBE) await page.waitForFunction(() => window.debug);
  else await ready(page);
  const walk = async (key, target) => {
    await page.keyboard.down(key);
    const coords = await page.evaluate(
      ({ key, target }) => {
        const { p, simulate, world } = debug;
        for (
          let j = 0;
          j < 410 && (key === "d" ? p.x < target : p.x > target);
          j++
        )
          simulate(1 / 60);
        return [...p.toArray(), world.label(p), debug.game.anim];
      },
      { key, target },
    );
    await page.keyboard.up(key);
    const end = await steps(page, 36);
    console.log(key, ...coords, end.x, end.y);
    assert(Math.abs(end.x - target) < 1.25);
    return end;
  };
  await page.evaluate(() => {
    const s = debug.route.sites[4];
    debug.game.warp(s.x, s.y, -140, 0);
  });
  await steps(page, 22);
  const ridge = await walk("d", 154);
  assert(ridge.y > 65);
  if (!process.env.PROBE) await snap(page, "strata-ridge");
  await page.evaluate(() => debug.game.warp(130, 100, -208, 0));
  await steps(page, 20);
  for (const up of [true, false]) {
    const dir = up ? "d" : "a",
      on = await walk(dir, up ? 139 : 160);
    if (!process.env.PROBE) await snap(page, "strata-board" + Number(up));
    if (process.env.PROBE) await page.keyboard.press("f");
    else await page.tap("#F");
    const midway = await steps(page, 176);
    console.log("midway", midway.x, midway.y, midway.air);
    assert(!midway.air && Math.abs(midway.y - 106) < 1.2);
    const restored = await page.evaluate(() => {
      const { p, world } = debug;
      return world.restore(world.locate(p, 0))?.toArray();
    });
    console.log("safe berth", restored);
    assert(restored && [130, 167].includes(restored[0]));
    if (up) if (!process.env.PROBE) await snap(page, "strata-flight");
    const out = await steps(page, 205);
    console.log("displacement", out.x - on.x, out.y - on.y, out.air);
    assert(
      Math.abs(out.x - on.x - (up ? 20.4 : -20.4)) < 0.12 &&
        Math.abs(out.y - on.y - (up ? 12 : -12)) < 0.12 &&
        !out.air,
    );
    const end = await walk(dir, up ? 167 : 130);
    assert(Math.abs(end.y - (up ? 112 : 100)) < 0.15);
    if (up) if (!process.env.PROBE) await snap(page, "strata-zenith");
  }
  console.log(
    "PASS summit walk, touch boarding, two-way kinematic support, safe restore and disembark",
  );
});
