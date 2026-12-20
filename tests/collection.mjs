import assert from "node:assert/strict";
import { withBrowser, manual, ready, snap, steps } from "./browser.mjs";
await withBrowser(async (page) => {
  await manual(page);
  await page.goto("/");
  await ready(page);
  const data = await page.evaluate(() => {
    const selected = new Set(),
      materials = new Set();
    let instances = 0;
    debug.scene.traverse((m) => {
      if (!m.name.startsWith("cc0/")) return;
      selected.add(m.name.split("/")[1]);
      instances += m.count;
      if (m.material.map) materials.add(m.material.map.uuid);
    });
    return [[...selected], materials.size, instances];
  });
  console.log("registry", ...data);
  assert.equal(data[0].length, 15);
  assert(data[1] > 5 && data[2] > 2000);
  const view = async (name, x, y, z) => {
    await page.evaluate(
      ([x, y, z]) => debug.game.warp(x, y ?? debug.ground(x, z), z, 0),
      [x, y, z],
    );
    const s = await steps(page, 32);
    await snap(page, "strata-" + name);
    console.log(name, s.x, s.y, s.z);
  };
  await view("meadow", 0, null, 115);
  await view(
    "river",
    107,
    5.6,
    await page.evaluate(() => debug.sites[6][2] - 18),
  );
  await view("lane", 61, null, 120);
  await view("garden", 61, null, 116);
  await view("forest", -144, null, -14);
  await view("pier", 165, 112, -208);
  await view("gate", -144, 8.3, -20);
  await page.tap("#F");
  await steps(page, 106);
  await view("mouth", -144, 7.3, -40);
  await view("gallery", -144, -9.7, -86);
  await view("sanctum", -144, -26, -196);
  await view("high", 130, 100, -208);
  console.log("PASS 15 CC0 models, textured instances and rendered views");
});
