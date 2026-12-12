import assert from "node:assert/strict";
import { withBrowser, manual, ready, steps, snap } from "./browser.mjs";
await withBrowser(
  async (page) => {
    await manual(page);
    await page.goto("/");
    await ready(page);
    await page.keyboard.press("h");
    for (const [name, x, y, z, hour] of [
      ["s2-bridge", 130, 100, -208, 9],
      ["s2-sunset", 130, 100, -208, 17.92],
      ["s2-quay", 39.5, 3.2, 93, 16.45],
    ]) {
      await page.evaluate(
        ([x, y, z, hour]) => {
          debug.game.warp(x, y, z, 0);
          const input = document.querySelector("#sun");
          input.value = hour;
          input.dispatchEvent(new Event("input"));
        },
        [x, y, z, hour],
      );
      const state = await steps(page, 36);
      assert(Math.abs(state.y - y) < 0.5);
      await snap(page, name);
      const frame = await page.evaluate(() => {
        const { p, camera, blockers } = debug;
        const pivot = p.clone();
        pivot.y += 1.46;
        return {
          distance: camera.position.distanceTo(pivot),
          visible: camera.layers.isEnabled(1),
          near: blockers.filter(([x, z]) => Math.hypot(x - p.x, z - p.z) < 4),
        };
      });
      console.log(frame);
      assert(!frame.visible || frame.distance > 1.17);
      console.log(
        "PASS",
        name,
        await page.evaluate(() => debug.renderer.info.render.triangles),
      );
    }
  },
  { viewport: { width: 1060, height: 540 } },
);
