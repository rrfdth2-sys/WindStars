import { withBrowser } from "./browser.mjs";
import assert from "node:assert/strict";
await withBrowser(async (page) => {
  await page.goto("/__blank");
  const data = await page.evaluate(async () => {
    const { Physics, initPhysics } = await import("/src/physics.ts");
    const { timberHouse } = await import("/src/world/timber.ts");
    const { group, V } = await import("/src/art.ts");
    await initPhysics();
    const scene = group({ add() {} }, 0, 0, 0);
    const origin = new V(17, 5.3, 90);
    const p = origin.clone().add(new V(0, 0, 9));
    const phys = new Physics();
    const house = timberHouse(scene, phys, origin, "jade", "云岭驿站");
    phys.warp(p);
    function forward(x, z, steps) {
      for (let n = 0; n < steps; n++) {
        house.tick(p, 1 / 60);
        phys.move(p, new V(x, -0.21, z), n / 60);
      }
      return p
        .clone()
        .sub(origin)
        .toArray()
        .map((v) => +v.toFixed(3));
    }
    const start = forward(0, 0, 60);
    const closed = forward(0, -3, 100);
    house.toggleDoor(p);
    forward(0, 0, 30);
    const inside = forward(0, -3, 56);
    const base = forward(3, 0, 74);
    const stair = [];
    for (let i = 0; i < 10; i++) stair.push(forward(0, -3, 18));
    const up = forward(-3, 0, 74);
    const upper = forward(0, 3, Math.round((inside[2] - up[2]) * 20));
    const y = phys.surface(p.x, p.y, p.z);
    return { start, closed, inside, base, stair, up, upper, y };
  });
  console.log(JSON.stringify(data));
  assert(data.closed[2] > 5.6 && data.inside[2] < 3.5);
  assert(
    Math.hypot(data.inside[0] - data.upper[0], data.inside[2] - data.upper[2]) <
      0.06,
  );
  assert(Math.abs(data.inside[1]) < 0.05);
  assert(
    Math.abs(data.up[1] - 3.6) < 0.05 &&
      Math.abs(data.upper[1] - 3.6) < 0.05 &&
      Math.abs(data.y - 8.9) < 0.02,
  );
  console.log(
    "PASS closed door blocks, open doorway walkable, stair ascends and second floor supports capsule",
  );
});
