// Leave the meadow with default power and circle all four quadrants. No
// selector, warp, saves, time scaling, camera writes or changes to gameplay.
// Use the same touch helpers as the other field tests. Distances in metres.
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";

export async function fieldTour({
  page,
  cdp,
  go,
  move,
  release,
  tap,
  shot,
  state,
  out,
}) {
  const refill = () =>
    page.locator("#field-refill").getAttribute("aria-pressed");
  assert.equal(await refill(), "false");
  await page.evaluate(() => {
    const { game: g, p, world, hero } = debug;
    const last = p.clone();
    const report = (window.tour = {
      ticks: 0,
      metres: 0,
      largestStep: 0,
      maxHeight: p.y,
      modes: [],
      layers: [],
      exhaustions: 0,
      recoveries: 0,
      glideSteps: 0,
      maxBank: 0,
      poses: [],
      x: [p.x, p.x],
      z: [p.z, p.z],
    });
    const trace = (window.tourTrace = [
      [0, p.x, p.y, p.z, g.wing, g.energy, "ground"],
    ]);
    window.recordFlightSample = () => {
      const dx = p.x - last.x,
        dz = p.z - last.z;
      const d = p.distanceTo(last);
      if (!(d < 0.82 && g.wing >= 0 && g.wing <= 1 && p.y < 147))
        throw Error(
          "Unexpected flight step " +
            JSON.stringify([report.ticks, d, g.wing, p]),
        );
      report.metres += Math.hypot(dx, dz);
      report.largestStep = Math.max(d, report.largestStep);
      report.maxHeight = Math.max(p.y, report.maxHeight);
      report.maxBank = Math.max(
        Math.abs(hero.actor.rotation.z),
        report.maxBank,
      );
      for (const axis of ["x", "z"]) {
        report[axis][0] = Math.min(report[axis][0], p[axis]);
        report[axis][1] = Math.max(report[axis][1], p[axis]);
      }
      const mode = g.fly
        ? "powered"
        : g.glide
          ? "glide"
          : g.air
            ? "fold"
            : "ground";
      // Include the exact instant that each automatic glide starts. The
      // trace is evidence only. No simulation variable is written here.
      if ((report.ticks + 1) % 15 === 0 || mode !== report.modes.at(-1))
        trace.push([report.ticks + 1, p.x, p.y, p.z, g.wing, g.energy, mode]);
      if (mode !== report.modes.at(-1)) {
        if (g.glide && g.wing < 0.002 && report.modes.at(-1) === "powered")
          report.exhaustions++;
        if (g.fly && report.modes.at(-1) === "glide") report.recoveries++;
        report.modes.push(mode);
      }
      if (g.glide) report.glideSteps++;
      const layer = world.layer(p);
      if (layer !== report.layers.at(-1)) report.layers.push(layer);
      if (!report.poses.includes(hero.poseState))
        report.poses.push(hero.poseState);
      report.ticks++;
      last.copy(p);
    };
  });
  const movie = process.env.TIMELAPSE
    ? await (await import("./c03-tour-record.mjs")).recordTour(page, go, out)
    : null;
  if (movie) go = movie.advance;
  // Tilt the phone's view towards the scenery. The joystick remains relative
  // to the starting heading, looking north. Leave the game HUD in the frames.
  for (const [type, y] of [
    ["touchStart", 86],
    ["touchMove", 182],
    ["touchMove", 276],
  ]) {
    await cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: [{ id: 8, x: 420, y }],
    });
  }
  await release();
  const west = [-1, 0],
    north = [0, 1],
    east = [1, 0],
    south = [0, -1];
  const reach = async (name, direction, axis, value, button) => {
    let s = await state();
    const sign = Math.sign(value - s.at[axis]);
    let frames = 0;
    await move(...direction, button);
    try {
      while (sign * (value - s.at[axis]) > 0 && frames < 1600) {
        const n = Math.min(
          240,
          Math.max(1, Math.floor(Math.abs(value - s.at[axis]) * 3.1)),
        );
        await go(n);
        frames += n;
        s = await state();
        if (!s.fly && !s.glide) break;
      }
      if (name) await shot(name);
      assert(s.fly || s.glide, JSON.stringify(s));
      assert(
        sign * (value - s.at[axis]) <= 0,
        "missed " + name + " at " + s.at,
      );
      return s;
    } finally {
      await release();
    }
  };
  const recover = async () => {
    const before = await state();
    assert(before.glide && before.wing > 0.2, JSON.stringify(before));
    await tap("#R");
    await go(5);
    const after = await state();
    assert(after.fly && !after.glide && after.wing < before.wing);
    console.log("PASS repower after glide", +before.wing.toFixed(3));
  };
  await tap("#R");
  await reach("west-climb", west, 1, 111, "jump");
  await reach("west-turn", west, 0, -174);
  assert((await reach("north-glide", north, 2, -60)).glide);
  await reach("north-west", north, 2, -185);
  await recover();
  await reach("north-rise", east, 1, 124, "jump");
  assert((await reach("ridge-glide", east, 0, 131)).glide);
  await recover();
  await reach("island", east, 1, 130, "jump");
  await reach("east-turn", east, 0, 205);
  assert((await reach("east-glide", south, 2, 90)).glide);
  await recover();
  await reach("village-pass", south, 2, 187);
  assert((await reach("south-glide", west, 0, -86)).glide);
  await recover();

  // Aim for the open starting meadow. Brake before reaching it and descend
  // against terrain in the original controller. No changes to the camera.
  for (let i = 0; i < 12; i++) {
    const {
      at: [x, y, z],
      fly,
    } = await state();
    assert(fly, "powered return to the grassland");
    const d = Math.hypot(x, z - 115);
    if (d < 7) break;
    await move(-x / d, (z - 115) / d, y > 48 ? "run" : undefined);
    await go(Math.max(4, Math.min(100, Math.floor((d - 4) * 3.4))));
    await release();
  }
  const near = await shot("return");
  assert(Math.hypot(near.at[0], near.at[2] - 115) < 8);
  if (near.at[1] > 28) await reach(null, [0, 0], 1, 28, "run");
  await tap("#R");
  await go(4);
  assert((await state()).glide);
  await tap("#jump");
  await go(155);
  const end = await shot("touchdown");
  const report = await page.evaluate(() => window.tour);
  console.log(
    "tour",
    JSON.stringify(report, (_, v) =>
      typeof v === "number" ? +v.toFixed(3) : v,
    ),
  );
  assert.equal(await refill(), "false");
  assert(
    end.ground && !end.fly && !end.glide && !end.wet && end.mode === "folded",
  );
  assert(Math.hypot(end.at[0], end.at[2] - 115) < 3);
  assert(
    report.metres > 1200 && report.maxHeight > 120 && report.maxBank > 0.2,
  );
  assert(report.x[0] < -165 && report.x[1] >= 205);
  assert(report.z[0] <= -185 && report.z[1] >= 187);
  assert(report.exhaustions >= 4 && report.recoveries >= 4);
  assert.deepEqual(report.layers, ["L0", "L+1", "L+2", "L+1", "L0"]);
  assert.equal(report.modes.indexOf("ground"), report.modes.length - 1);
  movie?.finish(report);
  const trace = await page.evaluate(() => window.tourTrace);
  writeFileSync(
    out + "/tour.csv",
    "tick,x,y,z,wing,stamina,mode\n" +
      trace
        .map((row) =>
          row.map((v) => (typeof v === "number" ? +v.toFixed(4) : v)).join(","),
        )
        .join("\n") +
      "\n",
  );
  console.log(
    "PASS single airborne circuit from the meadow under default power",
  );
}
