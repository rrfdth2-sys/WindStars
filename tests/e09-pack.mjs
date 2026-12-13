import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  mkdtempSync,
  writeFileSync,
  readFileSync,
  readdirSync,
  rmSync,
  mkdirSync,
  copyFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { Matrix4, Vector3 } from "three";
import {
  adaptPlacement,
  buildPack,
  restorePack,
  auditCore,
} from "../tools/e09-pack.mjs";
import { requireApproved } from "../src/resources/registry.ts";

const sha = (raw) => createHash("sha256").update(raw).digest("hex");
const v = new Vector3(0, 0, 100);
const adjusted = adaptPlacement("Prop_Crate", {
  at: [4, 5, 6],
  up: "Z",
  metersPerUnit: 0.01,
  scale: 2,
  tint: 0x00ff00,
});
assert.ok(
  v
    .applyMatrix4(new Matrix4().fromArray(adjusted.transform))
    .distanceTo(new Vector3(4, 7, 6)) < 1e-8,
);
assert.deepEqual(adjusted.tintLinear, [0, 1, 0]);
assert.equal(adjusted.collider.type, "box");
assert.equal(adaptPlacement("CommonTree_1", { scale: 2 }).collider.radius, 0.7);
assert.equal(adaptPlacement("Fern_1").collider.type, "none");
for (const args of [
  { up: "bad" },
  { scale: -1 },
  { yaw: NaN },
  { metersPerUnit: 0 },
  { at: [0, NaN, 1] },
  { tint: -3 },
])
  assert.throws(() => adaptPlacement("Prop_Crate", args));
assert.throws(() => adaptPlacement("qtn:village:Roof_Log"));
console.log(
  "PASS Z-up centimetres to Y-up metres, tint, bounds, collision recommendations, unapproved model gating",
);

const io = new NodeIO();
const source = (await io.read("public/scenery.glb")).getRoot();
const orig = sha(readFileSync("public/scenery.glb"));
const primitives = (m) =>
  m
    .getMesh()
    .listPrimitives()
    .map((p) => {
      const mat = p.getMaterial();
      const attrs = Object.fromEntries(
        p.listSemantics().map((k) => [k, sha(p.getAttribute(k).getArray())]),
      );
      return {
        attrs,
        indices: sha(p.getIndices().getArray()),
        mode: p.getMode(),
        name: mat.getName(),
        doubleSide: mat.getDoubleSided(),
        alpha: mat.getAlphaMode(),
        cutoff: mat.getAlphaCutoff(),
        base: mat.getBaseColorFactor(),
        roughness: mat.getRoughnessFactor(),
        metal: mat.getMetallicFactor(),
        maps: [
          mat.getBaseColorTexture(),
          mat.getNormalTexture(),
          mat.getMetallicRoughnessTexture(),
        ].map((t) => (t ? sha(t.getImage()) : null)),
      };
    });
async function verify(path, names) {
  const restored = (await io.read(path)).getRoot();
  assert.deepEqual(
    restored
      .listNodes()
      .map((n) => n.getName())
      .sort(),
    names,
  );
  for (const node of restored.listNodes()) {
    const name = node.getName();
    const cmp = source.listNodes().find((n) => n.getName() === name);
    assert.deepEqual(primitives(node), primitives(cmp), name);
    assert.equal(
      node
        .getMesh()
        .listPrimitives()
        .reduce((s, p) => s + p.getIndices().getCount() / 3, 0),
      requireApproved(name).triangles,
    );
  }
  assert.equal(
    restored.listTextures().length,
    new Set(restored.listTextures().map((t) => sha(t.getImage()))).size,
  );
}
const obj = (id, model) => ({
  kind: "model",
  model,
  id,
  points: [[0, 1, 0, "L0"]],
  scale: 1,
  yaw: 0,
});
const draft = {
  features: [
    obj("tree", "CommonTree_1"),
    obj("box", "Prop_Crate"),
    obj("box-two", "Prop_Crate"),
  ],
};
const district = process.argv[2]
  ? JSON.parse(readFileSync(process.argv[2], "utf8"))
  : draft;
const temp = mkdtempSync(join(tmpdir(), "e09-pack-"));
const at = (name) => join(temp, name);
try {
  const test = buildPack(draft, at("first"));
  assert.equal(test.instances, 3);
  assert.equal(test.models.length, 2);
  assert.deepEqual(test.keptForLod, ["CommonTree_5"]);
  const report = buildPack(district, at("full"));
  restorePack(at("full"), at("area.glb"));
  await verify(at("area.glb"), report.withLod);
  assert.equal(sha(readFileSync(at("area.glb"))), report.artifactSha256);
  console.log(
    "PASS decode/compare every primitive, index, attribute, PBR texture and material flag; source",
    report.inputSha256,
  );
  console.log(
    "PASS",
    report.instances,
    "placements,",
    report.models.length,
    "models,",
    report.keptForLod.length,
    "LOD,",
    report.embeddedImages,
    "images,",
    report.artifactBytes,
    "bytes;",
    report.artifactSha256,
  );
  const again = buildPack(district, at("again"), at("full"));
  assert.equal(again.deltaBytes, 0);
  assert.equal(again.deltaChunks, 0);
  assert.equal(readdirSync(at("again/blobs")).length, 0);
  assert.throws(() => restorePack(at("again"), at("missing.glb")));
  restorePack(at("again"), at("repeated.glb"), at("full"));
  assert.equal(sha(readFileSync(at("repeated.glb"))), report.artifactSha256);
  const edited = {
    features: [...draft.features, obj("extra", "Flower_3_Group")],
  };
  const patched = buildPack(edited, at("patch"), at("first"));
  assert.ok(
    patched.deltaBytes > 0 && patched.deltaBytes < patched.artifactBytes,
  );
  restorePack(at("patch"), at("expanded.glb"), at("first"));
  await verify(at("expanded.glb"), patched.withLod);
  console.log(
    "PASS unchanged delta 0 resource bytes; adding Flower_3_Group:",
    patched.deltaBytes,
    "new bytes of",
    patched.artifactBytes,
  );
  assert.throws(() =>
    buildPack({ features: [obj("bad", "Roof_Log")] }, at("bad")),
  );
  assert.throws(() =>
    buildPack(
      { features: [obj("id", "Prop_Crate"), obj("id", "Fern_1")] },
      at("dupe"),
    ),
  );
  assert.throws(() => buildPack(draft, "public/e09-resources"));
  assert.throws(() => restorePack(at("first"), "public/scenery.glb"));
  const m = JSON.parse(readFileSync(at("patch/manifest.json"), "utf8"));
  const stale = m.parts[0].sha256;
  m.parts[0].sha256 = "../unrelated";
  writeFileSync(at("patch/manifest.json"), JSON.stringify(m));
  assert.throws(
    () => restorePack(at("patch"), at("bad.glb"), at("first")),
    /篡改/,
  );
  m.parts[0].sha256 = stale;
  writeFileSync(
    at("patch/manifest.json"),
    JSON.stringify({ ...m, script: "no" }),
  );
  assert.throws(
    () => restorePack(at("patch"), at("bad.glb"), at("first")),
    /篡改/,
  );
  const first = readdirSync(at("first/blobs"))[0];
  const corrupt = readFileSync(at("first/blobs/" + first));
  corrupt[0] ^= 0xff;
  writeFileSync(at("first/blobs/" + first), corrupt);
  assert.throws(() => restorePack(at("first"), at("bad.glb")), /校验/);
  assert.equal(sha(readFileSync("public/scenery.glb")), orig);
  mkdirSync(at("core"));
  copyFileSync("public/scenery.glb", at("core/scenery.glb"));
  writeFileSync(at("core/index.html"), "e09-library");
  assert.throws(() => auditCore(at("core")), /嵌入开发库/);
  writeFileSync(at("core/index.html"), "");
  assert.throws(() => auditCore(at("core")), /不完整/);
  for (const file of [
    "liora.glb",
    "pavilion.glb",
    "pavilion-far.glb",
    "strokes.ktx2",
  ])
    copyFileSync("public/" + file, at("core/" + file));
  assert.equal(auditCore(at("core")).verifiedArt.length, 5);
  writeFileSync(at("core/not-in-catalog.ogg"), "candidate");
  assert.throws(() => auditCore(at("core")), /未登记/);
  rmSync(at("core/not-in-catalog.ogg"));
  writeFileSync(at("core/liora.glb"), "changed");
  assert.throws(() => auditCore(at("core")), /哈希不一致/);
  console.log(
    "PASS all five core art digests; blocked absent, modified and additional media payloads",
  );
  console.log(
    "PASS reject changed bytes, missing base, extra script, unsafe hash/path, duplicate IDs, leaked editor data and core overwrite",
  );
} finally {
  rmSync(temp, { recursive: true, force: true });
}
