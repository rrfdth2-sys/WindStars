import assert from "node:assert/strict";
import { withBrowser } from "./browser.mjs";

// Independent Rapier fixture: exercise descent, repeated round trips, and
// lower/upper support at the same horizontal position. No game/core edits.
await withBrowser(async (page) => {
  await page.goto("/__blank");
  const data = await page.evaluate(async () => {
    // /__blank bypasses Vite's HTML bootstrap. Load the project-defined
    // DEV constants before importing the real Physics/cartography graph.
    await import("/@vite/env");
    const { Physics, initPhysics } = await import("/src/physics.ts");
    const { timberHouse } = await import("/src/world/timber.ts");
    const { group, V } = await import("/src/art.ts");
    await initPhysics();
    const origin = new V(17, 5.3, 90);
    const phys = new Physics();
    const house = timberHouse(group({ add() {} }, 0, 0, 0), phys,
      origin, "jade", "云岭驿站");
    const p = origin.clone().add(new V(0, 0, 3.7));
    phys.warp(p); // only initial fixture placement
    let frame = 0;
    const sample = () => ({ xyz: p.clone().sub(origin).toArray(),
      support: phys.surface(p.x, p.y, p.z) - origin.y, grounded: phys.grounded });
    const tick = (vx = 0, vz = 0) => {
      house.tick(p, 1 / 60);
      phys.move(p, new V(vx, -0.21, vz), frame++ / 60);
      return sample();
    };
    const settle = () => { for (let i = 0; i < 60; i++) tick(); return sample(); };
    const walk = (axis, target) => {
      const trace = [];
      const sign = Math.sign(origin[axis] + target - p[axis]);
      let n = 0;
      while (n++ < 260 && sign * (origin[axis] + target - p[axis]) > 0.035) {
        trace.push(axis === "x" ? tick(sign * 3, 0) : tick(0, sign * 3));
      }
      return { axis, target, trace, end: settle() };
    };
    const lower = settle();
    const cycles = [];
    // Clear east stair, back landing, central upper gallery, then reverse.
    for (let i = 0; i < 3; i++) {
      const legs = [walk("x", 3.68), walk("z", -4.38), walk("x", 0),
        walk("z", 3.7), walk("z", -4.38), walk("x", 3.68),
        walk("z", 3.7), walk("x", 0)];
      cycles.push({ legs, upper: legs[3].end, lower: legs[7].end });
    }
    return { lower, cycles };
  });
  console.log(JSON.stringify(data, null, 2));
  const floor = (s, expected, name) => {
    assert(s.xyz.every(Number.isFinite) && Number.isFinite(s.support), `${name}: finite`);
    assert(Math.abs(s.xyz[1] - expected) <= 0.05, `${name}: foot height ${s.xyz[1]}`);
    assert(Math.abs(s.support - expected) <= 0.02, `${name}: support ${s.support}`);
    assert(s.grounded, `${name}: not grounded`);
  };
  floor(data.lower, 0, "initial lower floor");
  assert.equal(data.cycles.length, 3);
  for (const [i, c] of data.cycles.entries()) {
    for (const [j, leg] of c.legs.entries()) {
      const name = `round ${i + 1}, leg ${j + 1}`;
      assert(leg.trace.length < 260, `${name}: movement timed out`);
      const axis = leg.axis === "x" ? 0 : 2;
      assert(Math.abs(leg.end.xyz[axis] - leg.target) <= 0.12, `${name}: target not reached`);
      for (const s of leg.trace) {
        assert(s.xyz.every(Number.isFinite), `${name}: nonfinite position`);
        assert(s.xyz[1] >= -0.05 && s.xyz[1] <= 3.65, `${name}: fell through or rose above floors`);
      }
    }
    const ascend = c.legs[1], descend = c.legs[6];
    floor(ascend.end, 3.6, `round ${i + 1}: top landing`);
    floor(descend.end, 0, `round ${i + 1}: bottom landing`);
    for (const [leg, sign] of [[ascend, 1], [descend, -1]]) {
      const heights = leg.trace.map(s => s.xyz[1]);
      assert(heights.some(y => y > 1.0 && y < 2.6), "must traverse intermediate stair heights");
      for (let j = 1; j < heights.length; j++) {
        const delta = heights[j] - heights[j - 1];
        assert(Math.abs(delta) <= 0.32, `round ${i + 1}: stair height jump ${delta}`);
        assert(sign * delta >= -0.08, `round ${i + 1}: stair movement reversed vertically`);
      }
    }
    floor(c.upper, 3.6, `round ${i + 1}: upper floor`);
    floor(c.lower, 0, `round ${i + 1}: lower floor`);
    assert(Math.hypot(c.upper.xyz[0] - c.lower.xyz[0], c.upper.xyz[2] - c.lower.xyz[2]) <= 0.12,
      "upper and lower floors must support the same horizontal location");
    assert(Math.hypot(c.lower.xyz[0] - data.lower.xyz[0], c.lower.xyz[2] - data.lower.xyz[2]) <= 0.12,
      "round trip must not accumulate horizontal drift");
    console.log(`PASS F01-02 stair round trip ${i + 1}`);
  }
});
console.log("PASS F01-02 all stair regressions");
