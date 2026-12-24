// Record the existing touch route at four samples per simulated second.
// Draw the last tick of each sample normally. The other ticks pass through
// the same renderer-suppressed stepper used for the tour's stills. No extra
// simulation steps, transform writes or changes to the controller.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

export async function recordTour(page, step, out) {
  assert(
    !process.env.FAST && !process.env.FILM,
    "Use TOUR=1 TIMELAPSE=1 alone",
  );
  const interval = 15;
  const frames = [];
  const take = async (advance) => {
    const row = await page.evaluate((advance) => {
      if (advance) {
        tick((now += 1000 / 60));
        window.recordFlightSample();
      }
      const { p, game: g } = debug;
      const { ticks, metres, modes } = window.tour;
      return [ticks, metres, p.x, p.y, p.z, g.wing, modes.at(-1) ?? "ground"];
    }, advance);
    assert.equal(row[0], interval * frames.length);
    await page.screenshot({
      path: join(
        out,
        "tour-" + String(frames.length).padStart(4, "0") + ".jpg",
      ),
      quality: 93,
      timeout: 90000,
    });
    frames.push(row);
    if (frames.length % 48 === 0)
      console.log("recorded", frames.length, "frames", Math.round(row[1]), "m");
  };
  await take(false);
  let remaining = interval;
  return {
    async advance(n) {
      while (n >= remaining) {
        if (remaining > 1) await step(remaining - 1);
        await take(true);
        n -= remaining;
        remaining = interval;
      }
      if (n) {
        await step(n);
        remaining -= n;
      }
    },
    finish(report) {
      assert.equal(frames.length, Math.floor(report.ticks / interval) + 1);
      assert.equal(frames.at(-1)[6], "ground");
      assert(Math.abs(frames.at(-1)[1] - report.metres) < 0.1);
      writeFileSync(
        join(out, "recording.csv"),
        "tick,metres,x,y,z,wing,mode\n" +
          frames
            .map((row) =>
              row
                .map((v) => (typeof v === "number" ? +v.toFixed(4) : v))
                .join(","),
            )
            .join("\n") +
          "\n",
      );
      console.log(
        "PASS",
        frames.length,
        "game frames at 4 samples per simulated second",
      );
    },
  };
}
