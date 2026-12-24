// UI safety and input hand-off in an unmodified live world.
import assert from "node:assert/strict";
export async function panel({
  page,
  choose,
  go,
  move,
  release,
  shot,
  menu,
  tap,
}) {
  await page.keyboard.down("w");
  await go(17);
  await page.keyboard.down("z");
  await go(25);
  await page.keyboard.press("t");
  await page.waitForSelector("#field-lab[open]");
  const position = () => page.evaluate(() => debug.p.toArray());
  const frozen = await position();
  await page.keyboard.up("w");
  await page.keyboard.up("z");
  for (const [width, height] of [
    [667, 375],
    [640, 360],
    [568, 320],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await go(3);
    const dims = await page.evaluate(() => {
      const shell = document.querySelector("#field-lab");
      const rows = [...shell.querySelectorAll("button")];
      return {
        overflow: shell.scrollWidth - shell.clientWidth,
        scroll: shell.scrollHeight - shell.clientHeight,
        clipped: rows
          .filter((b) => b.scrollWidth > b.clientWidth + 1)
          .map((b) => b.textContent),
        minHeight: Math.min(
          ...rows.map((b) => b.getBoundingClientRect().height),
        ),
      };
    });
    console.log("landscape", width, height, dims);
    assert(dims.overflow <= 1 && !dims.clipped.length && dims.minHeight >= 37);
    if (width === 844) assert.equal(dims.scroll, 0);
    if (width === 568) {
      await page.locator('[data-spawn="spire"]').scrollIntoViewIfNeeded();
      assert(
        await page.locator('[data-spawn="spire"]').evaluate((b) => {
          const a = b.getBoundingClientRect(),
            d = b.closest("dialog").getBoundingClientRect();
          return a.bottom <= d.bottom && a.top >= d.top;
        }),
      );
    }
  }
  assert.deepEqual(await position(), frozen);
  await tap("#field-close");
  await go(40);
  const reset = await page.evaluate(() => [
    debug.game.hold,
    debug.game.queue.length,
    debug.game.action,
    debug.game.v.length(),
  ]);
  console.log("close while holding movement and attack", reset);
  assert(
    reset[0] < 0 &&
      reset[1] === 0 &&
      !/heavy|slash/.test(reset[2]) &&
      reset[3] < 0.2,
  );
  await choose("meadow");
  await tap("#R");
  await go(60);
  await menu();
  const mid = await position();
  await tap("#field-arts");
  assert.equal(
    await page.locator("#field-arts").getAttribute("aria-pressed"),
    "true",
  );
  assert.match(await page.locator("#field-note").innerText(), /地面/);
  await go(26);
  assert.deepEqual(await position(), mid);
  await tap("#field-refill");
  await tap("#field-close");
  await go(70);
  assert(await page.evaluate(() => debug.game.fly && debug.game.wing > 0.99));
  await menu();
  await tap("#field-refill");
  await tap("#field-close");
  await go(74);
  assert(await page.evaluate(() => debug.game.fly && debug.game.wing < 0.95));
  console.log(
    "PASS small landscape UI, charge cancellation, airborne skills guard, pause and wing toggle",
  );
  await choose("station");
  await move(0.083, 0.996);
  await go(158);
  await release();
  await go(18);
  const cabin = () =>
    page.evaluate(() => {
      const c = debug.phys.carriers.find((c) => c.line?.id === "ridge-cable");
      return [
        c.aboard(debug.p),
        c.supported(debug.p),
        c.moving,
        c.station,
        debug.p.toArray(),
      ];
    });
  console.log("board", await cabin());
  assert((await cabin())[0]);
  await tap("#F");
  await go(160);
  const moving = await cabin();
  assert(moving[2] && moving[0]);
  await menu();
  await tap('[data-spawn="meadow"]');
  assert.match(await page.locator("#field-note").innerText(), /交通/);
  assert(await page.locator("#field-lab[open]").isVisible());
  await go(8);
  assert.deepEqual(await cabin(), moving);
  await tap("#field-close");
  // Wait for the real arrival signal. Stop counting if the support
  // drops away at any of the sampled positions.
  let arrived = moving,
    elapsed = 0;
  while (arrived[2] && elapsed < 1800) {
    await go(30);
    elapsed += 30;
    arrived = await cabin();
    assert(arrived[0]);
  }
  console.log("ticks after resume", elapsed);
  console.log("resumed", arrived);
  assert(arrived[0] && !arrived[2] && arrived[3] === 1);
  await go(80);
  await move(0, 1);
  await go(76);
  await release();
  await go(14);
  const off = await shot("off-car");
  assert(!(await cabin())[0] && off.ground && off.layer === "L+1");
  await choose("meadow");
  const back = await shot("after-car");
  assert(back.ground && back.layer === "L0" && back.speed < 0.2);
  console.log(
    "PASS no relocation aboard, cable resumes to L+1 and foot input recovers",
  );
}
