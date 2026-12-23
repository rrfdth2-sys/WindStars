// Exercise the actual practice deck collider, including the centre seam,
// at the speeds used by the linked double strike.
import { withBrowser } from "./browser.mjs";
import assert from "node:assert/strict";
await withBrowser(async (page) => {
  await page.goto("/__blank");
  const output = await page.evaluate(async () => {
    const { Adventure } = await import("/src/game.ts");
    const { Physics, initPhysics } = await import("/src/physics.ts");
    const { buildCourt } = await import("/src/practice/court.ts");
    const { Vector3: V, Scene } =
      await import("/node_modules/three/build/three.module.js");
    await initPhysics();
    const phys = new Physics(),
      scene = new Scene();
    const g = new Adventure(scene, phys, {}, () => {}),
      zero = new V();
    buildCourt(scene, phys);
    g.courtSkills = true;
    const result = [];
    for (const length of [2.6, 6.5]) {
      let low = Infinity,
        high = -Infinity,
        unsteady = 0,
        miss = 0,
        frames = 0,
        worst;
      for (let i = 0; i < 72; i++) {
        const a = (i * Math.PI) / 36;
        g.warp(35, 78, 110, a);
        g.foes.forEach((f, j) => {
          f.practice = true;
          f.push.setScalar(0);
          f.hp = 1000;
          f.carry = f.vertical = 0;
          if (!j)
            f.home.set(
              35 - Math.sin(a) * length,
              79,
              110 - Math.cos(a) * length,
            );
          else f.home.set(50, 79, 126);
          f.root.position.copy(f.home);
        });
        for (let n = -12; n < 65; n++) {
          if (n === 0 || n === 18) g.press("Q");
          g.tick(zero, false, false, 0);
          if (n < 0) continue;
          frames++;
          const dy = g.p.y - 78;
          if (dy < low) worst = [i * 5, n, dy];
          low = Math.min(low, dy);
          high = Math.max(high, dy);
          if (g.air || !phys.grounded) unsteady++;
        }
        if (g.foes[0].hp !== 922) miss++;
      }
      result.push({ length, frames, low, high, unsteady, miss, worst });
    }
    const steps = (n, dir = zero) => {
      for (let i = 0; i < n; i++) g.tick(dir, false, false, 0);
    };
    const warp = (x, z, yaw = 0) => {
      g.warp(x, 78, z, yaw);
      g.foes.forEach((t) => (t.hp = 0));
      steps(14);
    };
    const climbs = [];
    for (const x of [22, 48]) {
      warp(x, 116);
      steps(150, new V(0, 0, -1));
      climbs.push(g.p.y);
    }
    warp(35, 100);
    g.press("Q");
    steps(52);
    const wall = g.p.z;
    warp(35, 110);
    g.press("jump");
    steps(30);
    const apex = g.p.y;
    steps(80);
    const landing = g.p.y;
    // Walk off between the pylons. A free dash stops on the last valid step
    // but normal forward motion must still leave the ground afterwards.
    const angle = 0.19;
    warp(35 - 22 * Math.sin(angle), 110 - 22 * Math.cos(angle), angle);
    g.press("Q");
    steps(54);
    const edge = Math.hypot(g.p.x - 35, g.p.z - 110);
    const stood = phys.grounded;
    steps(36, new V(-Math.sin(angle), 0, -Math.cos(angle)));
    return {
      result,
      climbs,
      wall,
      apex,
      landing,
      edge,
      stood,
      fell: g.air && g.p.y < 77.9,
    };
  });
  console.log("deck", JSON.stringify(output));
  if (process.env.REFERENCE) return;
  for (const r of output.result) {
    assert(r.low >= 0 && r.high < 0.025);
    assert.equal(r.miss, 0);
    assert.equal(r.unsteady, 0);
  }
  assert(output.climbs.every((y) => y > 80.3));
  assert(output.wall > 96.8 && output.wall < 97.7);
  assert(output.apex > 80 && Math.abs(output.landing - 78.012) < 0.02);
  assert(output.stood && output.edge < 24 && output.edge > 23 && output.fell);
  console.log("PASS stairs, ramp, wall, jump, landing and walk off edge");
  console.log(
    "PASS 144 two-hit runs on the real court with continuous foot support",
  );
});
