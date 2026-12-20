import assert from "node:assert/strict";
import { withBrowser, manual, ready, steps, snap } from "./browser.mjs";

await withBrowser(async (page) => {
  await manual(page);
  await page.goto("/");
  await ready(page);
  const warp = (x, y, z) =>
    page.evaluate(([x, y, z]) => debug.game.warp(x, y, z, 0), [x, y, z]);
  const count = () => page.evaluate(() => debug.route.count);
  await warp(130, 10, -233);
  await steps(page, 4);
  assert.equal(await count(), 0);
  const visit = async (i) => {
    const { x, y, z, name } = await page.evaluate(
      (i) => debug.route.sites[i],
      i,
    );
    await warp(x, y, z);
    const state = await steps(page, 22);
    console.log(name, state.x, state.y, state.z, state.anim);
    assert.equal(await count(), i + 1);
  };
  await visit(0);
  await visit(1);
  await page.tap("#F");
  await steps(page, 64);
  assert(await page.evaluate(() => debug.game.valley.opened));
  await page.keyboard.down("w");
  const cave = await steps(page, 190);
  await page.keyboard.up("w");
  console.log("gate", cave.z, cave.y);
  assert.equal(await count(), 3);
  await visit(3);
  await visit(4);
  await page.tap("#R");
  await page.keyboard.down("Space");
  await steps(page, 128);
  await page.keyboard.up("Space");
  await page.keyboard.down("w");
  const approach = await steps(page, 213);
  await page.keyboard.up("w");
  const landing = await steps(page, 90);
  console.log(
    "summit flight",
    approach.x,
    approach.y,
    approach.z,
    landing.x,
    landing.y,
    landing.z,
  );
  if (Math.hypot(landing.x - 130, landing.z + 208) < 6 && landing.y >= 100) {
    await page.keyboard.down("Shift");
    await steps(page, 100);
    await page.keyboard.up("Shift");
    await page.tap("#R");
    await steps(page, 24);
  }
  console.log("arrival", await count());
  assert.equal(await count(), 6);
  await warp(130, 100, -208);
  await steps(page, 20);
  await page.keyboard.press("h");
  await snap(page, "s2-bridge");
  await page.keyboard.press("h");
  await page.keyboard.down("w");
  const end = await steps(page, 325);
  await page.keyboard.up("w");
  console.log("crossed", end.x, end.y, end.z);
  assert(end.y > 99.9 && end.z < -230 && !end.air);
  assert.equal(await count(), 7);
  await steps(page, 60);
  await page.evaluate(() => debug.save());
  await page.reload();
  await ready(page);
  assert.equal(await count(), 7);
  assert(
    await page.evaluate(() => debug.p.y > 99.9 && debug.game.valley.opened),
  );
  await page.tap("#map");
  await page.tap("#wayFast");
  await page.tap("#toCourt");
  await steps(page, 24);
  assert(
    await page.evaluate(
      () => debug.p.y > 99.9 && Math.abs(debug.p.z + 230) < 0.4,
    ),
  );
  await page.tap("#photo");
  await page.tap("#grid");
  assert(await page.locator("#guides").isVisible());
  await page.tap("#hide");
  assert(await page.locator("#guides").isHidden());
  console.log(
    "PASS F02 7 discoveries, layer exclusion, gate walk, sky bridge, reload, travel, photo guides",
  );
});
