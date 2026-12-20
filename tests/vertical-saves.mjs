import { withBrowser, manual, ready, steps } from "./browser.mjs";
import { nearPosition, sameProgress, state } from "./f01-ui.mjs";
import assert from "node:assert/strict";

// Isolated placements; a real page reload is required for each restore.
// Each pair occupies the same XZ coordinates but a different walkable floor.
await withBrowser(async (page) => {
  await manual(page);
  await page.goto("/");
  await ready(page);
  const placements = [
    [51, 3.51394, 85.55, "L0"], // Build 9 cable berth: old save remains on the plaza.
    [-86, -9.618, -87.55, "L-1"],
    [-86, 9.282, -87.55, "L0"],
    [145, 78.382, -142.45, "L+1"],
    [145, 112.082, -142.45, "L+2"],
    [-84, -31.65, -176, "L-2"],
  ];
  for (const [x, y, z, layer] of placements.reverse()) {
    if (x === 51) {
      const legacy = await page.evaluate(() => {
        const { world, p } = debug;
        const old = p.clone().set(51, 3.51394, 85.55);
        return world.restore(world.locate(old, 0))?.toArray();
      });
      assert(
        legacy &&
          Math.abs(legacy[0] - 51) < 0.02 &&
          Math.abs(legacy[2] - 85.55) < 0.02,
        "Build 9 old ground berth still safe",
      );
      console.log(
        "PASS original Build 9 station save -> retained plaza grade",
        legacy,
      );
    }
    await page.evaluate(([x, y, z]) => debug.game.warp(x, y, z, 0), [x, y, z]);
    await steps(page, layer === "L-2" ? 4 : 30);
    if (layer === "L-2") {
      // The stone lintel ends at y=-29.1. A fixture with feet at -30.8
      // embeds the head in stone and must not be restored. Instead swim
      // under it, with real controls, to save an attainable pose.
      const rejected = await page.evaluate(() => {
        const { p, world } = debug;
        const blocked = p.clone().set(-84, -30.8, -178);
        return world.restore(world.locate(blocked, 0)) === null;
      });
      assert(rejected, "restore at solid lintel must be rejected");
      await page.keyboard.down("Shift");
      await page.keyboard.down("w");
      const crossing = await page.evaluate(() => {
        let i = 0;
        while (debug.p.z > -177.9 && i++ < 200) debug.simulate(1 / 60);
        return debug.p.toArray();
      });
      await page.keyboard.up("w");
      await page.keyboard.up("Shift");
      assert(crossing[2] < -177.9 && crossing[1] < -31);
    }
    const before = await state(page);
    assert.equal(before.layer, layer);
    const check = await page.evaluate(() => {
      const { world, p, phys, game } = debug;
      const loc = world.locate(p, 0);
      const forged = { ...loc, layer: loc.layer === "L-1" ? "L0" : "L-1" };
      return {
        grounded: phys.grounded,
        water: game.swim,
        invalid: world.restore(forged)?.toArray() || null,
        valid: world.restore(loc)?.toArray() || null,
      };
    });
    assert(check.grounded || check.water);
    assert.equal(check.invalid, null);
    assert(check.valid, JSON.stringify({ check, before: before.position }));
    await page.evaluate(() => debug.save());
    await page.reload();
    await ready(page);
    await steps(page, layer === "L-2" ? 3 : 30);
    const after = await state(page);
    assert.equal(after.layer, layer);
    assert.equal(after.region, before.region);
    nearPosition(
      after.position,
      before.position,
      layer,
      0.13,
      layer === "L-2" ? 0.34 : 0.06,
    );
    sameProgress(after.saved, before.saved, layer);
    assert(await page.evaluate(() => debug.phys.grounded || debug.game.swim));
    console.log(
      "PASS save and reload / reject wrong-layer restore",
      layer,
      before.region,
      before.position,
      after.position,
    );
  }
});
