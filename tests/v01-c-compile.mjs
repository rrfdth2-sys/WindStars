import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { loadForge } from "../tools/forge-loader.mjs";
const { compile, assertReady } = await loadForge();
const { readWater } = await loadForge("/studio/forge/water-api1.ts");
const initial = JSON.parse(
  readFileSync("studio/examples/creekwind-boundary.json"),
);
const run = (x) => assertReady(compile(x));
const hash = (a) =>
  createHash("sha256").update(JSON.stringify(a)).digest("hex");
const dry = structuredClone(initial);
delete dry.areas[0].exterior.s4;
assert.equal(
  hash(run(dry)),
  "c747aec5fa5d5047bc411b9e68bf86057fa88ca18647a5afe61301dd869cefa8",
);
const d = run(initial),
  survey = d[0].exterior.tributary;
assert.equal(survey.flowTo, "ravine");
assert.equal(survey.points.length, 7);
assert.equal(hash(run(initial)), hash(d));
assert.equal(hash(run(dry)[0].field), hash(d[0].field));
const old = JSON.parse(readFileSync("src/cartography/water/network.json"));
assert.deepEqual(readWater(old), old);
assert.throws(
  () => readWater({ ...old, bounds: [-260, -260, 380, 260] }),
  /范围/,
);
const rejected = [];
for (const [name, change] of Object.entries({
  idCollision: (e) => (e.channel.id = "ravine"),
  wrongBody: (e) => (e.channel.flowTo = "moon-lake"),
  missingSource: (e) => delete e.s4.source,
  noBed: (e) => delete e.channel,
  portGap: (e) => (e.channel.points.at(-1)[1] += 0.05),
  uphill: (e) => (e.channel.points[2][1] = 15.1),
  unsupportedVersion: (e) => (e.s4.version = 2),
  flatBed: (e) => (e.channel.sections[2].bedY = e.channel.sections[1].bedY),
})) {
  const x = structuredClone(initial);
  change(x.areas[0].exterior);
  assert.throws(() => run(x), name);
  rejected.push(name);
}
console.log(
  JSON.stringify(
    {
      test: "tests/v01-c-compile.mjs",
      result: "PASS",
      dry: hash(run(dry)),
      wet: hash(d),
      immutableTerrain: hash(d[0].field),
      bytes: Buffer.byteLength(JSON.stringify(survey)),
      rejected,
      API1Bounds: "unchanged, x=380 rejected",
    },
    null,
    2,
  ),
);
