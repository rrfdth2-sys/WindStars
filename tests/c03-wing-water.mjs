// Direct powered descent with no intervening R or glide. Exercise the
// Adventure host, S4 water and the real Rapier capsule at Mirror Lake.
import { withBrowser } from "./browser.mjs";
import assert from "node:assert/strict";

await withBrowser(async (page) => {
  await page.goto("/__blank");
  const result = await page.evaluate(async () => {
    const T = await import("/node_modules/three/build/three.module.js");
    const { Adventure } = await import("/src/game.ts");
    const { Physics, initPhysics } = await import("/src/physics.ts");
    const { pool } = await import("/src/cartography/water/map.ts");
    await initPhysics();
    const phys = new Physics();
    const game = new Adventure(new T.Scene(), phys, {}, () => {});
    const p = game.p,
      idle = new T.Vector3();
    const lake = pool(p.clone().set(6, -0.6, 43));
    if (!lake || lake.depth < 5) throw Error("missing lake");
    phys.box(6, -lake.depth - 0.5, 43, 30, 1, 30);
    const physics = phys.move.bind(phys);
    const traversal = game.traversal.step.bind(game.traversal);
    let moves = 0,
      commands = 0;
    phys.move = (...a) => {
      moves++;
      return physics(...a);
    };
    game.traversal.step = (...a) => {
      commands++;
      return traversal(...a);
    };

    const trials = [];
    for (const free of [false, true]) {
      game.warp(6, 7, 43, 0);
      game.cd.R = 0;
      game.courtSkills = true;
      const previous = game.wake.counts.entry;
      let step = 0,
        swimAt = -1,
        deepWing = 0,
        jump = 0;
      const tick = (dive = false, up = false) => {
        const from = p.clone();
        if (free) game.wing = 1;
        commands = moves = 0;
        game.tick(idle, dive, up, 0);
        step++;
        if (moves !== 1 || commands > 1 || (game.swim && commands !== 1))
          throw Error("duplicate or missing movement");
        jump = Math.max(jump, p.distanceTo(from));
        if (p.y < -1.2 && game.fly) deepWing++;
        if (game.swim && swimAt < 0) swimAt = step;
      };
      const read = () => ({
        step,
        depth: +game.motion.depth.toFixed(3),
        y: +p.y.toFixed(3),
        vy: +game.v.y.toFixed(3),
        fly: game.fly,
        glide: game.glide,
        wet: game.swim,
        mode: game.traversal.mode,
        anim: game.anim,
        cd: +game.cd.R.toFixed(3),
      });
      game.press("R");
      for (let i = 0; i < 20; i++) tick();
      const powered = read();
      for (let i = 0; i < 82; i++) tick(true);
      const submerged = read();
      // Let the normal cooldown expire at depth before trying the wing key.
      for (let i = 0; i < 260; i++) tick();
      game.press("R");
      for (let i = 0; i < 4; i++) tick();
      const refused = read();
      for (let i = 0; i < 240 && p.y < -0.77; i++) tick(false, true);
      for (let i = 0; i < 135; i++) tick();
      const surface = read();
      game.press("R");
      for (let i = 0; i < 36; i++) tick(false, true);
      const launch = read();
      trials.push({
        free,
        powered,
        submerged,
        refused,
        surface,
        launch,
        deepWing,
        swimAt,
        jump: +jump.toFixed(3),
        entries: game.wake.counts.entry - previous,
      });
    }
    phys.world.free();
    return trials;
  });
  for (const trial of result) console.log("lake", JSON.stringify(trial));
  for (const t of result) {
    assert(t.powered.fly && t.powered.vy >= 0);
    assert(t.swimAt > 20 && t.swimAt < t.submerged.step && !t.deepWing);
    assert(t.entries === 1 && t.jump < 0.4);
    assert(
      t.submerged.wet &&
        !t.submerged.fly &&
        !t.submerged.glide &&
        t.submerged.mode === "swim" &&
        t.submerged.cd > 0,
    );
    assert(
      t.refused.depth > 1.2 && t.refused.wet && !t.refused.fly && !t.refused.cd,
    );
    assert(t.surface.wet && t.surface.depth < 0.87 && t.surface.depth > 0.39);
    assert(t.launch.fly && !t.launch.wet && t.launch.vy > 8 && t.launch.y > 2);
  }
  console.log(
    "PASS powered entry, one splash, one move, no deep wings, surface relaunch with normal or unlimited power",
  );
});
