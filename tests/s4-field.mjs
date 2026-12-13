import { createServer } from "vite";
import assert from "node:assert/strict";
const s = await createServer({
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, hmr: false, watch: null },
  logLevel: "error",
});
try {
  const { waters, baseWater } = await s.ssrLoadModule(
    "/src/cartography/water/map.ts",
  );
  const { readWater } = await s.ssrLoadModule(
    "/src/cartography/water/schema.ts",
  );
  const { dropAt, createField } = await s.ssrLoadModule(
    "/src/cartography/water/field.ts",
  );
  const wet = (x, y, z, t = 0) => waters.sample({ x, y, z }, t);
  assert.equal(wet(28, 36.12, 3.8).body.id, "sky-creek");
  assert.equal(wet(28, 18, 3.8), null);
  assert.equal(wet(28, -0.2, 3.8).body.id, "moon-lake");
  assert.equal(wet(-84, 0, -178), null);
  assert.equal(wet(-84, -31, -178).body.id, "drowned-river");
  assert.equal(wet(-84, -32.5, -178), null);
  assert.equal(wet(-144, -30, -169).body.id, "night-pool");
  assert.equal(wet(-144, -7, -169), null);
  assert.equal(wet(-149.4, -9.8, -81).body.kind, "creek");
  assert.equal(wet(38, 0, 76), null);
  assert.equal(wet(NaN, -0.4, 1), null);
  assert.equal(wet(-76, -29, -175).body.id, "echo-run");
  assert.equal(wet(-63, -29, -179).body.id, "echo-pool");
  const f = waters.falls[0],
    a = dropAt(f, 0.25),
    b = dropAt(f, 0.5),
    c = dropAt(f, 1);
  assert(Math.abs(b.velocity.y / a.velocity.y - 2) < 1e-9);
  assert(
    Math.abs(c.y) < 1e-9 &&
      Math.abs(c.velocity.y ** 2 - 2 * 9.81 * 36.15) < 1e-8,
  );
  const hit = wet(c.x, -0.25, c.z),
    foam = wet(c.x + 0.85, -0.5, c.z),
    far = wet(c.x, -0.25, c.z + 12);
  assert(hit.impact > 0.98 && hit.current.y < -0.55 && hit.current.z > 0.65);
  assert(foam.current.x > hit.current.x && far.impact === 0);
  const r = baseWater.bodies.find((b) => b.id === "ravine");
  const [x, , z] = r.points[19],
    up = wet(x, -0.4, z),
    deep = wet(x, -2.34, z);
  assert(
    up.current.x < -0.35 && Math.abs(up.current.x) > Math.abs(deep.current.x),
  );
  const [ox, oz] = r.obstacles[1];
  assert(wet(ox + 0.6, -0.6, oz - 0.4).energy > 0.2);
  const test = structuredClone(baseWater);
  const k = test.bodies.find((b) => b.id === "ravine");
  k.points = [
    [120, 2, 0],
    [100, 0, 0],
    [80, 0, 0],
    [60, 0, 0],
  ];
  k.obstacles = [];
  const flow = createField(test),
    v = (x, y) => flow.sample({ x, y, z: 0 }).current.x;
  assert(v(110, 0.5) < v(90, -0.5) && v(60, -0.5) > v(90, -0.5));
  for (const mutate of [
    (o) => o.bodies.push(o.bodies[0]),
    (o) => (o.bodies[2].next = "missing"),
    (o) => (o.bodies[2].points[1][1] = 38),
    (o) => (o.bodies[2].js = "ignored"),
    (o) => (o.bodies[0].speed = NaN),
  ]) {
    const bad = structuredClone(baseWater);
    mutate(bad);
    assert.throws(() => readWater(bad));
  }
  let n = 0;
  for (let x = -210; x <= 248; x += 1.7)
    for (let z = -189; z < 130; z += 2.1) {
      const col = wet(x, -0.2, z, x * 0.1);
      if (!col) continue;
      n++;
      assert(
        col.depth > 0 &&
          Math.hypot(col.current.x, col.current.z) <= 2.10001 &&
          Math.abs(col.current.y) <= 0.720001,
      );
    }
  assert(n > 2000);
  console.log(
    "PASS 10 volumes / XZ layer isolation / strict rejection / grading / bend & pier / downstream transition",
  );
  console.log(
    JSON.stringify(
      {
        wetSamples: n,
        fallSeconds: c.duration,
        impactVelocity: c.velocity,
        impactCurrent: hit.current,
        downstream: far.current,
        river: up.current,
      },
      null,
      2,
    ),
  );
} finally {
  await s.close();
}
