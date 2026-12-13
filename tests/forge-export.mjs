// Run after generate + trial. Negatives intentionally mutate a private copy.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync, cpSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { verify, gate, compatible } from "../tools/forge-export.mjs";
import { example, digest } from "../tools/forge.mjs";
const dir = process.argv[2] ?? ".studio-build";
const { keys, doc, districts, records } = await verify(example, dir);
const [d] = districts,
  [{ ticket, tour }] = records;
assert.equal(gate(d, ticket, tour, keys).id, "jade-valley");
const negatives = {
  staleEngine: (r) => (r.engine = "stale"),
  staleProject: (r) => (r.project = "stale"),
  staleBase: (r) => (r.base = "stale"),
  wrongDistrict: (r) => (r.districts = "other"),
  replayOtherArea: (r) => (r.area = "elsewhere"),
  changedTour: (r) => (r.itinerary = "changed"),
  noRide: (r) => (r.stats.lines = r.stats.lines.filter((l) => !l.passenger)),
  oneWay: (r) =>
    (r.stats.lines = r.stats.lines.filter((l) => !l.passenger || l.to === 1)),
  noRecall: (r) => (r.stats.lines = r.stats.lines.filter((l) => l.passenger)),
  missingMark: (r) => r.stats.registry.marks.push("test"),
  noWalk: (r) => (r.stats.walk = 0),
  noGround: (r) => r.stats.terrain.aligned--,
  missingSave: (r) => (r.stats.saves = []),
  badReload: (r) => (r.stats.reload = 4),
};
for (const [name, alter] of Object.entries(negatives)) {
  const r = structuredClone(ticket);
  alter(r);
  assert.throws(() => gate(d, r, tour, keys), undefined, name);
}
const tmp = mkdtempSync(join(tmpdir(), "windstars-studio-review-"));
const write = (name, data) =>
  writeFileSync(join(tmp, name), JSON.stringify(data));
for (const name of [
  "report.json",
  "trial-jade-valley.json",
  "tour-jade-valley.json",
])
  cpSync(join(dir, name), join(tmp, name));
const changed = structuredClone(districts);
changed[0].title = "mismatch";
write("districts.json", changed);
await assert.rejects(() => verify(example, tmp), /不符/);
write("districts.json", districts);
const report = JSON.parse(readFileSync(join(tmp, "report.json")));
report.ok = false;
write("report.json", report);
await assert.rejects(() => verify(example, tmp), /过期/);
await assert.rejects(() => compatible(example, tmp), /原协议/);
const source = JSON.parse(readFileSync("studio/examples/lantern-terrace.json"));
for (const [name, alter] of Object.entries({
  script: (p) => (p.run = "not supported"),
  code: (p) => (p.regions[0].script = "not supported"),
  url: (p) => (p.regions[0].body.url = "not supported"),
  unknown: (p) => (p.regions[0].body.kind = "not permitted"),
  sky: (p) => (p.regions[0].body.r = 180),
})) {
  const p = structuredClone(source);
  alter(p);
  write("bad.json", p);
  await assert.rejects(
    () => compatible(join(tmp, "bad.json"), tmp),
    undefined,
    name,
  );
}
assert.deepEqual(
  JSON.parse(readFileSync("src/cartography/districts.json")),
  [],
);
assert.equal(digest(doc), keys.project);
console.log(
  "PASS real matched trial; reject",
  Object.keys(negatives).length,
  "invalid tickets, altered output, stale report, whole project as data pack, 5 unsafe/out-of-range pack inputs; base remains []",
);
