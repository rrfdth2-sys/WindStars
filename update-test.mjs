// Full user-facing upgrade of two independently delivered sky editions.
import { withBrowser, manual, ready, steps, snap } from "./tests/browser.mjs";
import assert from "node:assert/strict";
await withBrowser(async (page) => {
  await manual(page);
  await page.goto("/");
  const status = async () => {
    await ready(page);
    return page.evaluate(() => ({
      quests: debug.book.data.quests,
      visits: debug.book.data.visits,
      regions: debug.world.points.map((p) => p.id),
      active: debug.packs.live,
      found: debug.stats().found,
    }));
  };
  assert.equal((await status()).regions.length, 0);
  // Acquire a real F02 discovery before any optional package is installed.
  const trailId = await page.evaluate(() => {
    const site = debug.route.sites[0];
    debug.game.warp(site.x, site.y, site.z, 0);
    return site.id;
  });
  await steps(page, 45);
  assert(
    await page.evaluate((id) => debug.book.data.visits.includes(id), trailId),
  );
  const edit = async (version) => {
    await page.tap("#settings");
    if (!(await page.locator("#content").evaluate((d) => d.open)))
      await page.tap("#content summary");
    if (version === -1) await page.tap("[data-action=back]");
    else if (!version) await page.tap("[data-action=remove]");
    else
      await page.setInputFiles(
        "#packFile",
        "updates/windstars.cloud-harbor-0.3." + version + ".wind.json",
      );
    await Promise.all([
      page.waitForEvent("load", { timeout: 120000 }),
      page.tap("[data-action=confirm]"),
    ]);
    const restored = await status();
    assert.equal(restored.visits.filter((id) => id === trailId).length, 1);
    console.log("PASS preserved trail after package change", version);
    return restored;
  };
  const visit = async (index, y) => {
    await page.tap("#settings");
    if (!(await page.locator("#content").evaluate((d) => d.open)))
      await page.tap("#content summary");
    await page.locator("[data-action=travel]").nth(index).tap();
    const p = await steps(page, 60);
    assert(Math.abs(p.y - y) < 0.06);
    await page.keyboard.down("w");
    await steps(page, 65);
    await page.keyboard.up("w");
    await steps(page, 25);
    assert.equal(
      await page.evaluate(() => debug.book.data.quests.length),
      index + 1,
    );
  };
  assert.equal((await edit(1)).regions.length, 1);
  await visit(0, 98);
  console.log("PASS edition 0.3.1 landing and collection");
  const second = await edit(2);
  assert.deepEqual(second.quests, ["windstars.cloud-harbor.dawn.beacon"]);
  assert.equal(second.regions.length, 2);
  await visit(1, 109);
  await snap(page, "cloud-update");
  console.log(
    "PASS edition 0.3.2 adds one traversable terrace without losing first reward",
  );
  const back = await edit(-1);
  assert.equal(back.regions.length, 1);
  assert.equal(back.quests.length, 2);
  console.log("PASS rollback removes only new geometry, keeps both records");
  assert.equal((await edit(0)).regions.length, 0);
  assert.equal((await edit(2)).quests.length, 2);
  console.log("PASS unload and fresh install restored both records");
});
