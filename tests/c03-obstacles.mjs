import assert from "node:assert/strict";
import { withBrowser } from "./browser.mjs";
await withBrowser(async (page) => {
  await page.goto("/__blank");
  const result = await page.evaluate(async () => {
    const { initPhysics, Physics } = await import("/src/physics.ts");
    const { Resources } = await import("/src/assets.ts");
    const { Adventure } = await import("/src/game.ts");
    const { Character } = await import("/src/character.ts");
    const { V } = await import("/src/art.ts");
    await initPhysics();
    const phys = new Physics();
    const file = await new Resources().gltf.loadAsync("/liora.glb");
    const scene = file.scene.clone(false);
    const game = new Adventure(scene, phys, {}, () => {});
    const hero = new Character(scene, file, {});
    phys.box(0, 159.5, 0, 40, 1, 60);
    const logs = [];
    for (const [x, h] of [
      [-6, 0.27],
      [6, 0.79],
    ]) {
      phys.box(x, 160 + h / 2, 0, 4, h, 3);
      game.warp(x, 160, 5, 0);
      const states = new Set();
      let maxY = 0,
        rise = 0,
        peak = 0,
        wall = false;
      for (let i = 0; i < 132; i++) {
        const last = game.p.y;
        game.tick(new V(0, 0, i > 24 ? -1 : 0), false, false, 0);
        hero.root.position.copy(game.p);
        hero.root.rotation.y = game.yaw;
        hero.update(
          1 / 60,
          game.time,
          game.anim,
          game.motion.speed,
          phys,
          !game.air,
          game.traversalAnim,
          game.motion,
          1,
        );
        states.add(hero.poseState);
        wall ||= phys.wall;
        maxY = Math.max(maxY, game.p.y - 160);
        rise = Math.max(rise, game.p.y - last);
        peak = Math.max(peak, game.motion.lift);
      }
      logs.push({
        h,
        maxY,
        rise,
        peak,
        wall,
        z: game.p.z,
        states: [...states],
      });
    }
    phys.world.free();
    return logs;
  });
  console.log(JSON.stringify(result, null, 2));
  const [low, high] = result;
  assert(
    !low.wall &&
      low.z < -1.5 &&
      low.states.includes("step-over") &&
      low.peak > 0.93,
  );
  assert(
    high.wall &&
      high.z < -1.5 &&
      high.states.includes("climb") &&
      high.states.includes("mantle"),
  );
  console.log("PASS autostep and climb crest through Rapier");
});
