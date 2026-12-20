// Fixed viewpoints, not progression evidence. Use the real photo control,
// camera look drag and WebGL drawing buffer. No synthetic images or compositing.
import { withBrowser, manual, ready } from "./browser.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
const out = process.env.OUT || "v03-shots/b9";
mkdirSync(out, { recursive: true });
const shots = [
  [
    "01-forest",
    [-113, 2.6, -51],
    [-115.7, 5.75, -46.22],
    [-112.66, 3.65, -54.8],
  ],
  [
    "02-prism",
    [-115.4, -9.7, -90],
    [-120.35, -6.6, -87.09],
    [-111.6, -6.51, -92.4],
  ],
  ["03-falls", [-92, -26, -160], [-96.05, -23.49, -162.4], [-81, -23.8, -160]],
  [
    "04-river",
    [-84, -31.42, -176],
    [-81.9, -30.07, -174],
    [-84.5, -30.47, -180],
  ],
  [
    "05-shrine",
    [-98.5, -26, -198.9],
    [-102.2, -22.41, -201.15],
    [-93.24, -22.6, -197.5],
  ],
  ["06-hoist", "ore-lift", [-2.2, 2.3, -6.47], [0, 1.52, 0], 44],
  ["07-cable", "ridge-cable", [10.6, 4.97, 9.08], [0, 1.31, 0], 491],
  ["08-elevator", "azure-lift", [-10.81, 4.3, -7.2], [0, 1.53, 0], 306],
  [
    "09-gardens",
    [153.75, 112, -132],
    [148.7, 115.21, -133.35],
    [168.3, 111.97, -131.5],
  ],
  [
    "10-lookout",
    [197.4, 112, -129.5],
    [192.8, 116.15, -136.85],
    [200.7, 115.5, -130.5],
  ],
  ["11-ferry", "constellation", [8.75, 4.61, 8.82], [0.11, 1.12, 0.36], 111],
  [
    "12-islets",
    [145, 112, -132],
    [123.07, 130, -108.42],
    [171.22, 106.8, -150.4],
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
    for (const [name, actor, cam, target, frame] of shots) {
      if (process.env.ONLY && !process.env.ONLY.split(",").includes(name))
        continue;
      const view = await page.evaluate(
        ({ actor, cam, target, frame, name }) => {
          const { game, phys, p, camera, simulate } = debug;
          const el = (id) => document.getElementById(id);
          el("sun").value = name === "10-lookout" ? 16.7 : 9.1;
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
          settle(name === "04-river" ? 3 : 36);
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
