// Measure bind geometry, not screen-space outlines or a bounding box
// that includes the horns, earrings and descending hair.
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
  ids = mesh.getAttribute("JOINTS_0");
const skin = [],
  hair = [],
  lids = [[], []];
for (let i = 0; i < pos.getCount(); i++) {
  const joint = names[ids.getElement(i, [])[0]];
  if (!["eyes", "head", "mane"].includes(joint)) continue;
  const [x, y, z] = pos.getElement(i, []),
    [u, v] = uv.getElement(i, []);
  const vertex = { x, y, z, u, v };
  if (joint === "eyes") lids[Number(x > 0)].push(vertex);
  else if (
    Math.abs(v - 0.32) < 0.001 &&
    Math.abs(u - 0.05) < 0.001 &&
    Math.abs(x) < 0.094
  )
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
const mm = (n) => Math.round(n * 10000) / 10;
console.log({
  crownToChin: mm(height),
  hairDepthAtEyes: mm(width),
  noseDepth: mm(-nose),
  lowerFaceDepth: mm(-mouth),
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
        (p) => p.v >= 0.5 * side - 0.0001 && p.v <= 0.5 * (side + 1) + 0.0001,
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
    irisX: mm(center[0].x),
    irisDepth: mm(-center[0].z),
    outerCornerRecession: mm(sweep),
  });
  assert(
    Math.abs(Math.abs(center[0].x) - 0.046) < 0.002 &&
      sweep > 0.022 &&
      sweep < 0.05,
  );
}
console.log("PASS face silhouette, eyelid rows and projected eye landmarks");
