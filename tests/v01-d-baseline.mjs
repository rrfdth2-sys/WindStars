import { manual, ready, withBrowser } from "./browser.mjs";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const hash = (a) => createHash("sha256").update(a).digest("hex");
const districts = JSON.parse(readFileSync(process.argv[2], "utf8"));
assert.equal(
  hash(JSON.stringify(districts)),
  "928ce5750be753d9886bc13ffe125608511c950004550ea55b5514970ea1b080",
);
const base = {
  districts,
  id: "windstars-underground-review",
  start: districts.find((d) => d.id === "jade-valley").start,
  hour: 10.5,
  weather: 0,
};
const result = await withBrowser(async (page) => {
  await page.addInitScript(
    (base) =>
      sessionStorage.setItem("windstars.studio.trial.2", JSON.stringify(base)),
    base,
  );
  await manual(page);
  await page.goto("/?studio=2");
  await ready(page);
  const read = async (id) =>
    hash(await page.locator(id).evaluate((c) => c.toDataURL()));
  const maps = { radar: await read("#radar") };
  await page.tap("#map");
  for (const mode of ["navigate", "travel"]) {
    if (mode === "travel") await page.tap("#wayFast");
    for (const l of ["L0", "L-1", "L-2", "L+1", "L+2"]) {
      await page.tap('[data-layer="' + l + '"]');
      maps[mode + "-" + l] = await read("#atlas");
    }
  }
  return {
    maps,
    body: await page.evaluate(() => ({
      p: debug.p.toArray(),
      visits: debug.world.save.visits,
      markers: debug.world.markers.length,
      points: debug.world.points.length,
    })),
  };
});
console.log(JSON.stringify(result));
