import { withBrowser } from "./browser.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadForge } from "../tools/forge-loader.mjs";
import { digest } from "../tools/forge.mjs";
const project = JSON.parse(
  readFileSync(process.argv[2] ?? ".studio-build/s6-project.json"),
);
const api = await loadForge(),
  districts = api.assertReady(api.compiler()(project));
await withBrowser(
  async (page, ctx) => {
    await page.goto("/studio.html?v2=1");
    const q = (id) => page.locator("#" + id),
      click = (id) => q(id).click();
    await page.waitForFunction(() => document.body.dataset.ready === "1");
    await click("open-strata");
    const save = async () => {
      await click("save");
      return page.evaluate(() =>
        JSON.parse(localStorage.getItem("windstars.studio.project.2")),
      );
    };
    assert.equal(await q("layer").inputValue(), "L-1");
    assert.deepEqual(await save(), project);
    await q("bed-preset-0").selectOption("ruins");
    await click("apply-strata");
    assert.equal((await save()).areas.at(-1).caveStudy.beds[0].preset, "ruins");
    await click("undo");
    assert.deepEqual(await save(), project);
    await click("redo");
    assert.equal((await save()).areas.at(-1).caveStudy.beds[0].preset, "ruins");
    await click("undo");
    await click("plan");
    await q("apply-strata").scrollIntoViewIfNeeded();
    await page.screenshot({ path: "v03-shots/s6/editor.png" });
    const child = ctx.waitForEvent("page");
    await click("test");
    const popup = await child;
    await popup.waitForFunction(
      () => document.body.dataset.ready === "1",
      null,
      { timeout: 120000 },
    );
    const rt = await popup.evaluate(() => ({
      data: JSON.parse(sessionStorage.getItem("windstars.studio.trial.2")),
      layer: debug.world.layer(debug.p),
      zone: debug.world.identify(debug.p),
    }));
    assert.equal(digest(rt.data.districts), digest(districts));
    assert.equal(rt.layer, "L-1");
    assert.equal(rt.zone, "windstars.base.network.prism-atrium");
    console.log(
      "PASS Studio preset edit, undo, redo, exact CLI digest in isolated WebGL game",
      digest(rt.data.districts),
      rt.zone,
    );
  },
  { viewport: { width: 1440, height: 860 }, isMobile: false, hasTouch: false },
);
