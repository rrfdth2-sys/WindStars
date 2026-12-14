// Local DEV-only materialization from separately verified B/G caches. No
// remote downloads, no new public assets, no writes to either source cache.
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const [homes, garden] = process.argv.slice(2);
assert(
  homes && garden && process.argv.length === 4,
  "Pass the private v01b-private directory and v01g object cache",
);
const read = (name) => JSON.parse(fs.readFileSync(name));
const index = read("studio/forge/rustic-probe.json");
const layout = read("checks/v01-f/lots/garden-layout.json");
const files = new Map();
function requireFile(src, rel, h) {
  assert(/^[a-f0-9]{64}$/.test(h));
  assert(/^[a-z0-9_\-]+\/[a-z0-9_\-]+\.(png|json|glb)$/.test(rel));
  const bytes = fs.readFileSync(src);
  assert.equal(
    createHash("sha256").update(bytes).digest("hex"),
    h,
    "stale " + rel,
  );
  const file = path.resolve(".studio-build/" + rel);
  if (fs.existsSync(file)) {
    assert(!fs.lstatSync(file).isSymbolicLink());
    assert(bytes.equals(fs.readFileSync(file)), "refuse overwrite " + rel);
  }
  files.set(file, bytes);
  return bytes;
}
assert.equal(index.rows.length, 2);
for (const row of index.rows)
  for (const k of ["lod0", "col"]) {
    const name = row.id + "_" + k + ".glb";
    requireFile(path.join(homes, name), "v01b-private/" + name, row[k + "Sha"]);
  }
const h = layout.sha256;
assert.equal(
  h,
  "05f3667fc89c521396fcf5c731682adc222ecb340199fa4df7a42a099123bf58",
);
const batch = JSON.parse(
  requireFile(
    path.join(garden, "batches/garden/" + h + ".json"),
    "f04-private/" + h + ".json",
    h,
  ),
);
assert(
  batch.state === "HOLD" &&
    batch.instances.length === 14 &&
    batch.base === index.base,
);
const append = (key, texture = false) => {
  assert(/^[a-f0-9]{64}$/.test(key));
  const name = key + (texture ? ".png" : ".glb");
  requireFile(
    path.join(garden, texture ? "textures" : "objects", name),
    "f04-private/" + name,
    key,
  );
};
for (const model of Object.values(batch.models)) {
  for (const k of model.local.asset_type.startsWith("crop_")
    ? ["lod0", "col", "lod1"]
    : ["lod0", "col"]) {
    const { sha256, textures, mode } = model.lods[k];
    if (!sha256) {
      assert(k === "col" && mode === "none");
      continue;
    }
    append(sha256);
    for (const key of textures) append(key, true);
  }
}
assert.equal(files.size, 38);
for (const [name, bytes] of files) {
  fs.mkdirSync(path.dirname(name), { recursive: true, mode: 0o700 });
  assert.equal(fs.realpathSync(path.dirname(name)), path.dirname(name));
  if (!fs.existsSync(name))
    fs.writeFileSync(name, bytes, { mode: 0o600, flag: "wx" });
}
console.log("Staged DEV-only private cache:", files.size, "verified files.");

// This manifest also stays out of source control. The public digest below
// verifies exactly the previously screened assets without republishing them.
const manifest =
  JSON.stringify(
    [...files.keys()].sort().map((name) => {
      const b = files.get(name);
      return {
        path: path.relative(".studio-build", name).split(path.sep).join("/"),
        sha256: createHash("sha256").update(b).digest("hex"),
        bytes: b.length,
      };
    }),
    null,
    2,
  ) + "\n";
const digest = createHash("sha256").update(manifest).digest("hex");
assert.equal(
  digest,
  "75ba009a823151f282af85f02a1ebdf29d5337dc874b6bdc53904e3e1164abc6",
);
const ledger = ".studio-build/f04-inputs-" + digest + ".json";
if (!fs.existsSync(ledger))
  fs.writeFileSync(ledger, manifest, { flag: "wx", mode: 0o600 });
assert(
  fs.lstatSync(ledger).isFile() && fs.readFileSync(ledger, "utf8") === manifest,
);
console.log("Private receipt", digest);
