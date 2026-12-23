// Physical multi-touch events on the production training-scene UI. Use FILM=1
// for an uninterrupted 30 fps capture at a fixed 60 Hz simulation cadence.
import { manual, withBrowser } from "./browser.mjs";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const dir = process.env.OUT || "v03-shots/ascent";
mkdirSync(dir, { recursive: true });
process.env.VITE_C03_COURT = "1";
await withBrowser(async (page) => {
  await manual(page);
  await page.addInitScript(() =>
    localStorage.setItem("windstars.save.2", "untouched"),
  );
  await page.goto("/", { timeout: 300000 });
  await page.waitForFunction(() => window.debug && window.tick, null, {
    timeout: 300000,
  });
  await page.evaluate(() => {
    window.now = performance.now();
    tick(now);
  });
  await page.waitForFunction(() => document.body.dataset.ready === "1");
  const cdp = await page.context().newCDPSession(page);
  const tap = (id) => page.locator("#" + id).tap();
  const point = async (id, k) => {
    const b = await page.locator("#" + id).boundingBox();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2, id: k };
  };
  const touch = (type, ...touchPoints) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  const release = () => touch("touchEnd");
  const stick = await point("stick", 1);
  stick.y -= (await page.locator("#stick").boundingBox()).width * 0.36;
  const hold = () => touch("touchStart", stick);
  const sample = () =>
    page.evaluate(() => {
      const { game: g, phys, hero, camera } = debug;
      return {
        anim: g.anim,
        pose: hero.poseState,
        climb: g.climb,
        ground: phys.grounded,
        edge: g.motion.ledge,
        at: g.p.toArray(),
        vel: g.v.toArray(),
        energy: g.energy,
        camera: camera.position.toArray(),
        label: document.querySelector("#en").textContent,
        cue: document.querySelector("#jump").textContent,
        prompt: getComputedStyle(document.querySelector("#chain-steps"))
          .display,
        body: camera.layers.isEnabled(1),
        draw: g.motion.draw,
        grip: g.motion.climbWeight,
        q: g.queue.length,
        holding: g.hold,
      };
    });
  let frame = 0,
    film = false;
  const go = async (n) => {
    if (!film)
      return page.evaluate((n) => {
        const r = debug.renderer,
          f = r.render;
        try {
          r.render = () => {};
          while (n-- > 0) tick((now += 1000 / 60));
        } finally {
          r.render = f;
        }
      }, n);
    for (let i = 0; i < n;) {
      const k = Math.min(2, n - i);
      i += k;
      await page.evaluate((k) => tick((now += (k * 1000) / 60)), k);
      await page.screenshot({
        type: "jpeg",
        quality: 96,
        path: dir + "/wall" + String(++frame).padStart(3, "0") + ".jpg",
        timeout: 90000,
      });
    }
  };
  const shot = async (name) => {
    if (!film) await page.evaluate(() => tick((now += 0.01)));
    const data = await sample();
    console.log(name, JSON.stringify(data));
    await page.screenshot({ path: dir + "/" + name + ".png", timeout: 90000 });
    assert(data.body);
    return data;
  };
  await tap("climb-trial");
  await go(18);
  const start = await shot("start");
  assert(
    Math.abs(start.at[0] - 41) < 0.01 && Math.abs(start.at[2] - 100.15) < 0.02,
  );
  assert.match(start.label, /朝墙/);
  film = !!process.env.FILM;
  await go(12);
  await hold();
  // A second uncut take uses only touch controls. It starts with a
  // running jump, shifts the joystick diagonally while orbiting, and
  // jumps clear of the wall all the way through the landing recovery.
  if (process.env.WALL_JUMP) {
    await go(22);
    await touch("touchStart", stick, await point("jump", 2));
    await go(4);
    const takeoff = await shot("takeoff");
    assert(takeoff.anim === "jump" && !takeoff.ground && takeoff.vel[1] > 4);
    await release();
    await hold();
    await go(48);
    const caught = await shot("catch");
    assert(caught.climb && caught.at[1] > start.at[1] + 2);
    const dx = (await page.locator("#stick").boundingBox()).width * 0.29;
    const view = { id: 3, x: 238, y: 138 };
    await touch("touchStart", stick, view);
    for (let i = 1; i <= 24; i++) {
      const a = 0.5 - 0.5 * Math.cos((Math.PI * i) / 24);
      await touch(
        "touchMove",
        { ...stick, x: stick.x + dx * Math.min(i / 5, 1) },
        { ...view, x: view.x + 227 * a, y: view.y + 15 * a },
      );
      await go(2);
    }
    const side = await shot("across");
    assert(
      side.climb &&
        side.at[0] > caught.at[0] + 0.26 &&
        side.at[1] > caught.at[1] + 0.6 &&
        Math.abs(side.camera[0] - side.at[0]) > 2,
    );
    await touch(
      "touchStart",
      { ...stick, x: stick.x + dx },
      { ...view, x: view.x + 227, y: view.y + 15 },
      await point("jump", 4),
    );
    await go(2);
    await release();
    await go(8);
    const kick = await shot("kick");
    assert(
      !kick.climb &&
        kick.anim === "jump" &&
        kick.vel[1] > 4 &&
        kick.at[2] > side.at[2] + 0.14,
    );
    await go(60);
    const fall = await shot("fall");
    assert(!fall.climb && !fall.ground && fall.vel[1] < -3);
    await go(46);
    const land = await shot("land");
    assert(land.ground && /^(hard|land)$/.test(land.anim));
    await go(38);
    const rest = await shot("rest");
    assert(rest.ground && !rest.grip && !rest.climb && rest.anim === "idle");
    assert(Math.abs(rest.at[1] - start.at[1]) < 0.03);
    console.log(
      "PASS running jump, catch, traverse, kick, fall, land, idle",
      frame,
    );
    return;
  }
  const orbit = !!process.env.ORBIT;
  const camera = (n) => {
    const ease = (t) =>
      0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, t)));
    return {
      id: 3,
      x: 238 + 270 * ease((n - 52) / 100) - 144 * ease((n - 216) / 54),
      y: 138 + 25 * ease((n - 160) / 86),
    };
  };
  if (orbit) await touch("touchStart", stick, camera(0));
  let last = 0;
  for (const [n, name] of [
    [52, "contact"],
    [86, "reach"],
    [106, "other"],
    [142, "pull"],
    [190, "upper"],
    [218, "brace"],
    [234, "lip"],
    [244, "step"],
    [270, "top"],
  ]) {
    if (orbit && last >= 52) {
      while (last < n) {
        last += 2;
        await touch("touchMove", stick, camera(last));
        await go(2);
      }
    } else await go(n - last);
    last = n;
    const item = await shot(name);
    if (n >= 52 && n <= 218) {
      assert(item.climb);
      assert.equal(item.cue, "蹬");
      assert.equal(item.prompt, "none");
      assert(Math.abs(item.at[0] - 41) < 0.04);
    }
    if (orbit && n === 190) assert(Math.abs(item.at[0] - item.camera[0]) > 2.8);
    if (n === 218 || n === 234) assert.equal(item.pose, "mantle");
  }
  await release();
  await go(30);
  const end = await shot("stand");
  assert(end.ground && Math.abs(end.at[1] - 83) < 0.03 && end.at[2] < 96.7);
  assert.equal(end.climb, false);
  assert.equal(end.grip, 0);
  assert.match(end.label, /登顶/);
  console.log("PASS touch ascent and supported summit", frame);
  film = false;
  if (!process.env.FILM) {
    await tap("climb-trial");
    await go(13);
    await hold();
    await go(112);
    const up = await sample();
    assert(up.climb);
    await touch("touchStart", stick, await point("attack", 2));
    await go(4);
    const denied = await sample();
    assert(
      denied.climb &&
        denied.draw === 0 &&
        denied.holding === -1 &&
        denied.q === 0,
    );
    await release();
    await go(17);
    const fall = await shot("fall");
    assert(!fall.climb && fall.at[1] < up.at[1] && fall.pose !== "mantle");
    await go(64);
    assert((await sample()).ground);
    await page.keyboard.press("KeyC");
    await go(12);
    await page.keyboard.down("KeyW");
    await go(110);
    assert((await sample()).climb);
    await page.keyboard.up("KeyW");
    await page.keyboard.press("Space");
    await go(11);
    const kick = await shot("kick");
    assert(
      !kick.climb &&
        kick.anim === "jump" &&
        kick.vel[1] > 4 &&
        kick.at[2] > 97.27,
    );
    console.log("PASS sword blocked, drop on stick release, keyboard kick");
    await tap("climb-trial");
    await go(10);
    await touch("touchStart", stick, await point("run", 2));
    await go(111);
    const quick = await sample();
    assert(quick.climb && quick.at[1] > up.at[1] + 0.8);
    const dx = (await page.locator("#stick").boundingBox()).width * 0.21;
    await touch(
      "touchMove",
      { ...stick, x: stick.x + dx },
      await point("run", 2),
    );
    await go(27);
    const side = await sample();
    assert(
      side.climb && side.at[0] > quick.at[0] + 0.13 && side.at[1] > quick.at[1],
    );
    await touch(
      "touchStart",
      { ...stick, x: stick.x + dx },
      await point("run", 2),
      await point("jump", 3),
    );
    await go(3);
    await release();
    const pushOff = await sample();
    assert(!pushOff.climb && pushOff.vel[1] > 5 && pushOff.at[2] > side.at[2]);
    console.log(
      "PASS touch acceleration, traverse and push-off",
      quick.at,
      side.at,
      pushOff.at,
    );
    await tap("climb-trial");
    // Exercise the host's standard gamepad adapter, including the
    // neutral sample required after resetting the trial.
    await page.evaluate(() => {
      window.pad = {
        mapping: "standard",
        index: 0,
        connected: true,
        buttons: Array.from({ length: 16 }, () => ({ pressed: false })),
        axes: [0, 0, 0, 0],
      };
      Object.defineProperty(navigator, "getGamepads", {
        value: () => [window.pad],
      });
    });
    await go(12);
    await page.evaluate(() => {
      pad.axes[1] = -1;
      pad.buttons[5].pressed = true;
    });
    await go(81);
    await page.evaluate(() => {
      pad.axes[2] = 0.9;
    });
    await go(42);
    const turning = await sample();
    assert(turning.climb && Math.abs(turning.at[0] - 41) < 0.04);
    assert(Math.abs(turning.camera[0] - 41) > 2.3);
    await page.evaluate(() => {
      pad.axes[2] = 0;
    });
    await go(64);
    await page.evaluate(() => {
      pad.buttons[5].pressed = false;
      pad.axes[1] = 0;
    });
    await go(31);
    const padTop = await sample();
    assert(padTop.ground && Math.abs(padTop.at[1] - 83) < 0.03);
    assert.match(padTop.label, /登顶/);
    console.log(
      "PASS standard gamepad sprint, camera independence and summit",
      padTop.at,
    );
    await tap("climb-trial");
    await go(12);
    await page.evaluate(() => {
      pad.axes[1] = -1;
    });
    await go(94);
    assert((await sample()).climb);
    await page.evaluate(() => {
      pad.connected = false;
    });
    await go(24);
    const disconnect = await sample();
    assert(!disconnect.climb && !disconnect.grip && disconnect.vel[1] < 0);
    console.log("PASS disconnect releases the hold");
  }
  await tap("home");
  await go(12);
  const reset = await sample();
  assert(
    reset.ground &&
      !reset.climb &&
      Math.abs(reset.at[0] - 35) < 0.01 &&
      reset.grip === 0,
  );
  assert.match(reset.label, /命中 0/);
  assert.equal(
    await page.evaluate(() => localStorage.getItem("windstars.save.2")),
    "untouched",
  );
  console.log("PASS reset, clear contacts, save isolation");
});
