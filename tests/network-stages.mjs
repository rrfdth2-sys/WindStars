import assert from "node:assert/strict";
import { pilot } from "./network-controls.mjs";

export async function explore({ state, go, use, drive, shot }) {
  await go(-29, 81);
  await go(-81, 29);
  await go(-111, -1);
  await go(-144, -20, "L0");
  await use(119);
  await go(-144, -36, "L0");
  await go(-144, -91, "L-1");
  await go(-126, -91, "L-1");
  await go(-113, -91, "L-1");
  await shot("prism");
  await go(-92, -91);
  await go(-92, -113);
  await go(-106, -113);
  await go(-122, -113);
  await go(-122, -91);
  await go(-113, -91);
  await go(-113, -50, "L0");
  await shot("fern");
  console.log(
    "PASS old gate > crystal > full mine loop > second exit, no warp / flight",
  );
  await go(-113, -91, "L-1");
  await go(-122, -91);
  await go(-122, -113);
  await go(-106, -113);
  const before = await state();
  await go(-106, -160, "L-2");
  await go(-106, -200, "L-2");
  await go(-144, -200, "L-2");
  assert.equal((await state()).swimFrames, before.swimFrames);
  console.log("PASS non-diving approach all the way to old sanctuary");
  await go(-106, -200);
  await go(-106, -160);
  await go(-84, -160, "L-2");
  await shot("waterfall");
  // Swimming on top must hit the lintel. Descend normally and swim underneath.
  const blocked = await drive(430, "KeyW");
  await drive(30);
  assert(
    blocked.swimming && blocked.xyz[2] > -177.25 && blocked.xyz[2] < -175.8,
    JSON.stringify(blocked),
  );
  await shot("river-arch");
  const wet = await go(-84, -197, "L-2", [-184, -171]);
  assert(wet.minY < -30.7 && wet.swimFrames > before.swimFrames);
  await shot("tide");
  await go(-84, -160, "L-2", [-185, -171]);
  await go(-106, -160);
  await go(-106, -113, "L-1");
  await go(-122, -113);
  await go(-122, -91);
  await go(-144, -91);
  await go(-144, -34, "L0");
  console.log(
    "PASS new river: curtain rejects surface, two-way dive, reverse ascent",
    JSON.stringify(await state()),
  );
}

export async function transport(page, mode, options = {}) {
  const { state, go, use, drive, shot } = await pilot(page, options);
  async function ride(line, next, shotName, jump = false) {
    const get = () =>
      page.evaluate((id) => {
        const { phys, p, world } = debug;
        const c = phys.carriers.find((c) => c.line?.id === id);
        return {
          moving: c.moving,
          on: c.aboard(p),
          support: c.supported(p),
          station: c.station,
          to: c.destination,
          where: c.pos.toArray(),
          player: p.toArray(),
          safe: world.restore(world.locate(p, 0))?.toArray(),
          prompt: world.interact(p)?.prompt,
        };
      }, line);
    const start = await get();
    assert(start.on && !start.moving, JSON.stringify(start));
    await use(7);
    const active = await get();
    assert(active.moving && active.to === next, JSON.stringify(active));
    if (jump) {
      // Only jump once the cabin has closed its doors and begun actual travel.
      if (line === "ridge-cable") {
        await page.evaluate(() => {
          const c = debug.phys.carriers.find(
            (c) => c.line?.id === "ridge-cable",
          );
          for (let n = 0; c.cableStatus.doors !== "locked" && n < 80; n++)
            pilot.drive(1);
          if (c.cableStatus.doors !== "locked") throw Error("did not lock");
        });
      }
      await drive(18, "Space", "KeyD");
      await drive(6);
      const mid = await get();
      assert(mid.support && mid.safe, "jump: " + JSON.stringify(mid));
      await drive(18, "KeyA");
      await drive(34);
    }
    await drive(65);
    const mid = await get();
    assert(mid.on && mid.moving && mid.safe, JSON.stringify(mid));
    if (shotName) await shot(shotName);
    await drive(1, "KeyF");
    await drive(2);
    const trip = await page.evaluate((id) => {
      const c = debug.phys.carriers.find((c) => c.line?.id === id);
      let ticks = 0;
      while (c.moving && ticks++ < 1600) {
        pilot.drive(1);
        if (!c.aboard(debug.p))
          throw Error(
            "support lost: " + id + " " + JSON.stringify(pilot.state()),
          );
      }
      return ticks;
    }, line);
    const end = await get();
    console.log(
      line,
      start.station,
      "->",
      end.station,
      trip,
      "remaining frames",
      "berth",
      mid.safe,
      "arrival",
      end.where,
    );
    assert(!end.moving && end.station === next && end.on, JSON.stringify(end));
  }
  if (mode !== "sky") {
    if (mode === "full") await explore({ state, go, use, drive, shot });
    else {
      await go(-29, 81);
      await go(-81, 29);
      await go(-111, -1);
      await go(-144, -20);
      await use(119);
    }
    await go(-144, -91, "L-1");
    await go(-86, -91);
    await go(-86, -87.55, "L-1");
    await go(-86, -84, "L-1");
    await ride("ore-lift", 1, "mine-lift", true);
    await go(-86, -87.55, "L0");
    await go(-86, -91, "L0");
    await shot("silver-fir");
    await go(-86, -84, "L0");
    await ride("ore-lift", 0);
    await go(-86, -91, "L-1");
    console.log(
      "PASS mine lift walking approach / return / jump / safe berth",
      JSON.stringify(await state()),
    );
    if (mode === "ore") return;
    await go(-144, -91);
    await go(-144, -34, "L0");
    await go(-144, -20);
    await go(-111, -1);
    await go(-81, 29);
    await go(-29, 81);
    // Optional return waypoints for the longer walk past the mill. Each
    // uses the same keyboard pilot, capsule and anti-teleport assertions.
    for (const [x,z] of options.millReturn ?? []) await go(x,z,"L0");
    await go(0, 115);
  }
  await go(31, 95);
  await go(48, 92);
  await go(58, 92);
  await go(59, 83.55, "L0");
  await shot("quay");
  await go(59, 80);
  await ride("ridge-cable", 1, "cable", true);
  await go(145, -137.55, "L+1");
  await go(145, -140);
  await shot("interchange");
  await go(145, -142.45, "L+1");
  await go(145, -146);
  await ride("azure-lift", 1, "elevator");
  await go(145, -142.45, "L+2");
  await go(145, -132);
  await shot("iris");
  await go(171, -132);
  await go(196, -132);
  await shot("pavilion");
  await go(196, -143.45);
  await go(196, -147);
  await ride("constellation", 1, "boat", true);
  await go(207, -170.55, "L+2");
  await go(207, -180);
  await shot("spire");
  await go(207, -167);
  await ride("constellation", 2);
  await go(171, -199.55);
  await go(171, -208);
  await go(167, -208, "L+2");
  console.log(
    "PASS unpowered ground > mountain > sky > two gardens > two sailing legs > original Zenith",
  );
  await go(171, -208);
  await go(171, -196);
  await ride("constellation", 1);
  await ride("constellation", 0);
  await go(196, -132);
  await go(145, -132);
  await go(145, -146);
  await ride("azure-lift", 0);
  await go(145, -140);
  await go(145, -134);
  await ride("ridge-cable", 0);
  await go(59, 83.55, "L0");
  await go(58, 92);
  await go(48, 92);
  assert((await state()).ground);
  console.log(
    "PASS complete two-way trip, no flight / warp",
    JSON.stringify(await state()),
  );
  if (mode === "full") {
    await go(31, 95);
    const end = await go(0, 115, "L0");
    assert.deepEqual([...new Set(end.layers)].sort(), [
      "L+1",
      "L+2",
      "L-1",
      "L-2",
      "L0",
    ]);
    assert(end.ground && end.minY < -30 && end.swimFrames > 0);
    console.log(
      "PASS continuous five-layer circuit, back to spawn in the same game, no flight / warp / reload",
      JSON.stringify(end),
    );
  }
}
