import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {observeAmbientNightFlight} from "../tools/forge-quality-ambient.mjs";
import {checkQuality, QUALITY_VERSION} from "../tools/forge-quality.mjs";
const reportText = readFileSync(new URL("./fixtures/forge-b23-night-flight-ab.json", import.meta.url), "utf8");
const expected = {baseline:"2142576754003ea47c76735ac68ed9f2026e1978",
  candidate:"b014b72c535b02b4cd07fb1fe892eb919f2cfac9",
  sha256:"615759e04671287c191f46246ff1d88acdcff6756cb858e603f916cf0c5cd0b4"};
const actual = observeAmbientNightFlight(reportText, expected);
assert.equal(actual.status, "observation-only");
assert.equal(actual.samplesPerSide,4);
assert.equal(actual.baseline.peakRecordedAmbientCount,515);
assert.equal(actual.candidate.peakRecordedAmbientCount,86);
assert.deepEqual(actual.candidate.ranges.moteCentersInFrustum,[11,13]);
assert.equal(actual.android,"NOT RUN");
assert.deepEqual(actual.qualityChecks,{});
assert.equal(actual.approval,"not-issued");
const profileText = JSON.stringify({version:QUALITY_VERSION,id:"example",limits:{}});
const quality = checkQuality({version:QUALITY_VERSION, candidate:expected.candidate,
  profile:{id:"example", sha256:createHash("sha256").update(profileText).digest("hex")},
  scope:["atmosphere"], checks:actual.qualityChecks},profileText);
assert.equal(quality.status,"hold");
assert.ok(quality.failures.some(f=>f.where==="peakAmbientCount"));
assert.equal(observeAmbientNightFlight(reportText+" ",expected).reason,"report-digest-mismatch");
assert.equal(observeAmbientNightFlight(reportText,{...expected,candidate:"a".repeat(40)}).reason,"source-pin-mismatch");
const cases=[
  [r=>r.new.frames.pop(),"incomplete-frame-pairs"],
  [r=>r.new.frames[0].moteCentersInFrustum=999,"inconsistent-browser-frame-data"],
  [r=>r.new.frames[0].hour="06:00","inconsistent-browser-frame-data"],
  [r=>r.new.android="PASS","unsupported-device-tier"],
  [r=>r.new.screenshotSha256=r.old.screenshotSha256,"missing-distinct-frame-references"],
];
for (const [mutate,reason] of cases) {
  const data=JSON.parse(reportText); mutate(data);
  const text=JSON.stringify(data);
  const result=observeAmbientNightFlight(text,{...expected,sha256:createHash("sha256").update(text).digest("hex")});
  assert.deepEqual(result,{version:actual.version,status:"rejected",approval:"not-issued",reason});
}
console.log("PASS archived B23 night-flight observation; 7 negative reports; partial Forge gate remains HOLD.");
