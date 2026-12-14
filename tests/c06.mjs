// Isolated lanes use the host GLB, Adventure and the unmodified Rapier world.
import { withBrowser } from "./browser.mjs";
await withBrowser(async (page) => {
  await page.goto("/__blank");
  await page.exposeFunction("pass", (...s) => console.log("PASS", ...s));
  await page.evaluate(async () => {
    const { initPhysics, Physics } = await import("/src/physics.ts");
    const { Resources } = await import("/src/assets.ts");
    const { Adventure } = await import("/src/game.ts");
    const { Character } = await import("/src/character.ts");
    const { V } = await import("/src/art.ts");
    await initPhysics();
    const phys = new Physics(),
      file = await new Resources().gltf.loadAsync("/liora.glb");
    const scene = file.scene.clone(false),
      g = new Adventure(scene, phys, {}, () => {}),
      hero = new Character(scene, file, {});
    phys.box(0, 159.5, 0, 60, 1, 90);
    const zero = new V(),
      b = hero.bone("blade"),
      h = hero.bone("hand1");
    const pos = (node, x = 0, y = 0, z = 0) =>
      node.localToWorld(new V(x, y, z));
    const check = async (ok, k, data = "") => {
      if (!ok) throw Error(k + " " + JSON.stringify(data));
      await pass(k, JSON.stringify(data));
    };
    const run = (n, dir = zero, skip = 1, observe = () => {}) => {
      for (let i = 0; i < n; i++) {
        g.tick(dir, false, false, 0);
        if ((i + 1) % skip) continue;
        const p = g.p.clone();
        hero.root.position.copy(p);
        hero.root.rotation.y = g.yaw;
        hero.update(
          skip / 60,
          g.time,
          g.anim,
          g.motion.speed,
          phys,
          !g.air,
          g.traversalAnim,
          g.motion,
          1,
        );
        if (!p.equals(g.p)) throw Error("render moved player");
        const base = pos(b),
          tip = pos(b, 0, 1.085);
        if (!Number.isFinite(tip.length())) throw Error("invalid tip");
        if (
          g.motion.draw === 1 &&
          base.distanceTo(pos(h, 0.002, -0.046, -0.017)) > 1e-5
        )
          throw Error("grip");
        observe({ i, base, tip, state: hero.poseState });
      }
    };
    const reset = (x = 0, y = 160, z = 22) => {
      g.warp(x, y, z, 0);
      run(32);
    };
    const tap = () => {
      g.press("down");
      g.press("up");
    };
    reset();
    const hip = () => pos(hero.bone("pelvis"), 0.296, -0.002, -0.135);
    await check(
      b.parent === h && hip().distanceTo(pos(b)) < 1e-5,
      "stowed hip transform",
      b.parent.name,
    );
    tap();
    run(9);
    await check(
      g.motion.draw === 1 &&
        pos(b).distanceTo(pos(h)) < 0.055 &&
        b.scale.y > 0.99,
      "draw / palm binding",
      b.position.toArray(),
    );
    run(88);
    await check(
      g.motion.draw === 0 && hip().distanceTo(pos(b)) < 1e-5,
      "return to hip",
    );
  });
});
