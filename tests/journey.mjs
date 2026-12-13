import { withBrowser, manual, ready } from "./browser.mjs";
import assert from "node:assert/strict";

// No warps or save preloading. Steer with the actual window key handlers.
await withBrowser(
  async (page) => {
    await manual(page);
    await page.goto("/");
    await ready(page);
    await page.evaluate((deep) => {
      const { game: g, p, simulate, route } = debug;
      const held = new Set();
      const key = (code, down) => {
        if (held.has(code) === down) return;
        window.dispatchEvent(
          new KeyboardEvent(down ? "keydown" : "keyup", { code }),
        );
        if (down) held.add(code);
        else held.delete(code);
      };
      function drive(frames, buttons = []) {
        for (const k of held) if (!buttons.includes(k)) key(k, false);
        for (const k of buttons) key(k, true);
        for (let i = 0; i < frames; i++) simulate(1 / 60);
      }
      window.navigate = (i) => {
        const { x, y, z, name } = route.sites[i];
        const target = (x, y, z, fly, frames = 1050) => {
          for (let j = 0; j < frames; j += 4) {
            const dx = x - p.x - g.v.x * (fly ? 0.36 : 0.09),
              dz = z - p.z - g.v.z * (fly ? 0.36 : 0.09),
              dy = y - p.y - g.v.y * 0.25;
            const keys = [];
            if (Math.abs(dx) > 0.49) keys.push(dx > 0 ? "KeyD" : "KeyA");
            if (Math.abs(dz) > 0.49) keys.push(dz > 0 ? "KeyS" : "KeyW");
            if (fly && Math.abs(dy) > 0.46)
              keys.push(dy > 0 ? "Space" : "ShiftLeft");
            if (
              Math.hypot(x - p.x, z - p.z) < 0.92 &&
              (!fly || Math.abs(p.y - y) < 1.25) &&
              Math.hypot(g.v.x, g.v.z) < 3.3
            )
              return;
            drive(4, keys);
          }
          throw Error(
            name +
              " approach " +
              [x, y, z] +
              " from " +
              p.toArray() +
              " " +
              g.anim +
              " " +
              g.wing,
          );
        };
        if (i === 2) {
          drive(1, ["KeyF"]);
          drive(110);
          target(x, y, z, false);
          drive(60);
          if (deep) {
            const trail = [];
            for (const dir of ["KeyW", "KeyS"]) {
              const north = dir === "KeyW";
              for (
                let j = 0;
                j < 1250 && (north ? p.z > -198 : p.z < -33);
                j++
              ) {
                const dive = p.z < -158 && p.z > -178;
                drive(4, dive ? [dir, "ShiftLeft"] : [dir]);
                const layer = debug.world.layer(p);
                if (trail.at(-1) !== layer) trail.push(layer);
              }
              drive(55);
              if (north ? debug.world.label(p) !== "星泉密殿" : p.z < -34)
                throw Error("depths " + p.toArray());
            }
            if (trail.join("/") !== "L0/L-1/L-2/L-1/L0")
              throw Error("levels " + trail);
            window.depthTrail = trail;
          }
        } else if (i === 6) {
          target(x, y, z, false);
          drive(60);
        } else {
          if (i === 3) {
            target(-144, 8, -19, false);
            drive(60);
          }
          drive(1, ["KeyR"]);
          if (!g.fly) throw Error(name + " could not fly");
          const alt = [27, 34, 0, 48, 87, 107][i];
          target(p.x, alt, p.z, true);
          target(x, alt, z, true);
          target(x, y + 0.9, z, true);
          drive(20, ["ShiftLeft"]);
          drive(1, ["KeyR"]);
          drive(252);
        }
        return [name, ...p.toArray(), g.anim, g.wing, route.count];
      };
    }, !!process.env.STRATA);
    for (let i = 0; i < 7; i++) {
      const result = await page.evaluate((i) => window.navigate(i), i);
      if (i === 2 && process.env.STRATA)
        console.log("round trip", await page.evaluate(() => window.depthTrail));
      console.log(...result);
      assert.equal(result.at(-1), i + 1);
      assert.equal(result[4], "idle");
    }
    console.log("PASS continuous journey through seven stops without warp");
  },
  { viewport: { width: 640, height: 360 } },
);
