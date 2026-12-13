import { preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const moon = !!process.env.STRATA;
const extra = !!process.env.S2X;
const pkg = extra
  ? "windstars.aurora-garden"
  : moon
    ? "windstars.moon-spire"
    : "windstars.cloudridge-inn";
const server = await preview({
  preview: { port: 4187, strictPort: true, host: "127.0.0.1" },
});
let b;
try {
  b = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    args: [
      ...(process.env.WS_BROWSER_SANDBOX ? [] : ["--no-sandbox"]),
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
    ],
  });
  const c = await b.newContext({
    viewport: { width: 740, height: 380 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await c.newPage();
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const ready = async () => {
    await page.waitForFunction(() => document.body.dataset.ready === "1");
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    assert(
      await page.evaluate(
        () =>
          !document
            .querySelector("#world")
            .getContext("webgl2")
            .isContextLost(),
      ),
    );
  };
  const open = async () => {
    await page.tap("#settings");
    if (!(await page.locator("#content").evaluate((d) => d.open)))
      await page.tap("#content summary");
  };
  const commit = async () => {
    await Promise.all([
      page.waitForEvent("load"),
      page.tap("[data-action=confirm]"),
    ]);
    await ready();
  };
  await page.goto("http://127.0.0.1:4187/");
  await ready();
  console.log("PASS release base and SW activated");
  await c.setOffline(true);
  await page.reload();
  await ready();
  console.log("PASS release shell offline reload");
  await open();
  await page.setInputFiles(
    "#packFile",
    `updates/${pkg}-${extra ? "0.3.4" : "0.3.1"}.wind.json`,
  );
  await commit();
  await open();
  assert.equal(
    await page.locator("[data-action=travel]").count(),
    !extra && moon ? 2 : 1,
  );
  console.log("PASS install and restart offline", pkg);
  await page.reload();
  await ready();
  await open();
  assert.equal(await page.locator(`[data-pack="${pkg}"]`).count(), 1);
  console.log("PASS installed namespace offline persistence");
  await page.tap("[data-action=remove]");
  await commit();
  assert.equal(await page.locator("[data-pack]").count(), 0);
  console.log("PASS offline return to permanent map");
  assert.deepEqual(errors, []);
} finally {
  await b?.close();
  server.httpServer.close();
}
