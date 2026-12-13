import { withBrowser, manual, ready, snap } from "./browser.mjs";
import assert from "node:assert/strict";
await withBrowser(async (page) => {
  await manual(page);
  await page.goto("/");
  await page.waitForFunction(() => window.debug && window.tick);
  if (!process.env.PROBE) await ready(page);
  const inspect = async (steps, buttons = []) =>
    page.evaluate(
      ([steps, buttons]) => {
        const { p, world, game, phys, simulate } = debug;
        for (const code of buttons)
          window.dispatchEvent(new KeyboardEvent("keydown", { code }));
        for (let i = 0; i < steps; i++) simulate(1 / 60);
        for (const code of buttons)
          window.dispatchEvent(new KeyboardEvent("keyup", { code }));
        return [p.x, p.y, p.z]
          .map((x) => +x.toFixed(2))
          .concat(world.layer(p), world.label(p), game.anim, phys.grounded);
      },
      [steps, buttons],
    );
  await page.evaluate(() => debug.game.warp(-144, 8.3, -20, 0));
  await inspect(1, ["KeyF"]);
  await inspect(90);
  let diving = false;
  for (const direction of ["KeyW", "KeyS"]) {
    let flags = new Set(),
      blocked = false;
    for (let i = 0; i < 115; i++) {
      const state = await inspect(
        30,
        diving ? [direction, "ShiftLeft"] : [direction],
      );
      const [, y, z, layer, name, anim] = state;
      if (i % 3 === 0 || !flags.has(name)) console.log(direction, i, ...state);
      if (!flags.has(name) && !process.env.PROBE && direction === "KeyW") {
        const shot = {
          月脉矿道: "adit",
          辉晶洞窟: "crystal",
          沉钟遗迹: "ruins",
          夜镜地湖: "lake",
          潜星水道: "pool",
          星泉密殿: "vault",
        }[name];
        if (shot) await snap(page, "strata-" + shot);
      }
      if (
        direction === "KeyW" &&
        !process.env.PROBE &&
        z < -194 &&
        z >= -196.32
      )
        await snap(page, "strata-sanctum");
      if (direction === "KeyW" && !process.env.PROBE && z < -47 && z >= -49.4)
        await snap(page, "strata-rails");
      flags.add(name);
      if (!diving && anim === "swim" && Math.abs(z + 168) < 2) {
        const wall = await inspect(60, [direction]);
        console.log("blocked at surface", ...wall);
        assert(direction === "KeyW" ? wall[2] > -167 : wall[2] < -169);
        diving = true;
        blocked = true;
      }
      if (diving && y < -30 && !flags.has("deep")) {
        if (!process.env.PROBE && direction === "KeyW")
          await snap(page, "strata-dive");
        flags.add("deep");
      }
      if (diving && (direction === "KeyW" ? z < -172 : z > -164))
        diving = false;
      if (direction === "KeyW" ? z < -197 : z > -19) break;
    }
    assert(
      blocked &&
        flags.has("deep") &&
        flags.has("辉晶洞窟") &&
        flags.has("星泉密殿"),
    );
    const state = await inspect(60);
    console.log("end", ...state);
    assert(
      direction === "KeyW"
        ? state[2] < -196 && state[3] === "L-2"
        : state[2] > -20 && state[3] === "L0",
    );
  }
  console.log(
    "PASS continuous moon gate, mine, crystal gallery, underwater passage, vault and return",
  );
});
