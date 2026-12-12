import { preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4173, strictPort: true },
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
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.addInitScript(() => {
    const original = window.requestAnimationFrame;
    window.times = [];
    window.requestAnimationFrame = (fn) =>
      original((t) => {
        fn(t);
        window.times.push(performance.now());
      });
  });
  await page.goto("http://127.0.0.1:4173/", { timeout: 120000 });
  await page.keyboard.down("w");
  await page.waitForFunction(
    () => !document.getElementById("loading") && window.times.length >= 12,
    null,
    {
      timeout: 150000,
      polling: 300,
    },
  );
  await page.keyboard.up("w");
  const result = await page.evaluate(() => {
    const gl = document.querySelector("#world").getContext("webgl2");
    return {
      hour: document.querySelector("#hour").textContent,
      lost: gl.isContextLost(),
      frames: times.length,
      msPerFrame: (times[11] - times[2]) / 9,
    };
  });
  console.log(result, errors);
  assert(result.hour && !result.lost);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.httpServer.close();
}
