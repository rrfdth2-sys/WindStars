import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadForge } from "../tools/forge-loader.mjs";
import { example, digest } from "../tools/forge.mjs";
const read = (p) => JSON.parse(readFileSync(p, "utf8"));
const base = read(example),
  study = read("studio/examples/s6-echo-recipe.json");
const f = await loadForge(),
  g = await loadForge("/studio/forge/geology.ts");
const baseline = f.assertReady(f.compiler()(base));
assert.equal(
  digest(baseline),
  "f66bbf1ceefa49b7f9b2aaac699fcee6c9c8ec2bd388cd4a7c9377cbe1603173",
);
const project = { ...base, areas: [...base.areas, study] },
  prev = digest(project);
if (process.argv[2]) assert.deepEqual(project, read(process.argv[2]));
const work = f.compiler()(project),
  districts = f.assertReady(work),
  d = districts.at(-1);
assert.deepEqual(districts.slice(0, -1), baseline);
assert.equal(prev, digest(project));
assert.equal(digest(districts), digest(f.compiler()(project).districts));
assert(!d.field.heights.some((h) => h !== null));
assert.equal(Object.keys(d.field.tints).length, 0);
assert(
  d.features.length === 25 &&
    d.features.every(
      (x) => x.kind === "model" && (x.model === "Fern_1" ? !x.solid : x.solid),
    ),
);
assert.deepEqual(
  new Set(d.features.map((x) => x.model)),
  new Set(["Rock_Medium_1", "Rock_Medium_3", "Prop_Crate", "Fern_1"]),
);
assert(!JSON.stringify(districts).includes("qtn:"));
assert(!work.findings.some((x) => x.code === "DENSITY"));
console.log(
  "PASS immutable legacy survey; unchanged Build 11 Jade SHA; zero surface edits; 25 audited instances; CLI",
  digest(districts),
);
let n = 0;
const deny = (fn) => {
  const copy = structuredClone(project);
  fn(copy.areas.at(-1));
  assert.throws(() => f.assertReady(f.compiler()(copy)));
  n++;
};
deny((a) => (a.caveStudy.fittings[0].at = [-90, -84]));
deny((a) => (a.caveStudy.fittings[0].span = 18));
deny((a) => (a.caveStudy.fittings[0].at = [-113, -91]));
deny((a) => (a.caveStudy.fittings[1].along = "y"));
deny((a) => a.caveStudy.fittings.push(a.caveStudy.fittings[0]));
deny((a) => (a.caveStudy.fittings.at(-1).at = [-113, -91]));
deny((a) => (a.templates.at(-1).scale = [1, 1.1]));
deny((a) => (a.caveStudy.fittings[0].uri = "unknown"));
deny((a) => (a.caveStudy.beds[0].target = "ore-lift"));
deny((a) => (a.caveStudy.beds[0].target = "fern-descent"));
deny((a) => (a.caveStudy.beds[0].target = "drowned-river"));
deny((a) => (a.caveStudy.beds[0].target = "fake"));
deny((a) => (a.caveStudy.beds[0].target = "ore-line"));
deny((a) => (a.caveStudy.beds[0].preset = "constructor"));
deny((a) => (a.caveStudy.beds[1].drips = 3));
deny((a) => (a.caveStudy.beds[1].uri = "data:bad"));
deny((a) => (a.caveStudy.keep = [[-95, -99, -1]]));
deny((a) => (a.start[0] = -80));
deny((a) => a.strokes.push(base.areas[0].strokes[0]));
deny((a) => (a.templates[0].models = ["e10:dungeon:stone"]));
deny((a) => (a.templates[0].anchors[0] = [-113, -91]));
deny((a) => (a.templates[0].anchors[0] = [-107, -108]));
deny(
  (a) =>
    (a.templates[0].models = [f.queryAssets({}).find((x) => !x.approved).id]),
);
console.log("PASS rejected", n, "invalid or unapproved cases");
const state = f.history(project),
  c = f.compiler();
c(project);
for (const [preset, item] of Object.entries(g.strata)) {
  const next = state.apply(
    (p) => (p.areas.at(-1).caveStudy.beds[0].preset = preset),
  );
  const changed = c(next);
  assert.equal(changed.districts.at(-1).caveStudy.beds[0].relief, item.relief);
  assert(!changed.rebuilt.includes("jade-valley"));
  assert.equal(digest(state.undo()), prev);
  state.redo();
  state.undo();
}
console.log(
  "PASS normalize four presets, undo/redo and incremental region cache; runtime checks separate",
);
