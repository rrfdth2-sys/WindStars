import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium } from "playwright";

const origin = "https://appassets.androidplatform.net";
const metaPath = "/__windstars_installed_build.json";
const web = "https://windstars-version-test.example";
const aapt2 = resolve(process.env.BUILD_TOOLS_DIR ?? "", "aapt2");
const inputs = process.argv.slice(2).map((p) => resolve(p));
assert.equal(inputs.length, 2, "Supply two isolated unsigned APKs with different versionName and versionCode");
const tmp = mkdtempSync(join(tmpdir(), "ws-apk-version-"));
const result = [];
let browser;
try {
  const builds = inputs.map((apk, index) => {
    const dir = join(tmp, String(index));
    mkdirSync(dir);
    execFileSync("unzip", ["-q", apk, "assets/*", "-d", dir]);
    const dump = execFileSync(aapt2, ["dump", "badging", apk], { encoding: "utf8" });
    const m = dump.match(/^package: name='art\.windstars\.realm\.release' versionCode='(\d+)' versionName='([^']+)'/);
    assert(m, dump.split("\n")[0]);
    return { dir: join(dir, "assets"), metadata: { versionCode: +m[1], versionName: m[2] } };
  });
  assert.notEqual(builds[0].metadata.versionCode, builds[1].metadata.versionCode);
  assert.notEqual(builds[0].metadata.versionName, builds[1].metadata.versionName);
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const types = { html: "text/html", js: "application/javascript", css: "text/css", json: "application/json", wasm: "application/wasm", glb: "model/gltf-binary", ktx2: "image/ktx2", png: "image/png", gltf: "model/gltf+json" };
  async function run(build, where, kind, width) {
    const context = await browser.newContext({ viewport: { width, height: 490 }, hasTouch: true, isMobile: true, serviceWorkers: "block" });
    try {
      let reads = 0;
      await context.route("**/*", async (route) => {
        const url = new URL(route.request().url());
        assert.equal(url.origin, where);
        if (url.pathname === metaPath) {
          ++reads;
          assert.equal(route.request().method(), "GET");
          if (kind === "missing") return route.fulfill({ status: 404, body: "Missing" });
          const body = kind === "invalid" ? { versionName: "<b>bogus</b>", versionCode: "23" } : build.metadata;
          return route.fulfill({ json: body, headers: { "Cache-Control": "no-store" } });
        }
        const path = url.pathname.slice(1);
        return route.fulfill({ body: readFileSync(join(build.dir, path)), contentType: types[path.split(".").at(-1)] ?? "application/octet-stream" });
      });
      const page = await context.newPage();
      page.setDefaultTimeout(120000);
      await page.goto(where + "/index.html");
      await page.waitForFunction(() => document.body.dataset.ready === "1");
      assert.equal(await page.evaluate(() => typeof window.debug), "undefined");
      await page.tap("#settings");
      const expected = where === web ? "网页版" : kind === "valid" ? `版本 ${build.metadata.versionName} · B${build.metadata.versionCode}` : "安装版本不可用";
      await page.waitForFunction(text => document.querySelector("#installed-build")?.textContent === text, expected);
      const ui = await page.evaluate(() => {
        const row = document.querySelector("#installed-build");
        const dialog = document.querySelector("dialog");
        const r = row.getBoundingClientRect(), d = dialog.getBoundingClientRect();
        return { open: dialog.open, fits: r.left >= d.left && r.right <= d.right && r.right <= document.documentElement.clientWidth && row.scrollWidth <= row.clientWidth + 1,
          height: r.height, viewport: document.documentElement.clientWidth, optionsAvailable: (document.querySelector("#quality").getBoundingClientRect().height > 0) };
      });
      assert(ui.open && ui.fits && ui.height > 0 && ui.optionsAvailable, JSON.stringify(ui));
      await page.tap("#close");
      assert.equal(await page.locator("dialog").evaluate(d => d.open), false);
      assert.equal(reads, where === web ? 0 : 1);
      result.push({ kind, where, expected, reads, mockedNativeMetadataFromApk: where === origin && kind === "valid", ...ui });
    } finally { await context.close(); }
  }
  await run(builds[0], origin, "valid", 320);
  await run(builds[1], origin, "valid", 700);
  await run(builds[0], origin, "missing", 320);
  await run(builds[0], origin, "invalid", 320);
  await run(builds[0], web, "web", 320);
  console.log(JSON.stringify({ result, androidHandset: "NOT RUN", nativePackageManagerResponse: "simulated from exact compiled APK manifest" }, null, 2));
} finally {
  await browser?.close();
  rmSync(tmp, { recursive: true, force: true });
}
