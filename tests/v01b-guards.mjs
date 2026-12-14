// Production byte control and DEV cold entries without the complete test gate.
import { manual, ready, withBrowser } from "./browser.mjs";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { strict as assert } from "node:assert";
const [ref, build] = process.argv.slice(2);
assert(
  ref && build && resolve(ref) !== resolve(build),
  "provide F02 and candidate Vite outputs",
);
const hash = (b) => createHash("sha256").update(b).digest("hex");
const banned =
  /\b(?:rusticTrial|nonClimbableDoors|reserveMeadow|scatter-trial|v01b-private|ws_v01b_cottage|dev\.lot\.)/;
function snapshot(dir) {
  const manifest = [];
  for (const path of readdirSync(dir, { recursive: true }).sort()) {
    const file = dir + "/" + path;
    if (!statSync(file).isFile()) continue;
    const data = readFileSync(file);
    assert(
      !banned.test(path) && !banned.test(data.toString("latin1")),
      "DEV resource: " + path,
    );
    manifest.push([path, data.length, hash(data)]);
  }
  assert(
    manifest.some(([f]) => f === "index.html") &&
      manifest.some(([f]) => f.startsWith("assets/index-")),
  );
  return {
    files: manifest.length,
    bytes: manifest.reduce((n, [, b]) => n + b, 0),
    sha256: hash(JSON.stringify(manifest)),
  };
}
const control = snapshot(ref),
  production = snapshot(build);
assert.deepEqual(production, control);
const read = (file) => JSON.parse(readFileSync(file));
const baseline = read(".studio-build/production-probe/districts.json");
const wet = read(
  process.env.V01_WET || ".studio-build/f/roads/paired/districts.json",
);
const expected = read("checks/v01b/joint.json");
assert.equal(hash(JSON.stringify(wet)), expected.pair);
assert.equal(hash(JSON.stringify(baseline)), expected.base);
const cfg = {
  id: "windstars-underground-review",
  districts: [...baseline, ...wet],
  start: expected.start,
  weather: 0,
  hour: 10.5,
};
const report = {
  schema: "windstars.rustic.gates/1",
  control,
  production,
  android: "NOT RUN",
  admitted: false,
  cases: [],
};
await withBrowser(async (page, context, _base, browser) => {
  report.chromium = browser.version();
  const requests = [];
  page.on("request", (r) => {
    const path = new URL(r.url()).pathname;
    if (/rustic-|v01b-private|v01-b-private/.test(path)) requests.push(path);
  });
  await manual(page);
  await page.addInitScript(
    (config) =>
      sessionStorage.setItem(
        "windstars.studio.trial.2",
        JSON.stringify(config),
      ),
    cfg,
  );
  for (const url of ["/", "/?rusticTrial=1", "/?studio=2"]) {
    await page.goto(url);
    await ready(page);
    const row = await page.evaluate(async () => {
      const { trialSettings } = await import("/src/cartography/active.ts");
      for (let i = 0; i < 60; i++) debug.simulate(1 / 60);
      let n = 0;
      debug.scene.traverse((o) => {
        if (o.name?.startsWith("dev.lot.")) n++;
      });
      return {
        trial: !!trialSettings,
        n,
        ground: debug.phys.grounded,
        pos: debug.p.toArray(),
        region: debug.world.locate(debug.p, 0).region,
        colliders: debug.phys.world.colliders.len(),
      };
    });
    assert.equal(row.n, 0);
    assert(row.ground);
    assert.equal(row.trial, url.includes("studio=2"));
    assert(!requests.length, "unexpected private requests");
    report.cases.push({ url, ...row, requests: requests.length });
  }
  const [a, b, e] = report.cases;
  assert(
    Math.hypot(...b.pos.map((n, i) => n - a.pos[i])) < 0.05 &&
      a.region === b.region &&
      a.colliders === b.colliders,
  );
  assert(
    Math.hypot(e.pos[0] - expected.start[0], e.pos[2] - expected.start[2]) <
      0.05,
  );
});
console.log(JSON.stringify(report, null, 2));
