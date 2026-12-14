import assert from "node:assert/strict";
import { loadForge } from "../tools/forge-loader.mjs";
import { d, sha, save, read } from "./v01-f-bridge.mjs";
const { groundContact } = await loadForge("/studio/forge/rural-frame.ts"),
  { sample } = await loadForge("/src/cartography/region.ts");
const recipe = read("studio/examples/creekwind-layout.json"),
  layout = read("checks/v01-f/lots/garden-layout.json");
const batch = read(".studio-build/f04-private/" + layout.sha256 + ".json");
const reserve = recipe.reserves.find((r) => r.id === layout.reserve);
assert(
  reserve?.role === "field" &&
    batch.instances.every(
      ({ position: [x, , z] }) =>
        Math.hypot(x - reserve.center[0], z - reserve.center[1]) <
        reserve.radius,
    ),
);
assert.equal(sha(recipe), layout.layout);
let report = {
  districts: sha([d]),
  garden: layout.sha256,
  terrain: {},
  resolver: "isolated geometric field y (not streamed collision)",
  status: "HOLD",
};
const y = (x, z) => sample(d.field, x, z, () => NaN);
for (const row of batch.instances) {
  const m = batch.models[row.modelId];
  if (m.local.asset_type.startsWith("crop_")) continue;
  const held = groundContact(m, row, y, true);
  try {
    groundContact(m, row, y);
    held.fits = true;
  } catch {
    held.fits = false;
  }
  report.terrain[row.instanceId] = held;
}
console.log(report);
assert.equal(Object.keys(report.terrain).length, 6);
const allFit = Object.values(report.terrain).every((r) => r.fits);
if (allFit) report.status = "PASS field only / streaming unchecked";
save("staged-land", report);
assert(allFit);
