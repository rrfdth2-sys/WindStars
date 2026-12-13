import { NodeIO } from "@gltf-transform/core";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const raw = readFileSync("public/scenery.glb");
const lib = await new NodeIO().readBinary(raw);
const root = lib.getRoot();
assert.equal(root.listMeshes().length, 15);
assert.equal(root.listTextures().length, 15);
assert.match(
  JSON.parse(raw.toString("utf8", 20, 20 + raw.readUInt32LE(12))).asset
    .generator,
  /adapted canopy/,
);
let count = 0;
for (const mesh of root.listMeshes())
  for (const part of mesh.listPrimitives()) {
    const pos = part.getAttribute("POSITION"),
      normal = part.getAttribute("NORMAL");
    assert(
      pos && normal && part.getMaterial()?.getBaseColorTexture()?.getImage(),
    );
    assert(pos.getArray().every(Number.isFinite));
    for (let i = 0; i < normal.getCount(); i++) {
      const norm = normal.getElement(i, []);
      assert(
        Math.abs(Math.hypot(...norm) - 1) < 0.02,
        mesh.getName() + " normal",
      );
    }
    count += pos.getCount();
  }
console.log(
  "PASS 15 meshes, 15 embedded textures, finite positions, unit normals",
  count,
  "vertices",
);
const layout = JSON.parse(readFileSync("src/world/plots.json", "utf8"));
assert.equal(layout.plants.length, 627);
assert.equal(layout.stones.length, 754);
for (const group of [layout.plants, layout.stones])
  for (const row of group) {
    assert(row.every(Number.isFinite) && row[2] > 0);
  }
console.log(
  "PASS permanent plots",
  layout.plants.length,
  "trees",
  layout.stones.length,
  "rocks",
);
console.log("GLB SHA-256", createHash("sha256").update(raw).digest("hex"));
