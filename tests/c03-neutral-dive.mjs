import assert from "node:assert/strict";
import { manual, ready, withBrowser } from "./browser.mjs";

await withBrowser(async (page, context) => {
  await manual(page);
  await page.goto("/");
  await ready(page);
  const cdp = await context.newCDPSession(page);
  const tick = (n) => page.evaluate((n) => {
    for (let i = 0; i < n; ++i) debug.simulate(1 / 60);
    window.tick(performance.now());
    const { p, game, waters } = debug;
    return { x: p.x, y: p.y, z: p.z, swim: game.swim,
      water: waters.sample(p, game.time)?.body.id, depth: game.motion.depth, holdY: game.traversal.holdY, vY: game.v.y };
  }, n);
  const locate = async (selector, id) => {
    const b = await page.locator(selector).boundingBox();
    assert(b && b.width && b.height);
    return { x: b.x + b.width / 2, y: b.y + b.height / 2, id };
  };
  const down = await locate("#run", 1);
  const up = await locate("#jump", 2);
  const touch = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });

  // Use the stable B23 natural gallery and its actual S4 WaterField and Rapier mover.
  await page.evaluate(() => debug.game.warp(-84, -27.69, -176, 0));
  const start = await tick(12);
  assert(start.swim && start.water);
  await touch("touchStart", [down]);
  const lowered = await tick(35);
  assert(lowered.swim && lowered.y < start.y - .5, "hold down");
  await touch("touchEnd", []);
  const released = await tick(0);
  const hold = await tick(240);
  assert(hold.swim && Math.abs(hold.y - released.holdY) < .025, "release holds depth");
  const drift = Math.hypot(hold.x - released.x, hold.z - released.z);
  assert(drift > .02, "authored current still drifts");
  await touch("touchStart", [down, up]);
  const both = await tick(90);
  await touch("touchEnd", []);
  assert(both.swim && Math.abs(both.y - hold.y) < .025, "both inputs are neutral");
  await touch("touchStart", [up]);
  const raised = await tick(20);
  await touch("touchEnd", []);
  assert(raised.swim && raised.y > both.y + .5, "hold up");
  const relUp = await tick(0);
  const holdUp = await tick(180);
  assert(holdUp.swim && Math.abs(holdUp.y - relUp.holdY) < .025, "release after ascent holds");
  console.log(JSON.stringify({ start, lowered, released, hold, drift, both, raised, relUp, holdUp }));
});
