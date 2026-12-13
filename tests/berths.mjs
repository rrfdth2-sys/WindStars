import assert from "node:assert/strict";
import { withBrowser, manual, ready, steps, snap } from "./browser.mjs";
await withBrowser(async (page) => {
  await manual(page);
  await page.goto("/");
  await ready(page);
  const warp = async (x, y, z) => {
    await page.evaluate(([x, y, z]) => debug.game.warp(x, y, z, 0), [x, y, z]);
    await steps(page, 40);
  };
  await warp(-144, -26, -196);
  await snap(page, "strata-sanctum");
  const orbit = async (dx, dy) => {
    await page.mouse.move(426, 180);
    await page.mouse.down({ button: "right" });
    await page.mouse.move(426 + dx, 180 + dy);
    await page.mouse.up({ button: "right" });
  };
  await orbit(33, -73);
  await page.keyboard.press("h");
  await snap(page, "strata-moon");
  await page.keyboard.press("h");
  await orbit(-33, 73);
  await warp(139.3, 100, -208);
  await page.tap("#F");
  const late = await steps(page, 258);
  assert(late.x > 154 && late.y > 108 && !late.air);
  await page.evaluate(() => debug.save());
  await page.reload();
  await ready(page);
  const pier = await steps(page, 32);
  console.log("Reload", pier.x, pier.y, pier.z);
  assert(
    Math.abs(pier.x - 167) < 0.1 && Math.abs(pier.y - 112) < 0.1 && !pier.air,
  );
  await page.keyboard.down("a");
  await steps(page, 46);
  await page.keyboard.up("a");
  await steps(page, 30);
  assert.equal(
    await page.evaluate(() => debug.world.interact(debug.p)?.prompt),
    "召回云舟",
  );
  await page.tap("#F");
  const waiting = await steps(page, 381);
  assert(!waiting.air && Math.abs(waiting.y - 112) < 0.16);
  await page.keyboard.down("a");
  await steps(page, 50);
  await page.keyboard.up("a");
  await steps(page, 32);
  assert(await page.evaluate(() => debug.world.ferry.aboard(debug.p)));
  await page.tap("#F");
  const low = await steps(page, 381);
  assert(!low.air && Math.abs(low.y - 100) < 0.15);
  console.log(
    "PASS in-transit reload, upper pier recall, walk-on and return",
    low.x,
    low.y,
    low.z,
  );
});
