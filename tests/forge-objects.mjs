import assert from "node:assert/strict";
import { loadForge } from "../tools/forge-loader.mjs";
import { example } from "../tools/forge.mjs";
import { readFileSync } from "node:fs";
const f = await loadForge(),
  o = await loadForge("/studio/forge/objects.ts");
const doc = JSON.parse(readFileSync(example)),
  a = doc.areas[0];
const { selected, terrain } = f.compile(doc).results[0];
const list = selected.slice(0, 2);
const pins = o.transform(list, { lock: true }, terrain.y);
o.override(a, pins);
assert.throws(() => o.transform(pins, { dx: 1 }, terrain.y));
const free = o.transform(pins, { lock: false }, terrain.y);
const modified = o.transform(
  free,
  {
    angle: 32,
    scale: 0.95,
    align: "x",
    snap: 0.5,
    model: "Prop_Crate",
    ground: true,
  },
  terrain.y,
);
assert.equal(modified[0].at[0], modified[1].at[0]);
assert(modified.every((p) => p.model === "Prop_Crate" && p.solid));
o.override(a, modified);
const prefab = o.makePrefab(doc, modified, "货台");
const duplicates = o.placePrefab(
  a,
  prefab,
  [110, 8, 186, "L0"],
  { scale: 0.75, angle: 45, ground: true },
  terrain.y,
);
assert.equal(duplicates.length, 2);
assert.notEqual(duplicates[0].id, modified[0].id);
assert.equal(duplicates[0].group, duplicates[1].group);
assert.deepEqual(f.parseProject(JSON.parse(JSON.stringify(doc))), doc);
o.remove(a, duplicates);
assert(!a.objects.some((x) => duplicates.includes(x)));
assert.throws(() => o.remove(a, pins));
console.log(
  "PASS multiselection · local overrides · lock guard · replace · align · snap · grouped prefab · transform · restore · delete",
);
