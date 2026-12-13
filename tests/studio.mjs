import { withBrowser, manual, ready, steps, snap } from "./browser.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
await withBrowser(
  async (page) => {
    await manual(page);
    page.setDefaultTimeout(180000);
    await page.goto("/studio.html");
    await page.waitForFunction(() => document.body.dataset.ready === "1");
    const click = async (label) =>
      page.getByRole("button", { name: label, exact: true }).click();
    for (const title of [
      "L-1 矿脉",
      "L-2 地湖",
      "L+1 云巅",
      "L+2 星空",
      "L0 地表",
    ])
      await click(title);
    await click("定位选中");
    await page.screenshot({ path: "v03-shots/workshop.png" });
    await click("俯视");
    await click("模型");
    await page.locator("#view").click({ position: { x: 290, y: 292 } });
    const set = async (selector, value) => {
      await page.locator(selector).fill(String(value));
      await page.keyboard.press("Tab");
    };
    await set("#edit-id", "meadow-way");
    await click("保存草稿");
    assert.match(await page.innerText("#status"), /重复/);
    await set("#edit-id", "test-crate");
    await page.selectOption("#edit-model", "Prop_Crate");
    await click("碰撞 · 关");
    await set("#nodes input:nth-child(1)", -1);
    await set("#nodes input:nth-child(3)", 111);
    await click("贴地表");
    await click("保存草稿");
    assert.match(await page.innerText("#status"), /校验通过/);
    const d = page.waitForEvent("download");
    await click("校验并导出");
    const data = JSON.parse(readFileSync(await (await d).path()));
    assert.equal(data.features.at(-1).id, "test-crate");
    await click("加载工程原图");
    await page.setInputFiles("#file", {
      name: "world.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(data)),
    });
    await page.waitForFunction(() =>
      document.getElementById("status").textContent.includes("导入成功"),
    );
    await click("保存草稿");
    console.log(
      "PASS 5 layers, views, model placement, duplicate rejection, export/import",
    );
    await page.setViewportSize({ width: 760, height: 430 });
    await page.goto("/?studio=1");
    await ready(page);
    const result = await page.evaluate(async () => {
      const { game, p, phys, ground, world, simulate, save } = debug;
      const tick = (n) => {
        for (let i = 0; i < n; i++) simulate(1 / 60);
      };
      const y = ground(-1, 111);
      game.warp(-1, y + 1, 111, 0);
      tick(60);
      const top = p.y - y;
      const marker = world.markers.find((m) => m.title === "风铃花径");
      game.warp(...marker.at.toArray(), 0);
      tick(55);
      save();
      return {
        top,
        region: world.layer(p),
        restored: world.restore(world.locate(p, 0))?.distanceTo(p),
        isolated: !localStorage.getItem("windstars.save.2"),
        saved: !!sessionStorage.getItem("windstars.save.2"),
      };
    });
    console.log(result);
    assert(
      result.top > 0.82 &&
        result.restored < 0.16 &&
        result.isolated &&
        result.saved,
    );
    await snap(page, "studio-trial");
    console.log(
      "PASS editor to real WorldCore, Rapier crate top, SaveBook and draft isolation",
    );
  },
  { viewport: { width: 1280, height: 780 }, isMobile: false, hasTouch: false },
);
