import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import {
  assetById,
  assetByModel,
  queryAssets,
  selectAssets,
  requireApproved,
  auditSelection,
  catalog,
} from "../src/resources/registry.ts";

const modelKeys = catalog
  .filter((a) => a.approved)
  .map((a) => a.name)
  .sort();
const layout = readFileSync("src/cartography/layout.ts", "utf8")
  .match(/export const models\s*=\s*"([^"]+)"/)[1]
  .split(" ")
  .sort();
assert.deepEqual(modelKeys, layout);
assert.equal(catalog.length, 244);
assert.equal(new Set(catalog.map((a) => a.id)).size, 244);
assert.equal(queryAssets({ sourcePack: "nature" }).length, 68);
assert.equal(queryAssets({ sourcePack: "village" }).length, 176);
assert.equal(
  queryAssets({ approvedOnly: true, sourcePack: "nature" }).length,
  11,
);
assert.equal(
  queryAssets({ approvedOnly: true, sourcePack: "village" }).length,
  4,
);
for (const a of catalog) {
  assert.equal(a.license, "CC0-1.0");
  assert.ok(
    a.size.every((n) => n >= 0 && Number.isFinite(n)) &&
      a.size.some((n) => n > 0),
  );
  assert.ok(a.triangles > 0 && a.materialCount > 0);
  assert.ok(
    a.dependencies.every(
      (f) =>
        /^[a-f0-9]{64}$/.test(f.sha256) &&
        f.bytes > 0 &&
        /^[\w-]+\.(png|bin|gltf)$/.test(f.path),
    ),
  );
  assert.equal(a.sha256, a.dependencies[0].sha256);
  assert.equal(assetById(a.id), a);
  assert.equal(assetByModel(a.name), a.approved ? a : undefined);
  assert.equal(a.model, a.approved ? a.name : undefined);
  if (a.lod) assert.ok(requireApproved(a.lod).triangles < a.triangles);
}
assert.notDeepEqual(
  assetByModel("CommonTree_1").size,
  assetByModel("CommonTree_1").sourceSize,
);
assert.throws(() => {
  catalog[0].approved = true;
}, TypeError);
assert.throws(() => {
  catalog[0].dependencies[0].bytes = 1;
}, TypeError);
console.log(
  "PASS source pins/catalog: 244 names with AABB, triangles, materials, SHA-256 and dependency lists; 15 core models",
);

const chosen = queryAssets({ text: "村庄 木栅栏", approvedOnly: true });
assert.deepEqual(
  chosen.map((a) => a.name),
  ["Prop_WoodenFence_Single"],
);
assert.deepEqual(
  queryAssets({ category: "岩石", tags: ["矿区"], approvedOnly: true }).map(
    (a) => a.name,
  ),
  ["Rock_Medium_1", "Rock_Medium_3"],
);
assert.equal(
  queryAssets({ text: "松树", terrain: "山地", approvedOnly: true }).length,
  2,
);
assert.ok(queryAssets({ text: "屋顶", sourcePack: "village" }).length > 10);
assert.deepEqual(
  selectAssets({ text: "屋顶", seed: 0, limit: 2, approvedOnly: false }),
  [],
);
assert.equal(queryAssets({ category: "桥梁" }).length, 0);
const options = {
  seed: 445,
  area: "森林",
  style: "风格化",
  limit: 3,
  maxTriangles: 9100,
};
const list = selectAssets(options);
assert.equal(list.length, 3);
assert.ok(list.reduce((sum, a) => sum + a.triangles, 0) <= 9100);
assert.deepEqual(list, selectAssets(options));
assert.equal(selectAssets({ ...options, maxBytes: 0 }).length, 0);
assert.equal(selectAssets({ ...options, maxMaterials: 0 }).length, 0);
assert.equal(selectAssets({ ...options, maxTriangles: 0 }).length, 0);
assert.equal(selectAssets({ ...options, limit: 0 }).length, 0);
assert.throws(() => selectAssets({ ...options, maxBytes: -1 }));
assert.throws(() => selectAssets({ ...options, seed: NaN }));
console.log(
  "PASS Chinese search + multi-tags; approved-only deterministic forest",
  list.map((a) => a.name).join(", "),
);

const keys = ["Prop_Crate", "Prop_Crate", "CommonTree_1", "Pine_2"];
const usage = auditSelection(keys, ["Prop_Crate"]);
assert.equal(usage.distinct, 3);
assert.equal(usage.instances, 4);
assert.equal(usage.unused.length, 241);
assert.ok(
  usage.sourceDeltaBytes < usage.sourceBytes && usage.sourceBytesSaved > 0,
);
assert.equal(auditSelection(keys, keys).sourceDeltaBytes, 0);
assert.equal(auditSelection(keys, keys).triangles, 230 * 2 + 6265 + 3648);
assert.throws(() => auditSelection(["qtn:village:Door_1_Flat"]));
assert.throws(() => auditSelection(["javascript:bad"]));
const cli = (...args) =>
  spawnSync(process.execPath, ["tools/e09-assets.mjs", ...args], {
    encoding: "utf8",
  });
assert.deepEqual(
  JSON.parse(cli("select", JSON.stringify(options)).stdout).map((a) => a.name),
  list.map((a) => a.name),
);
assert.equal(cli("get", "bad-id").status, 1);
assert.equal(cli("audit", '{"keys":["qtn:village:Door_1_Flat"]}').status, 1);
console.log(
  "PASS CLI/Studio parity, unsafe candidate rejection, deduplication, zero-byte repeated selection",
);
