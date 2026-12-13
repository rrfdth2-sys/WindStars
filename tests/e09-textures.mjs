import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { inStudio } from "../tools/e09-browser.mjs";
import { requireApproved } from "../src/resources/registry.ts";

const dir = process.argv[2];
if (!dir)
  throw Error(
    "Usage: node tests/e09-textures.mjs <directory from e09-textures.mjs>",
  );
const info = JSON.parse(readFileSync(join(dir, "review.json"), "utf8"));
const glb = readFileSync(join(dir, "review.glb"));
assert.equal(info.status, "review-only");
assert.equal(
  createHash("sha256").update(glb).digest("hex"),
  info.candidateSha256,
);
const doc = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)));
assert.equal(doc.buffers.length, 1);
assert.ok(
  !doc.buffers[0].uri &&
    doc.images.every((img) => !img.uri && img.bufferView !== undefined),
);
assert.equal(
  doc.images.filter((i) => i.mimeType === "image/ktx2").length,
  info.changed,
);
for (const n of doc.nodes) requireApproved(n.name);
for (const r of info.details)
  if (r.action === "review-ktx2") {
    assert.ok(r.ktx2Bytes < r.pngBytes);
    assert.ok(r.role !== "mask");
  }
console.log(
  "PASS offline KTX2 metadata and retained alpha masks:",
  info.changed,
  "/" + info.details.length,
  "textures selected;",
  info.sourceBytes,
  "to",
  info.candidateBytes,
  "bytes",
);
await inStudio(async (page) => {
  await page.route("**/e09-review.glb", (route) =>
    route.fulfill({ contentType: "model/gltf-binary", body: glb }),
  );
  const metrics = await page.evaluate(async () => {
    const { renderer, scenery } = window.fixture;
    const { Resources } = await import("/src/assets.ts");
    const { turntable } = await import("/studio/e09-preview.ts");
    const res = new Resources();
    res.ktx.detectSupport(renderer);
    let candidate;
    try {
      candidate = (
        await res.gltf.setKTX2Loader(res.ktx).loadAsync("/e09-review.glb")
      ).scene;
    } finally {
      res.ktx.dispose();
    }
    const canvas = document.createElement("canvas");
    const preview = turntable(renderer, canvas, 192);
    const out = [];
    document.body.style.cssText =
      "margin:0;padding:30px;background:#102531;color:#e1efe9;font:14px system-ui";
    const heading = document.createElement("h2");
    heading.textContent = "星图工坊 ｜ 压缩候选对照";
    document.body.append(heading);
    const note = document.createElement("p");
    note.textContent =
      "每组左侧为正式模型，右侧为 KTX2 候选。相同视角、材质、光源与离屏尺寸。";
    document.body.append(note);
    const grid = document.createElement("div");
    grid.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:12px";
    document.body.append(grid);
    for (const node of candidate.children) {
      const reference = scenery.getObjectByName(node.name);
      if (!reference) throw Error("missing source");
      let err = 0,
        pixels = 0,
        alphaDifference = 0;
      const card = document.createElement("div");
      card.style.cssText =
        "border-radius:12px;padding:12px;display:grid;grid-template-columns:1fr 1fr;background:linear-gradient(#294853,#1a3644)";
      grid.append(card);
      const title = document.createElement("b");
      title.textContent = node.name;
      title.style.cssText = "grid-column:1/-1;color:#ffdfaf";
      card.append(title);
      for (const angle of [0.61, 2.9]) {
        const images = [reference, node].map((m) => {
          preview.draw(m, angle, 0.38);
          if (angle === 0.61) {
            const img = document.createElement("img");
            img.src = canvas.toDataURL();
            img.width = 166;
            img.height = 166;
            img.style.cssText = "justify-self:center";
            card.append(img);
          }
          return canvas.getContext("2d").getImageData(0, 0, 192, 192).data;
        });
        const [a, b] = images;
        for (let i = 0; i < a.length; i += 4) {
          if (!(a[i + 3] || b[i + 3])) continue;
          pixels++;
          for (let channel = 0; channel < 3; channel++)
            err += Math.abs(a[i + channel] - b[i + channel]);
          if (a[i + 3] !== b[i + 3]) alphaDifference++;
        }
      }
      const mean = Math.round((err / Math.max(1, pixels * 3)) * 1000) / 1000;
      const value = document.createElement("div");
      value.style.cssText = "font-size:12px;grid-column:1/-1;color:#acd3d2";
      value.textContent =
        "双视角 RGB 平均绝对误差 " +
        mean +
        " / 255 · 透明度变化 " +
        alphaDifference +
        " 像素";
      card.append(value);
      out.push({ name: node.name, pixels, mean, alphaDifference });
    }
    preview.dispose();
    await Promise.all(Array.from(document.images).map((img) => img.decode()));
    return out;
  });
  assert.equal(metrics.length, doc.nodes.length);
  for (const entry of metrics) {
    assert.ok(entry.pixels > 100, entry.name);
    console.log(
      entry.name,
      entry.pixels,
      "visible px | RGB MAE",
      entry.mean,
      "/255 | alpha changes",
      entry.alphaDifference,
    );
  }
  if (process.env.E09_SHOT)
    await page.screenshot({ path: process.env.E09_SHOT, fullPage: true });
  console.log(
    "PASS SwiftShader rendered every original/candidate pair at two angles, not artistic or device approval.",
  );
});
