import { withBrowser, manual } from "./browser.mjs";
import assert from "node:assert/strict";

await withBrowser(async (page) => {
  await manual(page);
  page.setDefaultNavigationTimeout(180000);
  await page.goto("/");
  await page.waitForFunction(() => window.debug && window.tick, null, {
    timeout: 180000,
  });
  const checks = await page.evaluate(async () => {
    const { game, p, simulate, phys, world, book } = debug;
    const { SaveBook } = await import("/src/core/save.ts");
    const results = [];
    function settle(frames) {
      while (frames--) simulate(1 / 60);
    }
    function save(label) {
      const location = world.locate(p, 0.47);
      book.data.position = location;
      if (!book.persist()) throw Error("save");
      const reload = new SaveBook(localStorage);
      const restored = world.restore(reload.data.position);
      results.push({
        label,
        here: p.toArray(),
        grounded: phys.grounded,
        layer: world.layer(p),
        error: restored?.distanceTo(p),
      });
    }
    for (const [label, x, y, z] of [
      ["roof", -144, 12.1, -46],
      ["rails", -144, 4.57, -46],
      ["riverbed", -148.2, -9.6, -86],
      ["bridge", -149, -9.4, -91],
      ["deep", -144, -25.85, -198],
      ["sky", 130, 100.2, -208],
      ["north roof seam", -144, 8.38, -55.5],
    ]) {
      game.warp(x, y, z, 0);
      settle(65);
      save(label);
    }
    game.warp(-144, -9.6, -91, 0);
    settle(40);
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyA" }));
    for (let i = 0; i < 200 && p.x > -151.54; i++) settle(1);
    window.dispatchEvent(new KeyboardEvent("keyup", { code: "KeyA" }));
    settle(36);
    save("crossing");
    return results;
  });
  console.log(JSON.stringify(checks, null, 2));
  assert.deepEqual(
    checks.map((c) => c.layer),
    ["L0", "L-1", "L-1", "L-1", "L-2", "L+2", "L0", "L-1"],
  );
  for (const c of checks) assert(c.grounded && c.error < 0.16, c.label);
  assert(checks[0].here[1] > 11 && checks[1].here[1] < 5);
  assert(checks[2].here[1] < -9.9 && checks[3].here[1] > -9.65);
  assert(Math.abs(checks[6].here[1] - 8.3) < 0.06);
  assert(checks.at(-1).here[0] < -151.45);
  console.log(
    "PASS stacked mine, river floor, footbridge crossing and SaveBook round trips",
  );
});
