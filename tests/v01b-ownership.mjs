// Isolated GPU / bitmap ownership, not a route. Real F02 host starts at a
// B24 origin side of the seam. Retained references let us inspect close() explicitly:
// dimension counts are NOT evidence of a browser heap leak or reclaimed GPU bytes.
import { manual, ready, withBrowser } from "./browser.mjs";
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const control = process.argv[2] === "before";
assert(control || process.argv[2] === "after");
const read = (f) => JSON.parse(readFileSync(f));
const hash = (a) =>
  createHash("sha256").update(JSON.stringify(a)).digest("hex");
const baseline = read(".studio-build/production-probe/districts.json");
const wet = read(".studio-build/f/roads/paired/districts.json");
const accepted = read("checks/v01b/passage-after.json");
assert.equal(hash(baseline), accepted.base);
assert.equal(hash(wet), accepted.pair);
const start = accepted.start;
const cfg = {
  id: "windstars-underground-review",
  districts: [...baseline, ...wet],
  start,
  weather: 0,
  hour: 10.5,
};
const result = await withBrowser(async (page, _context, _url, browser) => {
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  await manual(page);
  await page.addInitScript((cfg) => {
    sessionStorage.setItem("windstars.studio.trial.2", JSON.stringify(cfg));
    localStorage.setItem("windstars.save.2", "ownership-control");
  }, cfg);
  await page.goto("/?studio=2&rusticTrial=1&rusticView=1");
  await ready(page);
  // Face both lots using the game's pointer input; no teleport or debug camera.
  await page.mouse.move(352, 163);
  await page.mouse.down({ button: "right" });
  await page.mouse.move(589, 163, { steps: 12 });
  await page.mouse.up({ button: "right" });
  const report = await page.evaluate(async () =>
    (await import("/tests/v01b-ownership-host.mjs")).auditDwellingRelease(),
  );
  assert.deepEqual(errs, []);
  return {
    schema: "windstars.rustic.ownership/1",
    host: "F02 DEV actual GLB and Rapier; old-world start, no route; forced release references not a heap measurement",
    browser: browser.version(),
    base: accepted.base,
    pair: accepted.pair,
    start,
    ...report,
  };
});
assert(result.slot && !result.cache);
for (const round of result.rounds) {
  assert.equal(
    round.active.reduce((sum, x) => sum + x.uploaded, 0),
    11,
  );
  assert.equal(round.render.textures - round.released.textures, 11);
  assert(round.render.geometries > round.released.geometries);
  assert.equal(round.render.geometries, result.rounds[0].render.geometries);
  assert.equal(round.released.geometries, result.rounds[0].released.geometries);
}
if (control) {
  assert(result.invalid.openAfter > 0);
  assert(
    result.rounds.every(
      (r) => r.openAfter === 11 && r.foreignPartDisposals > 0,
    ),
  );
  assert(!result.staleProtected);
} else {
  assert.equal(result.invalid.openAfter, 0);
  assert(result.staleProtected);
  for (const r of result.rounds) {
    assert.equal(
      r.openAfter +
        r.disposal.missed +
        r.disposal.extra +
        r.foreignPartDisposals,
      0,
    );
    assert(r.foreignStillOpen);
  }
}
console.log(
  JSON.stringify(
    {
      ...result,
      status: control ? "HOLD reproduced" : "PASS scoped only",
      admission: "HOLD",
      android: "NOT RUN",
    },
    null,
    2,
  ),
);
