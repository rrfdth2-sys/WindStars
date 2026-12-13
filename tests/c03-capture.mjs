// The same driver runs unmodified in the baseline checkout. Only the camera
// is overridden, just before the game's renderer draws its normal scene.
import { manual, withBrowser } from "./browser.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const out = process.env.SHOTS || "v03-shots/c03";
mkdirSync(out, { recursive: true });
await withBrowser(
  async (page) => {
    await manual(page);
    await page.addInitScript(() => {
      let seed = 8801;
      Math.random = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    });
    await page.goto("/");
    await page.waitForFunction(() => window.debug && window.tick, null, {
      timeout: 120000,
    });
    await page.evaluate(() => {
      const { renderer, camera, scene, hero } = debug;
      document.getElementById("adaptive").checked = false;
      document.getElementById("flow").checked = false;
      const render = renderer.render.bind(renderer);
      renderer.render = (sc, cam) => {
        if (sc === scene && cam === camera) {
          const { x, y, z } = hero.root.position;
          const [r, h, b, focus] = window.view;
          camera.position.set(x + r, y + h, z + b);
          camera.lookAt(x, y + focus, z);
          camera.layers.enable(1);
        }
        render(sc, cam);
      };
      window.now = 1e7;
    });
    let frame = 0;
    for (const [name, count, start, view, events] of [
      [
        "run",
        28,
        [0, null, 116],
        [2.15, 1.23, -0.96, 0.96],
        { 0: "+KeyW", 9: "+ShiftLeft", 18: "-ShiftLeft -KeyW" },
      ],
      [
        "jump",
        24,
        [0, null, 115],
        [2.4, 1.4, -0.8, 0.95],
        { 2: "+Space", 5: "-Space" },
      ],
      [
        "swim",
        36,
        [0, -0.69, 51],
        [1.72, 1.3, -1.24, 0.69],
        { 4: "+KeyW", 25: "-KeyW" },
      ],
      [
        "dive",
        42,
        [0, -0.69, 45],
        [2.05, 0.98, -0.68, 0.74],
        {
          0: "+KeyW",
          4: "+ShiftLeft",
          21: "-ShiftLeft",
          23: "+Space",
          34: "-KeyW -Space",
        },
      ],
      [
        "flight",
        36,
        [0, 24, 97],
        [2.3, 1.29, -2.55, 0.89],
        {
          0: "+KeyR +KeyW",
          1: "-KeyR",
          13: "+ShiftLeft",
          21: "-ShiftLeft +Space",
          27: "-Space +KeyR",
          28: "-KeyR",
          35: "-KeyW",
        },
      ],
    ]) {
      if (process.env.ONLY && !process.env.ONLY.split(",").includes(name))
        continue;
      await page.evaluate(
        ({ start: [x, y, z], view }) => {
          window.view = view;
          debug.game.warp(x, y ?? debug.ground(x, z), z, 0);
          tick((window.now += 1000 / 12));
        },
        { start, view },
      );
      for (let i = 0; i < count; i++) {
        for (const e of events[i]?.split(" ") || [])
          await page.keyboard[e[0] === "+" ? "down" : "up"](e.slice(1));
        const [url, ...stats] = await page.evaluate(() => {
          tick((window.now += 1000 / 12));
          const { game, hero, renderer, p } = debug;
          return [
            renderer.domElement.toDataURL("image/jpeg", 0.95),
            game.anim,
            hero.poseState,
            ...p.toArray(),
            hero.actor.rotation.x,
          ];
        });
        assert(url.length > 5000);
        writeFileSync(
          out + "/" + String(frame).padStart(4, "0") + ".jpg",
          Buffer.from(url.split(",")[1], "base64"),
        );
        console.log(frame++, name, i, ...stats);
      }
    }
  },
  { viewport: { width: 768, height: 432 }, isMobile: true, hasTouch: true },
);
