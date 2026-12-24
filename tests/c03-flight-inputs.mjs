import assert from "node:assert/strict";

export async function verifyFlightInputs(page, go, reset) {
  // Verify both other input paths through the real listeners and StandardPad.
  // Keep physics and the animation mixer running while skipping redundant draws.
  await page.evaluate(() => {
    window.flightPad = {
      mapping: "standard",
      index: 0,
      connected: true,
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 16 }, () => ({ pressed: false })),
    };
    Object.defineProperty(navigator, "getGamepads", {
      value: () => [window.flightPad],
    });
  });
  const state = () =>
    page.evaluate(() => {
      const { game: g, hero, phys } = debug;
      return {
        fly: g.fly,
        glide: g.glide,
        pose: hero.poseState,
        vy: g.v.y,
        speed: Math.hypot(g.v.x, g.v.z),
        mode: hero.wingMode,
        ground: phys.grounded,
        layer: debug.world.layer(g.p),
        remaining: g.cd.R,
        xyz: g.p.toArray(),
      };
    });
  for (const pad of [false, true]) {
    await reset();
    const start = await state();
    assert.equal(
      start.remaining,
      0,
      "a new trial should allow immediate flight",
    );
    await go(12, false);
    const edge = async (key, down) => {
      if (!pad) return down ? page.keyboard.down(key) : page.keyboard.up(key);
      return page.evaluate(
        ([key, down]) => {
          if (key === "KeyW") window.flightPad.axes[1] = down ? -1 : 0;
          else
            window.flightPad.buttons[
              { KeyR: 6, Space: 0, Shift: 5 }[key]
            ].pressed = down;
        },
        [key, down],
      );
    };
    const press = async (key) => {
      await edge(key, true);
      await go(3, false);
      await edge(key, false);
      await go(3, false);
    };
    await press("KeyR");
    await edge("Space", true);
    await go(84, false);
    await edge("Space", false);
    const climb = await state();
    assert(climb.fly && climb.vy > 8, JSON.stringify(climb));
    await edge("KeyW", true);
    await go(56, false);
    const forward = await state();
    assert(forward.speed > 13 && forward.mode === "flap");
    await edge("Shift", true);
    await go(38, false);
    await edge("Shift", false);
    const down = await state();
    assert(down.vy < -10 && down.pose === "dive");
    await go(29, false);
    await press("KeyR");
    await go(20, false);
    assert((await state()).glide);
    await edge("KeyW", false);
    await press("Space");
    await go(170, false);
    const landed = await state();
    assert(
      landed.ground && !landed.fly && !landed.glide && landed.mode === "folded",
    );
    assert(
      landed.remaining > 0 && landed.remaining < 1,
      JSON.stringify(landed),
    );
    console.log(
      "flight landing",
      landed.layer,
      "remaining R",
      +landed.remaining.toFixed(3),
      landed.xyz.map((n) => +n.toFixed(2)),
    );
    console.log(
      "PASS",
      pad ? "simulated standard gamepad" : "keyboard",
      "launch, ascent, forward, dive, glide, fold, landing",
      [climb.vy, forward.speed, down.vy].map((x) => x.toFixed(2)),
    );
  }
}
