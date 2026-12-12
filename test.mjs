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
  const check = (k, v) => {
    console.log(v ? "PASS" : "FAIL", k);
    if (!v) errors.push(k);
  };
  const press = (k) => page.keyboard.press(k);
  const read = (fn) => page.evaluate(fn);
  async function scene(name) {
    if (!process.env.FAST) await shot(name);
  }
  await step(30);
  if (mobile) {
    await scene("mobile");
    const c = await page.context().newCDPSession(page);
    for (let type of ["touchStart", "touchMove"])
      await c.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: [{ x: 87, y: type === "touchStart" ? 303 : 260 }],
      });
    check("touch walk", (await step(90)).z < 111);
    await c.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await page.tap("#jump");
    check("touch jump", (await step(11)).air);
    await page.tap("#jump");
    check("touch glide", (await step(8)).glide);
    await page.tap("#E");
    check("touch E", (await step(8)).anim === "wind");
    await page.tap("#R");
    check("touch R", (await step(15)).fly);
    await page.tap("#photo");
    check("touch photo", (await step(1)).lens);
    await page.tap("#hide");
    check("hide controls", await page.locator("#touch").isHidden());
  } else {
    await scene("meadow");
    await page.keyboard.down("Shift");
    await page.keyboard.down("w");
    let run = await step(155);
    console.log(run);
    check("W+Shift", run.z < 98 && run.energy < 1);
    await page.keyboard.up("Shift");
    await page.keyboard.up("w");
    await step(42);
    await press("Space");
    let jump = await step(20);
    console.log(jump);
    check("jump", jump.air && jump.vy > 0);
    await press("Space");
    check("glide", (await step(20)).glide);
    await press("Space");
    let land = await step(168);
    console.log(land);
    check("landing", !land.air && Math.abs(land.y - land.h) < 0.31);
    await warp(-15, 72);
    check("lake", (await step(30)).open.includes(1));
    await press("m");
    await page.locator("#journey button").first().click();
    check("teleport", (await step(12)).z > 114);
    await warp(28, 6, 0);
    let lift = await step(221);
    console.log(lift);
    check("lift", lift.y > 42);
    await page.keyboard.down("w");
    await step(90);
    await page.keyboard.up("w");
    let isle = await step(1150);
    console.log(isle);
    check("island", Math.abs(isle.y - 36) < 0.1);
    await warp(34, -10, 36);
    check("ruin", (await step(12)).open.includes(2));
    await warp(-24, 92);
    await page.keyboard.down("w");
    let wall = await step(74);
    await page.keyboard.up("w");
    console.log(wall);
    check("windmill collision", wall.z >= 89 && wall.z < 91);
    await press("e");
    let launch = await step(8);
    check(
      "wind launch",
      launch.vy > 6 && (await read(() => debug.game.mill > 0)),
    );
    await press("e");
    await step(18);
    check("E cooldown", await read(() => debug.game.cd.E < 4.7));
    await warp(0, 115);
    await step(30);
    for (let i = 1; i <= 4; i++) {
      await page.mouse.click(530, 380);
      let s = await step(6);
      check("combo " + i, s.anim === "slash" + i);
      await step([0, 22, 24, 26, 36][i]);
    }
    await page.mouse.down();
    await step(36);
    await page.mouse.up();
    check("charged", (await step(7)).anim === "heavy");
    await step(62);
    await press("x");
    check("dodge", (await step(5)).anim === "dodge");
    await step(35);
    await warp(0, 55, 0);
    let water = await step(105);
    console.log(water);
    check("water", water.anim === "swim");
    await press("q");
    let cast = await step(46);
    check("frost", cast.anim === "frost");
    await scene("frost");
    let ice = await step(128);
    console.log(ice);
    check("standing on ice", ice.ice > 0 && ice.y > 0.08 && !ice.air);
    await step(800);
    check("melt", await read(() => !debug.game.ice.visible && debug.game.swim));
    await press("r");
    await page.keyboard.down("Space");
    let fly = await step(145);
    await page.keyboard.up("Space");
    console.log(fly);
    check("flight ascent", fly.fly && fly.y > 15);
    await page.keyboard.down("w");
    await step(49);
    await page.keyboard.up("w");
    await scene("flight");
    await page.keyboard.down("Shift");
    let dive = await step(39);
    await page.keyboard.up("Shift");
    check("dive", dive.y < fly.y);
    await press("r");
    check("end flight", !(await step(3)).fly);
    await warp(-144, -12);
    check("forest", (await step(20)).open.includes(4));
    await page.evaluate(() => {
      const g = debug.game;
      g.warp(-144, debug.ground(-144, -20), -20, 0);
    });
    await press("f");
    await step(2);
    check("moon gate", await read(() => debug.game.valley.opened));
    await warp(130, -142);
    check("peak", (await step(15)).open.includes(3));
    await warp(38, 86);
    check("town", (await step(20)).open.includes(5));
    await warp(107, 30);
    await step(40);
    console.log("bridge", await step(1));
    await warp(38, 86);
    await step(20);
    await page.click("#settings");
    await page.selectOption("#quality", { index: 2 });
    await page.locator("#sun").evaluate((e) => {
      e.value = 16.86;
      e.dispatchEvent(new Event("input"));
    });
    await page.click("#close");
    await scene("town");
    await press("p");
    check("camera", (await step(4)).lens);
    await press("h");
    check("photo UI", await page.locator("#camera").isHidden());
    await press("h");
    await press("p");
    await page.click("#settings");
    await page.selectOption("#quality", { index: 3 });
    await page.selectOption("#weather", { index: 2 });
    await page.click("#close");
    await scene("rain");
    console.log(await step(0));
    await warp(6, 112);
    await step(26);
    const motion = await read(() => {
      const { game, phys } = debug;
      const { body } = phys.props[0],
        p = game.p;
      body.setTranslation({ x: p.x, y: p.y + 1, z: p.z - 1 }, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      game.press("F");
      debug.simulate(1 / 60);
      return body.linvel();
    });
    console.log(motion);
    check("prop impulse", Math.hypot(motion.x, motion.z) > 1);
    await warp(0, 115);
    await step(50);
    await read(() => {
      let g = debug.game,
        f = g.foes[0];
      f.root.position.copy(g.p);
      f.root.position.y++;
      f.root.position.z -= 2;
      f.home.copy(f.root.position);
      f.delay = 2;
      f.hp = 55;
      f.root.visible = true;
    });
    await page.mouse.click(527, 365);
    await step(15);
    check("hit connects", await read(() => debug.game.foes[0].hp < 55));
    await step(180);
    check("enemy retaliation", await read(() => debug.game.health < 100));
    await warp(0, 115, 34);
    await step(5);
    await page.mouse.click(526, 359);
    check("plunge", (await step(4)).anim === "plunge");
    await step(90);
    await warp(107, 33);
    await step(30);
    check("bridge region", (await step(0)).open.includes(6));
    await page.keyboard.down("w");
    let crossed = await step(430);
    await page.keyboard.up("w");
    console.log("crossed", crossed);
    check("walk bridge", crossed.z < 5 && crossed.y > 3);
    check("collect", crossed.found.length > 0);
    check("all regions", crossed.open.length === 7);
    check(
      "stored",
      await read(
        () =>
          JSON.parse(localStorage.getItem("wind-stars-v1")).open.length === 7,
      ),
    );
    check(
      "bounded physics tiles",
      await read(() => debug.phys.chunks.size === 9),
    );
    await page.click("#settings");
    await page.selectOption("#quality", { index: 1 });
    await page.selectOption("#weather", { index: 0 });
    await page.locator("#sun").evaluate((e) => {
      e.value = 20.2;
      e.dispatchEvent(new Event("input"));
    });
    await page.click("#close");
    await warp(-144, -12);
    await step(15);
    await scene("grove");
    await page.keyboard.press("m");
    await page.locator("#journey button").nth(3).click();
    await page.click("#settings");
    await page.locator("#sun").evaluate((e) => {
      e.value = 17.55;
      e.dispatchEvent(new Event("input"));
    });
    await page.click("#close");
    await page.keyboard.press("h");
    await scene("peak");
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
