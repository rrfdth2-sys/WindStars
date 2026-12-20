import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { withBrowser, manual, ready, steps, snap } from "./browser.mjs";
import {
  menu,
  row,
  install,
  confirmReload,
  travel,
  state,
  sameProgress,
  nearPosition,
} from "./f01-ui.mjs";
const id = "windstars.aurora-garden",
  pack = "updates/" + id + "-0.3.4.wind.json";
await withBrowser(
  async (page) => {
    await manual(page);
    await page.goto("/");
    await ready(page);
    await install(page, "updates/windstars.moon-spire-0.3.1.wind.json");
    await install(page, pack);
    await travel(page, id);
    const start = await state(page);
    assert.equal(start.layer, "L+2");
    assert.equal(start.packs.length, 2);
    const walk = async (key, axis, target) => {
      await page.keyboard.down(key);
      try {
        const n = await page.evaluate(
          ([axis, target, sign]) => {
            let n = 0;
            while (n < 1100 && sign * (target - debug.p[axis]) > 0.32) {
              debug.simulate(1 / 60);
              n++;
              if (debug.game.fly || !debug.phys.grounded)
                throw Error("bridge gap at " + debug.p.toArray());
            }
            return n;
          },
          [axis, target, key === "a" || key === "w" ? -1 : 1],
        );
        assert(n < 1100);
      } finally {
        await page.keyboard.up(key);
      }
      await steps(page, 40);
      return state(page);
    };
    await walk("w", "z", -132);
    const east = await walk("d", "x", 145);
    assert.equal(east.site, "流芳花园");
    assert.equal(east.layer, "L+2");
    const on = await walk("a", "x", 120);
    assert.equal(on.region, id + ".dew");
    if (!process.env.FAST) await snap(page, "s2x-west");
    await page.evaluate(() => debug.save());
    await page.reload();
    await ready(page);
    await steps(page, 33);
    const reloaded = await state(page);
    nearPosition(reloaded.position, on.position, "bridge reload");
    sameProgress(reloaded.saved, on.saved, "on bridge");
    console.log(
      "PASS old and new packs together, west bridge physical crossing and reload",
      on.position,
      reloaded.position,
    );
    // Exercise the real browser export and import controls, not an in-memory save clone.
    await menu(page);
    const download = page.waitForEvent("download");
    await page.tap("#exportSave");
    const bytes = readFileSync(await (await download).path());
    assert(bytes.length > 100);
    await page.setInputFiles("#saveFile", {
      name: "WindStars-save.json",
      mimeType: "application/json",
      buffer: bytes,
    });
    await confirmReload(page);
    await steps(page, 36);
    const imported = await state(page);
    nearPosition(imported.position, on.position, "save import");
    sameProgress(imported.saved, on.saved, "import");
    console.log("PASS browser save file export/import", bytes.length, "bytes");
    await menu(page);
    await row(page, id).locator("[data-action=remove]").tap();
    await confirmReload(page);
    await steps(page, 35);
    const rollback = await state(page);
    assert.equal(rollback.site, "流芳花园");
    assert.equal(rollback.packs.length, 1);
    assert.equal(rollback.layer, "L+2");
    sameProgress(rollback.saved, on.saved, "removed bridge");
    assert(!rollback.origins.includes(id + ".dew"));
    console.log(
      "PASS uninstall on temporary bridge -> permanent garden, prior pack and earned progress preserved",
      rollback.position,
    );
  },
  { viewport: { width: 950, height: 500 } },
);
