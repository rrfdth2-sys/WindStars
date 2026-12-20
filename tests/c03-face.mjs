// Measure bind geometry, not screen-space outlines or a bounding box
// that includes the horns, earrings and descending hair.
import { NodeIO } from "@gltf-transform/core";
import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import { EXTMeshoptCompression } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import assert from "node:assert/strict";
await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression])
  .registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const root = (await io.read(process.argv[2] || "public/liora.glb")).getRoot();
const mesh = root.listMeshes()[0].listPrimitives()[0];
const names = root
  .listSkins()[0]
  .listJoints()
  .map((n) => n.getName());
const pos = mesh.getAttribute("POSITION"),
  uv = mesh.getAttribute("TEXCOORD_0"),
  ids = mesh.getAttribute("JOINTS_0");
// R7 fits the face as a unit about the upper neck. Compare contour and
// eye landmarks in design space and verify the world-space ratio separately.
const scale = 0.89;
const toDesignY = (y) => 1.615 + (y - 1.615) / scale;
const skin = [],
  hair = [],
  lids = [[], []];
for (let i = 0; i < pos.getCount(); i++) {
  const [a, b] = ids.getElement(i, []);
  const joint = names[a];
  if (
    !["eyes", "head", "mane"].includes(joint) &&
    !(joint === "chest" && names[b] === "head")
  )
    continue;
  const [x, y, z] = pos.getElement(i, []),
    [u, v] = uv.getElement(i, []);
  const vertex = { x: x / scale, y: toDesignY(y), z: z / scale, u, v };
  if (joint === "eyes") lids[Number(x > 0)].push(vertex);
  else if (v > 0.3 && v < 0.334 && u < 0.11 && Math.abs(x) < 0.094)
    skin.push(vertex);
  else if (Math.abs(v - 0.45) < 0.021 || Math.abs(v - 0.51) < 0.014)
    hair.push(vertex);
}
const min = (arr, field) => Math.min(...arr.map((p) => p[field]));
const max = (arr, field) => Math.max(...arr.map((p) => p[field]));
const chin = min(skin, "y");
const nose = min(skin, "z");
const atEyes = hair.filter((p) => Math.abs(p.y - 1.637) < 0.01);
const width = max(atEyes, "z") - min(atEyes, "z");
const height = max(hair, "y") - chin;
const jaw = skin.filter((p) => p.y < chin + 0.046);
const mouth = min(jaw, "z");
const ratio = (1.615 + (max(hair, "y") - 1.615) * scale) / (height * scale);
assert(ratio > 7.1 && ratio < 7.38, "head to body proportions");
const mm = (n) => Math.round(n * 10000) / 10;
console.log({
  headCount: ratio,
  crownToChin: mm(height * scale),
  hairDepthAtEyes: mm(width * scale),
  noseDepth: mm(-nose * scale),
  lowerFaceDepth: mm(-mouth * scale),
});
assert(
  mouth > nose + 0.008 && mouth < nose + 0.028,
  "lower face must sit behind the tip of the nose",
);
assert(
  height > 0.267 && height < 0.29 && width < 0.32,
  "profile exceeds close-up envelope",
);
for (const [side, vertices] of lids.entries()) {
  assert(
    vertices.length > 300 &&
      vertices.every(
        (p) => p.v >= side / 3 - 0.0001 && p.v <= (side + 1) / 3 + 0.0001,
      ),
  );
  const center = vertices.filter(
    (p) => Math.abs(p.u * 120 - 56) < 1.5 && Math.abs(p.y - 1.637) < 0.003,
  );
  assert(center.length, "missing iris midline");
  const corner = vertices.filter(
    (p) => Math.abs(p.u * 120 - 100) < 2 && Math.abs(p.y - 1.644) < 0.003,
  );
  assert(corner.length);
  const sweep = min(corner, "z") - min(center, "z");
  console.log({
    side,
    irisX: mm(center[0].x * scale),
    irisDepth: mm(-center[0].z * scale),
    outerCornerRecession: mm(sweep * scale),
  });
  assert(
    Math.abs(Math.abs(center[0].x) - 0.046) < 0.002 &&
      sweep > 0.022 &&
      sweep < 0.05,
  );
}
console.log("PASS face silhouette, eyelid rows and projected eye landmarks");

// The throat must be topologically connected to both sides. Merely
// intersecting two closed meshes would pass a screen-space gap check.
const throat = new Set(),
  blends = new Set();
const weights = mesh.getAttribute("WEIGHTS_0");
for (let i = 0; i < pos.getCount(); i++) {
  const [j, k] = ids.getElement(i, []);
  if (
    names[j] === "chest" &&
    names[k] === "head" &&
    uv.getElement(i, [])[1] > 0.3
  ) {
    throat.add(i);
    blends.add(weights.getElement(i, [])[1].toFixed(2));
  }
}
const edgeUses = new Map(),
  neighbors = new Set();
const indices = mesh.getIndices().getArray();
for (let i = 0; i < indices.length; i += 3) {
  for (let j = 0; j < 3; j++) {
    const a = indices[i + j],
      b = indices[i + ((j + 1) % 3)];
    if (!throat.has(a) && !throat.has(b)) continue;
    const key = Math.min(a, b) * pos.getCount() + Math.max(a, b);
    const e = edgeUses.get(key) ?? { n: 0, direction: 0 };
    e.n++;
    e.direction += Math.sign(a - b);
    edgeUses.set(key, e);
    for (const id of [a, b]) if (!throat.has(id)) neighbors.add(id);
  }
}
assert(throat.size > 0 && blends.size >= 6, "missing chest to head blend");
for (const e of edgeUses.values())
  assert(e.n === 2 && e.direction === 0, "open or inverted seam edge");
const around = [...neighbors].map((i) => names[ids.getElement(i, [])[0]]);
assert(around.includes("head") && around.includes("chest"), "isolated throat");
console.log("PASS chest to jaw connectivity", {
  vertices: throat.size,
  edges: edgeUses.size,
  blendLevels: blends.size,
});

// Probe the local range used by idle, sword poses and raised-head travel.
// One shared vertex per edge prevents cracks, but its weights also have
// to keep the throat from collapsing or stretching during rotation.
const pivot = new Vector3().setFromMatrixPosition(
  new Matrix4()
    .fromArray(
      root
        .listSkins()[0]
        .getInverseBindMatrices()
        .getElement(names.indexOf("head"), []),
    )
    .invert(),
);
const joints = new Map();
for (const id of [...neighbors, ...throat]) {
  const idList = ids.getElement(id, []);
  const w = weights.getElement(id, []);
  const influence = w.reduce(
    (sum, n, i) => sum + (names[idList[i]] === "head" ? n : 0),
    0,
  );
  joints.set(id, {
    point: new Vector3().fromArray(pos.getElement(id, [])),
    influence,
  });
}
for (const [pitch, yaw] of [
  [0, 0.24],
  [0.15, -0.73],
  [-0.25, 0.73],
  [0.72, 0.12],
]) {
  const rotation = new Quaternion().setFromEuler(new Euler(pitch, yaw, 0));
  for (const j of joints.values()) {
    j.deformed = j.point
      .clone()
      .sub(pivot)
      .applyQuaternion(rotation)
      .add(pivot)
      .lerp(j.point, 1 - j.influence);
  }
  const ratios = [];
  for (const key of edgeUses.keys()) {
    const a = joints.get(Math.floor(key / pos.getCount())),
      b = joints.get(key % pos.getCount());
    ratios.push(
      a.deformed.distanceTo(b.deformed) / a.point.distanceTo(b.point),
    );
  }
  ratios.sort((a, b) => a - b);
  console.log({
    pitch,
    yaw,
    min: ratios[0],
    p99: ratios[Math.floor(ratios.length * 0.99)],
    max: ratios.at(-1),
  });
  assert(
    ratios.every((value) => value > 0.33 && value < 2),
    "collapsed or doubled neck edge",
  );
}
