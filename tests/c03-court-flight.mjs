// Real multi-touch sequence on the unmodified courtyard. FILM=1 renders
// every other fixed tick, keeping the HUD and camera in the recorded view.
import { manual, withBrowser } from "./browser.mjs";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const dir = process.env.OUT || "v03-shots/sky";
mkdirSync(dir, { recursive: true });
process.env.VITE_C03_COURT = "1";
const film = Boolean(process.env.FILM);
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
  const centre = await point("stick", 1);
  const radius = (await page.locator("#stick").boundingBox()).width * 0.38;
  const touch = (type, ...touchPoints) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  const release = () => touch("touchEnd");
  const hold = async (x, y, key) => {
    const points = [];
    if (x || y)
      points.push({
        x: centre.x + radius * x,
        y: centre.y - radius * y,
        id: 1,
      });
    if (key) points.push(await point(key, 2));
    await touch("touchStart", ...points);
  };
  let frame = 0;
  const go = async (n, record = film) => {
    if (!record)
      return page.evaluate((n) => {
        const r = debug.renderer,
          render = r.render;
        try {
          r.render = () => {};
          while (n-- > 0) tick((now += 1000 / 60));
        } finally {
          r.render = render;
        }
      }, n);
    for (let i = 0; i < n; i += 2) {
      await page.evaluate(() => tick((now += 1000 / 30)));
      await page.screenshot({
        type: "jpeg",
        quality: 95,
        path: dir + "/sky" + String(++frame).padStart(3, "0") + ".jpg",
        timeout: 90000,
      });
    }
  };
  const shot = async (name) => {
    if (!film) await page.evaluate(() => tick((now += 0.01)));
    const data = await page.evaluate(() => {
      const { hero, game: g, camera, phys } = debug;
      const mesh = hero.actor.getObjectByName("Liora");
      const { skinIndex } = mesh.geometry.attributes;
      const v = g.p.clone();
      let maxX = 0,
        maxY = 0;
      for (let i = 0; i < skinIndex.count; i++) {
        if (!mesh.skeleton.bones[skinIndex.getX(i)].name.startsWith("wing"))
          continue;
        mesh
          .getVertexPosition(i, v)
          .applyMatrix4(mesh.matrixWorld)
          .project(camera);
        maxX = Math.max(maxX, Math.abs(v.x));
        maxY = Math.max(maxY, Math.abs(v.y));
      }
      return {
        pose: hero.poseState,
        mode: hero.wingMode,
        fly: g.fly,
        glide: g.glide,
        ground: phys.grounded,
        at: g.p.toArray(),
        velocity: g.v.toArray(),
        angles: hero.actor.rotation.toArray().slice(0, 3),
        spread: hero.spread,
        maxX,
        maxY,
        body: camera.layers.isEnabled(1),
        rise: document.querySelector("#jump").textContent,
        dive: document.querySelector("#run").textContent,
      };
    });
    console.log(
      name,
      frame,
      JSON.stringify(data, (_k, v) =>
        typeof v === "number" ? +v.toFixed(4) : v,
      ),
    );
    await page.screenshot({ path: dir + "/" + name + ".png", timeout: 90000 });
    assert(data.body);
    return data;
  };
  await tap("home");
  await go(16, false);
  await go(8);
  await tap("R");
  await go(10);
  const launch = await shot("launch");
  assert(launch.fly && launch.rise === "升" && launch.dive === "俯冲");
  if (!process.env.BASELINE) {
    assert.equal(await page.locator("#R strong").innerText(), "滑翔");
    assert.match(await page.locator("#en").innerText(), /风之翼 · 飞行/);
  }
  await hold(0, 0, "jump");
  await go(80);
  const up = await shot("rise");
  assert(up.velocity[1] > 9);
  await release();
  await go(56);
  const hover = await shot("hover");
  assert(hover.mode === "hover");
  await hold(0, 1);
  await go(60);
  const cruise = await shot("cruise");
  assert(cruise.velocity[2] < -14);
  await release();
  await hold(1, 0);
  await go(28);
  const turn = await shot("turn");
  assert(turn.velocity[0] > 9);
  await go(10);
  await release();
  await hold(0.15, -0.988, "run");
  await go(52);
  const dive = await shot("dive");
  assert(dive.velocity[1] < -11 && dive.pose === "dive");
  await release();
  await hold(-0.9, -0.436, "jump");
  await go(56);
  const pull = await shot("pull");
  assert(pull.fly && pull.velocity[1] > 4);
  await release();
  await go(24);
  const brake = await shot("brake");
  assert(brake.mode === "brake");
  await hold(0.6, 0.8);
  await go(38);
  await release();
  await tap("R");
  await go(46);
  const glide = await shot("glide");
  assert(glide.glide && !glide.fly && glide.mode === "glide");
  if (!process.env.BASELINE) {
    assert.equal(glide.rise, "收翼");
    assert.match(await page.locator("#en").innerText(), /风之翼 · 滑翔/);
    for (const view of [
      launch,
      up,
      hover,
      cruise,
      turn,
      dive,
      pull,
      brake,
      glide,
    ])
      assert(view.maxX < 1 && view.maxY < 1, "wing clipped in " + view.pose);
  }
  await tap("jump");
  await go(28);
  const fold = await shot("fold");
  assert(!fold.fly && !fold.glide && fold.spread < 0.02);
  await go(132);
  const end = await shot("end");
  assert(end.ground && end.mode === "folded");
  assert.equal(
    await page.evaluate(() => localStorage.getItem("windstars.save.2")),
    "untouched",
  );
  console.log(
    "PASS court flight from touch launch to touchdown, frames",
    frame,
  );

  if (film || process.env.BASELINE) return;
  // Verify both other input paths through the real listeners and StandardPad.
  // Keep physics and the animation mixer running while skipping redundant draws.
  await page.evaluate(() => {
    window.flightPad = {
      mapping: "standard",
      index: 0,
      connected: true,
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 16 }, () => ({ pressed: false })),
    };
    Object.defineProperty(navigator, "getGamepads", {
      value: () => [window.flightPad],
    });
  });
  const state = () =>
    page.evaluate(() => {
      const { game: g, hero, phys } = debug;
      return {
        fly: g.fly,
        glide: g.glide,
        pose: hero.poseState,
        vy: g.v.y,
        speed: Math.hypot(g.v.x, g.v.z),
        mode: hero.wingMode,
        ground: phys.grounded,
      };
    });
  for (const pad of [false, true]) {
    await page.keyboard.press("KeyT");
    await go(12, false);
    const edge = async (key, down) => {
      if (!pad) return down ? page.keyboard.down(key) : page.keyboard.up(key);
      return page.evaluate(
        ([key, down]) => {
          if (key === "KeyW") window.flightPad.axes[1] = down ? -1 : 0;
          else
            window.flightPad.buttons[
              { KeyR: 6, Space: 0, Shift: 5 }[key]
            ].pressed = down;
        },
        [key, down],
      );
    };
    const press = async (key) => {
      await edge(key, true);
      await go(3, false);
      await edge(key, false);
      await go(3, false);
    };
    await press("KeyR");
    await edge("Space", true);
    await go(84, false);
    await edge("Space", false);
    const climb = await state();
    assert(climb.fly && climb.vy > 8);
    await edge("KeyW", true);
    await go(56, false);
    const forward = await state();
    assert(forward.speed > 13 && forward.mode === "flap");
    await edge("Shift", true);
    await go(38, false);
    await edge("Shift", false);
    const down = await state();
    assert(down.vy < -10 && down.pose === "dive");
    await go(29, false);
    await press("KeyR");
    await go(20, false);
    assert((await state()).glide);
    await edge("KeyW", false);
    await press("Space");
    await go(170, false);
    const landed = await state();
    assert(
      landed.ground && !landed.fly && !landed.glide && landed.mode === "folded",
    );
    console.log(
      "PASS",
      pad ? "simulated standard gamepad" : "keyboard",
      "launch, ascent, forward, dive, glide, fold, landing",
      [climb.vy, forward.speed, down.vy].map((x) => x.toFixed(2)),
    );
  }
});
