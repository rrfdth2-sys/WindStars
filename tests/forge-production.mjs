// Black-box production checks on the exact web output. No dev-module imports
// or debug API and no access to the user's browser or real saves.
import { preview } from "vite";
import { chromium } from "playwright";
import { readFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { createHash } from "node:crypto";
import { auditCore } from "../tools/e09-pack.mjs";
import assert from "node:assert/strict";
const [, , root, content] = process.argv;
if (!root || !content)
  throw Error("node tests/forge-production.mjs <delivery-dir> <.wind.json>");
const outDir = resolve(root, "web"),
  report = JSON.parse(readFileSync(join(root, "delivery.json")));
const pack = JSON.parse(readFileSync(content))["manifest.json"].packId;
for (const [file, hash] of Object.entries(report.compiled.tree)) {
  assert.equal(
    createHash("sha256")
      .update(readFileSync(join(outDir, file)))
      .digest("hex"),
    hash,
    file,
  );
}
console.log("PASS delivery tree", auditCore(outDir));
mkdirSync("v03-shots", { recursive: true });
const host = await preview({
  build: { outDir },
  preview: { host: "127.0.0.1", port: 0, open: false },
});
let browser;
try {
  const base = "http://127.0.0.1:" + host.httpServer.address().port + "/";
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    args: [
      ...(process.env.WS_BROWSER_SANDBOX ? [] : ["--no-sandbox"]),
      ...(process.env.WS_GPU
        ? []
        : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]),
    ],
  });
  const context = await browser.newContext({
    viewport: { width: 850, height: 430 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage(),
    errors = [];
  page.setDefaultTimeout(120000);
  page.on("pageerror", (e) => {
    console.error(e);
    errors.push(e.message);
  });
  page.on("console", (m) => {
    if (m.type() === "error") {
      console.error(m.text());
      errors.push(m.text());
    }
  });
  async function ready() {
    await page.waitForFunction(
      () =>
        document.body.dataset.ready === "1" ||
        document.getElementById("loading")?.textContent.includes("失败"),
    );
    assert.equal(
      await page.evaluate(() => document.body.dataset.ready),
      "1",
      await page
        .locator("#loading")
        .textContent({ timeout: 250 })
        .catch(() => ""),
    );
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    assert(
      await page.evaluate(
        () =>
          !window.debug &&
          !document
            .querySelector("#world")
            .getContext("webgl2")
            .isContextLost(),
      ),
    );
    return page.locator("#name").textContent();
  }
  const settings = async () => {
    await page.tap("#settings");
    if (!(await page.locator("#content").evaluate((n) => n.open)))
      await page.tap("#content summary");
  };
  const accept = async () => {
    await Promise.all([
      page.waitForEvent("load"),
      page.tap("[data-action=confirm]"),
    ]);
    return ready();
  };
  // The editor snapshot is deliberately invalid: the production build must
  // not parse it or allow external content to select trial geometry.
  await page.addInitScript(() =>
    sessionStorage.setItem("windstars.studio.trial.2", "not a project"),
  );
  await page.goto(base + "?studio=2");
  const ordinary = await ready();
  assert.match(ordinary, /风语草原/);
  console.log("PASS regular start & ignored editor snapshot", ordinary);
  const touring = report.showcase[0];
  await page.goto(base + touring.hash);
  assert.equal(await ready(), touring.title);
  const original = await page.evaluate(() =>
    localStorage.getItem("windstars.save.2"),
  );
  assert(original);
  await page.screenshot({ path: "v03-shots/forge-04-mobile.png" });
  console.log(
    "PASS production showcase",
    touring.title,
    "real WebGL2, no debug",
  );
  await context.setOffline(true);
  await page.reload();
  assert.equal(await ready(), touring.title);
  console.log("PASS service-worker offline reload + isolated region save");
  await settings();
  await page.setInputFiles("#packFile", content);
  await accept();
  await settings();
  assert.equal(await page.locator("[data-action=travel]").count(), 1);
  assert.equal(await page.locator('[data-pack="' + pack + '"]').count(), 1);
  await page.tap("[data-action=travel]");
  await page.waitForFunction(() =>
    document.querySelector("#name")?.textContent.includes("望灯台"),
  );
  console.log("PASS offline declarative pack install + real travel", pack);
  await page.screenshot({ path: "v03-shots/forge-05-pack.png" });
  await page.reload();
  await ready();
  await settings();
  assert.equal(await page.locator('[data-pack="' + pack + '"]').count(), 1);
  await page.tap("[data-action=remove]");
  await accept();
  await settings();
  assert.equal(await page.locator("[data-pack]").count(), 0);
  const stable = await page.evaluate(() =>
    localStorage.getItem("windstars.save.2"),
  );
  assert.equal(stable, original);
  assert.deepEqual(errors, []);
  console.log(
    "PASS offline persistence, uninstall, save isolation and empty console error list",
  );
} finally {
  await browser?.close();
  await host.close();
}
