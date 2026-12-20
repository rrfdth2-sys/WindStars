// Unretouched game views with the player's existing in-game photo camera.
import { mkdirSync, writeFileSync } from "node:fs";
import { withBrowser, manual, ready } from "./browser.mjs";
const out = process.env.OUT || "v03-shots/cable-b10";
const cine = !!process.env.CLIP;
mkdirSync(out, { recursive: true });
await withBrowser(
  async (page) => {
    await manual(page);
    await page.goto("/");
    await ready(page);
    await page.evaluate((cine) => {
      const el = (id) => document.getElementById(id);
      el("adaptive").checked = false;
      el("adaptive").dispatchEvent(new Event("change"));
      el("flow").checked = false;
      el("quality").selectedIndex = cine ? 0 : 2;
      el("quality").dispatchEvent(new Event("change"));
      el("sun").value = 10.4;
      el("sun").dispatchEvent(new Event("input"));
      const { phys, p, game, simulate } = debug;
      const c = phys.carriers.find((t) => t.line?.id === "ridge-cable");
      game.warp(...c.pos.toArray(), 0);
      for (let i = 0; i < 30; i++) simulate(1 / 60);
      if (!c.aboard(p)) throw Error("photo fixture cannot board");
    }, cine);

    let yaw = 0,
      pitch = 0.115;
    async function aim(cam, to) {
      const dx = to[0] - cam[0],
        dz = cam[2] - to[2],
        dy = cam[1] - to[1];
      const target = Math.atan2(dx, dz),
        pt = Math.atan2(dy, Math.hypot(dx, dz));
      const x = (target - yaw) / 0.005,
        y = (pt - pitch) / 0.004;
      if (Math.abs(x) + Math.abs(y) < 0.01) return;
      const n = Math.max(
        1,
        Math.ceil(Math.max(Math.abs(x), Math.abs(y)) / 115),
      );
      const viewport = page.viewportSize(),
        left = viewport.width * 0.49,
        top = viewport.height * 0.48;
      for (let i = 0; i < n; i++) {
        await page.mouse.move(left, top);
        await page.mouse.down({ button: "right" });
        await page.mouse.move(left + x / n, top + y / n);
        await page.mouse.up({ button: "right" });
      }
      yaw = target;
      pitch = pt;
    }

    let time = 1e8,
      index = 0;
    async function frame(cam, to, advance, file) {
      const pose = await page.evaluate(
        ({ cam, advance }) => {
          const { phys, simulate, camera } = debug;
          const el = (id) => document.getElementById(id);
          const c = phys.carriers.find((t) => t.line?.id === "ridge-cable");
          if (debug.stats().lens) el("back").click();
          for (let i = 0; i < advance; i++) simulate(1 / 60);
          camera.position.set(...cam.map((v, i) => v + c.pos.toArray()[i]));
          el("photo").click();
          return {
            phase: c.cableStatus.doors,
            velocity: c.cableStatus.velocity,
            position: c.pos.toArray(),
          };
        },
        { cam, advance },
      );
      await aim(cam, to);
      const picture = await page.evaluate(
        ({ time, cine }) => {
          tick(time);
          const r = debug.renderer;
          r.getContext().finish();
          return r.domElement.toDataURL(
            cine ? "image/jpeg" : "image/png",
            0.89,
          );
        },
        { time: (time += cine ? 167 : 60), cine },
      );
      const bytes = Buffer.from(picture.split(",")[1], "base64");
      if (bytes.length < 8000) throw Error("empty capture");
      writeFileSync(
        out +
          "/" +
          (file || String(index++).padStart(4, "0")) +
          (cine ? ".jpg" : ".png"),
        bytes,
      );
      if (!cine) console.log(file, JSON.stringify(pose), bytes.length);
    }
    const here = [9.65, 7.1, 10.1],
      center = [-0.3, 3.75, -1.24],
      host = [10.7, 8.9, 4.4],
      pulleys = [0, 6.1, 0],
      scenic = [-11.5, 4.9, 10.8],
      wagon = [0, 2.38, 0];
    async function depart() {
      await page.evaluate(() => {
        if (debug.stats().lens) document.getElementById("back").click();
        debug.game.press("F");
        debug.simulate(1 / 60);
        if (
          debug.phys.carriers.find((t) => t.line?.id === "ridge-cable")
            .cableStatus.doors !== "closing"
        )
          throw Error("photo departure failed");
      });
    }
    if (cine) {
      for (let i = 0; i < 4; i++) await frame(here, center, 0);
      await depart();
      for (let i = 0; i < 24; i++) await frame(here, center, 10);
      // Jump cut, but no teleport: all skipped steps still run the real physics.
      await frame(scenic, wagon, 965);
      for (let i = 0; i < 24; i++) await frame(scenic, wagon, 10);
      console.log(
        "53 actual renderer frames at 6fps; two continuous shots separated by a cut.",
      );
    } else {
      await frame(here, center, 0, "01-station-clearance");
      await frame(host, pulleys, 0, "02-real-gear-assembly");
      await depart();
      await frame(here, center, 27, "03-closing-interlock");
      await frame(scenic, wagon, 441, "04-on-the-cables");
      await frame(
        [7.4, 5.78, -8.25],
        [0, 3.24, 0],
        1000,
        "05-upper-station-open",
      );
    }
  },
  {
    viewport: cine ? { width: 580, height: 326 } : { width: 1280, height: 720 },
    isMobile: false,
    hasTouch: false,
  },
);
