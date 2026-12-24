// Exercise the release bundle on the exact offline WebView origin. A Vite
// localhost test cannot cover the Android-only module initialization path.
import { exploreOffline } from "./c03-explore-offline.mjs";
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const [apk, dir] = process.argv.slice(2);
assert(apk && dir, "node tests/c03-apk-boot.mjs file.apk output-dir");
const field = /WindStars-Explore-R23(?:\.\d+)?\.apk$/i.test(apk);
const release = apk.match(/-R(\d+(?:\.\d+)?)\.apk$/i)?.[1] || "19";
const revision = Number(release);
mkdirSync(dir, { recursive: true });
const root = "https://appassets.androidplatform.net/";
const files = new Map(
  execFileSync("unzip", ["-Z1", apk], { encoding: "utf8" })
    .split("\n")
    .filter((s) => s.startsWith("assets/") && !s.endsWith("/"))
    .map((s) => [
      s.slice(7),
      execFileSync("unzip", ["-p", apk, s], { maxBuffer: 32 << 20 }),
    ]),
);
const mime = {
  html: "text/html",
  css: "text/css",
  js: "application/javascript",
  glb: "model/gltf-binary",
  wasm: "application/wasm",
  ktx2: "image/ktx2",
  json: "application/json",
};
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
    isMobile: true,
    hasTouch: true,
    viewport: { width: 844, height: 390 },
    serviceWorkers: "block",
  });
  const errors = [],
    misses = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log("PAGE ERROR", e.message.slice(0, 180));
  });
  page.on("console", (msg) => {
    if (msg.type() === "error") console.log("ERROR", msg.text().slice(0, 160));
  });
  await page.route("**/*", (route) => {
    const url = route.request().url();
    const name = url.slice(root.length);
    if (!url.startsWith(root)) {
      misses.push(url);
      return route.abort();
    }
    if (name === "__windstars_installed_build.json")
      return route.fulfill({
        json: {
          versionName: "0.4.0-R" + release,
          versionCode: field ? 24 : revision === 22.1 ? 23 : revision,
        },
      });
    if (!files.has(name)) {
      misses.push(name);
      return route.fulfill({ status: 404, body: "Missing" });
    }
    console.log("GET", name);
    return route.fulfill({
      contentType: mime[name.split(".").at(-1)] || "application/octet-stream",
      body: files.get(name),
    });
  });
  if (field)
    await page.addInitScript(() => {
      if (!localStorage.getItem("windstars.save.2"))
        localStorage.setItem("windstars.save.2", "unrelated");
    });
  await page.goto(root + "index.html", {
    waitUntil: "domcontentloaded",
    timeout: 120000,
  });
  if (process.env.BASELINE) {
    await page.waitForTimeout(1800);
    const loading = await page
      .locator("#loading")
      .textContent({ timeout: 6000 });
    console.log("R18 splash", loading);
    assert(errors.some((s) => s.includes("正式矿道数据缺失")));
    assert(loading.includes("正在唤醒星海"));
    await page.screenshot({ path: dir + "/before.png" });
    console.log("PASS reproduced R18 failure before boot");
  } else {
    await page.waitForFunction(
      () =>
        document.body.dataset.ready === "1" ||
        document.querySelector("#loading")?.textContent.includes("加载失败"),
      null,
      { timeout: 300000 },
    );
    assert.equal(await page.locator("#loading").count(), 0);
    if (field) {
      await exploreOffline(page, dir, release);
      assert.deepEqual(errors, []);
      assert.deepEqual(misses, []);
      console.log("PASS no page errors or unpackaged requests");
    } else {
      assert.equal(await page.locator("#name").textContent(), "云上演武场");
      await page.screenshot({ path: dir + "/play.png", timeout: 90000 });
      console.log(
        "PASS first rendered frame",
        await page.locator("#en").innerText(),
      );
      await page.locator("#attack").tap({ timeout: 60000 });
      await page.waitForFunction(
        () => document.querySelector("#en")?.textContent.includes("命中 1"),
        null,
        { timeout: 90000 },
      );
      console.log("PASS touch attack hit");
      await page.locator("#home").tap({ timeout: 60000 });
      await page.waitForFunction(
        () => document.querySelector("#en")?.textContent.includes("命中 0"),
        null,
        { timeout: 60000 },
      );
      console.log("PASS home reset");
      if (revision >= 20) {
        await page.locator("#Q").tap({ timeout: 60000 });
        await page.waitForFunction(
          () => document.querySelector("#en")?.textContent.includes("命中 1"),
          null,
          { timeout: 90000 },
        );
        console.log("PASS packaged touch lunge hit");
      }
      if (revision >= 22) {
        const cue = (text) =>
          page.waitForFunction(
            (expected) =>
              document.querySelector("#en")?.textContent.includes(expected),
            text,
            { timeout: 180000 },
          );
        await page.locator("#climb-trial").tap({ timeout: 60000 });
        await cue("朝墙");
        assert.equal(await page.locator("#name").textContent(), "凌云壁");
        await page.screenshot({ path: dir + "/wall.png", timeout: 90000 });
        const session = await page.context().newCDPSession(page);
        const stick = await page.locator("#stick").boundingBox();
        await session.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [
            {
              id: 1,
              x: stick.x + stick.width / 2,
              y: stick.y + stick.height * 0.14,
            },
          ],
        });
        try {
          await cue("正在攀爬");
          assert.equal(await page.locator("#jump").textContent(), "蹬");
          await cue("翻上平台");
          await cue("已登顶");
        } finally {
          await session.send("Input.dispatchTouchEvent", {
            type: "touchEnd",
            touchPoints: [],
          });
        }
        await page.screenshot({ path: dir + "/summit.png", timeout: 90000 });
        await page.locator("#home").tap({ timeout: 60000 });
        await cue("命中 0");
        console.log(
          "PASS packaged touch approach, climb, mantle, summit, return",
        );
      }
      assert.deepEqual(errors, []);
      assert.deepEqual(misses, []);
    }
  }
} finally {
  await browser.close();
}
