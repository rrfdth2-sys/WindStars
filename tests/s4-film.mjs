// Actual game frames, not a second renderer. Fixed starts only at scene cuts.
// No synthetic in-betweens. s4-dive.mjs independently checks continuous access.
import { withBrowser, manual, ready } from "./browser.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const check = !!process.env.FILM_CHECK;
const out = process.env.OUT || "v03-shots/s4-film";
if (!check) mkdirSync(out, { recursive: true });
const frames = [];
const segments = [
  ["01-fall", [28, -0.7, 14], [9.8, 16.8, 43.6], [30.8, 19.2, 2.6], 29],
  ["02-rill", [33.5, 36.12, -2.7], [21.5, 42.8, 10.3], [30.2, 35.1, -1.1], 23],
  ["03-spray", [35, -0.88, 10.35], [37, 2.24, 18.6], [27, 2.42, 7.3], 27],
  ["04-dive", [19.74, -6.96, 44.5], null, [0, 0.048], 161],
  ["05-echo", [-67.8, -29.54, -178], null, [1.4, 0.04], 22],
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
      el("quality").selectedIndex = 1;
      el("sun").value = 9.1;
      el("sun").dispatchEvent(new Event("input"));
      for (const id of ["adaptive", "quality"])
        el(id).dispatchEvent(new Event("change"));
      let held = [];
      window.pressShot = (...keys) => {
        for (const k of held)
          if (!keys.includes(k))
            dispatchEvent(new KeyboardEvent("keyup", { code: k }));
        for (const k of keys)
          if (!held.includes(k))
            dispatchEvent(new KeyboardEvent("keydown", { code: k }));
        held = keys;
      };
    });
    let yaw = 0,
      pitch = 0.115;
    const aim = async (x, y) => {
      const dx = (x - yaw) / 0.005,
        dy = (y - pitch) / 0.004;
      const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 139));
      for (let i = 0; i < n; i++) {
        await page.mouse.move(460, 254);
        await page.mouse.down({ button: "right" });
        await page.mouse.move(460 + dx / n, 254 + dy / n);
        await page.mouse.up({ button: "right" });
      }
      yaw = x;
      pitch = y;
    };
    for (const [name, start, cam, target, count] of segments) {
      if (check && cam) continue;
      await page.evaluate(
        ({ cam, start }) => {
          const { camera, game, simulate } = debug;
          pressShot();
          if (document.body.classList.contains("lens"))
            document.getElementById("back").click();
          game.warp(...start, 0);
          for (let i = 0; i < 3; i++) simulate(1 / 60);
          if (cam) {
            camera.position.set(...cam);
            document.getElementById("photo").click();
          }
        },
        { cam, start },
      );
      if (cam) {
        const [x, y, z] = cam,
          [a, b, d] = target;
        await aim(
          Math.atan2(a - x, z - d),
          Math.atan2(y - b, Math.hypot(a - x, z - d)),
        );
      } else await aim(...target);
      for (let i = 0; i < count; i++) {
        const index = frames.length;
        const shot = await page.evaluate(
          ({ i, index, name, check }) => {
            const { game: g, p, simulate, renderer, camera, world } = debug;
            if (name === "04-dive") {
              const k = [];
              const x =
                p.z > 34
                  ? 20
                  : p.z > 27
                    ? 20.62
                    : p.z > 17
                      ? 20.62 + 0.434 * (27 - p.z)
                      : 25.06;
              const y =
                p.z > 38
                  ? -7.99
                  : p.z > 31
                    ? -8.23
                    : p.z > 15.4
                      ? -8.67
                      : -0.71;
              const gap = x - p.x - g.v.x * 0.27;
              if (p.z > 7.65) k.push("KeyW");
              if (Math.abs(gap) > 0.23) k.push(gap > 0 ? "KeyD" : "KeyA");
              if (g.swim && p.y + g.v.y * 0.14 > y + 0.055) k.push("ShiftLeft");
              pressShot(...k);
            }
            if (name === "05-echo")
              pressShot(
                ...(i < 13 ? ["KeyW", "ControlLeft"] : []),
                ...(p.y + g.v.y * 0.16 > -29.38 ? ["ShiftLeft"] : []),
              );
            const before = p.clone();
            if (check) for (let n = 0; n < 6; n++) simulate(1 / 60);
            else tick(1e7 + index * 100);
            if (p.distanceTo(before) > 1.25 || g.fly)
              throw Error("invalid step or flight " + p.toArray());
            const at = p.toArray().map((v) => +v.toFixed(3));
            const view = camera.position.toArray().map((v) => +v.toFixed(3));
            const record = {
              index,
              name,
              at,
              view,
              region: world.label(p),
              swimming: g.swim,
            };
            if (check) return { record };
            renderer.getContext().finish();
            const canvas = renderer.domElement;
            if (canvas.width !== 960 || canvas.height !== 540)
              throw Error("adaptive frame changed");
            return { record, url: canvas.toDataURL("image/jpeg", 0.951) };
          },
          { i, index, name, check },
        );
        if (!check) {
          const bytes = Buffer.from(shot.url.split(",")[1], "base64");
          if (bytes.length < 4700) throw Error("empty capture");
          writeFileSync(
            out + "/" + String(index).padStart(4, "0") + ".jpg",
            bytes,
          );
        }
        frames.push(shot.record);
        if (i % 10 === 0 || i === count - 1)
          console.log(index, name, shot.record.at, shot.record.region);
        if (
          name === "04-dive" &&
          shot.record.at[2] < 8 &&
          shot.record.at[1] > -0.82 &&
          i > 82
        )
          break;
      }
      if (!check)
        writeFileSync(
          out + "/video.json",
          JSON.stringify(
            {
              fps: 10,
              width: 960,
              height: 540,
              fixedStep: 1 / 60,
              quality: 1,
              frames,
            },
            null,
            2,
          ) + "\n",
        );
    }
    const dive = frames.filter((f) => f.name === "04-dive");
    assert(
      dive.some((f) => f.region.includes("沉钟")) &&
        dive.some((f) => f.region.includes("浮灯")),
    );
    assert(
      dive.every((f) => f.swimming) &&
        dive.at(-1).at[2] < 10 &&
        dive.at(-1).at[1] > -1.1,
    );
    console.log(
      check ? "PASS motion rehearsal only" : "PASS recorded",
      frames.length,
      "frames; continuous dive",
      dive.length,
    );
  },
  {
    viewport: { width: 960, height: 540 },
    deviceScaleFactor: 1,
    isMobile: false,
    hasTouch: false,
  },
);
