import { chromium } from "playwright";
import { preview } from "vite";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const root = resolve(process.argv[2] || "v03-shots/liyue"),
  out = root + "/shots";
mkdirSync(out, { recursive: true });
const server = await preview({
  configFile: false,
  build: { outDir: root + "/viewer" },
  preview: { host: "127.0.0.1", port: 0 },
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1248, height: 1080 },
    hasTouch: true,
  });
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on("pageerror", (e) => {
    console.error(e.message);
    errors.push(e.message);
  });
  page.on("console", (msg) => {
    if (msg.type() === "error") console.error(msg.text().slice(-500));
  });
  const destination = new URL(server.resolvedUrls.local[0]);
  if (process.env.STRIDE) destination.searchParams.set("view", "strideLeft");
  await page.goto(destination.href);
  await page.waitForSelector("#status", { state: "hidden", timeout: 120000 });
  const capture = () =>
    page.locator("canvas").evaluate((c) => c.toDataURL("image/png"));
  const firstStride = process.env.STRIDE ? await capture() : null;
  if (firstStride)
    assert.equal(
      await page.locator("canvas").getAttribute("data-view"),
      "strideLeft",
    );
  for (const id of (
    process.env.VIEWS ||
    "front left back portrait faceTurn eyes cheek opposite knee handR palmR grip fingers sword tail boot sleeve dress profile right turn rear horn braid hand palmL"
  ).split(" ")) {
    await page.click("#" + id);
    await page.waitForFunction(
      (id) => document.querySelector("canvas").dataset.view === id,
      id,
    );
    const pixels = await page
      .locator("canvas")
      .evaluate((c) => c.toDataURL("image/png"));
    writeFileSync(
      out + "/" + id + ".png",
      Buffer.from(pixels.split(",")[1], "base64"),
    );
    console.log(id);
  }
  if (firstStride) {
    await page.tap("#flexion");
    const deep = await capture();
    assert.notEqual(deep, firstStride);
    await page.tap("#legs");
    const rest = await capture();
    assert.notEqual(rest, firstStride);
    await page.tap("#strideLeft");
    assert(
      (await capture()) === firstStride,
      "stride inspection changed on restore",
    );
    await page.tap("#legs");
    assert((await capture()) === rest, "leg pose leaked into standing view");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.tap("#strideLeft");
    await page.screenshot({ path: out + "/mobile-stride.png" });
    await page.tap("#flexion");
    await page.screenshot({ path: out + "/mobile-flexion.png" });
    console.log("PASS stride deep link, touch restore and narrow viewport");
  }
  if (process.env.DETAILS) {
    assert.deepEqual(errors, []);
    console.log("PASS selected model views, no page errors");
  } else {
    await page.click("#portrait");
    const expressions = new Set();
    for (const name of [
      "neutral",
      "smile",
      "curious",
      "focus",
      "delight",
      "wink",
    ]) {
      await page.selectOption("#expression", name);
      const data = await page
        .locator("canvas")
        .evaluate((c) => c.toDataURL("image/png"));
      expressions.add(data);
      writeFileSync(
        out + "/face-" + name + ".png",
        Buffer.from(data.split(",")[1], "base64"),
      );
      console.log("face", name);
    }
    assert.equal(expressions.size, 6);
    await page.selectOption("#expression", "neutral");
    const box = await page.locator("#gaze").boundingBox();
    for (const [id, f] of [
      ["left", 0.04],
      ["right", 0.96],
    ]) {
      await page.touchscreen.tap(
        box.x + box.width * f,
        box.y + box.height * 0.5,
      );
      const data = await page.locator("canvas").evaluate((c) => c.toDataURL());
      expressions.add(data);
      writeFileSync(
        out + "/look-" + id + ".png",
        Buffer.from(data.split(",")[1], "base64"),
      );
    }
    assert.equal(expressions.size, 8);
    await page.locator("#gaze").press("Home");
    await page.click("#eyes");
    const bitmap = () =>
      page.locator("canvas").evaluate((c) => c.toDataURL("image/png"));
    const opened = await bitmap();
    await page.locator("#blink").fill("47");
    const half = await bitmap();
    await page.click("#lids");
    const shut = await bitmap();
    assert.notEqual(opened, half);
    assert.notEqual(half, shut);
    for (const [label, data] of [
      ["half", half],
      ["shut", shut],
    ]) {
      writeFileSync(
        out + "/" + label + ".png",
        Buffer.from(data.split(",")[1], "base64"),
      );
    }
    await page.click("#profile");
    const profile = await bitmap();
    writeFileSync(
      out + "/profileShut.png",
      Buffer.from(profile.split(",")[1], "base64"),
    );
    await page.click("#lids");
    await page.click("#eyes");
    assert.equal(
      (await bitmap()) === opened,
      true,
      "lid reset differs from open pose",
    );
    console.log("PASS blink scrub, closure, profile and reset");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.tap("#front");
    await page.screenshot({ path: out + "/mobile.png" });
    await page.tap("#hand");
    const turn = await page.locator("canvas").evaluate((c) => {
      const first = c.toDataURL();
      c.dispatchEvent(new WheelEvent("wheel", { deltaY: 180 }));
      return first !== c.toDataURL();
    });
    assert(turn);
    assert.deepEqual(errors, []);
    console.log("PASS narrow viewport, image changed on zoom, no page errors");
  }
} finally {
  await browser.close();
  server.httpServer.close();
}
