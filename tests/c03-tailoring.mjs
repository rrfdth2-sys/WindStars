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
