import { loadForge } from "../tools/forge-loader.mjs";
import assert from "node:assert/strict";
const { blank, routes } = await loadForge("/studio/forge/spec.ts");
const { sculpt } = await loadForge("/studio/forge/terrain.ts");
const { survey } = await loadForge("/studio/forge/roads.ts");
const { edges, trace } = await loadForge("/src/cartography/paths.ts");
const { validate } = await loadForge("/src/cartography/layout.ts");
const a = blank("ridge", "新山", [100, 120, 200, 220], [120, 8, 180, "L0"]);
const land = sculpt(a, () => 8),
  nodes = [
    [114, 8.2, 160, "L0"],
    [133, 8.2, 155, "L0"],
    [150, 8.2, 160, "L0"],
  ];
for (const kind of Object.keys(routes)) {
  const issues = [],
    s = survey(
      { id: "way", title: "路", kind, width: 3, nodes, sag: 0 },
      land,
      issues,
    );
  assert.deepEqual(issues, []);
  assert(s.points.length > 45);
  for (const [a, b] of edges(s))
    assert(Math.abs(Math.hypot(a[0] - b[0], a[2] - b[2]) - 3) < 1e-6);
  assert(s.points.some((p) => p[0] === 133 && p[2] === 155));
}
const invalid = [];
survey(
  {
    id: "grade",
    title: "坡",
    kind: "stone",
    width: 3,
    nodes: [
      [116, 8, 160, "L0"],
      [118, 21, 155, "L0"],
    ],
  },
  land,
  invalid,
);
assert(invalid.some((i) => i.code === "GRADE"));
const points = [
  [123, -4, 179, "L-1"],
  [128, -5, 168, "L-1"],
  [147, -5, 166, "L-1"],
];
const tunnel = {
  kind: "tunnel",
  title: "测试",
  id: "t",
  points,
  curve: 0.45,
  width: 6,
};
const doc = { world: "windstars", schema: 1, features: [tunnel] };
assert.equal(validate(doc).features.length, 1);
assert(trace(points, 0.45).length > 40);
delete tunnel.curve;
assert.throws(() => validate(doc));
console.log(
  "PASS 6 path profiles · 3m continuous gauge · exact controls · steep span rejected · curved tunnel opt-in · legacy grid guard",
);
