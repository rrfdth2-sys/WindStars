import { NodeIO } from "@gltf-transform/core";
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
  ids = mesh.getAttribute("JOINTS_0"),
  colors = mesh.getAttribute("COLOR_0");
const verts = [];
for (let i = 0; i < pos.getCount(); i++) {
  const [x, y, z] = pos.getElement(i, []);
  if (y > 1.22) continue;
  const [u, v] = uv.getElement(i, []);
  const [r, g, b] = colors.getElement(i, []);
  verts.push({ x, y, z, u, v, r, g, b, name: names[ids.getElement(i, [])[0]] });
}
const span = (points, key) => {
  assert(points.length > 1, "empty " + key + " section");
  const values = points.map((p) => p[key]);
  return Math.max(...values) - Math.min(...values);
};
for (const s of [-1, 1]) {
  const side = verts.filter(
    (p) =>
      p.name === "calf" + s || p.name === "thigh" + s || p.name === "foot" + s,
  );
  const skin = side.filter((p) => Math.abs(p.v - 0.32) < 0.002);
  const kneecap = skin.filter((p) => Math.abs(p.y - 0.661) < 0.002);
  const toe = side.filter((p) => p.y < 0.008 && p.z < 0);
  const heel = side.filter((p) => p.y < 0.008 && p.z > 0);
  const width = span(kneecap, "x");
  const shin = span(
    skin.filter((p) => p.y > 0.54 && p.y < 0.57),
    "x",
  );
  const thigh = span(
    skin.filter((p) => p.y > 0.799 && p.y < 0.826),
    "x",
  );
  const base = Math.min(...side.map((p) => p.y));
  const minG = Math.min(...kneecap.map((p) => p.g));
  const center = kneecap.sort((a, b) => a.z - b.z)[0];
  console.log({
    s,
    width,
    shin,
    thigh,
    base,
    heelWidth: span(heel, "x"),
    toeWidth: span(toe, "x"),
    minG,
    centerG: center.g,
  });
  assert(width > 0.086 && width < 0.1 && shin > width && thigh > width * 1.25);
  assert(
    base >= 0 &&
      base < 0.002 &&
      span(heel, "x") > 0.045 &&
      span(toe, "x") > 0.09,
  );
  assert(center.g > minG && center.g - minG < 0.32, "kneecap shadow contrast");
}
const hem = verts.filter(
  (p) => p.name === "pelvis" && p.y < 0.93 && p.z < -0.09,
);
const buckle = verts.filter(
  (p) =>
    p.name === "pelvis" &&
    Math.abs(p.x) < 0.03 &&
    Math.abs(p.y - 1.21) < 0.035 &&
    p.z < -0.08,
);
console.log("hem", span(hem, "x"), "buckle", span(buckle, "z"));
assert(span(hem, "x") > 0.42 && span(buckle, "z") > 0.01);
console.log(
  "PASS lower-body landmarks, bilateral knee contrast, sole contact and buckle relief",
);
// Project each longitudinal strip on the knee-angle bisector. At deep
// flexion, a reversed ring order indicates a folded strip at the knee.
const bind = root.listSkins()[0].getInverseBindMatrices();
const weights = mesh.getAttribute("WEIGHTS_0");
function pivot(name) {
  const m = bind.getElement(names.indexOf(name), []);
  return [-m[12], -m[13], -m[14]];
}
const checks = [];
for (const s of [-1, 1]) {
  const hip = pivot("thigh" + s),
    knee = pivot("calf" + s),
    ankle = pivot("foot" + s);
  const rows = new Map(),
    shoe = [];
  for (let i = 0; i < pos.getCount(); i++) {
    const [x, y, z] = pos.getElement(i, []);
    const joints = ids.getElement(i, []).map((n) => names[n]);
    if (!["calf" + s, "thigh" + s, "foot" + s].includes(joints[0])) continue;
    if (y < 0.09) shoe.push(x);
    if (
      y < 0.54 ||
      y > 0.78 ||
      Math.abs(uv.getElement(i, [])[1] - 0.32) > 0.002
    )
      continue;
    const influence = weights
      .getElement(i, [])
      .reduce((a, w, j) => a + (joints[j] === "calf" + s ? w : 0), 0);
    if (!rows.has(y)) rows.set(y, []);
    rows.get(y).push({ x, y, z, influence });
  }
  const sections = [...rows.values()].sort((a, b) => a[0].y - b[0].y);
  assert(sections.length >= 12);
  const middle = sections.find((row) => Math.abs(row[0].y - knee[1]) < 0.002);
  const mid = (arr) => (Math.max(...arr) + Math.min(...arr)) / 2;
  const kneeOffset = Math.abs(knee[0] - mid(middle.map((p) => p.x)));
  const ankleOffset = Math.abs(ankle[0] - mid(shoe));
  let flipped = 0,
    minSpacing = Infinity;
  for (const angle of [0, 0.6, 1.2, 1.57, 1.83, 2.04]) {
    for (let j = 0; j < 44; j++) {
      let last = -Infinity;
      for (const section of sections) {
        assert.equal(section.length, 44);
        const p = section[j];
        const along =
          Math.cos(angle * 0.5) * (p.y - knee[1]) +
          Math.sin(angle * 0.5) * (2 * p.influence - 1) * (p.z - knee[2]);
        minSpacing = Math.min(minSpacing, along - last);
        if (along <= last) flipped++;
        last = along;
      }
    }
  }
  console.log({
    s,
    hip,
    knee,
    ankle,
    kneeOffset,
    ankleOffset,
    flipped,
    minSpacing,
  });
  checks.push({ kneeOffset, ankleOffset, flipped, ankle });
}
for (const c of checks) {
  assert(c.flipped === 0, "inner or outer knee strip folded during flexion");
  assert(c.kneeOffset < 0.003 && c.ankleOffset < 0.003, "lateral pivot offset");
  assert(c.ankle[1] > 0.14 && c.ankle[1] < 0.2, "ankle outside bend zone");
}
console.log("PASS bilateral joint alignment and knee section order");

// A raised thigh used to intersect the front of the dress on the sixth
// tick after the sampled stride. Transform the skirt vertices along the
// centre of each thigh into its local frame at the recorded flexion.
const hemPivot = pivot("hem");
for (const s of [-1, 1]) {
  const anchor = pivot("thigh" + s);
  const angle = 1.03;
  const rotate = (p, q, a) => [
    q[1] + Math.cos(a) * (p.y - q[1]) - Math.sin(a) * (p.z - q[2]),
    q[2] + Math.sin(a) * (p.y - q[1]) + Math.cos(a) * (p.z - q[2]),
  ];
  let count = 0,
    maxDepth = -Infinity;
  for (let i = 0; i < pos.getCount(); i++) {
    const [x, y, z] = pos.getElement(i, []);
    if (Math.abs(x - anchor[0]) > 0.019 || z > -0.09 || y < 0.79 || y > 1.05)
      continue;
    const chain = ids.getElement(i, []).map((n) => names[n]);
    if (chain[0] !== "pelvis" || chain[1] !== "hem") continue;
    const w = weights.getElement(i, []);
    const p = { y, z };
    const turns = chain.map((j) =>
      j === "hem"
        ? rotate(p, hemPivot, -0.15)
        : j === "thigh" + s
          ? rotate(p, anchor, angle)
          : j === "thigh" + -s
            ? rotate(p, pivot(j), 0.52)
            : [y, z],
    );
    const blend = (k) => turns.reduce((a, q, j) => a + w[j] * q[k], 0);
    const local = rotate({ y: blend(0), z: blend(1) }, anchor, -angle);
    if (local[0] < anchor[1] - 0.04) {
      maxDepth = Math.max(maxDepth, local[1]);
      count++;
    }
  }
  console.log("front fold at thigh centre", { s, count, maxDepth });
  assert(
    count > 10 && maxDepth < -0.075,
    "thigh protrudes through the front fold",
  );
}
