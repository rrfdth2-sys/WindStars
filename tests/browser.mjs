import { chromium } from "playwright";
import { createServer } from "vite";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";

export async function withBrowser(run, options = {}) {
  const server = await createServer({
    logLevel: "error",
    server: {
      port: 0,
      host: "127.0.0.1",
      hmr: false,
      watch: null,
      fs: { strict: true },
    },
    plugins: [
      {
        name: "test-bootstrap",
        configureServer(s) {
          s.middlewares.use("/__blank", (_, res) => {
            res.setHeader("Content-Type", "text/html");
            res.end(
              '<!doctype html><meta charset="utf-8"><script type="module" src="/@vite/client"></script><link rel="icon" href="data:,">',
            );
          });
        },
      },
    ],
  });
  await server.listen();
  const baseURL = "http://127.0.0.1:" + server.httpServer.address().port;
  let browser;
  try {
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
      baseURL,
      viewport: { width: 844, height: 390 },
      isMobile: true,
      hasTouch: true,
      ...options,
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e);
    });
    page.on("console", (m) => {
      if (m.type() === "error") {
        errors.push(m.text());
        console.error(m.text().slice(-500));
      }
    });
    page.setDefaultTimeout(60000);
    // Software WebGL shader compilation can outlast initial navigation.
    if (process.env.WS_NAV_TIMEOUT)
      page.setDefaultNavigationTimeout(Number(process.env.WS_NAV_TIMEOUT));
    mkdirSync("v03-shots", { recursive: true });
    const result=await run(page, context, baseURL, browser);
    assert.deepEqual(errors, []);
    return result;
  } finally {
    await browser?.close();
    await server.close();
  }
}
export async function manual(page) {
  await page.addInitScript(() => {
    const original = window.requestAnimationFrame;
    window.requestAnimationFrame = (f) =>
      f.name === "animate" ? (window.tick = f) : original(f);
  });
}
export async function ready(page) {
  await page.waitForFunction(() => window.debug && window.tick ||
    document.querySelector("#loading")?.textContent.includes("加载失败"), null, { timeout: 120000 });
  if(!await page.evaluate(()=>!!window.debug&&!!window.tick))
    throw Error(await page.locator("#loading").textContent());
  await page.evaluate(() => tick(performance.now()));
  await page.waitForFunction(() => document.body.dataset.ready === "1");
}
export async function steps(page, n) {
  return page.evaluate((n) => {
    for (let i = 0; i < n; i++) debug.simulate(1 / 60);
    return { ...debug.stats(), ...debug.p };
  }, n);
}
export async function snap(page, name) {
  await page.evaluate(() => tick(performance.now()));
  await page.screenshot({ path: "v03-shots/" + name + ".png", timeout: 90000 });
}
