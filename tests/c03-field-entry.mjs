// Touch only. Travel from spawn to the lake in one shot. Never open the
// selector, switch out of powered flight before entry or request a teleport.
import assert from "node:assert/strict";

export async function poweredEntry({
  page,
  go,
  move,
  release,
  tap,
  shot,
  out,
}) {
  const sample = !!process.env.ENTRY_FRAMES;
  if (sample) {
    assert(!process.env.FAST && !process.env.FILM && !process.env.WATERLINE);
    // Keep identical tick accounting to the 60 Hz state-only test. Only
    // the consecutive transition frames below need a draw submission.
    const log = shot;
    shot = (name) => log(name, false);
  }
  assert.equal(
    await page.locator("#field-refill").getAttribute("aria-pressed"),
    "false",
  );
  const count = () => page.evaluate(() => debug.game.wake.counts.entry);
  const initial = await count();
  await page.evaluate(() => {
    const { game: g, hero, camera } = debug;
    const m = (window.entryLog = {
      frames: 0,
      deepFlight: 0,
      hidden: [],
      deepest: 0,
      mode: [],
    });
    const eyes = g.p.clone();
    window.recordFlightSample = () => {
      m.frames++;
      const mode = g.swim
        ? "swim"
        : g.fly
          ? "flight"
          : g.glide
            ? "glide"
            : "other";
      if (m.mode.at(-1)?.[1] !== mode) m.mode.push([m.frames, mode]);
      if (g.motion.depth > 1.2 && (g.fly || g.glide)) m.deepFlight++;
      m.deepest = Math.max(m.deepest, g.motion.depth);
      if (
        g.swim &&
        hero.bone("eyes").getWorldPosition(eyes).y < -0.05 &&
        camera.position.y > 0.05
      )
        m.hidden.push(m.frames);
    };
  });
  await go(10, true);
  await tap("#R");
  await go(12, true);
  assert((await shot("launch")).fly);
  await move(0, 1);
  await go(206, true);
  await release();
  const across = await shot("above");
  assert(across.fly && across.wing < 0.9 && across.speed > 15);
  await move(0, 1, "run");
  await go(60, true);
  const dive = await shot("dive");
  assert(dive.fly && dive.vy < -14 && dive.pose === "dive");
  if (sample) {
    await go(28, true);
    const samples = [];
    for (let i = 317; i <= 326; i++) {
      const row = await page.evaluate(() => {
        tick((now += 1000 / 60));
        window.recordFlightSample();
        const { hero, camera, game: g, optics } = debug;
        const eye = hero.bone("eyes").getWorldPosition(g.p.clone());
        camera.updateMatrixWorld();
        const sight = eye.clone().project(camera);
        return {
          frame: window.entryLog.frames,
          swim: g.swim,
          mode: hero.wingMode,
          eye: eye.y,
          lens: camera.position.y,
          projected: sight.toArray(),
          body: camera.layers.isEnabled(1),
          water: optics.stats.submerged,
          pose: hero.poseState,
        };
      });
      samples.push(row);
      console.log(
        "entry frame",
        JSON.stringify(row, (_, v) =>
          typeof v === "number" ? +v.toFixed(4) : v,
        ),
      );
      assert.equal(row.frame, i);
      assert(row.body && row.projected.every((v) => Math.abs(v) <= 1));
      await page.screenshot({
        path: out + "/direct" + i + ".png",
        timeout: 90000,
      });
    }
    assert(!samples[0].swim && samples.at(-1).swim);
    await go(6, true);
  } else await go(44, true);
  const impact = await shot("enter");
  await go(46, true);
  await release();
  const deep = await shot("submerged");
  if (process.env.BASELINE) {
    assert(deep.fly && !deep.wet && deep.at[1] < -1.2);
    console.log("PASS reproduced old underwater wing state");
    return;
  }
  assert(impact.wet && !impact.fly && !impact.glide);
  assert(deep.wet && !deep.fly && deep.mode === "folded" && deep.at[1] < -1.2);
  await go(80, true);
  const suspended = await shot("held");
  assert(suspended.wet && Math.abs(suspended.vy) < 0.1);
  await move(0.38, 0.92, "jump");
  await go(100, true);
  await release();
  await shot("ascend");
  await go(36, true);
  const surface = await shot("surface");
  assert(surface.wet && surface.at[1] > -1 && surface.at[1] < -0.2);
  assert.equal(await count(), initial + 1);
  const cd = await page.evaluate(() => debug.game.cd.R);
  assert.equal(cd, 0);
  await tap("#R");
  await move(0.65, 0.75, "jump");
  await go(52, true);
  await release();
  const exit = await shot("relaunch");
  assert(
    exit.fly && !exit.wet && exit.at[1] > 3 && exit.vy > 8 && exit.at[2] < 30,
  );
  const report = await page.evaluate(() => window.entryLog);
  console.log("entry", JSON.stringify(report));
  assert.equal(report.deepFlight, 0);
  assert.deepEqual(
    report.mode.map((row) => row[1]),
    ["other", "flight", "swim", "flight"],
  );
  console.log(
    "PASS meadow, powered dive into lake without R or glide, one entry, hold, surface and takeoff",
  );
}
