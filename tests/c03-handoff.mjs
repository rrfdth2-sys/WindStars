import { loadForge } from "../tools/forge-loader.mjs";
import { withBrowser, manual } from "./browser.mjs";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const out = process.env.OUT || "v03-shots/c03-rail";
mkdirSync(out, { recursive: true });
const platform = JSON.parse(
  readFileSync("studio/examples/m02/creekwind-south.route.json"),
).construction.stops[0].platform;
const { compile, assertReady } = await loadForge();
const districts = assertReady(
  compile(JSON.parse(readFileSync("studio/examples/creekwind-boundary.json"))),
);
await withBrowser(
  async (page, context) => {
    await manual(page);
    await page.addInitScript(() => {
      window.pad = {
        mapping: "standard",
        index: 0,
        connected: true,
        axes: [0, 0, 0, 0],
        buttons: Array.from({ length: 16 }, () => ({ pressed: false })),
      };
      Object.defineProperty(navigator, "getGamepads", {
        value: () => [window.pad],
      });
    });
    await page.addInitScript(
      (districts) =>
        sessionStorage.setItem(
          "windstars.studio.trial.2",
          JSON.stringify({
            districts,
            start: districts[0].start,
            id: districts[0].id,
            hour: 11,
            weather: 0,
          }),
        ),
      districts,
    );
    await page.goto("/?studio=2", { timeout: 240000 });
    await page.waitForFunction(() => window.debug && window.tick, null, {
      timeout: 180000,
    });
    await page.evaluate(() => {
      window.now = 1e7;
      tick(now);
      window.stepQA = (n) => {
        for (let i = 0; i < n; i++) debug.simulate(1 / 60);
        const { game: g, p, phys } = debug;
        return {
          p: p.toArray(),
          v: g.v.toArray(),
          speed: Math.hypot(g.v.x, g.v.z),
          ground: phys.grounded,
          collider: phys.capsule.isEnabled(),
          state: g.anim,
          hold: g.hold,
          queue: g.queue.length,
          feedback: g.feedback,
        };
      };
    });
    const run = (n) => page.evaluate((n) => stepQA(n), n);
    const draw = async (name) => {
      const [d, url] = await page.evaluate(() => {
        tick((now += 1000 / 60));
        const c = debug.renderer.domElement;
        return [
          {
            phase: c.dataset.m02RidePhase,
            station: c.dataset.m02Station,
            can: c.dataset.m02CanBoard,
            ...stepQA(0),
          },
          c.toDataURL("image/jpeg", 0.93),
        ];
      });
      if (name)
        writeFileSync(
          out + "/" + name + ".jpg",
          Buffer.from(url.split(",")[1], "base64"),
        );
      // Capture the composited frame as well, including the DOM prompts and controls.
      if (name)
        await page.screenshot({
          path: out + "/" + name + "-ui.jpg",
          quality: 93,
        });
      console.log(name, JSON.stringify(d));
      return d;
    };
    const client = await context.newCDPSession(page);
    const center = async (selector) => {
      const b = await page.locator(selector).boundingBox();
      assert(b, selector);
      return { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 };
    };
    const touch = (type, ...touchPoints) =>
      client.send("Input.dispatchTouchEvent", { type, touchPoints });
    const lift = () => touch("touchEnd");
    const warp = async (p) => {
      await page.evaluate((p) => debug.game.warp(...p, 0), p);
      await run(30);
    };
    const home = [0, 18.3, 115];
    await warp(home);
    const attack = await center("#attack");
    await touch("touchStart", attack);
    await run(24);
    await lift();
    assert.equal((await run(2)).state, "slash1");
    await run(65);
    await touch("touchStart", attack);
    await run(26);
    await draw("charged");
    assert.equal(await page.locator("#charge-meter").innerText(), "松开释放");
    await lift();
    assert.equal((await run(2)).state, "heavy");
    await run(62);
    await touch("touchStart", attack);
    await run(32);
    await touch("touchCancel");
    const cancel = await run(2);
    assert.equal(cancel.hold, -1);
    assert.equal(cancel.feedback, "已取消");
    console.log("PASS touch under/over threshold and cancellation");
    await warp(home);
    await page.mouse.click(390, 196);
    assert.equal((await run(5)).state, "slash1");
    await page.keyboard.press("x");
    await run(9);
    assert.equal((await run(1)).state, "slash1");
    await page.keyboard.press("x");
    assert.equal((await run(5)).state, "dodge");
    console.log("PASS mouse attack, early and buffered keyboard cancel");
    await warp(home);
    const axes = (x, y, a = 0) =>
      page.evaluate((args) => (pad.axes = args), [x, y, a, 0]);
    const button = (i, pressed) =>
      page.evaluate(([i, p]) => (pad.buttons[i].pressed = p), [i, pressed]);
    await page.keyboard.down("z");
    await run(20);
    await page.mouse.move(400, 190);
    await page.mouse.down({ button: "right" });
    await page.mouse.move(420, 190);
    await page.mouse.move(400, 190);
    await page.mouse.up({ button: "right" });
    await button(2, true);
    await run(3);
    await button(2, false);
    assert.equal((await run(6)).state, "charge");
    await page.keyboard.up("z");
    assert.equal((await run(2)).state, "heavy");
    await warp(home);
    await touch("touchStart", attack);
    await run(21);
    await page.keyboard.press("z");
    assert.equal((await run(7)).state, "charge");
    await lift();
    assert.equal((await run(2)).state, "heavy");
    await warp(home);
    await page.mouse.down();
    await page.mouse.move(402, 191);
    await run(30);
    await page.mouse.up();
    assert.equal((await run(2)).state, "heavy");
    await warp(home);
    await page.mouse.down();
    await run(18);
    await page.mouse.move(422, 191);
    await page.mouse.up();
    const dragged = await run(3);
    assert(
      dragged.hold < 0 &&
        dragged.queue === 0 &&
        !dragged.state.startsWith("slash"),
    );
    console.log(
      "PASS hold ownership across camera drag, touch, keyboard, mouse jitter and pad release",
    );
    await warp(home);
    await axes(0.04, -0.06);
    assert((await run(19)).speed < 0.001);
    await axes(0, -0.42);
    const slow = await run(20);
    assert(slow.speed > 0.2 && slow.speed < 1);
    await axes(0, -1, 1);
    const orbit = await run(23);
    assert(orbit.v[0] > 1.5 && orbit.v[2] < -2);
    await axes(0, 0);
    await run(20);
    await button(2, true);
    await run(30);
    await button(2, false);
    assert.equal((await run(2)).state, "heavy");
    console.log(
      "PASS synthetic standard pad drift, fine movement, camera and hold",
      slow.speed,
      orbit.v,
    );
    await warp(home);
    await page.keyboard.down("w");
    await run(18);
    await page.mouse.move(145, 191);
    await page.mouse.down({ button: "right" });
    await page.mouse.move(755, 191);
    await page.mouse.up({ button: "right" });
    const first = await run(1),
      last = await run(28);
    assert(first.v[2] < 0 && last.v[2] > 0, "camera should rotate gradually");
    await page.keyboard.up("w");
    console.log(
      "PASS relative movement over 175 degree camera sweep",
      first.v,
      last.v,
    );
    await warp(platform.center);
    let foot = await draw("station");
    assert.equal(foot.can, "true", "station not available");
    // Actual UI. A held touch must never reappear as movement on exit.
    const stick = await center("#stick");
    stick.y -= 23;
    await touch("touchStart", stick);
    await run(3);
    await page.keyboard.press("f");
    await run(65);
    let seat = await draw("seated");
    assert.equal(seat.phase, "ride");
    assert(!seat.collider);
    await touch("touchMove", stick);
    await lift();
    await page.keyboard.press("p");
    await run(3);
    await page.keyboard.press("p");
    await run(3);
    await page.tap('[data-m02="exit"]');
    await run(70);
    let exit = await draw("exit");
    assert.equal(exit.phase, "walk");
    assert(
      exit.collider &&
        exit.ground &&
        exit.speed === 0 &&
        exit.queue === 0 &&
        exit.hold < 0,
    );
    const rest = await run(35);
    assert(Math.hypot(...rest.p.map((x, i) => x - exit.p[i])) < 0.02);
    await page.keyboard.down("w");
    const walk = await run(5);
    await page.keyboard.up("w");
    assert(walk.speed > 0.1);
    console.log(
      "PASS station / transfer / camera / seated / exit / fresh input",
      walk.v,
    );
  },
  { viewport: { width: 844, height: 420 }, isMobile: true, hasTouch: true },
);
