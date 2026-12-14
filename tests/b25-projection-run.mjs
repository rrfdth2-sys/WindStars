// Replay F's actual test, not a duplicate map or a model of its controls.
// The one projected host change is the read-only Android metadata endpoint.
// The runner lives strictly below an ignored, disposable test output root.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, writeFileSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { hash, json, read, verifyReview } from "./b25-stage-lock.mjs";
const [stage, lane, id] = process.argv.slice(2);
assert(process.argv.length === 5 && /^[a-z][a-z0-9-]{1,31}$/.test(id ?? ""));
assert(["observe", "quick", "field", "rooms", "broken"].includes(lane));
const { root, local, build, identity, versionName, versionCode } =
  verifyReview(stage);
const pinned =
  "b7fdf303fd41c07e5d0802667f508f2092b4714aa9d0e425e19dc50eea66bab7";
const reference = "tests/v01-f-production.mjs";
const harnessCommit = "1ce9f62249587b4e2c3118aa60f15470d2640a5f";
const harness = execFileSync("git", ["show", harnessCommit + ":" + reference]);
const nonTests = execFileSync("git", [
  "diff",
  "--name-only",
  build.upstream,
  harnessCommit,
  "--",
  "src",
  "studio",
  "public",
  "tools",
  "android",
  "index.html",
  "package*.json",
  "vite.config.ts",
]);
assert.equal(nonTests.length, 0, "F harness not from this runtime");
assert.equal(hash(harness), pinned, "unreviewed harness");
for (const p of [
  "checks/v01-f/lots/settlement.json",
  "checks/v01-f/e/layout.json",
]) {
  const exact = execFileSync("git", ["show", build.upstream + ":" + p]);
  const dest = join(root, p);
  if (!existsSync(dest))
    writeFileSync(dest, exact, { flag: "wx", mode: 0o600 });
  assert.deepEqual(read(dest), exact);
}
const marker =
  "    if (u.origin !== native || !files.has(n) || u.search || u.hash) {";
assert.equal(
  harness.toString().split(marker).length,
  2,
  "ambiguous transport seam",
);
const served = JSON.stringify({ versionName, versionCode });
const bridge =
  [
    '    if (u.href===native+"/__windstars_installed_build.json" && route.request().method()==="GET" && !opts.b24){',
    "      log.metadataGETs=(log.metadataGETs??0)+1;",
    "      return route.fulfill({json:" +
      served +
      ',headers:{"Cache-Control":"no-store"}});',
    "    }",
  ].join("\n") + "\n";
const projected = harness.toString().replace(marker, bridge + marker);
assert.equal(projected.replace(bridge, ""), harness.toString());
const tester = join(
  root,
  ".studio-build",
  "projected-" + lane + "-" + id + ".mjs",
);
const output = join(local, lane + "-" + id);
assert(!existsSync(output), "use a unique replay ID");
writeFileSync(tester, projected, { flag: "wx", mode: 0o600 });
let result;
try {
  result = spawnSync(process.execPath, [tester, "joint", lane, id], {
    cwd: root,
    stdio: "inherit",
  });
  if (result.error) throw result.error;
} finally {
  unlinkSync(tester);
}
const raw = join(output, "result.json");
const trace = json(raw);
assert.equal(trace.lane, lane);
assert.deepEqual(trace.payload, build.web);
assert.equal(trace.entry, build.activation);
assert.equal(trace.signing, "NOT RUN");
assert.equal(trace.admission, "HOLD");
const report = {
  schema: "windstars.b25.projected-test/1",
  donor: build.upstream,
  control: build.control,
  harnessCommit,
  harness: pinned,
  projection: hash(projected),
  metadataSource: identity.probe.sha256,
  metadata: JSON.parse(served),
  exception:
    "Only GET of the exact local installed-build metadata endpoint is added to the F harness.",
  raw: hash(read(raw)),
  trace,
};
if (result.status !== 0) process.exit(result.status ?? 1);
assert.equal(trace.status, "PASS scoped WebGL only");
for (const row of trace.runs) {
  if (lane === "broken") assert(row.rejected && !row.metadataGETs);
  else {
    assert.equal(row.privateFiles, 38);
    assert.deepEqual(row.errors, []);
    assert(
      row.boot.ready &&
        row.boot.noDebug &&
        row.boot.trialFree &&
        row.boot.webgl,
    );
    if (lane === "quick" || lane === "observe") {
      assert.equal(row.metadataGETs, 1);
      assert(/^[0-9a-f]{64}$/.test(row.images["atlas-direct.png"]));
      assert(/^[0-9a-f]{64}$/.test(row.direct.pixels));
      assert.equal(
        row.images["atlas-direct.png"],
        row.images["atlas-reference.png"],
      );
      assert.equal(row.direct.pixels, row.zoom.pixels);
    }
  }
  for (const [name, digest] of Object.entries(row.images)) {
    assert(/^[a-z0-9_-]+\.png$/.test(name));
    assert.equal(hash(read(join(output, name))), digest);
  }
}
writeFileSync(
  join(output, "projected.json"),
  JSON.stringify(report, null, 2) + "\n",
  { mode: 0o600, flag: "wx" },
);
console.log("Scoped payload replay", report.raw, build.web.sha256);
