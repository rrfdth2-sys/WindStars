// Inspection copies, never loaded by the game. Run after npm run assets.
import { Document, NodeIO } from "@gltf-transform/core";
import { EXTMeshoptCompression } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { Quaternion, Euler } from "three";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";

const out = process.argv[2] || "v03-shots/liyue";
mkdirSync(out, { recursive: true });
await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression])
  .registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const doc = await io.read("public/liora.glb");
const root = doc.getRoot();
for (const ext of root.listExtensionsUsed()) ext.dispose();
const nodes = Object.fromEntries(root.listNodes().map((n) => [n.getName(), n]));
const rotation = (x, y = 0, z = 0) =>
  new Quaternion().setFromEuler(new Euler(x, y, z)).toArray();
// Give static viewers an unobstructed three-quarter grip instead of the
// uninitialized blade joint pointing straight up through the sleeve.
nodes.blade
  .setTranslation([0.002, -0.046, -0.017])
  .setRotation(rotation(-2.47));
nodes.arm1.setRotation(rotation(0.34, 0, 0.15));
nodes.fore1.setRotation(rotation(0.18));
nodes["arm-1"].setRotation(rotation(0, 0, -0.14));
for (const s of [-1, 1]) {
  const wing = nodes["wing" + s];
  wing.setScale([0.0001, 0.0001, 0.0001]);
  for (const clip of root.listAnimations()) {
    if (!["glide", "flight", "frost"].includes(clip.getName())) continue;
    const buf = root.listBuffers()[0];
    const times = clip.listSamplers()[0].getInput();
    const values = doc
      .createAccessor()
      .setBuffer(buf)
      .setType("VEC3")
      .setArray(new Float32Array(times.getCount() * 3).fill(1));
    const sampler = doc
      .createAnimationSampler()
      .setInput(times)
      .setOutput(values);
    clip
      .addSampler(sampler)
      .addChannel(
        doc
          .createAnimationChannel()
          .setTargetNode(wing)
          .setTargetPath("scale")
          .setSampler(sampler),
      );
  }
}
const plain = new NodeIO();
await plain.write(out + "/Liyue.glb", doc);
const decoded = (await plain.read(out + "/Liyue.glb")).getRoot();
assert.equal(decoded.listSkins()[0].listJoints().length, 33);
assert.equal(decoded.listAnimations().length, 28);
assert.equal(decoded.listTextures().length, 1);

// Extract the real blade faces in palm space. No second weapon is
// generated for gameplay and no world transform is baked into the pivot.
const src = root.listMeshes()[0].listPrimitives()[0],
  indices = src.getIndices().getArray();
const joint = root.listSkins()[0].listJoints().indexOf(nodes.blade);
const offset = root
  .listSkins()[0]
  .getInverseBindMatrices()
  .getElement(joint, [])
  .slice(12, 15);
const sword = new Document(),
  buf = sword.createBuffer(),
  prim = sword.createPrimitive();
const remap = new Map(),
  faces = [];
for (let i = 0; i < indices.length; i += 3) {
  const tri = indices.slice(i, i + 3);
  const onBlade = (k) =>
    src.getAttribute("JOINTS_0").getElement(k, [])[0] === joint;
  if (!tri.some(onBlade)) continue;
  assert(tri.every(onBlade));
  for (const k of tri) {
    if (!remap.has(k)) remap.set(k, remap.size);
    faces.push(remap.get(k));
  }
}
assert(faces.length > 0 && remap.size < 65536);
for (const name of ["POSITION", "NORMAL", "COLOR_0"]) {
  const attr = src.getAttribute(name);
  const data = Array.from(remap.keys()).flatMap((k) =>
    attr
      .getElement(k, [])
      .map((n, i) => (name === "POSITION" ? n + offset[i] : n)),
  );
  prim.setAttribute(
    name,
    sword
      .createAccessor()
      .setBuffer(buf)
      .setType("VEC3")
      .setArray(new Float32Array(data)),
  );
}
prim.setIndices(
  sword
    .createAccessor()
    .setBuffer(buf)
    .setType("SCALAR")
    .setArray(new Uint16Array(faces)),
);
prim.setMaterial(
  sword
    .createMaterial()
    .setMetallicFactor(0.18)
    .setRoughnessFactor(0.42)
    .setDoubleSided(true),
);
sword
  .createScene()
  .addChild(
    sword
      .createNode("Liyue Sword")
      .setMesh(sword.createMesh().addPrimitive(prim)),
  );
await plain.write(out + "/Sword.glb", sword);
const mesh = (await plain.read(out + "/Sword.glb"))
  .getRoot()
  .listMeshes()[0]
  .listPrimitives()[0];
assert.equal(mesh.getIndices().getCount(), faces.length);
console.log(
  "PASS plain GLB round-trip, 33 joints, 28 clips, embedded painted eyes, weapon triangles",
  faces.length / 3,
);
