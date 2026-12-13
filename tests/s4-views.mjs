// Fixed viewpoints, not progression evidence. Use the real photo control,
// camera look drag and WebGL drawing buffer. No synthetic images or compositing.
import { withBrowser, manual, ready } from "./browser.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
const out = process.env.OUT || "v03-shots/s4";
mkdirSync(out, { recursive: true });
const shots = [
  ["10-sundial", [20, -8.2, 40], [18.85, -6.47, 45.95], [20.24, -6.94, 36]],
  ["11-mouth", [20.4, -8, 33], [20.48, -7.32, 36.75], [21.44, -7.06, 26]],
  ["12-lanterns", [22, -8.8, 25], [20.55, -7.41, 28.91], [23.4, -7.38, 20]],
  [
    "13-echo",
    [-64, -29.55, -178],
    [-70, -28.96, -177.5],
    [-62.2, -29.33, -179.6],
  ],
  ["14-shoal", [16, -2, 51], [16.8, -1.08, 53.25], [20.5, -3.1, 46.2]],
  ["07-lake", [17, -6, 25], [12, -4.1, 29], [19, -6, 17]],
  ["08-surface", [27, -6, 12], [27, -5.2, 9.8], [27, -3, 4]],
  ["09-bed", [107, -1.9, 16], [100, -1.27, 18.2], [108, -1.21, 16]],
  ["01-overlook", [28, -0.73, 14], [9.8, 16.8, 43.6], [30.8, 19.2, 2.6]],
  ["02-source", [33.5, 36.12, -2.7], [21.5, 42.8, 10.3], [30.2, 35.1, -1.1]],
  ["03-impact", [35, -0.88, 10.35], [37, 2.24, 18.6], [27, 2.42, 7.3]],
  ["04-glass", [28, -0.73, 15], [27.4, 3.9, 25], [28, 14, 3.9]],
  ["05-bridge", [105, -1.2, 16], [96, 1.54, 19], [109, 1.4, 14]],
  [
    "06-river",
    [-84, -31.42, -176],
    [-81.9, -30.07, -174],
    [-84.5, -30.47, -180],
  ],
];
await withBrowser(
  async (page) => {
    await manual(page);
    await page.goto("/");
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
    let lastYaw = 0,
      lastPitch = 0.115;
    const all = [];
    for (const [name, actor, cam, target, frame] of shots.sort((a, b) =>
      a[0].localeCompare(b[0]),
    )) {
      if (process.env.ONLY && !process.env.ONLY.split(",").includes(name))
        continue;
      const view = await page.evaluate(
        ({ actor, cam, target, frame, name }) => {
          const { game, phys, p, camera, simulate } = debug;
          const el = (id) => document.getElementById(id);
          el("sun").value = 9.1;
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
          settle(Number(name.slice(0, 2)) >= 6 ? 3 : 36);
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
