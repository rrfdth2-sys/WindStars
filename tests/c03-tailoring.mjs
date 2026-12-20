import { Object3D, Vector3 } from "three";
import { fitKnee } from "../src/animation/knee.mjs";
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
    const w = weights.getElement(i, []);
    const influence = (name) =>
      w.reduce((a, v, j) => a + (joints[j] === name + s ? v : 0), 0);
    assert(w.every((v) => v >= 0));
    const calf = influence("calf"),
      helper = influence("flex");
    assert(Math.abs(calf + helper + influence("thigh") - 1) < 1e-5);
    if (!rows.has(y)) rows.set(y, []);
    rows.get(y).push({ x, y, z, calf, helper });
  }
  const sections = [...rows.values()].sort((a, b) => a[0].y - b[0].y);
  assert(sections.length >= 12);
  const middle = sections.find((row) => Math.abs(row[0].y - knee[1]) < 0.002);
  const mid = (arr) => (Math.max(...arr) + Math.min(...arr)) / 2;
  const kneeOffset = Math.abs(knee[0] - mid(middle.map((p) => p.x)));
  const ankleOffset = Math.abs(ankle[0] - mid(shoe));
  let flipped = 0,
    minSpacing = Infinity;
  const flex = new Object3D(),
    origin = new Vector3(),
    axis = new Vector3(1, 0, 0);
  const profiles = [];
  for (const angle of [0, 0.6, 1.14, 1.2, 1.57, 1.83, 1.976, 2.04]) {
    fitKnee(flex, origin, -angle);
    flex.updateMatrix();
    // Skin the actual exported positions in thigh space, then turn into
    // the bisector frame. Measure the back contour at each height.
    const skin = (p) => {
      const v = new Vector3(0, p.y - knee[1], p.z - knee[2]);
      const shin = v.clone().applyAxisAngle(axis, -angle);
      const helper = v.clone().applyMatrix4(flex.matrix);
      return v
        .multiplyScalar(1 - p.calf - p.helper)
        .addScaledVector(shin, p.calf)
        .addScaledVector(helper, p.helper)
        .applyAxisAngle(axis, angle / 2);
    };
    const contour = sections.map((row) => row.map(skin));
    for (let j = 0; j < 44; j++) {
      let last = -Infinity;
      for (const section of contour) {
        assert.equal(section.length, 44);
        const along = section[j].y;
        minSpacing = Math.min(minSpacing, along - last);
        if (along <= last) flipped++;
        last = along;
      }
    }
    const ring = contour[sections.indexOf(middle)];
    const mm = (metres) => Math.round(metres * 10000) / 10;
    const rear = contour.map((row) =>
      row.reduce((a, b) => (a.z > b.z ? a : b)),
    );
    // Separation of the two branches on a line 90 mm behind the pivot.
    // Interpolate the intersections of the sagittal outline, in metres.
    const cut = 0.09,
      hits = [];
    for (let i = 1; i < rear.length; i++) {
      const a = rear[i - 1],
        b = rear[i];
      if (a.z < cut !== b.z < cut)
        hits.push(a.y + ((b.y - a.y) * (cut - a.z)) / (b.z - a.z));
    }
    profiles.push({
      angle,
      depthMM: mm(span(ring, "z")),
      backMM: mm(Math.max(...ring.map((p) => p.z))),
      gapMM: hits.length === 2 ? mm(Math.abs(hits[1] - hits[0])) : null,
    });
  }
  console.table(profiles);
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
  checks.push({ kneeOffset, ankleOffset, flipped, ankle, profiles });
}
for (const c of checks) {
  const stand = c.profiles[0].depthMM;
  for (const profile of c.profiles) {
    assert(
      profile.depthMM >= 0.95 * stand && profile.depthMM <= 1.5 * stand,
      "knee depth lost or overinflated",
    );
    if (profile.angle >= 1.97)
      assert(
        profile.gapMM !== null && profile.gapMM > 0 && profile.gapMM < 30,
        "deep knee crease too open or intersecting",
      );
  }
  assert(c.flipped === 0, "inner or outer knee strip folded during flexion");
  assert(c.kneeOffset < 0.003 && c.ankleOffset < 0.003, "lateral pivot offset");
  assert(c.ankle[1] > 0.14 && c.ankle[1] < 0.2, "ankle outside bend zone");
}
console.log(
  "PASS bilateral joint alignment, knee section order, depth and crease",
);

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

// A GLB player without Character.update relies on the baked helper keys.
// Compare the decoded clips with the same local transforms used after IK.
const nodes = root.listSkins()[0].listJoints();
const helper = new Object3D();
let keyCount = 0;
const peakError = [0, 0, 0];
for (const s of [-1, 1]) {
  const flex = nodes[names.indexOf("flex" + s)];
  const calf = nodes[names.indexOf("calf" + s)];
  assert.equal(flex.getParentNode(), calf.getParentNode());
  assert.deepEqual(flex.getTranslation(), calf.getTranslation());
  const centre = new Vector3().fromArray(calf.getTranslation());
  for (const clip of root.listAnimations()) {
    const channel = (target, path) =>
      clip
        .listChannels()
        .find((c) => c.getTargetNode() === target && c.getTargetPath() === path)
        .getSampler();
    const shin = channel(calf, "rotation");
    const tracks = ["rotation", "translation", "scale"].map((path) =>
      channel(flex, path),
    );
    for (const track of tracks)
      assert.deepEqual(track.getInput().getArray(), shin.getInput().getArray());
    for (let i = 0; i < shin.getOutput().getCount(); i++) {
      const [x, , , w] = shin.getOutput().getElement(i, []);
      // Meshopt may encode either q or -q. Recover the shortest signed bend.
      fitKnee(helper, centre, 2 * Math.atan2(w < 0 ? -x : x, Math.abs(w)));
      const expected = [helper.quaternion, helper.position, helper.scale];
      tracks.forEach((track, k) => {
        const actual = track.getOutput().getElement(i, []);
        for (const [j, v] of expected[k].toArray().entries())
          peakError[k] = Math.max(peakError[k], Math.abs(v - actual[j]));
      });
      keyCount++;
    }
  }
}
assert(keyCount > 0);
// EXT_meshopt_compression quantizes animation data. Bound the decoded
// translation error below half a millimetre and check rotation and scale
// independently. No such quantization is used for the live IK correction.
console.log("peak component error [quaternion, metres, scale]", peakError);
assert(peakError[0] < 0.0005 && peakError[1] < 0.0005 && peakError[2] < 0.0015);
console.log("PASS exported knee transforms", keyCount);
