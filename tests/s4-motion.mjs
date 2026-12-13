// Fixed test locations are deliberate. The separate s4-dive tour has no warp.
import { withBrowser, ready, manual } from "./browser.mjs";
import assert from "node:assert/strict";
await withBrowser(async (p) => {
  await manual(p);
  await p.goto("/");
  await ready(p);
  const data = await p.evaluate(async () => {
    const { game: g, p, phys, waters, simulate, book, save, world } = debug;
    const { river } = await import("/src/land.ts");
    const button = (code, value) =>
      window.dispatchEvent(
        new KeyboardEvent(value ? "keydown" : "keyup", { code }),
      );
    const step = (n, ...keys) => {
      keys.forEach((k) => button(k, true));
      let min = 1e6,
        maxStep = 0;
      for (let i = 0; i < n; i++) {
        const start = p.clone();
        simulate(1 / 60);
        maxStep = Math.max(maxStep, p.distanceTo(start));
        min = Math.min(min, p.y);
        if (!Number.isFinite(min + maxStep) || maxStep > 0.65 || g.fly)
          throw Error("motion discontinuity " + p.toArray());
      }
      keys.forEach((k) => button(k, false));
      return {
        xyz: p.toArray(),
        velocity: g.v.toArray(),
        swim: g.swim,
        min,
        maxStep,
        ground: phys.grounded,
        region: waters.sample(p)?.body.id,
      };
    };
    const riverRun = (k) => {
      g.warp(177, -0.64, river(177), 0);
      return step(145, ...k);
    };
    const forward = riverRun(["KeyA"]),
      back = riverRun(["KeyD"]),
      drift = riverRun([]);
    g.warp(26.8, -0.65, 8.55, 0);
    const wash = step(90);
    const escape = step(180, "KeyS");
    g.warp(6, 2, 43, 0);
    const float = step(275);
    const dive = step(440, "ShiftLeft"),
      rise = step(245, "Space");
    const prop = phys.props.find((x) => x.kind === 0).body;
    prop.setTranslation({ x: p.x + 3, y: -5, z: p.z }, true);
    prop.setLinvel({ x: -5, y: 0, z: 1 }, true);
    step(95);
    const rising = { ...prop.translation() };
    step(265);
    const crate = {
      rising,
      position: { ...prop.translation() },
      velocity: { ...prop.linvel() },
    };
    step(55, "KeyW");
    const saved = step(127, "ShiftLeft");
    save();
    const chk = book.data.position;
    if (!chk || !world.restore(chk) || world.restore(chk).distanceTo(p) > 0.13)
      throw Error("wet restore invalid");
    return {
      forward,
      back,
      drift,
      wash,
      escape,
      float,
      dive,
      rise,
      crate,
      wake: { ...g.wake.counts },
      saved,
      chk,
    };
  });
  console.log(JSON.stringify(data, null, 2));
  assert(
    data.forward.xyz[0] < 177 &&
      data.back.xyz[0] > 177 &&
      data.drift.xyz[0] < 176.1,
  );
  assert(177 - data.forward.xyz[0] > data.back.xyz[0] - 177 + 1.25);
  assert(data.wash.xyz[2] > 9 && data.escape.xyz[2] > 17);
  assert(data.float.swim && Math.abs(data.float.xyz[1] + 0.64) < 0.05);
  assert(
    data.dive.min >= -9.05 && data.dive.min < -8.7 && data.rise.xyz[1] > -0.8,
  );
  assert(data.crate.rising.y > -4 && data.crate.rising.y < -1);
  assert(
    Math.abs(data.crate.position.y) < 0.28 &&
      Math.abs(data.crate.velocity.x) < 0.7,
  );
  assert(
    data.wake.dive >= 1 && data.wake.surface >= 1 && data.wake.stroke >= 1,
  );
  assert(data.saved.xyz[1] < -2 && data.chk.layer === "L0");
  await p.reload();
  await ready(p);
  const actual = await p.evaluate(() => ({
    at: debug.p.toArray(),
    saved: debug.book.data.position,
    region: debug.world.identify(debug.p),
  }));
  const error = Math.hypot(...actual.at.map((v, i) => v - data.saved.xyz[i]));
  console.log("reload", JSON.stringify(actual), "error m", error);
  assert(error < 0.15 && actual.region === data.chk.region);
  console.log(
    "PASS host shift dive / space rise / bed / wakes / downstream vs upstream / escape / real Rapier buoyancy / reload",
  );
});
