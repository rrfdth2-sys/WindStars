import { withBrowser } from "./browser.mjs";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { example } from "../tools/forge.mjs";
const demo = JSON.parse(readFileSync(example));
await withBrowser(
  async (page, context) => {
    const q = (x) => page.locator("#" + x),
      click = (x) => q(x).click(),
      fill = (id, v) => q(id).fill(String(v));
    const read = async () => {
      await click("save");
      return page.evaluate(() =>
        JSON.parse(localStorage.getItem("windstars.studio.project.2")),
      );
    };
    const shot = (name) =>
      page.screenshot({
        path: "v03-shots/forge-" + name + ".png",
        timeout: 90000,
      });
    const onMap = async (x, y) => {
      const r = await q("view").boundingBox();
      await page.mouse.click(r.x + r.width * x, r.y + r.height * y);
      if ((await q("status").getAttribute("class"))?.includes("err"))
        console.log("NOTICE", await q("status").textContent());
    };
    await page.goto("/studio.html?v2=1");
    await page.waitForFunction(
      () =>
        document.body.dataset.ready === "1" ||
        document.querySelector("#status.err"),
    );
    assert.equal(
      await page.evaluate(() => document.body.dataset.ready),
      "1",
      await q("status").textContent(),
    );
    assert.deepEqual(await read(), demo);
    console.log(
      "PASS mount",
      await q("area-title").textContent(),
      await q("metrics").textContent(),
    );
    await shot("01-design");
    await click("plan");
    await click("mode-terrain");
    await fill("radius", 3);
    await fill("amount", 1.17);
    await onMap(0.43, 0.43);
    const edited = await read();
    assert.equal(
      edited.areas[0].strokes.length,
      demo.areas[0].strokes.length + 1,
    );
    assert.equal(edited.areas[0].strokes.at(-1).value, 1.17);
    await click("before");
    await click("before");
    await click("undo");
    assert.deepEqual(await read(), demo);
    await click("redo");
    assert.deepEqual(await read(), edited);
    await click("undo");
    console.log(
      "PASS local brush, before/after, undo and redo",
      edited.areas[0].strokes.at(-1),
    );
    await click("mode-scatter");
    await q("template").selectOption("flowers");
    await fill("count-gen", 4);
    await onMap(0.43, 0.43);
    assert.equal((await read()).areas[0].templates.at(-1).count, 4);
    await click("undo");
    await click("mode-ways");
    await q("line-kind").selectOption("path");
    await onMap(0.465, 0.46);
    await onMap(0.49, 0.47);
    await onMap(0.52, 0.5);
    await click("finish-line");
    assert.equal((await read()).areas[0].ways.at(-1).nodes.length, 3);
    await click("undo");
    assert.deepEqual(await read(), demo);
    console.log("PASS generator, controls and editable 3-node path");
    await q("layer").selectOption("L-1");
    await click("mode-env");
    await fill("fog", 0.016);
    await click("apply-env");
    assert.equal((await read()).areas[0].atmosphere.at(-1).fog, 0.016);
    await shot("02-cavern");
    await click("undo");
    await q("layer").selectOption("L0");
    await click("plan");
    await click("mode-assets");
    await page.getByLabel("素材搜索", { exact: true }).fill("木车");
    await page
      .locator("#assetLibrary .e09-image canvas")
      .waitFor({ state: "visible" });
    await page.locator("#assetLibrary .e09-choose").scrollIntoViewIfNeeded();
    await shot("03-library");
    await page.locator("#assetLibrary .e09-choose").click();
    assert.match(await q("hint").textContent(), /Prop_Wagon/);
    await onMap(0.45, 0.475);
    assert.equal((await read()).areas[0].objects.at(-1).model, "Prop_Wagon");
    await click("undo");
    const items = page.locator("#inspector [data-instance]");
    await items.first().click();
    await q("multiple").check();
    await items.nth(1).click();
    await click("pin");
    assert.equal(
      (await read()).areas[0].objects.filter((o) => o.lock).length,
      2,
    );
    await click("transform");
    assert.match(await q("status").textContent(), /锁定/);
    await click("unpin");
    await fill("group-name", "木栅旁的树");
    await click("store-prefab");
    const grouped = await read();
    assert.equal(grouped.prefabs[0].members.length, 2);
    await click("add-prefab");
    await onMap(0.46, 0.49);
    const copies = (await read()).areas[0].objects.filter((o) => o.group);
    assert.equal(copies.length, 2);
    assert.equal(copies[0].group, copies[1].group);
    await click("undo");
    assert.deepEqual(await read(), grouped);
    console.log(
      "PASS layer settings, E09 3D preview & pick, 2 locks, grouped prefab placement",
    );
    await click("mode-design");
    await click("open-source");
    await fill("source", '{"script":"bad"}');
    await click("apply-source");
    assert.ok((await q("source-status").textContent()).length);
    await click("cancel-source");
    assert.deepEqual(await read(), grouped);
    const [dl] = await Promise.all([
      page.waitForEvent("download"),
      click("export"),
    ]);
    assert.deepEqual(JSON.parse(readFileSync(await dl.path())), grouped);
    await q("file").setInputFiles(example);
    await page.waitForFunction(() =>
      document.getElementById("status").textContent.includes("已导入"),
    );
    assert.deepEqual(await read(), demo);
    await click("mode-check");
    const [svg] = await Promise.all([
      page.waitForEvent("download"),
      click("svg"),
    ]);
    assert.match(readFileSync(await svg.path(), "utf8"), /<svg/);
    console.log(
      "PASS invalid draft rejected; import/export round-trip; shared SVG preview",
    );
    const [game] = await Promise.all([
      context.waitForEvent("page"),
      click("test"),
    ]);
    await game.waitForFunction(
      () => document.body?.dataset.ready === "1" && window.debug,
      null,
      { timeout: 120000 },
    );
    const state = await game.evaluate(() => ({
      p: debug.p.toArray(),
      region: debug.world.label(debug.p),
      match: !!sessionStorage.getItem("windstars.studio.trial.2"),
      outside: localStorage.getItem("windstars.save.2"),
    }));
    assert.equal(state.region, "栖灯谷");
    assert.ok(state.match);
    assert.equal(state.outside, null);
    await game.close();
    console.log(
      "PASS opened built-in game from selected area, isolated save",
      state,
    );
  },
  { isMobile: false, hasTouch: false, viewport: { width: 1540, height: 990 } },
);
