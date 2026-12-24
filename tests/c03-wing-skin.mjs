// Inspect meshopt-decoded vertices. When given a R22.1 GLB, compare the
// non-wing bind channels byte-for-byte as well as the old joint order.
import { NodeIO } from "@gltf-transform/core";
import { EXTMeshoptCompression } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression])
  .registerDependencies({ "meshopt.decoder": MeshoptDecoder });
async function inspect(path) {
  const root = (await io.read(path)).getRoot(),
    skin = root.listSkins()[0],
    joints = skin.listJoints();
  const [mesh] = root.listMeshes(),
    [part] = mesh.listPrimitives();
  const names = joints.map((j) => j.getName());
  const ids = part.getAttribute("JOINTS_0"),
    weights = part.getAttribute("WEIGHTS_0");
  const wing = (i) => names[ids.getElement(i, [])[0]].startsWith("wing");
  const keep = [],
    blended = new Map(),
    totals = [0, 0];
  for (let i = 0; i < ids.getCount(); i++) {
    if (!wing(i)) {
      keep.push(i);
      continue;
    }
    const [a, b] = ids.getElement(i, []);
    const [x, y] = weights.getElement(i, []);
    const side = Number(names[a].endsWith("-1"));
    totals[side]++;
    assert(x >= 0 && y >= 0 && Math.abs(x + y - 1) < 0.001);
    if (Math.min(x, y) < 0.001) continue;
    assert.equal(joints[b].getParentNode(), joints[a]);
    blended.set(names[b], 1 + (blended.get(names[b]) || 0));
  }
  const indices = part.getIndices().getArray();
  let triangles = 0;
  for (let k = 0; k < indices.length; k += 3) {
    const first = wing(indices[k]);
    assert(wing(indices[k + 1]) === first && wing(indices[k + 2]) === first);
    if (first) triangles++;
  }
  assert.equal(totals[0], totals[1]);
  const hash = createHash("sha256");
  for (const key of [
    "POSITION",
    "COLOR_0",
    "TEXCOORD_0",
    "WEIGHTS_0",
    "JOINTS_0",
    "NORMAL",
  ]) {
    const acc = part.getAttribute(key),
      size = acc.getElementSize(),
      src = acc.getArray();
    const dst = new src.constructor(keep.length * size);
    keep.forEach((i, n) =>
      dst.set(src.subarray(i * size, i * size + size), n * size),
    );
    hash.update(dst);
  }
  const result = {
    names,
    bind: hash.digest("hex"),
    blended,
    totals,
    triangles,
  };
  console.log(
    path,
    names.length,
    "joints,",
    indices.length / 3,
    "triangles,",
    root.listMaterials().length,
    "material,",
    root.listAnimations().length,
    "clips",
  );
  console.log(
    "wing triangles",
    triangles,
    "vertices per side",
    totals,
    "blends",
    Object.fromEntries(blended),
  );
  console.log("non-wing vertex digest", result.bind);
  return result;
}
const current = await inspect("public/liora.glb");
assert.equal(current.names[64], "scabbard");
assert(current.triangles <= 13000);
for (const s of [-1, 1])
  for (const name of ["wingElbow", "wingWrist", "wingTip"])
    assert(current.blended.get(name + s) > 100);
if (process.argv[2]) {
  const prior = await inspect(process.argv[2]);
  assert.deepEqual(current.names.slice(0, 65), prior.names);
  assert.equal(current.bind, prior.bind);
  console.log("PASS existing 65 joints and non-wing vertices preserved");
}
console.log("PASS bilateral, continuous wing skin");
