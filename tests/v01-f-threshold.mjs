// Actual per-frame checks adapted from B10 0156d9a. This verifier never
// synthesizes a camera, step, contact or frame. Pass two complete run dirs.
import { strict as assert } from "node:assert";
import fs from "node:fs";
import { createHash } from "node:crypto";
const read = (n) => JSON.parse(fs.readFileSync(n));
const sha = (n) =>
  createHash("sha256").update(fs.readFileSync(n)).digest("hex");
const active = process.argv.length === 5;
assert(active || process.argv.length === 2);
const root = "checks/v01-f/lots";
const before = read(root + "/settlement.json"),
  q = read(root + "/replay.json");
const names = ["cw-home", "cw-loft"];
const caps = {
  floorMm: 40,
  planeMm: 0.1,
  moveM: 0.5,
  boomM: 0.35,
  deg: 1,
  coldMm: 50,
};
const legs = ["approach", "in", "out", "leave"];
const xyz = (a, b) => Math.hypot(...a.map((n, i) => n - b[i]));
function examine(cam, pressure) {
  assert.equal(cam.source, "0156d9a5cf2ff2ab874b84483c44b507fb80a78c");
  assert.equal(cam.pressure, pressure);
  assert.equal(cam.admission, "HOLD");
  assert.equal(cam.android, "NOT RUN");
  assert.equal(cam.touchAndSupport, "PASS scoped only");
  assert.equal(cam.coldSteps.length, 2);
  assert.deepEqual(cam.coldSteps, [132, 132]);
  assert.deepEqual(Object.keys(cam.floors), ["joint", ...names]);
  for (const [run, rows] of Object.entries(cam.floors)) {
    assert.deepEqual(rows.map((r) => r.id).sort(), names);
    for (const r of rows) {
      assert.equal(r.incorrect, 0);
      assert.deepEqual(r.examples, []);
      if (run !== "joint" && run !== r.id) {
        assert.equal(r.points, 0);
        continue;
      }
      assert(
        r.points >= 30 &&
          r.contacts > 0 &&
          Number.isFinite(r.minNormalY) &&
          r.minNormalY > 0,
      );
      assert(
        r.maxSurfaceMm >= 0 &&
          r.maxSurfaceMm <= caps.planeMm &&
          r.minMm >= 0 &&
          r.maxMm >= r.minMm &&
          r.maxMm <= caps.floorMm,
      );
    }
  }
  if (!pressure) {
    assert.equal(cam.walkSteps, 15072);
    assert.equal(cam.passages.length, 0);
    return [];
  }
  assert.deepEqual(
    cam.passages.map((p) => p.id + "-" + p.direction),
    names.flatMap((id) => legs.map((k) => id + "-" + k)),
  );
  return cam.passages.map((p) => {
    const { rows: r, direction: dir } = p;
    assert(p.hz === 30 && r.length >= 15);
    assert.equal(r[0][3], +(dir === "out"));
    assert.equal(r.at(-1)[3], +(dir === "in"));
    if (dir === "approach")
      assert(r[0][2] >= 3.4 && r[0][4] > 6.24 && r.at(-1)[2] < 1.15);
    if (dir === "leave")
      assert(r.at(-1)[2] >= 3.4 && r.at(-1)[4] > 6.24 && r[0][2] < 1.15);
    if (dir === "in") assert(r[0][2] > 0.9 && r.at(-1)[2] < -1.95);
    if (dir === "out") assert(r[0][2] < -1.1 && r.at(-1)[2] > 0.85);
    let move = 0,
      arm = 0,
      angle = 0,
      min = Infinity;
    const crosses = [];
    for (const [j, t] of r.entries()) {
      assert(t.length === 13 && t.every(Number.isFinite));
      const [
        step,
        frame,
        z,
        inside,
        boom,
        delta,
        deg,
        gap,
        hit,
        clip,
        centre,
        ground,
        visible,
      ] = t;
      assert(boom > 0 && boom <= 6.251 && delta >= 0 && deg >= 0 && gap > 0);
      assert(
        hit === 0 &&
          clip === 0 &&
          centre === 0 &&
          ground === 1 &&
          visible === 1,
      );
      if (j) {
        const prev = r[j - 1];
        assert(step === prev[0] + 2 && frame === prev[1] + 1);
        arm = Math.max(arm, Math.abs(boom - prev[4]));
        if (inside !== prev[3]) crosses.push(delta);
      }
      move = Math.max(move, delta);
      angle = Math.max(angle, deg);
      min = Math.min(min, gap);
    }
    assert.equal(crosses.length, +["in", "out"].includes(dir));
    assert.equal(p.transitions, crosses.length);
    assert.equal(p.intersections + p.nearHits + p.centralHits, 0);
    for (const [m, stored] of [
      [move, p.maxMoveM],
      [arm, p.maxBoomChangeM],
      [angle, p.maxAngleDeg],
      [min, p.minDoorGapM],
    ])
      assert(Math.abs(m - stored) < 0.000003);
    assert(move < caps.moveM && arm < caps.boomM && angle < caps.deg);
    return {
      id: p.id,
      dir,
      frames: r.length,
      move,
      arm: +arm.toFixed(6),
      angle,
      min,
      crosses,
    };
  });
}
function summarize(walk, camera, pressure) {
  const logs = examine(camera, pressure);
  assert.equal(walk.status, "PASS scoped only");
  assert.equal(walk.trace.steps, camera.walkSteps);
  assert.deepEqual(
    walk.cold.map((c) => c.trace.steps),
    camera.coldSteps,
  );
  assert.equal(walk.admission, "HOLD");
  assert.equal(walk.android, "NOT RUN");
  assert.deepEqual(walk.plotDecodes, q.plotDecodes);
  for (const k of [
    "contracts",
    "homes",
    "base",
    "pair",
    "start",
    "water",
    "waterEnd",
    "oldSlot",
    "fileCount",
    "stationCount",
  ])
    assert.deepEqual(walk[k], before[k], k);
  assert(
    walk.map.checked &&
      walk.map.reset &&
      walk.cold.length === 2 &&
      walk.stops.length === 47,
  );
  if (!pressure) {
    for (const k of ["map", "trace", "stops", "fieldMask"])
      assert.deepEqual(walk[k], before[k], k);
  }
  const reload = walk.cold.map((s, i) => {
    assert(
      s.id === names[i] &&
        s.inside &&
        s.grounded &&
        s.sameProgress &&
        s.guard &&
        s.errMm <= caps.coldMm &&
        !s.exit.inside &&
        s.exit.grounded,
    );
    return {
      id: s.id,
      errMm: s.errMm,
      deltaMm: 1000 * xyz(s.xyz, before.cold[i].xyz),
      exitShiftMm: 1000 * xyz(s.exit.xyz, before.cold[i].exit.xyz),
      ticks: s.trace.steps,
    };
  });
  return {
    pressure,
    frames: logs.reduce((a, v) => a + v.frames, 0),
    walkSteps: walk.trace.steps,
    oldSlot: walk.oldSlot,
    logs,
    reload,
    floors: camera.floors,
    shots: walk.shots,
  };
}
const bad = [
  (t) => t.passages[0].rows[4][1]++,
  (t) => (t.passages[1].rows[3][5] = 3.58),
  (t) => (t.passages[2].rows[3][9] = 1),
  (t) => (t.passages[3].rows[1][12] = 0),
  (t) => (t.passages[5].rows[8][6] = 2),
  (t) => (t.passages[6].rows[3][10] = 1),
  (t) => t.passages.pop(),
  (t) => (t.floors.joint[0].minMm = -107),
  (t) => (t.floors["cw-loft"][0].maxSurfaceMm = 0.101),
  (t) => (t.floors.joint[0].contacts = 0),
  (t) => (t.floors.joint[0].points = 0),
  (t) => t.coldSteps.pop(),
];
const archive = root + "/threshold.json";
if (active) {
  const readRun = (p, pressure) => {
    const path = p + "/settlement.json",
      t = p + "/threshold.json";
    const w = read(path),
      cam = read(t);
    if (pressure)
      for (const fault of bad) {
        const r = structuredClone(cam);
        fault(r);
        assert.throws(() => examine(r, true));
      }
    for (const [key, shot] of Object.entries(w.shots))
      assert.equal(sha(p + "/" + key + ".png"), shot.sha256);
    return { route: sha(path), camera: sha(t), ...summarize(w, cam, pressure) };
  };
  const normal = readRun(process.argv[2], false),
    passes = readRun(process.argv[3], true);
  const batch = {
    schema: "windstars.creekwind.joint-support/1",
    status: "PASS scoped only",
    scope:
      "B10 camera, F03, B07 meshes and G9 exact dry sample. Controlled WebGL, two 60Hz substeps per portal frame. No cabinets. Not device FPS.",
    caps,
    normal,
    passes,
    rejected: bad.length,
    admission: "HOLD",
    android: "NOT RUN",
  };
  fs.writeFileSync(process.argv[4], JSON.stringify(batch, null, 2) + "\n");
}
const result = read(active ? process.argv[4] : archive);
assert(
  result.status === "PASS scoped only" &&
    result.android === "NOT RUN" &&
    result.admission === "HOLD",
);
assert.equal(result.normal.walkSteps, 15072);
assert.equal(result.normal.frames, 0);
assert.equal(result.rejected, bad.length);
assert.deepEqual(result.caps, caps);
for (const m of [result.normal, result.passes]) {
  assert(
    m.oldSlot &&
      m.reload.length === 2 &&
      m.reload.every((k) => k.errMm <= caps.coldMm && k.ticks === 132),
  );
  for (const seat of m.floors.joint)
    assert(
      seat.incorrect === 0 &&
        seat.points > 150 &&
        seat.contacts > 0 &&
        seat.maxSurfaceMm < 0.1 &&
        seat.minMm >= 0 &&
        seat.maxMm <= 40,
    );
}
assert(
  result.passes.logs.length === 8 &&
    result.passes.logs.flatMap((p) => p.crosses).length === 4,
);
assert(
  result.passes.logs.every(
    (p) => p.move < caps.moveM && p.arm < caps.boomM && p.angle < caps.deg,
  ),
);
console.log(
  "F joint threshold",
  result.normal.walkSteps,
  result.passes.frames,
  result.passes.logs.flatMap((p) => p.crosses),
  result.rejected,
  active ? "full receipts" : "summary only",
);
