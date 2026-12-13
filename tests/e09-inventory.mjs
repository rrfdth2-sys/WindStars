import {
  queryInventory,
  issues,
  mediaKinds,
} from "../src/resources/inventory.ts";
import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import {
  mkdtempSync,
  writeFileSync,
  readFileSync,
  symlinkSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const inspection = JSON.parse(
  readFileSync("src/resources/e09-inspection.json", "utf8"),
);
for (const k of ["nature", "village"])
  assert.deepEqual(inspection.sources[k], {
    cache: "verified",
    release: true,
    handoff: true,
  });
assert.ok(inspection.releaseFiles.length >= 5);
assert.equal(inspection.auxiliary.bgm.cache, "verified");
assert.equal(inspection.auxiliary.bundle.cache, "verified");
assert.equal(
  queryInventory({ kind: "audio", status: "candidate" }).filter((r) =>
    r.id.startsWith("audio:"),
  ).length,
  3,
);
assert.equal(queryInventory({ text: "音效", status: "missing" }).length, 4);
assert.equal(issues.length, 4);
assert.ok(queryInventory({ kind: "material", text: "Bark_NormalTree" }).length);
assert.ok(queryInventory({ kind: "texture", text: "木" }).length === 0);
assert.ok(
  queryInventory({ kind: "texture", text: "CommonTree_1" }).every(
    (r) => r.pixels?.length === 2,
  ),
);
assert.ok(queryInventory({ kind: "animation", text: "swim" }).length);
assert.equal(
  new Set(queryInventory().map((a) => a.id)).size,
  queryInventory().length,
);
const raw = spawnSync(
  process.execPath,
  ["tools/e09-assets.mjs", "inventory", '{"kind":"audio"}'],
  { encoding: "utf8" },
);
assert.equal(raw.status, 0);
assert.deepEqual(JSON.parse(raw.stdout), queryInventory({ kind: "audio" }));
console.log(
  "PASS release/candidate/core/library source inventories; non-spawnable records:",
  Object.keys(mediaKinds)
    .map((k) => k + "=" + queryInventory({ kind: k }).length)
    .join(", "),
);
const temp = mkdtempSync(join(tmpdir(), "e09-scan-"));
try {
  const doc = (uri) =>
    JSON.stringify({ asset: { version: "2.0" }, buffers: [{ uri }] });
  for (const [f, uri] of Object.entries({
    missing: "missing.bin",
    bad: "../unsafe.bin",
    encoded: "%2E%2E/unsafe.bin",
    net: "https://example.invalid/a.bin",
    good: "good.bin",
    link: "ptr.bin",
  }))
    writeFileSync(join(temp, f + ".gltf"), doc(uri));
  writeFileSync(join(temp, "good.bin"), "ok");
  symlinkSync(join(temp, "good.bin"), join(temp, "ptr.bin"));
  writeFileSync(join(temp, "candidate.ogg"), "not an approved audio recording");
  writeFileSync(join(temp, "bad.glb"), "not glb");
  const result = spawnSync(
    process.env.PYTHON || "python3",
    ["tools/e09-scan.py", "--candidate", temp],
    { encoding: "utf8" },
  );
  assert.equal(result.status, 0, result.stderr);
  const { items, issues } = JSON.parse(result.stdout);
  const local = items.filter((a) => a.id.startsWith("local"));
  assert.equal(local.length, 3);
  assert.equal(local.find((a) => a.title === "missing.gltf").status, "missing");
  assert.equal(
    local.find((a) => a.title === "candidate.ogg").status,
    "candidate",
  );
  assert.ok(local.find((a) => a.title === "good.gltf").dependencies[0].sha256);
  assert.equal(issues.filter((s) => s.startsWith("candidate ")).length, 5);
  console.log(
    "PASS local candidate indexing only; rejected network, traversal, encoded traversal, symlink, malformed GLB; missing dependency flagged",
  );
} finally {
  rmSync(temp, { recursive: true, force: true });
}
