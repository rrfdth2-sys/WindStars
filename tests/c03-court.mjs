import { withBrowser, manual, ready, steps, snap } from "./browser.mjs";
import assert from "node:assert/strict";
process.env.VITE_C03_COURT = "1";
await withBrowser(async (page) => {
  await manual(page);
  await page.addInitScript(() =>
    localStorage.setItem("windstars.save.2", "untouched"),
  );
  await page.goto("/", { timeout: 280000 });
  await ready(page);
  const step = (n) => steps(page, n);
  const tap = async (id) => page.locator("#" + id).tap();
  const atStart = async () => {
    const p = await step(16);
    assert(
      Math.abs(p.y - 78) < 0.08 &&
        Math.abs(p.x - 35) < 0.01 &&
        Math.abs(p.z - 110) < 0.01,
      JSON.stringify(p),
    );
  };
  await atStart();
  console.log("PASS spawn");
  await snap(page, "court");
  await tap("how");
  assert(await page.locator("#instructions").isVisible());
  await page.locator("#instructions button").tap();
  for (let i = 0; i < 4; i++) {
    await tap("attack");
    await step(28);
  }
  const hits = () => page.locator("#en").textContent();
  console.log(await hits());
  assert.match(await hits(), /命中 4/);
  console.log("PASS touch chain");
  await tap("home");
  await atStart();
  await tap("jump");
  assert((await step(17)).air);
  await tap("attack");
  await step(31);
  assert.match(await hits(), /命中 0/);
  await tap("attack");
  await step(40);
  assert.match(await hits(), /命中 1/);
  console.log("PASS touch jump and plunge");
  await tap("home");
  await atStart();
  await page.keyboard.down("KeyZ");
  await step(33);
  await page.keyboard.up("KeyZ");
  await step(36);
  assert.match(await hits(), /命中 1/);
  console.log("PASS charge");
  await page.keyboard.press("KeyT");
  await atStart();
  const bounds = await page.locator("#stick").boundingBox();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: bounds.x + bounds.width * 0.5, y: bounds.y + 4 }],
  });
  const jog = await step(55);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  assert(jog.z < 108, JSON.stringify(jog));
  console.log("PASS stick", jog.z);
  await tap("home");
  await atStart();
  await tap("R");
  await step(15);
  assert(await page.evaluate(() => debug.game.fly));
  await tap("home");
  await atStart();
  console.log("PASS wings and reset");
  for (const x of [22, 48]) {
    await page.evaluate((x) => debug.game.warp(x, 78, 116, 0), x);
    await step(12);
    await page.keyboard.down("KeyW");
    const top = await step(150);
    await page.keyboard.up("KeyW");
    console.log("ascent", x, top.y, top.z);
    assert(top.y > 80.3);
  }
  await tap("home");
  await atStart();
  await page.keyboard.down("KeyD");
  await step(38);
  await page.keyboard.up("KeyD");
  await page.keyboard.down("KeyS");
  await step(520);
  await page.keyboard.up("KeyS");
  await atStart();
  assert.equal(
    await page.evaluate(() => localStorage.getItem("windstars.save.2")),
    "untouched",
  );
  console.log("PASS auto-return and save isolation");
});
