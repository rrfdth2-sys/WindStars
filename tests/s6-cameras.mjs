// Fixed in-game photo viewpoints separate from continuous validation.
// Uses the same game's photo control and renderer, with no painted overlay.
import { withBrowser, manual, ready } from "./browser.mjs";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { loadForge } from "../tools/forge-loader.mjs";
import { digest } from "../tools/forge.mjs";
import { runtimeId } from "../tools/forge-runtime.mjs";
import assert from "node:assert/strict";
const api = await loadForge();
const projectFile = process.argv[2],
  stage = process.argv[3] || "baseline";
assert(/^[a-z0-9-]+$/.test(stage));
const districts =
  projectFile && projectFile !== "-"
    ? api.assertReady(api.compile(JSON.parse(readFileSync(projectFile))))
    : [];
const snapshot = {
  id: districts.at(-1)?.id ?? "control",
  start: [-113, -9.7, -91, "L-1"],
  districts,
  hour: 10.5,
  weather: 0,
};
const out = "v03-shots/s6/" + stage;
mkdirSync(out, { recursive: true });
const shots = JSON.parse(readFileSync(process.env.WS_CAMERA_PLAN || "studio/examples/s6-cameras.json"));
console.log(
  "Audit",
  stage,
  "engine",
  runtimeId(),
  "districts",
  digest(districts),
);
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
    if(process.env.WS_CAPTURE_FIXED_T==="1"){
      await page.waitForFunction(()=>window.debug&&window.tick,null,{timeout:120000});
      await page.evaluate(()=>tick(0));
      await page.waitForFunction(()=>document.body.dataset.ready==="1");
    }else await ready(page);
    await page.evaluate(() => {
      const el = (id) => document.getElementById(id);
      el("adaptive").checked = false;
      el("flow").checked = false;
      el("weather").selectedIndex = 0;
      el("quality").selectedIndex = 2;
      for (const id of ["adaptive", "quality"])
        el(id).dispatchEvent(new Event("change"));
    });
    await page.evaluate((fixedTime) => {
      for (let i = 0; i < 50; i++) debug.simulate(1 / 60);
      tick(fixedTime ? 50 : performance.now() + 1000);
    }, process.env.WS_CAPTURE_FIXED_T==="1");
    const start = await page.evaluate(() => [
      debug.p.toArray(),
      debug.camera.position.toArray(),
    ]);
    console.log("Player, default camera", JSON.stringify(start));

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
      const snap = await page.evaluate(({i,guardWater}) => {
        const { renderer, camera, p, world } = debug;
        tick(1e7 + i * 100);
        tick(1e7 + i * 100 + 16.67);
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
          fov: camera.fov,
        };
        if(guardWater){
          const sample=debug.waters.sample(camera.position);
          args.cameraWater=sample?.body.id??null;
          args.playerSwimming=debug.game.swim;
        }
        document.getElementById("back").click();
        return { url, args };
      }, {i: all.length,guardWater: process.env.WS_CAPTURE_WATER==="1"});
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
