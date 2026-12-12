import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
});
const mobile = !!process.env.MOBILE;
let page = await b.newPage({
  viewport: mobile ? { width: 844, height: 390 } : { width: 1160, height: 720 },
  hasTouch: mobile,
  isMobile: mobile,
});
let errors = [];
page.on("pageerror", (e) => {
  errors.push(e.message);
  console.log(e);
});
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
  console.log(m.text().slice(-1400));
});
await page.addInitScript(() => {
  const raf = window.requestAnimationFrame;
  window.requestAnimationFrame = (fn) =>
    fn.name === "animate" ? (window.tick = fn) : raf(fn);
});
const step = (n) =>
  page.evaluate((n) => {
    for (let i = 0; i < n; i++) debug.simulate(1 / 60);
    let { game, p } = debug;
    return {
      ...debug.stats(),
      x: p.x,
      y: p.y,
      z: p.z,
      h: debug.ground(p.x, p.z),
      fly: game.fly,
      ice: game.iceTime,
      hp: game.health,
    };
  }, n);
async function shot(name) {
  console.log(
    name,
    await page.evaluate(() => {
      tick(performance.now() + 100);
      const gl = debug.renderer.getContext();
      const data = new Uint8Array(48 * 48 * 4);
      gl.readPixels(
        (gl.drawingBufferWidth >> 1) - 24,
        (gl.drawingBufferHeight >> 1) - 24,
        48,
        48,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        data,
      );
      if (new Set(data).size < 6) throw Error("Blank frame after render");
      return [debug.stats(), debug.camera.position, debug.renderer.info.render];
    }),
  );
  await page.screenshot({
    path: (process.env.SHOTS_DIR ?? "shots") + "/" + name + ".png",
    timeout: 100000,
  });
}
const warp = (x, z, y) =>
  page.evaluate(
    ([x, z, y]) => debug.game.warp(x, y ?? debug.ground(x, z), z, 0),
    [x, z, y],
  );
try {
  await page.goto("http://127.0.0.1:3100/", { timeout: 100000 });
  await page.waitForFunction(
    () => window.tick || document.body.innerText.includes("加载失败"),
    null,
    { timeout: 60000 },
  );
  console.log(
    await page.evaluate(() => [
      !!window.tick,
      document.querySelector("#loading")?.innerText,
    ]),
  );
  if (!(await page.evaluate(() => !!window.tick))) throw Error("load failed");
  console.log(await step(90));
  await shot(mobile ? "touch" : "vista");
  await page.keyboard.press("m");
  await page.screenshot({ path: (process.env.SHOTS_DIR ?? "shots") + "/atlas.png" });
  await page.keyboard.press("Escape");
  if (!mobile) {
    await page.mouse.wheel(0, -730);
    await page.mouse.move(40, 413);
    await page.mouse.down({ button: "right" });
    await page.mouse.move(668, 419);
    await page.mouse.up({ button: "right" });
    await shot("face");
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
