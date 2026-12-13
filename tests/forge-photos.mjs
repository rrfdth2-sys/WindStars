// Fixed in-game photo viewpoints separate from continuous validation.
// Uses the same game's photo control and renderer, with no painted overlay.
import { withBrowser, manual, ready } from "./browser.mjs";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { loadForge } from "../tools/forge-loader.mjs";
import { example } from "../tools/forge.mjs";
const api = await loadForge();
const districts = api.assertReady(
  api.compile(JSON.parse(readFileSync(example))),
);
const [{ id, start }] = districts;
const snapshot = { id, start, districts, hour: 10.5, weather: 0 };
const out = process.env.OUT || "v03-shots/jade";
mkdirSync(out, { recursive: true });
const shots = [
  ["01-village", [123, 8, 191], [123.2, 13.45, 194], [123.4, 10.6, 175]],
  ["02-valley", [148, 8.5, 196], [177, 28.5, 218], [133, 7.7, 172]],
  ["03-bridge", [148, 8.5, 196], [145, 11.55, 205.5], [156, 8.7, 193]],
  ["04-village-dusk", [128, 8, 187], [131, 11.5, 193], [126, 10.6, 175]],
  ["05-mine", [184, -6, 157], [179.7, -3.65, 157.1], [188.7, -3.7, 158.2]],
  ["06-dusk", [151, 8.5, 196], [163, 11, 202], [140, 9.1, 192]],
  ["07-houses", [123, 8, 186], [121.5, 10.85, 190.5], [112.7, 11.4, 174]],
  ["08-isthmus", [153, 8.5, 196], [150, 20.4, 229], [152, 8.05, 170]],
  ["09-bridge-night", [151, 8.5, 196], [146, 12.2, 202], [152.7, 8.7, 195.8]],
];
await withBrowser(
  async (page) => {
    await manual(page);
    await page.addInitScript(
      (data) =>
        sessionStorage.setItem(
          "windstars.studio.trial.2",
          JSON.stringify(data),
        ),
      snapshot,
    );
    await page.goto("/?studio=2");
    await ready(page);
    await page.evaluate(() => {
      const el = (id) => document.getElementById(id);
      el("adaptive").checked = false;
      el("flow").checked = false;
      el("weather").selectedIndex = 0;
      el("quality").selectedIndex = 2;
      for (const id of ["adaptive", "quality"])
        el(id).dispatchEvent(new Event("change"));
    });
    await page.evaluate(() => {
      for (let i = 0; i < 50; i++) debug.simulate(1 / 60);
      tick(performance.now() + 1000);
    });
    const start = await page.evaluate(() => [
      debug.p.toArray(),
      debug.camera.position.toArray(),
    ]);
    console.log("Player, default camera", JSON.stringify(start));
    await page.screenshot({ path: out + "/00-arrival.png", timeout: 90000 });
    let lastYaw = 0,
      lastPitch = 0.115;
    const all = [];
    for (const [name, actor, cam, target, frame] of shots) {
      if (process.env.ONLY && !process.env.ONLY.split(",").includes(name))
        continue;
      const view = await page.evaluate(
        ({ actor, cam, target, frame, name }) => {
          const { game, phys, p, camera, simulate } = debug;
          const el = (id) => document.getElementById(id);
          el("sun").value = name.includes("dusk")
            ? 17.85
            : name.includes("night")
              ? 20.5
              : 9.1;
          el("sun").dispatchEvent(new Event("input"));
          const settle = (n) => {
            for (let i = 0; i < n; i++) simulate(1 / 60);
          };
          const c =
            typeof actor === "string"
              ? phys.carriers.find((x) => x.line?.id === actor)
              : undefined;
          const pos = c ? c.pos.toArray() : actor;
          game.warp(...pos, 0);
          settle(36);
          if (c) {
            game.press("F");
            settle(frame);
            if (!c.moving || !c.aboard(p))
              throw Error(name + " failed boarding");
          }
          const world = (vec) =>
            vec.map((v, i) => v + (c ? c.pos.toArray()[i] : 0));
          const [x, y, z] = world(cam),
            [a, b, d] = world(target);
          camera.position.set(x, y, z);
          el("photo").click();
          return {
            yaw: Math.atan2(a - x, z - d),
            pitch: Math.atan2(y - b, Math.hypot(a - x, z - d)),
          };
        },
        { actor, cam, target, frame, name },
      );
      // Keep every pointer event inside the live canvas.
      const dx = (view.yaw - lastYaw) / 0.005,
        dy = (view.pitch - lastPitch) / 0.004;
      const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 190));
      for (let i = 0; i < n; i++) {
        await page.mouse.move(620, 315);
        await page.mouse.down({ button: "right" });
        await page.mouse.move(620 + dx / n, 315 + dy / n);
        await page.mouse.up({ button: "right" });
      }
      lastYaw = view.yaw;
      lastPitch = view.pitch;
      const snap = await page.evaluate((i) => {
        const { renderer, camera, p, world } = debug;
        tick(1e7 + i * 100);
        renderer.getContext().finish();
        const canvas = renderer.domElement;
        const url = canvas.toDataURL("image/png");
        const args = {
          at: p.toArray(),
          camera: camera.position.toArray(),
          look: camera.quaternion.toArray(),
          layer: world.layer(p),
          area: world.label(p),
          dimensions: [canvas.width, canvas.height],
          quality: document.getElementById("quality").value,
        };
        document.getElementById("back").click();
        return { url, args };
      }, all.length);
      const bytes = Buffer.from(snap.url.split(",")[1], "base64");
      if (bytes.length < 18000) throw Error("blank capture");
      writeFileSync(out + "/" + name + ".png", bytes);
      all.push({ name, ...snap.args });
      console.log(name, bytes.length, snap.args.at, snap.args.area);
      writeFileSync(out + "/cameras.json", JSON.stringify(all, null, 2) + "\n");
    }
  },
  {
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
    isMobile: false,
    hasTouch: false,
  },
);
