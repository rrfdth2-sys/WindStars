// C4 has a real sampled return, not route-wide authority. Replay the original
// world-space trace. Never add a feature, map layer or operating permission.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { loadForge } from "../tools/forge-loader.mjs";
import { digest, example } from "../tools/forge.mjs";

const file = "checks/m01e/c4-survey.json";
const read = (p) => JSON.parse(readFileSync(p, "utf8"));
const sha = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");
const original = read(file);
const { compileRailReview: compile } = await loadForge(
  "/studio/forge/rail-review.ts",
);
const pending = compile(original);
original.network.edges[0].points[0].x = 10;
const { record, observe, projectLab } = await pending;
const survey = read(file);
const { route, seats } = record;
const { key } = route;
function blocked(record) {
  assert.equal(record.status, "HOLD");
  assert.equal(record.publishable, false);
  assert.equal(record.movementAuthority, false);
  assert.deepEqual(record.productionMapRoutes, []);
}
blocked(record);
assert.equal(record.source.surveySHA256, digest(survey));
assert.deepEqual(record, (await compile(survey)).record);
assert.deepEqual(route.points, survey.network.edges[0].points);
assert.deepEqual(route.home, survey.network.safeAnchors[0]);
assert.throws(() => (route.points[0].x = 27), TypeError);
assert.throws(() => route.stations.push({}), TypeError);
assert.throws(() => record.productionMapRoutes.push(key), TypeError);
assert.equal(route.lengthM, 28);
assert.equal(seats.railSeatCount, 90);
assert.equal(seats.bedSeatCount, 45);
assert(seats.maxGapM < 2e-5);
assert.equal(record.labMassKg, 280);
assert.equal(record.geometry, "STATIC_CROSS_CHECK_ONLY");
assert.deepEqual(observe(key, 2.5), { x: -29.5, y: 142.18, z: 31 });
assert.deepEqual(observe(key, 7.55), { x: -24.45, y: 142.18, z: 31 });

const rejects = {
  "absent geometry": (x) => delete x.geometry,
  "injected approval": (x) => (x.publishable = true),
  "injected authority": (x) => (x.geometry.authorized = true),
  "unverified fixture": (x) => (x.pin.configSha = "unknown"),
  "foreign coordinate frame": (x) => (x.frame = "L0"),
  "stale cart": (x) => (x.cartId = "renamed"),
  "foreign graph": (x) => (x.network.networkId = "g07"),
  "reused edge": (x) => (x.network.edges[0].id = "west"),
  "foreign station": (x) => (x.network.stations[1].edgeId = "west"),
  "foreign anchor": (x) => (x.network.safeAnchors[0].id = "west"),
  "revision drift": (x) => x.network.revision++,
  "reversed edge": (x) => x.network.edges[0].points.reverse(),
  "coincident layer": (x) => (x.network.edges[0].points[0].y = -9.7),
  "zero length": (x) =>
    (x.network.edges[0].points[0] = x.network.edges[0].points[1]),
  "station drift": (x) => (x.network.stations[1].s += 0.001),
  "turnout hidden as flat": (x) => x.network.switches.push({ id: "B3" }),
  "weight mismatch": (x) => (x.geometry.massKg = 600),
  "end gap": (x) => (x.geometry.rails[0][3] -= 0.001),
  "missing stock": (x) => x.geometry.rails.pop(),
  "doubled stock": (x) => (x.geometry.rails[0] = x.geometry.rails[1]),
  "reversed stocks": (x) => x.geometry.rails.reverse(),
  "injected slab": (x) => x.geometry.rails.push(x.geometry.bed),
  "wrong section": (x) => (x.geometry.rails[1][4] = 0.06),
  "750 mm": (x) => {
    x.geometry.rails[0][2] += 0.125;
    x.geometry.rails[1][2] -= 0.125;
  },
  "no bed": (x) => delete x.geometry.bed,
  "missing tie": (x) => x.geometry.sleepers.splice(20, 1),
  "duplicated tie": (x) => (x.geometry.sleepers[2] = x.geometry.sleepers[1]),
  "lifted tie": (x) => (x.geometry.sleepers[19][1] += 0.001),
  "suspended stock": (x) => (x.geometry.sleepers[19][1] -= 0.003),
  "missing ordinate": (x) => delete x.geometry.rails[0][3],
  "corrupt sleeper": (x) => (x.geometry.sleepers[0][0] = NaN),
  "cutoff bypass": (x) => (x.hardEndsM[1] = 28),
  "cutoff inverted": (x) => x.hardEndsM.reverse(),
};
for (const [label, mutate] of Object.entries(rejects)) {
  const input = structuredClone(survey);
  mutate(input);
  await assert.rejects(compile(input), Error, label);
}
const badKeys = [
  { ...key, frame: "L-1" },
  { ...key, layer: "L0" },
  { ...key, networkId: "G07" },
  { ...key, edgeId: "east" },
  { ...key, revision: 2 },
  Object.create(key),
  null,
];
for (const k of badKeys) {
  assert.equal(observe(k, 3), undefined);
  assert.equal(
    projectLab(k, () => assert.fail("foreign key rendered")),
    undefined,
  );
}
const outOfScope = [-1, 0, 2.499999, 7.550001, 28, Infinity, NaN, "3", null];
for (const s of outOfScope) assert.equal(observe(key, s), undefined);
assert.throws(() => projectLab(key, () => [Infinity, 0]), /M01E_PROJECT/);
assert.throws(() => projectLab(key, () => Array(2)), /M01E_PROJECT/);
const scratch = [0, 0];
const preview = projectLab(key, (x, z) => {
  scratch[0] = x;
  scratch[1] = z;
  return scratch;
});
assert.deepEqual(preview.points, [
  [-32, 31],
  [-4, 31],
]);
assert.deepEqual(
  preview.stations.map((x) => x.at),
  [
    [-29.45, 31],
    [-24.5, 31],
  ],
);

const { parseProject } = await loadForge("/studio/forge/validate.ts");
const oldProject = read(example);
parseProject(oldProject);
assert.throws(() => parseProject(record));
assert.throws(() => parseProject({ ...oldProject, rail: record }));

function cli(...args) {
  const child = spawnSync("npm", ["run", "-s", "forge", "--", ...args], {
    encoding: "utf8",
  });
  const out = JSON.parse(child.stdout);
  return { code: child.status, out };
}
assert.deepEqual(cli("rail-review", file), { code: 0, out: record });
mkdirSync(".studio-build", { recursive: true });
const dir = mkdtempSync(".studio-build/m01e-");
const bad = structuredClone(survey);
rejects["end gap"](bad);
const invalid = join(dir, "gap.json");
writeFileSync(invalid, JSON.stringify(bad), { flag: "wx" });
for (const args of [[invalid], [], [file, "--publish"]]) {
  const { code, out } = cli("rail-review", ...args);
  assert.equal(code, 2);
  blocked(out);
  assert(!out.route);
  assert.equal(out.geometry, "REJECTED");
  if (args[0] === invalid) assert.match(out.reason, /M01E_END_GAP/);
}

const trace = "checks/m01e/c4-trace.jsonl";
assert.equal(
  sha(trace),
  "30244ec25cb970281900c4f8d27fc1a905bdb0f1aea69ab6b6133f9c3f898051",
);
const [header, ...rows] = readFileSync(trace, "utf8")
  .trim()
  .split("\n")
  .map((line) => JSON.parse(line));
assert.deepEqual(header, [
  "tick",
  "s",
  "x",
  "y",
  "z",
  "station",
  "phase",
  "minimumNs",
  "stepMs",
]);
assert.equal(rows.length, read("checks/m01e/c4-live.json").tickCount);
const phases = new Set();
let minNs = Infinity,
  maxAxisErrorM = 0,
  nPins = 0;
const mid = rows.findIndex((row) => row[6] === "transition");
assert(mid > 0 && mid < rows.length - 1);
for (const [i, [tick, s, x, y, z, station, phase, impulse]] of rows.entries()) {
  assert.equal(tick, 201 + i);
  phases.add(phase);
  const rail = observe(key, s);
  maxAxisErrorM = Math.max(maxAxisErrorM, Math.hypot(rail.x - x, rail.z - z));
  assert(Math.abs(y - rail.y - 0.61890442) < 2e-5);
  if (station) {
    const pin = route.stations.find((p) => p.id === station);
    assert(pin && Math.abs(pin.s - s) <= 0.05);
    nPins++;
  }
  minNs = Math.min(minNs, impulse);
}
assert.deepEqual(
  [...phases],
  ["outbound", "transition", "returning", "returned"],
);
assert.deepEqual(
  [rows[0], rows[mid], rows.at(-1)].map((row) => row[5]),
  [route.stations[0].id, route.stations[1].id, route.stations[0].id],
);
assert(maxAxisErrorM < 2e-5 && minNs > 0);
// Optional no-opt-in probes use real recipes; neither accepts the rail record.
// V01 input runs only inside the disposable V01 checkout with this CLI.
function validateDefault(source, expected) {
  if (!source) return "NOT RUN";
  const { code, out } = cli("validate", source);
  assert.equal(code, 0);
  assert(out.ok);
  assert.equal(out.districts, expected);
  return { project: out.project, districts: out.districts };
}
const baseline = validateDefault(
  process.env.M01E_B24,
  "928ce5750be753d9886bc13ffe125608511c950004550ea55b5514970ea1b080",
);
const bridgeInput = process.env.M01E_F03 && resolve(process.env.M01E_F03);
let bridge = "NOT RUN";
const durations = rows.map((row) => row[8]).sort((a, b) => a - b);
let chartTest = "NOT RUN";
if (process.argv[2]) {
  const root = resolve(process.argv[2]),
    before = process.cwd();
  // Exercise the pinned real cartography, never replace the chart with a mock.
  assert.equal(
    sha(join(root, "src/cartography/surface-chart.ts")),
    "dd2306f910d9d2761fc6e2143825001f641f2fcf68da0b3c02be90e7ce2c1141",
  );
  assert.equal(
    sha(join(root, "src/cartography/exterior.ts")),
    "c54f17f3c75911229c6ed86e471ad87d5fd674b0455ad8277a24a6f95fe3d2e2",
  );
  try {
    if (bridgeInput) {
      for (const file of ["tools/forge.mjs", "studio/forge/rail-review.ts"])
        assert.equal(sha(join(root, file)), sha(file));
    }
    process.chdir(root);
    bridge = validateDefault(
      bridgeInput,
      "47f1c86bd5605bd794e6134624a39ff098246f1a4c58fb667ef2e914a176e75b",
    );
    const { project, unproject, original, fit, zoomAt } = await loadForge(
      "/src/cartography/surface-chart.ts",
    );
    const span = fit([-248, -248, 380, 248]);
    const frames = [original, span, zoomAt(span, -24, 31, 2.3)];
    let checks = 0,
      maxRoundTripM = 0;
    for (const frame of frames) {
      const toChart = (x, z) => project(frame, x, z);
      const projection = projectLab(key, toChart);
      const compare = (p, x, z) => {
        const [X, Z] = unproject(frame, ...p);
        maxRoundTripM = Math.max(maxRoundTripM, Math.hypot(X - x, Z - z));
        checks++;
      };
      projection.points.forEach((p, i) =>
        compare(p, route.points[i].x, route.points[i].z),
      );
      projection.stations.forEach((p, i) =>
        compare(p.at, ...preview.stations[i].at),
      );
      for (const [, s, x, , z] of rows) {
        const point = observe(key, s);
        compare(toChart(point.x, point.z), x, z);
      }
    }
    assert(maxRoundTripM < 1e-10);
    chartTest = { frames: frames.length, checks, maxRoundTripM };
  } finally {
    process.chdir(before);
  }
}
console.log(
  JSON.stringify(
    {
      scope: "M01E Forge pinned review • no runtime injection",
      surveySHA256: record.source.surveySHA256,
      status: record.status,
      cli: {
        entry: "npm run -s forge -- rail-review",
        reviewedWithHold: 1,
        rejected: 3,
      },
      mutantsRejected: Object.keys(rejects),
      foreignKeysRejected: badKeys.length,
      invalidPositionsRejected: outOfScope.length,
      projectionRejects: 2,
      projectSchemaRejects: 2,
      c4Replay: {
        traceSHA256: sha(trace),
        samples: rows.length,
        nPins,
        minNs,
        maxAxisErrorM,
      },
      sampledHostStepMsNotFrameTime: {
        median: durations[Math.floor(durations.length * 0.5)],
        p95: durations[Math.ceil(durations.length * 0.95) - 1],
        max: durations.at(-1),
      },
      defaults: { baseline, bridge },
      chartTest,
      realAtlasRendering: "NOT RUN",
      wholeLineAcceptance: "NOT RUN",
      turnout: "HOLD",
      android: "NOT RUN",
    },
    null,
    2,
  ),
);
