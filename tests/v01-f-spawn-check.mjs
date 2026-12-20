// Distinguish a startup frame's unsynchronised pose from a changed B24 canvas.
// No game transform writes, no map input changes. "manual" holds RAF so we can
// read the host before the first step and after each real simulation tick.
import { manual, withBrowser } from "./browser.mjs";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const ref = read("docs/V01_D_B24_CANVAS.json");
const districts = read(".studio-build/production-probe/districts.json");
const b24 = createHash("sha256")
  .update(JSON.stringify(districts))
  .digest("hex");
assert.equal(b24, ref.inputNormalizedSHA256);
const direct = read(".studio-build/f/roads/base-canvas.json");
assert.deepEqual(direct.maps, ref.b24.maps);
const { p: first, ...base } = ref.b24.body,
  { p: actual, ...body } = direct.body;
assert.deepEqual(body, base);
const cfg = {
  id: "windstars-underground-review",
  districts,
  start: districts.find((d) => d.id === "jade-valley").start,
  hour: 10.5,
  weather: 0,
};
const snapshots = await withBrowser(async (page) => {
  await page.addInitScript(
    (cfg) =>
      sessionStorage.setItem("windstars.studio.trial.2", JSON.stringify(cfg)),
    cfg,
  );
  await manual(page);
  await page.goto("/?studio=2");
  await page.waitForFunction(() => window.debug && window.tick, null, {
    timeout: 120000,
  });
  return page.evaluate(() => {
    const { p, phys, game, simulate } = debug,
      trace = [];
    for (let i = 0; i <= 45; i++) {
      if (i) simulate(1 / 60);
      const ground = phys.surface(p.x, p.y, p.z);
      trace.push({
        i,
        xyz: p.toArray(),
        grounded: phys.grounded,
        floorDelta: p.y - ground,
        t: game.time,
      });
    }
    return trace;
  });
});
const match = (xyz) =>
  snapshots
    .slice(0, 7)
    .findIndex((s) => s.xyz.every((a, i) => Math.abs(a - xyz[i]) < 1e-6));
const report = {
  b24,
  canvasMatches: Object.keys(direct.maps).length,
  first,
  actual,
  referenceIndex: match(first),
  actualIndex: match(actual),
  samples: snapshots.slice(0, 7),
  settled: snapshots.at(-1),
};
console.log(JSON.stringify(report, null, 2));
assert(
  report.referenceIndex >= 0 && report.actualIndex >= 0,
  "startup Y not reproduced in initial host tick range",
);
assert(report.settled.grounded && Math.abs(report.settled.floorDelta) < 0.05);
