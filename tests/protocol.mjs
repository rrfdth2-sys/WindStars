import assert from "node:assert/strict";
import {
  inspect,
  registry,
  hash,
  satisfies,
  compare,
} from "../src/core/protocol.ts";
import { build, read } from "../tools/release.mjs";
const inn = read("content/cloudridge-inn/pack.json");
const sky = read("content/cloud-harbor/pack.json");
const a = await build(inn),
  b = await build(sky);
assert.deepEqual(registry([a, b]), [a, b]);
assert(satisfies("0.3.9", "^0.3.0") && !satisfies("0.4.0", "^0.3.0"));
assert(compare("0.3.10", "0.3.2") > 0);
console.log("PASS two independent namespaces and semantic version ranges");
for (const [label, modify] of Object.entries({
  "incorrect SHA": (m) => (m.files[0].sha256 = "f".repeat(64)),
  "wrong size": (m) => (m.files[0].bytes = 3),
  traversal: (m) => (m.files[0].path = "regions/../../code.json"),
  "absolute path": (m) => (m.files[0].path = "/etc/config"),
  "unknown executable": (m, p) => (p["extra.wasm"] = "0"),
  "undeclared file": (m, p) => (p["regions/new.json"] = "{}"),
  "foreign world": (m) => (m.worldId = "test"),
  protocol: (m) => (m.protocolVersion = 2),
  "core range": (m) => (m.requiresCore = ">=0.4.0 <0.5.0"),
  "bad region": (m) => (m.regions[0].entryId = "wrong"),
  override: (m) => (m.overrides = ["windstars.base"]),
  "unsafe migration": (m) => (m.saveMigration.mode = "script"),
  "inline extension": (m) => (m.js = "x"),
  "duplicate region": (m) => m.regions.push(m.regions[0]),
  symlink: (m, p) =>
    (p[m.files[0].path] = { type: "symlink", target: "../untrusted" }),
  "unknown body": async (m, p) => {
    const f = m.files[0],
      s = JSON.parse(p[f.path]);
    s.body.kind = "script";
    p[f.path] = JSON.stringify(s);
    f.sha256 = await hash(p[f.path]);
    f.bytes = Buffer.byteLength(p[f.path]);
  },
  URL: async (m, p) => {
    const f = m.files[0],
      s = JSON.parse(p[f.path]);
    s.body.src = "https://example.org/a";
    p[f.path] = JSON.stringify(s);
    f.sha256 = await hash(p[f.path]);
    f.bytes = Buffer.byteLength(p[f.path]);
  },
})) {
  const p = JSON.parse(a.raw);
  await modify(p["manifest.json"], p);
  await assert.rejects(() => inspect(JSON.stringify(p)), undefined, label);
  console.log("PASS reject", label);
}
const dep = (p) => ({ packId: p.id, versionRange: "^0.3.0" });
const dependent = await build({ ...sky, requires: [dep(inn)] });
assert.throws(() => registry([dependent]), /依赖不满足/);
assert.equal(registry([dependent, a])[0].manifest.packId, inn.id);
console.log("PASS dependency ordering and missing dependency");
const cycle = await build({ ...inn, requires: [dep(sky)] });
assert.throws(() => registry([cycle, dependent]), /循环/);
const blocked = await build({ ...inn, conflicts: [sky.id] });
assert.throws(() => registry([b, blocked]), /冲突/);
const overlap = await build({ ...inn, id: "windstars.another-inn" });
assert.throws(() => registry([a, overlap]), /占用/);
const wrong = await build({
  ...sky,
  requires: [{ packId: inn.id, versionRange: "^0.5.0" }],
});
assert.throws(() => registry([a, wrong]), /依赖不满足/);
await assert.rejects(() => inspect(" ".repeat(8 * 1024 * 1024 + 1)), /过大/);
console.log(
  "PASS cycle, conflict, duplicate plot, wrong dependency and file cap",
);
