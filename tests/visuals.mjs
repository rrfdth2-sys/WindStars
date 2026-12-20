import { withBrowser, manual } from "./browser.mjs";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
const out = process.env.SHOTS || "v03-shots/visuals";
mkdirSync(out, { recursive: true });
await withBrowser(
  async (page) => {
    await manual(page);
    page.setDefaultNavigationTimeout(180000);
    await page.addInitScript(() => {
      let s = 31967;
      Math.random = () =>
        (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296;
    });
    await page.goto("/");
    await page.waitForFunction(() => window.debug && window.tick, null, {
      timeout: 120000,
    });
    for (const [i, [name, x, y, z, h = 9.1]] of [
      ["meadow", 0, null, 115],
      ["shore", 0, null, 90],
      ["lodge", 61, null, 120],
      ["forest", -144, null, -15],
      ["mouth", -144, 8.3, -36],
      ["river", -144, -9.7, -80],
      ["pool", -144, -26, -147],
      ["zenith", 130, 100, -208],
      ["golden", 0, null, 115, 17.6],
    ].entries()) {
      const show =
        !process.env.ONLY || process.env.ONLY.split(",").includes(name);
      const snap = await page.evaluate(
        ({ i, name, x, y, z, h, show, q }) => {
          let el = (id) => document.getElementById(id);
          el("adaptive").checked = false;
          el("flow").checked = false;
          el("weather").selectedIndex = 0;
          el("quality").selectedIndex = q;
          if (!i)
            for (const id of ["adaptive", "quality"])
              el(id).dispatchEvent(new Event("change"));
          el("sun").value = h;
          el("sun").dispatchEvent(new Event("input"));
          const { game, p, camera, renderer, simulate, ground } = debug;
          function settle(n) {
            while (n--) simulate(1 / 60);
          }
          if (name === "mouth") {
            game.warp(-144, 8.3, -20, 0);
            game.press("F");
            settle(100);
          }
          game.warp(x, y ?? ground(x, z), z, 0);
          settle(40);
          if (!show) return;
          // The new river triangulation changes capsule settling by fractions
          // of a millimetre. Use the in-game photo mode over the west bank.
          if (name === "river") {
            game.warp(-144, -9.746, -86, 0);
            camera.position.set(-147.85, -7.56, -85.88);
            el("photo").click();
          }
          tick(1e7 + i * 100);
          renderer.getContext().finish();
          const canvas = renderer.domElement;
          if (name === "river") el("back").click();
          return {
            url: canvas.toDataURL(),
            args: {
              camera: camera.position.toArray(),
              rotation: camera.quaternion.toArray(),
              fov: camera.fov,
              hero: p.toArray(),
              size: [canvas.width, canvas.height],
              time: el("sun").value,
              t: debug.stats().t,
              weather: el("weather").value,
              quality: el("quality").value,
            },
          };
        },
        { i, name, x, y, z, h, show, q: Number(process.env.Q ?? 2) },
      );
      if (!show) continue;
      await page.waitForFunction(
        () => document.body.dataset.ready === "1",
        null,
        { timeout: 120000 },
      );
      const { args, url } = snap;
      console.log(name, args);
      writeFileSync(
        out + "/" + name + ".png",
        Buffer.from(url.split(",")[1], "base64"),
      );
      writeFileSync(out + "/" + name + ".json", JSON.stringify(args, null, 2));
      if (process.env.REF)
        assert.deepEqual(
          args,
          JSON.parse(readFileSync(process.env.REF + "/" + name + ".json")),
        );
    }
  },
  {
    viewport: { width: 960, height: 540 },
    deviceScaleFactor: 1,
    isMobile: false,
    hasTouch: false,
  },
);
