import assert from "node:assert/strict";
import { loadForge } from "../tools/forge-loader.mjs";
const { createHydroPreview: make } = await loadForge(
  "/studio/forge/hydro-preview.ts",
);
const { waters } = await loadForge("/src/cartography/water/map.ts");
const { plan } = waters;
const n = {
  schema: "w11-hydro/1",
  nodes: [
    { id: "a", kind: "source" },
    { id: "b", kind: "storage", hostWaterId: "moon-lake" },
  ],
  links: [
    { id: "ab", kind: "reach", hostWaterId: "ravine", from: "a", to: "b" },
  ],
};
const api = make(plan, n),
  pt = { x: 248, y: 0, z: 15.078 },
  col = waters.sample(pt);
const lakeAt = { x: 0, y: 0, z: 0 },
  lake = waters.sample(lakeAt);
const sample = {
  depth_m: 0.3,
  meanVelocity_ms: 1.65,
  surfaceElevation_m: 0.8,
  section: { bottomWidth_m: 2, sideSlope: 1, bankfullDepth_m: 1 },
};
const fake = {
  linkState: () => ({ flow_m3s: 2.18, overbank: false }),
  sampleReach: () => sample,
  area: () => 0.69,
  storageState: () => ({ level_m: 0.1, volume_m3: 81 }),
};
const freeze = (o) => {
  if (o !== null && typeof o === "object") {
    Object.freeze(o);
    Object.values(o).forEach(freeze);
  }
  return o;
};
freeze(plan);
freeze(n);
freeze(col);
freeze(lake);
freeze(sample);
freeze(fake);
const passed = [];
function check(name, fn) {
  fn();
  passed.push(name);
}
const fallback = (x, reason) =>
  assert.deepEqual(x, { mode: "s4-only", reason });
check("default-unchanged", () => {
  const base = make(plan);
  assert.equal(base.resolveWaterId("ravine"), undefined);
  fallback(base.observe(pt, col, fake), "unmapped");
  assert.deepEqual(waters.sample(pt), col);
});
check("id-and-type", () => {
  assert.deepEqual(api.resolveWaterId("ravine"), { type: "reach", id: "ab" });
  assert.deepEqual(api.resolveWaterId("moon-lake"), {
    type: "storage",
    id: "b",
  });
  assert.equal(api.resolveWaterId("other"), undefined);
});
check("detached-and-read-only", () => {
  const forbidden = [];
  const read = new Proxy(fake, {
    get(target, k) {
      if (!Object.hasOwn(target, k)) forbidden.push(k);
      return target[k];
    },
  });
  const result = api.observe(pt, col, read);
  assert.equal(result.mode, "w11-shadow");
  assert.equal(result.outletFlow_m3s, 2.18);
  assert.equal(result.area_m2, 0.69);
  assert.equal(result.meanVelocity_ms, 1.65);
  assert.equal(result.from, "a");
  assert.equal(result.to, "b");
  for (const k of [
    "current",
    "force",
    "push",
    "buoyancy",
    "velocity",
    "body",
    "restore",
    "save",
    "advance",
    "tick",
  ])
    assert.ok(!(k in result));
  assert.ok(
    Object.isFrozen(result) &&
      Object.isFrozen(api) &&
      Object.isFrozen(api.resolveWaterId("ravine")),
  );
  assert.throws(() => {
    result.outletFlow_m3s = 0;
  }, TypeError);
  assert.deepEqual(forbidden, []);
  assert.deepEqual(waters.sample(pt), col);
});
check("storage-has-no-invented-flux", () => {
  const obs = api.observe(lakeAt, lake, fake);
  assert.equal(obs.volume_m3, 81);
  assert.equal(obs.surfaceElevation_m, 0.1);
  assert.ok(!("outletFlow_m3s" in obs));
});
check("48-stations-downstream", () => {
  let prev = -1;
  for (const [x, y, z] of col.body.points) {
    const { t, lateral_m } = api.projectToReach({ x, y, z }, "ab");
    const dir = api.flowDirection("ab", t);
    assert.ok(
      t > prev &&
        Math.abs(lateral_m) < 1e-8 &&
        dir.x < 0 &&
        Math.abs(Math.hypot(dir.x, dir.y, dir.z) - 1) < 1e-10,
    );
    if (prev < 0) assert.equal(t, 0);
    prev = t;
  }
  assert.ok(Math.abs(prev - 1) < 1e-10);
});
check("signed-offset", () => {
  const d = api.flowDirection("ab", 0.001);
  const p = { x: 254 - d.z, y: 0, z: (15.301 + 15.019) / 2 + d.x };
  assert.ok(Math.abs(api.projectToReach(p, "ab").lateral_m - 1) < 1e-8);
});
check("unknown-reach-or-invalid-station", () => {
  assert.throws(() => api.flowDirection("unknown", 0.5));
  for (const t of [NaN, -0.1, 1.01])
    assert.throws(() => api.flowDirection("ab", t));
  assert.throws(() => api.projectToReach(lakeAt, "ab"));
});
check("duplicate-s4", () =>
  assert.throws(
    () => make({ ...plan, bodies: plan.bodies.concat(col.body) }, n),
    /Duplicate S4/,
  ),
);
check("duplicate-w11", () =>
  assert.throws(
    () => make(plan, { ...n, nodes: n.nodes.concat(n.nodes[0]) }),
    /Duplicate or invalid/,
  ),
);
check("duplicate-host-mapping", () =>
  assert.throws(
    () =>
      make(plan, {
        ...n,
        links: n.links.concat({ ...n.links[0], id: "other" }),
      }),
    /duplicate S4/,
  ),
);
for (const [label, changes] of [
  ["missing-target", { to: "unknown" }],
  ["unknown-host", { hostWaterId: "wrong" }],
  ["wrong-kind", { kind: "fall" }],
])
  check(label, () =>
    assert.throws(() =>
      make(plan, { ...n, links: [{ ...n.links[0], ...changes }] }),
    ),
  );
check("contract-version", () =>
  assert.throws(() => make(plan, { ...n, schema: "w11-hydro/2" })),
);
check("dry", () => fallback(api.observe(pt, null, fake), "dry"));
check("no-reader", () => fallback(api.observe(pt, col), "unavailable"));
check("reader-fault", () =>
  fallback(
    api.observe(pt, col, {
      ...fake,
      linkState: () => {
        throw Error("offline");
      },
    }),
    "invalid",
  ),
);
check("stale-column-or-layer", () =>
  fallback(
    api.observe(pt, { ...col, body: { ...col.body, layer: "L-2" } }, fake),
    "stale",
  ),
);
check("mask", () =>
  fallback(make(plan, n, () => false).observe(pt, col, fake), "outside"),
);
check("overshooting-legacy-cap", () => {
  const cap = { x: 266, y: 0, z: 15.301 };
  assert.equal(waters.sample(cap).body.id, "ravine");
  fallback(api.observe(cap, waters.sample(cap), fake), "outside");
});
for (const [label, reader, reason = "invalid"] of [
  ["negative-flow", { linkState: () => ({ flow_m3s: -1, overbank: false }) }],
  [
    "invalid-height",
    { sampleReach: () => ({ ...sample, surfaceElevation_m: NaN }) },
  ],
  [
    "invalid-velocity",
    { sampleReach: () => ({ ...sample, meanVelocity_ms: Infinity }) },
  ],
  ["invalid-area", { area: () => 0 }],
  ["broken-section", { sampleReach: () => ({ ...sample, section: null }) }],
  ["negative-depth", { sampleReach: () => ({ ...sample, depth_m: -1 }) }],
  [
    "local-overbank",
    { sampleReach: () => ({ ...sample, depth_m: 2 }) },
    "overbank",
  ],
  [
    "other-cell-overbank",
    { linkState: () => ({ flow_m3s: 1, overbank: true }) },
    "overbank",
  ],
])
  check(label, () =>
    fallback(api.observe(pt, col, { ...fake, ...reader }), reason),
  );
check("bad-storage", () =>
  fallback(
    api.observe(lakeAt, lake, {
      ...fake,
      storageState: () => ({ volume_m3: -1, level_m: 0 }),
    }),
    "invalid",
  ),
);
console.log(
  JSON.stringify(
    {
      test: "tests/v01-c-preview.mjs",
      mode: "Forge loadForge, B24 S4, W11 reader test double",
      count: passed.length,
      passed,
    },
    null,
    2,
  ),
);
