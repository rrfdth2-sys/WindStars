// Second, local gate before packaging a Studio web core. This is not a signature:
// the Android signer and externally reported digests authenticate the shipped APK.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync, lstatSync } from "node:fs";
import { join, resolve } from "node:path";
import { createHash } from "node:crypto";
import { CORE, CONTENT_ABI } from "../src/core/protocol.ts";
import { gate } from "./forge-export.mjs";
import { loadForge } from "./forge-loader.mjs";
import { runtimeId } from "./forge-runtime.mjs";
import { digest } from "./forge.mjs";
import { auditCore } from "./e09-pack.mjs";
import { approvedForDistricts } from "./e10b-build.mjs";
import { requireApproved } from "../src/resources/registry.ts";
import { rockIds } from "../src/water/stone.ts";

export async function verifyDelivery(folder) {
  assert(folder, "Usage: node tools/verify-delivery.mjs <core-delivery>");
  const root = resolve(folder),
    web = join(root, "web");
  const json = (file) => JSON.parse(readFileSync(join(root, file), "utf8"));
  const r = json("delivery.json");
  assert.equal(r.kind, "standalone-core-web");
  assert.equal(r.core, CORE);
  assert.equal(r.contentABI, CONTENT_ABI);
  const forge = await loadForge();
  const doc = forge.parseProject(json("project.studio.json"));
  const districts = forge.assertReady(forge.compiler()(doc));
  assert(districts.length > 0, "Missing integrated districts");
  assert.deepEqual(json("districts.json"), districts);
  const keys = {
    base: digest(forge.layout),
    project: digest(doc),
    districts: digest(districts),
    engine: runtimeId(),
  };
  for (const [k, v] of Object.entries(keys))
    assert.equal(r[k], v, "Stale core input " + k);
  assert.deepEqual(
    r.tests,
    districts.map((d) =>
      gate(
        d,
        json("trial-" + d.id + ".json"),
        json("tour-" + d.id + ".json"),
        keys,
      ),
    ),
  );
  assert(
    !lstatSync(web).isSymbolicLink() && statSync(web).isDirectory(),
    "Untrusted game directory",
  );
  // Derive the approved object closure from the signed-off, recompiled districts,
  // not from a receipt's self-declared allowlist. auditCore verifies every byte.
  const decor = Object.fromEntries(
    approvedForDistricts(districts).objects.map(o => ["e10b-assets/objects/" + o.path, o.path.split(".")[0]]),
  );
  assert.deepEqual(r.compiled.approvedDecor ?? {}, decor, "Wrong approved map resource closure");
  assert.deepEqual(auditCore(web, decor), r.compiled.assets);
  // Resolve S4 node keys on the build side; do not ship registry prefixes
  // or duplicate meshes simply to look them up inside the game.
  const glb = readFileSync(join(web, "scenery.glb"));
  assert.equal(glb.toString("ascii", 0, 4), "glTF");
  assert.equal(glb.toString("ascii", 16, 20), "JSON");
  const scene = JSON.parse(glb.toString("utf8", 20, 20 + glb.readUInt32LE(12)));
  for (const key of rockIds) {
    const asset = requireApproved(key);
    assert.equal(asset.id, "qtn:nature:" + key);
    assert.equal(asset.model, key);
    assert(
      scene.nodes.some((n) => n.name === key),
      "Missing S4 node " + key,
    );
    console.log(
      "PASS E09 approved → compiled S4 model",
      asset.id,
      asset.sha256,
    );
  }
  const tree = {};
  for (const path of readdirSync(web, { recursive: true }).sort()) {
    const f = join(web, path);
    assert(!lstatSync(f).isSymbolicLink(), "Symlink in delivery");
    if (statSync(f).isDirectory()) continue;
    assert(statSync(f).isFile());
    const data = readFileSync(f);
    if (/\.(js|html)$/.test(path))
      for (const key of [
        "windstars.studio.trial.2",
        "windstars.studio.1",
        "windstars.studio.project.2",
        "missing-local-preview",
        "window.debug=",
        "?studio=2",
        "?studio=1",
        "debug:{cascades",
      ])
        assert(!data.includes(key), "Development entry in " + path);
    tree[path.replaceAll("\\", "/")] = createHash("sha256")
      .update(data)
      .digest("hex");
  }
  assert.deepEqual(tree, r.compiled.tree);
  assert(tree["sw.js"] && tree["index.html"]);
  return {
    core: r.core,
    abi: r.contentABI,
    engine: r.engine,
    inputs: r.districts,
    files: Object.keys(tree).length,
    tree: digest(tree),
    districts: r.tests.map((t) => t.id),
  };
}
if (import.meta.main)
  console.log(
    "PASS staged game, all district gates, production only",
    await verifyDelivery(process.argv[2]),
  );
