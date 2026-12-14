import assert from "node:assert/strict";
import { contract, inspectSet, loadSet } from "../tools/creekwind-private.mjs";
import fs from "node:fs";
const { b, g, manifest, blobs } = loadSet(
  process.env.WS_B_PROOF,
  process.env.WS_G_PROOF,
);
const bySha = new Map(
  manifest.map((entry) => [
    entry.sha256,
    fs.readFileSync(".studio-build/" + entry.path),
  ]),
);
const faults = [
  ["changed B declaration", (b) => (b.licenseSha256 = "changed")],
  ["wrong G origin", (_, g) => (g.source.sha256 = "old")],
  ["approved without consent", (_, g) => (g.releaseAllowed = true)],
  ["wrong G state", (_, g) => (g.status = "PASS")],
  ["unexpected B file", (b) => (b.files[0].candidate = "well.glb")],
  ["missing field model", (_, g) => g.files.splice(4, 1)],
  ["stale private receipt", (_, g, d) => (d[1].sha256 = "other")],
  ["omitted item", (_, g, d) => d.pop()],
  ["duplicate source", (_, g, d) => (d[2] = d[1])],
  ["relative path", (_, g, d) => (d[4].path = "../escape")],
  ["wrong byte size", (_, g, d) => d[5].bytes--],
  ["altered visual", () => {}, ".glb"],
  ["altered png", () => {}, ".png"],
  ["altered batch", () => {}, ".json"],
];
for (const [name, edit, mutate] of faults) {
  const input = structuredClone([b, g, manifest]);
  edit(...input);
  let changed = false;
  assert.throws(
    () =>
      inspectSet(...input, (path, h) => {
        const data = Buffer.from(bySha.get(h));
        if (mutate && !changed && path.endsWith(mutate)) {
          data[0] ^= 1;
          changed = true;
        }
        return data;
      }),
    name,
  );
  if (mutate) assert(changed);
}
console.log(
  JSON.stringify(
    {
      schema: "windstars.creekwind.scope/1",
      contract,
      count: blobs.size,
      rejected: faults.map((x) => x[0]),
      apk: "NOT RUN",
      signing: "NOT RUN",
    },
    null,
    2,
  ),
);
