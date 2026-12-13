import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { inStudio } from "../tools/e09-browser.mjs";
import { catalog } from "../src/resources/registry.ts";
assert.equal(
  catalog.filter((a) => a.thumbnail?.startsWith("data:image/webp;base64,"))
    .length,
  244,
);
await inStudio(async (page) => {
  await page.evaluate(async () => {
    const { mountAssetPanel } = await import("/studio/asset-panel.ts");
    await import("/studio/style.css");
    document.body.style.cssText =
      "display:flex;min-width:0;gap:22px;justify-content:center;align-items:start;padding:24px";
    window.picked = [];
    const { renderer, scenery } = window.fixture;
    renderer.setClearColor(0x352020, 0.45);
    for (const id of ["approved", "candidate", "props"]) {
      const wrap = document.createElement("aside");
      wrap.style.cssText =
        "border:1px solid #354c5d;border-radius:12px;width:268px;max-height:870px";
      const title = document.createElement("h3");
      title.textContent = {
        approved: "已适配 · 风格化自然",
        candidate: "候选 · 村庄建筑",
        props: "已适配 · 村庄陈设",
      }[id];
      const host = document.createElement("div");
      host.id = id;
      document.body.append(wrap);
      wrap.append(title, host);
      mountAssetPanel(
        host,
        (model) => window.picked.push(model),
        scenery,
        renderer,
      );
    }
  });
  const active = page.locator("#approved"),
    candidate = page.locator("#candidate"),
    props = page.locator("#props");
  await active.locator("[data-model=CommonTree_1]").click();
  const before = await active.locator("canvas").evaluate((c) => c.toDataURL());
  const box = await active.locator("canvas").boundingBox();
  await page.mouse.move(box.x + 30, box.y + 50);
  await page.mouse.down();
  await page.mouse.move(box.x + 90, box.y + 60);
  await page.mouse.up();
  assert.notEqual(
    before,
    await active.locator("canvas").evaluate((c) => c.toDataURL()),
  );
  await active.locator(".e09-choose").click();
  await props.getByRole("button", { name: "村庄", exact: true }).click();
  await props.locator("[data-model=Prop_Wagon]").click();
  await props.locator(".e09-choose").click();
  await candidate.getByLabel("审核状态").selectOption("候选");
  await candidate.getByLabel("素材搜索").fill("屋顶");
  await candidate.locator("[data-model=Roof_Dormer_RoundTile]").click();
  assert.equal(await candidate.locator(".e09-choose").isVisible(), false);
  const staged = existsSync(
    "studio/asset-cache/village/Roof_Dormer_RoundTile.gltf",
  );
  if (staged) {
    await candidate.getByRole("button", { name: "查看候选三维" }).click();
    await candidate
      .locator("canvas")
      .waitFor({ state: "visible", timeout: 30000 });
    console.log("PASS SHA-verified local candidate 3D + no insertion");
  }
  for (const host of [active, props, candidate]) {
    const checked = await host.evaluate((h) => [
      h.scrollWidth <= h.clientWidth + 1,
      Array.from(h.querySelectorAll(".e09-tiles img")).every(
        (img) => img.complete && img.naturalWidth > 0,
      ),
    ]);
    assert.deepEqual(checked, [true, true]);
  }
  assert.deepEqual(await page.evaluate(() => window.picked), [
    "CommonTree_1",
    "Prop_Wagon",
  ]);
  const status = await page.evaluate(() => {
    const { renderer, scenery } = window.fixture;
    return [
      renderer.getRenderTarget() === null,
      renderer.getClearAlpha(),
      renderer
        .getClearColor({
          copy(c) {
            return c;
          },
        })
        .getHex(),
      scenery.children.length,
    ];
  });
  assert.deepEqual(status, [true, 0.45, 0x352020, 15]);
  if (process.env.E09_SHOT)
    await page.screenshot({ path: process.env.E09_SHOT });
  await props.getByLabel("素材分类").selectOption("音效");
  assert.equal(await props.locator(".e09-media-list details").count(), 7);
  await props.getByLabel("附属资源类型").selectOption("animation");
  await props.getByLabel("附属资源搜索").fill("swim");
  assert.equal(await props.locator(".e09-media-list details").count(), 1);
  console.log("PASS read-only audio and embedded clip filtering");
  await candidate.getByLabel("素材搜索").fill("不存在的材料");
  assert.equal(await candidate.locator(".e09-card").isVisible(), false);
  await page.route("**/studio/asset-cache/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/octet-stream",
      body: "invalid",
    }),
  );
  await candidate.getByLabel("素材搜索").fill("松树");
  await candidate.getByRole("button", { name: "查看候选三维" }).click();
  await candidate
    .getByText("本地源文件缺失", { exact: false })
    .waitFor({ state: "visible" });
  assert.equal(await candidate.locator("canvas").isVisible(), false);
  assert.equal(await candidate.locator(".e09-choose").isVisible(), false);
  console.log(
    "PASS 244 thumbnails + Chinese search / candidate gating / drag rotation / real picks / renderer restoration / reject damaged files",
  );
});
