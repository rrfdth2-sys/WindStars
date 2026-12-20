// Record the game canvas, including normal skinning, environment, post and depth.
import assert from "node:assert/strict";
import { manual, withBrowser } from "./browser.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
const out = process.env.SHOTS || "v03-shots/c06";
mkdirSync(out, { recursive: true });
const chain = { 3: "tap", 10: "tap", 17: "tap", 24: "tap" };
await withBrowser(
  async (page) => {
    await manual(page);
    await page.addInitScript(() => {
      let seed = 8801;
      Math.random = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    });
    await page.goto("/", { timeout: 360000 });
    await page.waitForFunction(() => window.debug && window.tick, null, {
      timeout: 360000,
    });
    await page.evaluate(async full => {
      const cached=full?null:(await import("/tests/c06-stage.ts")).stage(debug);
      const { renderer, camera, scene, hero } = debug;
      document.getElementById("adaptive").checked = false;
      document.getElementById("flow").checked = false;
      const render = renderer.render.bind(renderer);
      renderer.render = (sc, cam) => {
        if (sc === scene && cam === camera) {
          const { x, y, z } = window.anchor;
          const [dx, h, dz] = window.view;
          camera.position.set(x + dx, y + h, z + dz);
          camera.lookAt(x, y + (window.view[3]??1), z);
          camera.layers.enable(1);
          if(cached)return cached(render,window.view);
        }
        render(sc, cam);
      };
      window.now = 1e7;
    },!!process.env.FULL);
    if (process.env.TOUCH_CHAIN) {
      // Exercise the actual on-screen button. Use FULL=1 for live scenery,
      // switch cameras between cuts and use the mobile quality preset.
      await page.evaluate(() => {
        const q = document.querySelector("#quality");
        q.selectedIndex = 0;
        q.dispatchEvent(new Event("change"));
        const g = debug.game;
        g.warp(0, debug.ground(0, 115), 115, 0);
        for (let i = 0; i < 30; i++) debug.simulate(1 / 60);
        window.anchor = g.p.clone();
        window.view = [1, 1.55, -3.23, 1.22];
        window.contacts = [];
        const impact = g.impact.bind(g);
        g.impact = (...args) => {
          contacts.push(g.action);
          impact(...args);
        };
      });
      const box = await page.locator("#attack").boundingBox();
      assert(box?.width);
      for (let i = 0; i < 40; i++) {
        if (chain[i])
          await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
        const [img, state, age] = await page.evaluate((i) => {
          if (i === 10) window.view = [-1.5, 1.55, 3.05, 1.23];
          if (i === 17) window.view = [3.53, 1.37, -0.21, 1.32];
          if (i === 24) window.view = [2.64, 1.68, -2.15, 1.08];
          tick((window.now += 1000 / 15));
          return [
            debug.renderer.domElement.toDataURL("image/jpeg", 0.96),
            debug.game.anim,
            debug.game.motion.age,
          ];
        }, i);
        assert(img.length > 5000);
        writeFileSync(out + "/" + String(i).padStart(4, "0") + ".jpg",
          Buffer.from(img.split(",")[1], "base64"));
        console.log(i, state, age.toFixed(3));
      }
      const contacts = await page.evaluate(() => window.contacts);
      assert.deepEqual(contacts, ["slash1", "slash2", "slash3", "slash4"]);
      console.log("PASS four touch taps, four ordered contacts", contacts);
      return;
    }
    let frame = 0;
    for (const [name, view, n, events] of [
      ["front", [0.1, 1.35, -3.32], 56, chain],
      ["side", [3.32, 1.35, -0.2], 56, chain],
      ["back", [0, 1.52, 3.35], 56, chain],
      ["charge", [2.6, 1.57, -2.42], 50, { 3: "down", 19: "up" }],
      ["drop", [4.78, 2.22, 1.73, 2.1], 54, { 3: "jump", 17: "tap" }],
    ]) {
      if (process.env.ONLY && !process.env.ONLY.split(",").includes(name))
        continue;
      await page.evaluate((view) => {
        window.view = view;
        debug.game.warp(0, debug.ground(0, 115), 115, 0);
        for (let i = 0; i < 24; i++) debug.simulate(1 / 60);
        window.anchor=debug.game.p.clone();
        tick((window.now += 1000 / 15));
      }, view);
      for (let i = 0; i < n; i++) {
        if (events[i] === "tap") await page.mouse.click(380, 196);
        if (events[i] === "jump") await page.keyboard.press("Space");
        if (events[i] === "down") {
          await page.mouse.move(380, 196);
          await page.mouse.down();
        }
        if (events[i] === "up") await page.mouse.up();
        const [data, ...line] = await page.evaluate(() => {
          tick((window.now += 1000 / 15));
          const { hero, game, renderer, p } = debug;
          const hand = hero.bone("hand1"),
            blade = hero.bone("blade");
          const pt = (b, y) =>
            b
              .localToWorld(p.clone().set(0, y, 0))
              .sub(p)
              .toArray()
              .map((n) => n.toFixed(3))
              .join(",");
          return [
            renderer.domElement.toDataURL("image/jpeg", 0.958),
            game.anim,
            hero.poseState,
            game.combo,
            game.left.toFixed(3),
            p.y.toFixed(3),
            pt(hand, 0),
            pt(blade, 0),
            pt(blade, 1.1),
            renderer.info.render.calls,
          ];
        });
        if (data.length < 5000) throw Error("empty canvas");
        writeFileSync(
          out + "/" + String(frame).padStart(4, "0") + ".jpg",
          Buffer.from(data.split(",")[1], "base64"),
        );
        console.log(frame++, name, i, ...line);
      }
    }
  },
  { viewport: { width: 896, height: 504 }, isMobile: true, hasTouch: true },
);
