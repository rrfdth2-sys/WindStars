import assert from "node:assert/strict";
import { withBrowser } from "./browser.mjs";
import { pilot } from "./network-controls.mjs";
await withBrowser(
  async (page) => {
    const { state, go, use, drive, shot } = await pilot(page);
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
  },
  { viewport: { width: 960, height: 540 } },
);
