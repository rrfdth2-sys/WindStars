import assert from "node:assert/strict";
import { manual, ready, snap } from "./browser.mjs";

// Actual keyboard event handlers and the host's own 60 Hz tick. These tests
// never move the capsule directly, set flight energy, or skip vehicle frames.
export async function pilot(
  page,
  { url = "/", start: spawn = [0, 115], prefix = "s2x-" } = {},
) {
  await manual(page);
  await page.goto(url);
  await ready(page);
  await page.evaluate(() => {
    const { game: g, p, world, phys, simulate } = debug,
      held = new Set();
    let frames = 0,
      minY = p.y,
      swimFrames = 0;
    const layers = [];
    function key(code, down) {
      if (held.has(code) === down) return;
      window.dispatchEvent(
        new KeyboardEvent(down ? "keydown" : "keyup", { code }),
      );
      if (down) held.add(code);
      else held.delete(code);
    }
    function drive(n, buttons = []) {
      for (const k of held) if (!buttons.includes(k)) key(k, false);
      for (const k of buttons) key(k, true);
      for (let i = 0; i < n; i++) {
        const x = p.x,
          y = p.y,
          z = p.z;
        simulate(1 / 60);
        if (g.fly || Math.hypot(p.x - x, p.y - y, p.z - z) > 1.1)
          throw Error("nonphysical displacement " + p.toArray());
        frames++;
        if (g.swim) swimFrames++;
        const l = world.layer(p);
        if (layers.at(-1) !== l) layers.push(l);
        minY = Math.min(minY, p.y);
      }
    }
    const state = () => ({
      layer: world.layer(p),
      name: world.label(p),
      xyz: p.toArray().map((n) => +n.toFixed(3)),
      anim: g.anim,
      aboard: phys.carriers.findIndex((c) => c.aboard(p)),
      swimming: g.swim,
      ground: phys.grounded,
      frames,
      swimFrames,
      minY: +minY.toFixed(2),
      layers: [...layers],
    });
    function go(x, z, dive = false) {
      let limit = Math.ceil(42 * Math.hypot(p.x - x, p.z - z) + 340);
      while (limit > 0) {
        const err = Math.hypot(p.x - x, p.z - z);
        if (err < 0.31 && Math.hypot(g.v.x, g.v.z) < 1.8) {
          drive(20);
          return state();
        }
        const brake = g.swim ? 0.22 : 0.08;
        const dx = x - p.x - g.v.x * brake,
          dz = z - p.z - g.v.z * brake;
        const buttons = [];
        if (Math.abs(dx) > 0.116) buttons.push(dx > 0 ? "KeyD" : "KeyA");
        if (Math.abs(dz) > 0.116) buttons.push(dz > 0 ? "KeyS" : "KeyW");
        if (dive && p.z < dive[1] && p.z > dive[0]) buttons.push("ShiftLeft");
        drive(3, buttons);
        limit -= 3;
      }
      throw Error("unreachable " + [x, z] + " from " + JSON.stringify(state()));
    }
    window.pilot = { go, drive, state };
  });
  const state = () => page.evaluate(() => pilot.state());
  const print = (name, s) =>
    console.log(
      name,
      s.layer,
      JSON.stringify(s.xyz),
      s.name,
      s.anim,
      "t",
      s.frames,
    );
  const go = async (x, z, layer, dive) => {
    const s = await page.evaluate(
      ([x, z, dive]) => pilot.go(x, z, dive),
      [x, z, dive],
    );
    print("walk", s);
    assert(
      Math.hypot(s.xyz[0] - x, s.xyz[2] - z) < 0.56,
      "walk endpoint " + [x, z],
    );
    if (layer) assert.equal(s.layer, layer);
    return s;
  };
  const drive = async (n, ...keys) =>
    page.evaluate(
      ([n, keys]) => {
        pilot.drive(n, keys);
        return pilot.state();
      },
      [n, keys],
    );
  const use = async (n = 12) => {
    await drive(1, "KeyF");
    return drive(n);
  };
  const shot = async (name) => {
    if (!process.env.FAST) await snap(page, prefix + name);
  };
  const start = await state();
  print("spawn", start);
  assert(Math.hypot(start.xyz[0] - spawn[0], start.xyz[2] - spawn[1]) < 0.2);
  return { state, go, drive, use, shot };
}
