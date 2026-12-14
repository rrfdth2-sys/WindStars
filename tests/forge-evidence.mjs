// Isolated scheduler fault injection. These are not world, physics or release receipts.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { family, registry, schedule } from "../tools/forge-evidence.mjs";

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ws-forge-evidence-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: false }));
  const root = path.join(dir, "cache");
  const inputs = Object.fromEntries(
    ["shared", ...registry.flatMap((r) => r.groups)].map((g) => [g, { seed: "v1" }]),
  );
  const machine = { runtime: "fixture only" },
    missing = {},
    calls = [],
    fail = new Set();
  function run(options = {}) {
    calls.length = 0;
    const report = schedule({
      root,
      village: true,
      max: 2,
      run: true,
      scan: () => structuredClone({ inputs, machine, missing }),
      execute: (row) => {
        calls.push(row.id);
        return { exit: fail.has(row.id) ? 1 : 0, log: Buffer.from("isolated scheduler fixture " + row.id) };
      },
      ...options,
    });
    return { ...report, ...Object.fromEntries(report.tasks.map((t) => [t.id, t])) };
  }
  const alter = (p, value = "new") => (inputs[family(p)][p] = value);
  return { root, calls, alter, run, inputs, missing, fail };
}

test("read-only plans and unknown dependencies do not synthesize a receipt", (t) => {
  const { run, root, missing, calls } = fixture(t);
  assert.equal(run({ run: false }).syntax.status, "RETEST");
  assert(!fs.existsSync(root));
  run();
  missing.browser = ["browser build UNKNOWN"];
  const bad = run();
  assert.equal(bad.terrain.status, "HIT");
  assert.equal(bad.stairs.status, "HOLD");
  assert.equal(bad["creek-walk"].status, "BLOCKED");
  assert.equal(bad.status, "HOLD");
  assert.deepEqual(calls, []);
  missing.shared = ["unregistered import"];
  const all = run();
  assert.equal(all.totals.hits, 0);
  assert.equal(all.syntax.reason, "UNKNOWN_DEPENDENCY");
});

test("reuse of scoped evidence never replaces L2 gameplay or L3 final owner gates", (t) => {
  const { run, calls } = fixture(t);
  const one = run();
  assert.equal(one.totals.hits, 0);
  const two = run({ max: 3 });
  assert.deepEqual(calls, ["loft-restore", "creek-walk"]);
  assert.equal(two.totals.hits, registry.filter((x) => x.level < 2).length);
  assert.equal(two.stairs.receipt, one.stairs.receipt);
  assert.equal(two.production.status, "NOT RUN");
  assert.equal(two.android.status, "NOT RUN");
  assert.equal(two.status, "HOLD");
  assert.equal(two.admission, "HOLD");
  assert.equal(two.totals.tokens, "UNKNOWN");
});

test("farm texture change: field + walk only; no old stairs or motion rerun", (t) => {
  const { run, calls, alter } = fixture(t);
  run();
  const p = ".studio-build/f04-private/field.png";
  alter(p);
  const again = run({ max: 1 });
  assert.deepEqual(calls, ["private-inputs"]);
  assert.deepEqual(again["private-inputs"].affected, [p]);
  assert.equal(again.motion.status, "HIT");
  assert.equal(again.stairs.status, "HIT");
  assert(again["creek-walk"].changed.includes("field"));
});

test("stair support changes reach movement, support and reload; script change stays local", (t) => {
  const { run, calls, alter } = fixture(t);
  run();
  alter("tests/f01-stairs.mjs");
  run({ max: 1 });
  assert.deepEqual(calls, ["stairs"]);
  alter(".studio-build/v01b-private/ws_v01b_cottage_loft_s101_col.glb");
  run();
  for (const required of ["private-inputs", "motion", "stairs", "save-codec", "loft-restore", "creek-walk"])
    assert(calls.includes(required), required);
  assert(!calls.includes("terrain"));
  alter("src/world/timber.ts");
  run({ max: 1 });
  for (const required of ["motion", "stairs", "save-codec"]) assert(calls.includes(required));
});

test("physics, save, settings, tools, versions or unclassified inputs widen the regression", (t) => {
  const { run, alter, inputs } = fixture(t);
  run();
  for (const p of [
    "src/physics.ts",
    "src/core/save.ts",
    "src/traversal/config.ts",
    "tools/forge-evidence.mjs",
    "src/core/protocol.ts",
    "other/unclassified.json",
  ]) {
    alter(p);
    assert.equal(run().totals.hits, 0, p);
  }
  inputs.shared["package:@dimforge/rapier3d-compat"] = "replacement";
  assert.equal(run().totals.hits, 0);
  inputs.browser.chromium = "changed";
  const env = run();
  assert.equal(env.stairs.status, "PASS");
  assert.equal(env.terrain.status, "HIT");
});

test("an older PASS never masks a newer FAIL, even on content rollback", (t) => {
  const { run, alter, inputs, fail, calls, root } = fixture(t);
  const p = ".studio-build/f04-private/field.png";
  run();
  alter(p);
  fail.add("private-inputs");
  const fail1 = run();
  assert.equal(fail1["private-inputs"].status, "FAIL");
  assert.equal(fail1["creek-walk"].status, "BLOCKED");
  assert(calls.includes("loft-restore"));
  assert.equal(run()["private-inputs"].reason, "LATEST_FAIL");
  delete inputs.field[p];
  fail.clear();
  const back = run();
  assert.equal(back["private-inputs"].status, "PASS");
  assert.equal(back["private-inputs"].reason, "LATEST_FAIL");
  assert.equal(back["private-inputs"].attempt, 4);
  assert.equal(fs.readdirSync(path.join(root, "private-inputs")).length, 4);
});

test("receipt and transcript tamper, interrupted attempt and dependency drift are fail closed", (t) => {
  const { run, root } = fixture(t);
  run();
  const item = (n, f) => path.join(root, "terrain", String(n).padStart(9, "0"), f);
  fs.appendFileSync(item(1, "transcript"), "bad");
  assert.equal(run().terrain.reason, "CORRUPT_EVIDENCE");
  const p = item(2, "result.json"),
    r = JSON.parse(fs.readFileSync(p));
  r.receipt.elapsedMs = 0;
  fs.writeFileSync(p, JSON.stringify(r));
  assert.equal(run().terrain.reason, "CORRUPT_EVIDENCE");
  fs.unlinkSync(item(3, "result.json"));
  const fourth = run();
  assert.equal(fourth.terrain.reason, "INTERRUPTED");
  assert.equal(fourth.roads.status, "PASS");
  assert.equal(fourth.motion.status, "HIT");
});

test("a changed dependency during execution prevents publishing a PASS", (t) => {
  const { run, alter } = fixture(t);
  const r = run({
    max: 0,
    execute: () => {
      alter("src/physics.ts");
      return { exit: 0, log: Buffer.from("changed") };
    },
  });
  assert.equal(r.status, "HOLD");
  assert.equal(r.syntax.status, "UNSTABLE_INPUTS");
  assert.equal(run().syntax.reason, "LATEST_UNSTABLE_INPUTS");
});

test("an L0 failure blocks downstream work but independent jobs keep running", (t) => {
  const { run, calls, fail } = fixture(t);
  run();
  fail.add("syntax");
  const broken = run({ fresh: true });
  assert.equal(broken.syntax.status, "FAIL");
  assert.equal(broken.terrain.status, "BLOCKED");
  assert.equal(broken["private-inputs"].status, "PASS");
  assert(!calls.includes("compile"));
  fail.clear();
  assert.equal(run({ max: 0 }).syntax.reason, "LATEST_FAIL");
  // Even a separate L0 retry can't qualify an old L1 receipt.
  assert.equal(run({ max: 1 }).terrain.status, "PASS");
});

test("the production cache cannot accept mock execution", () => {
  assert.throws(() => schedule({ run: true, execute: () => ({ exit: 0 }) }), /fixtures/);
});

test("moving an entire failed attempt away cannot revive the earlier PASS", (t) => {
  const { run, fail, root } = fixture(t);
  run({ max: 0 });
  fail.add("private-inputs");
  assert.equal(run({ max: 0, fresh: true })["private-inputs"].status, "FAIL");
  fail.clear();
  fs.renameSync(path.join(root, "private-inputs", "000000002"), path.join(root, "displaced-attempt"));
  const back = run({ max: 0 })["private-inputs"];
  assert.equal(back.status, "PASS");
  assert.equal(back.reason, "INTERRUPTED");
  assert.equal(back.attempt, 3);
  // If a cleanup loses the whole per-test directory, retain the high-water mark.
  fs.renameSync(path.join(root, "private-inputs"), path.join(root, "displaced-history"));
  assert.equal(run({ max: 0 })["private-inputs"].attempt, 4);
});
