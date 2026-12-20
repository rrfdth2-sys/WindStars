import assert from "node:assert/strict";
import { loadForge } from "../tools/forge-loader.mjs";
const { blank, brushes, history, patch } = await loadForge(
  "/studio/forge/spec.ts",
);
const { parseProject } = await loadForge("/studio/forge/validate.ts");
const { sculpt } = await loadForge("/studio/forge/terrain.ts");
const area = blank("grove", "山野", [96, 112, 120, 136], [108, 8, 124, "L0"]);
const doc = { schema: 2, world: "windstars", areas: [area], prefabs: [] };
const uniform = (x, z) => (x === 108 && z === 124 ? 9 : 8);
const initial = JSON.stringify(doc);
for (const kind of Object.keys(brushes)) {
  const s = {
    x: 108,
    z: 124,
    radius: 6,
    value: kind === "smooth" ? 1 : 3,
    kind,
    material: "earth",
  };
  if (kind === "river") s.end = [114, 130];
  const v = patch(doc, area.id, { strokes: [s] }),
    d = sculpt(parseProject(v).areas[0], uniform);
  assert.equal(d.y(96, 112), 8);
  assert.equal(d.material(108, 124), "earth");
  if (kind === "level") assert.equal(d.y(108, 124), 3);
  if (kind === "smooth") assert.equal(d.y(108, 124), 8);
  if (["river", "lake"].includes(kind)) assert.equal(d.y(108, 124), -3);
  if (kind === "paint") assert.equal(d.y(108, 124), 9);
  if (kind === "raise") assert.equal(d.y(108, 124), 12);
  if (kind === "lower") assert.equal(d.y(108, 124), 6);
  assert.deepEqual(d.field, sculpt(v.areas[0], uniform).field);
}
assert.equal(JSON.stringify(doc), initial);
const h = history(doc);
h.apply((p) => (p.areas[0].seed = 42));
assert.equal(h.undo().areas[0].seed, 1);
assert.equal(h.redo().areas[0].seed, 42);
h.undo();
h.apply((p) => (p.areas[0].seed = 2));
assert(!h.canRedo);
const raw = JSON.parse(JSON.stringify(h.value));
assert.deepEqual(raw, parseProject(raw));
for (const v of [
  { world: "foreign" },
  { exec: "cmd" },
  { areas: [{ ...area, seed: NaN }] },
  { areas: [area, area] },
  {
    areas: [
      {
        ...area,
        strokes: [{ x: 108, z: 120, radius: 999, value: 1, kind: "level" }],
      },
    ],
  },
  { areas: [{ ...area, bounds: [-240, -240, 240, 240] }] },
  { areas: [{ ...area, id: "ore-lift" }] },
])
  assert.throws(() => parseProject({ ...doc, ...v }));
console.log(
  "PASS 14 brushes · 1m lattice · unaffected border · reproducibility · undo/redo · schema roundtrip · 7 invalid/unsafe cases",
);
