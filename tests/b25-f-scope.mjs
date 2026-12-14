/**
 * Review F's local unsigned Web stage in place. No import of game code, no
 * deployment. Static generation, isolated support and actual no-DEV runs
 * remain different evidence classes. Exit 1 invalid, 2 HOLD; never signs.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, realpathSync, readdirSync, lstatSync } from "node:fs";
import { join, resolve } from "node:path";

const hash = (x) => createHash("sha256").update(x).digest("hex");
const digest = (x) => hash(JSON.stringify(x));
const entry = "https://appassets.androidplatform.net/index.html";
const meadow = "windstars.base.site.meadow",
  creek = "windstars.base.network.creekwind";
const homes = ["cw-home", "cw-loft"];
const districtSha = "47f1c86bd5605bd794e6134624a39ff098246f1a4c58fb667ef2e914a176e75b";
const oldSha = "928ce5750be753d9886bc13ffe125608511c950004550ea55b5514970ea1b080";
const staticSha = "bcb6726b999bada20c3cb2391853d03ce09ed5a9063aa2e7522a1ed97f20f02b";
const read = (f) => {
  assert.equal(realpathSync(f), f, "linked input");
  assert(lstatSync(f).isFile());
  return readFileSync(f);
};
const json = (path, pin) => {
  const bytes = read(path);
  if (pin) assert.equal(hash(bytes), pin, "changed receipt");
  return JSON.parse(bytes);
};
const slug = (x) => assert(/^[a-z][a-z0-9_-]{1,47}$/.test(x ?? ""), "unsafe input ID");
const [id, edgeId, roomsId, missingId, mapId] = process.argv.slice(2);
assert.equal(process.argv.length, 7, "usage: node tests/b25-f-scope.mjs RUN edge-N rooms-N broken-N map-N");
for (const name of [id, edgeId, roomsId, missingId, mapId]) slug(name);
assert(process.env.WS_V01_F);
const f = resolve(process.env.WS_V01_F);
const folder = join(f, ".studio-build/f/production", id);
const upstream = "49de70ae96217fb7c356bb05e28964af78568383";
const lots = join(f, "checks/v01-f/lots");
const identity = json(
  resolve("checks/b25/identity.json"),
  "40e2fd901f28540dd82bab3d92b8d073e9a8f97ac1e1057ca06b06fdd0479a90",
);
const reference = resolve(process.env.WS_B24_SIGNED);
assert.equal(hash(read(reference)), identity.old.sha256);
const sealed = json(
  resolve("checks/b25/sources.json"),
  "997deb622d1d96faf24dab86fcdbaecf8a3f50d80147d4512ef362353cbb9a04",
);
const sources = JSON.parse(execFileSync(process.execPath, ["tests/b25-origin-audit.mjs"]));
assert.deepEqual(sources, sealed, "archive, license or candidate set not reviewed");

const review = join(folder, "web");
const rows = readdirSync(review, { recursive: true, withFileTypes: true })
  .filter((d) => {
    assert(d.isFile() || d.isDirectory(), "linked output");
    return d.isFile();
  })
  .map((d) => {
    const file = join(d.parentPath, d.name),
      name = file.slice(review.length + 1),
      bytes = read(file);
    assert(/^[A-Za-z0-9._/-]+$/.test(name) && !name.includes(".."));
    return { name, bytes: bytes.length, sha256: hash(bytes) };
  })
  .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
const inventory = json(join(folder, "inventory.json"));
assert.deepEqual(rows, inventory, "physical inventory mismatch");
const summary = json(join(folder, "summary.json"));
const districts = json(join(folder, "districts.json"));
const oldNames = execFileSync("unzip", ["-Z1", reference], { encoding: "utf8" })
  .split("\n")
  .filter((n) => n.startsWith("assets/"))
  .map((n) => n.slice(7));
assert.equal(oldNames.length, 33);
const previous = new Map(
  oldNames.map((n) => [
    n,
    hash(execFileSync("unzip", ["-p", reference, "assets/" + n], { maxBuffer: 32 * 1024 * 1024 })),
  ]),
);
const matches = rows.filter((r) => r.sha256 === previous.get(r.name)).length;
const markup = read(join(review, "index.html")).toString();
const js = rows
  .filter((r) => r.name.startsWith("assets/") && r.name.endsWith(".js"))
  .map((r) => read(join(review, r.name)).toString())
  .join("\n");

function inspect(summary, districts, rows, js, markup) {
  assert(
    summary.mode === "production" &&
      summary.dev === false &&
      summary.loads === 1 &&
      summary.base === "./" &&
      summary.origin === entry &&
      summary.type === "OFFLINE_UNSIGNED_WEB_ONLY",
    "entry mode",
  );
  assert.deepEqual(
    districts.map((d) => d.id),
    ["jade-valley", "windstars-underground-review", "creekwind"],
  );
  assert(
    digest(districts.slice(0, 2)) === oldSha &&
      digest(districts.slice(2)) === districtSha &&
      summary.baseline === oldSha &&
      summary.extension === districtSha &&
      summary.embedded === digest(districts),
    "district identity",
  );
  const c = summary.contract;
  assert(
    c.manifest === sources.manifest && c.admission === sources.approval && c.scope === sources.inspectScope,
    "scope",
  );
  for (const [i, q] of [c.b, c.g].entries()) {
    const v = sources.declarations[i];
    assert(
      q.license === v.licenseSha256 && q.archive === v.archive && q.provenance === v.provenanceSha256,
      "source chain",
    );
  }
  const selected = rows.filter((q) => q.name.startsWith("v01f/")).map((q) => [q.name, q.sha256, q.bytes]);
  assert(
    digest(selected) === sources.assetsSha256 &&
      selected.length === sources.files &&
      c.count === sources.files &&
      c.bytes === sources.bytes,
    "private closure",
  );
  const stable = rows.filter(
    (r) =>
      !r.name.startsWith("v01f/") &&
      r.name !== "index.html" &&
      (!r.name.startsWith("assets/") || r.name.startsWith("assets/rapier-wasm-")),
  );
  assert(
    digest(stable) === staticSha && stable.every((r) => previous.get(r.name) === r.sha256),
    "B24 static closure",
  );
  const chunks = rows.filter((r) => r.name.startsWith("assets/") && !r.name.startsWith("assets/rapier-wasm-"));
  const patterns = [
    /^index-[\w-]+\.js$/,
    /^index-[\w-]+\.css$/,
    /^three-[\w-]+\.js$/,
    /^settlement-trial-[\w-]+\.js$/,
  ];
  assert(
    chunks.length === patterns.length && patterns.every((re) => chunks.some((r) => re.test(r.name.slice(7)))),
    "extra chunk",
  );
  for (const r of chunks.filter((r) => r.name.startsWith("assets/index-")))
    assert(markup.includes("./" + r.name), "unlinked entry");
  for (const word of ["./v01f/b/", "./v01f/g/", "creekwind-brook", "cw-home", "cw-loft", "windstars.save.2"])
    assert(js.includes(word), "missing production resource");
  for (const word of [
    "creekTrial",
    "rusticView",
    "__WS_PRIVATE_CREEK__",
    "?studio=",
    ".studio-build/",
    "window.debug",
    "v01b-private",
    "f04-private",
  ])
    assert(!js.includes(word) && !markup.includes(word), "development override");
  const web = { files: rows.length, bytes: rows.reduce((n, r) => n + r.bytes, 0), sha256: digest(rows) };
  assert.deepEqual(web, summary.web, "build digest");
  const metadata =
    markup.includes('id="installed-build"') &&
    js.includes("/__windstars_installed_build.json") &&
    !markup.includes("风与群星之境 · 0.3");
  return {
    web,
    metadata,
    fromSignedB24: matches,
    staticFiles: stable.length,
    reviewedLocalFiles: selected.length,
    localAssetBytes: sources.bytes,
    sourceManifest: sources.manifest,
    originalNoticesVerified: sources.originalNoticesVerified,
  };
}
const closure = inspect(summary, districts, rows, js, markup);
assert.equal(
  closure.web.sha256,
  "1c01fa25581b085ee9084a058897e833a0dff2983677912c9c7759b506e044df",
  "not F05a",
);

const sourceSupportSha = "44f6780a6ffbca1a887fd3a821c0656008d00bc1ef5807d3dab9a27c8ecd8f10";
const support = json(join(f, "checks/v01-f/private/b11.json"), sourceSupportSha);
const staged = json(
  join(lots, "staged-land.json"),
  "e0bbd596f8eafe6db7c90730bd27e6cfe9421999c3cf33d2a9afc32b29ef0069",
);
const mountSha = "060f480cd9ec1cdc7bca35b445c155ca226f249404fc8d8665f47473413f06e0";
const mount = json(join(lots, "mount.json"), mountSha);
function supportAudit(s, field, host = mount) {
  assert(
    s.status === "PASS scoped only" &&
      s.rejected > 0 &&
      s.normal.pressure === false &&
      s.passes.pressure === true,
  );
  const trials = [s.normal, s.passes].map((trial) => {
    assert(trial.oldSlot && trial.walkSteps > 0 && trial.logs.length === (trial.pressure ? 8 : 0));
    if (trial.pressure)
      for (const id of homes)
        for (const direction of ["approach", "in", "out", "leave"]) {
          const m = trial.logs.find((m) => m.id === id && m.dir === direction);
          assert(
            m &&
              m.frames > 0 &&
              m.move >= 0 &&
              m.move <= 0.5 &&
              m.arm >= 0 &&
              m.arm <= 0.35 &&
              m.angle >= 0 &&
              m.angle <= 1,
            "door camera",
          );
        }
    let n = 0,
      maxMm = 0;
    for (const id of homes) {
      assert(trial.reload.some((x) => x.id === id && x.ticks > 0 && x.errMm >= 0 && x.errMm < 50));
      for (const sequence of ["joint", id]) {
        const hit = trial.floors[sequence].find((x) => x.id === id);
        assert(
          hit &&
            hit.points > 0 &&
            hit.contacts > 0 &&
            hit.incorrect === 0 &&
            hit.minMm >= 0 &&
            hit.maxMm >= hit.minMm &&
            hit.maxMm <= 40 &&
            hit.maxSurfaceMm >= 0 &&
            hit.maxSurfaceMm <= 0.1 &&
            hit.minNormalY > 0,
          "floor contacts",
        );
        n += hit.points;
        maxMm = Math.max(maxMm, hit.maxMm);
      }
    }
    return { steps: trial.walkSteps, observations: n, maxFloorMm: maxMm };
  });
  const structures = Object.values(field.terrain);
  assert(
    field.districts === districtSha &&
      structures.length === 6 &&
      structures.every((x) => x.supports > 0 && x.n > 0 && x.min >= 0 && x.max >= x.min && x.fits === true),
    "field contacts",
  );
  assert(
    host.districts === districtSha &&
      host.files === sources.files &&
      !host.errors.length &&
      host.protected &&
      host.negative.length >= 2 &&
      host.colliders > 0 &&
      host.tracesLeft === 0,
  );
  const sample = host.info.survey,
    all = Object.values(sample);
  assert.deepEqual(Object.keys(sample).sort(), Object.keys(field.terrain).sort());
  for (const [k, m] of Object.entries(sample)) {
    const a = field.terrain[k];
    assert(
      m.n === a.n &&
        m.supports === a.supports &&
        m.min >= 0.02 - 1e-6 &&
        m.max <= 0.15 &&
        m.max >= m.min &&
        Math.abs(m.min - a.min) < 0.0001 &&
        Math.abs(m.max - a.max) < 0.0001,
      "streamed contacts",
    );
  }
  return {
    scope: "controlled host, not production contacts",
    sourceSupportSha,
    trials,
    field: {
      mountSha,
      method: host.status,
      supports: all.reduce((n, r) => n + r.supports, 0),
      samples: all.reduce((n, r) => n + r.n, 0),
      minEmbedM: Math.min(...all.map((r) => r.min)),
      maxEmbedM: Math.max(...all.map((r) => r.max)),
    },
  };
}
const isolated = supportAudit(support, staged);
const distance = (a, b) => Math.hypot(...a.xyz.map((v, i) => v - b.xyz[i]));
const load = (name) => json(join(folder, name, "result.json"));
const edge = load(edgeId),
  rooms = load(roomsId);
function session(result, id, lane) {
  assert(
    result.status === "PASS scoped WebGL only" && result.lane === lane && result.entry === entry,
    "no production replay",
  );
  assert.deepEqual(result.payload, closure.web, "foreign payload");
  assert.deepEqual(result.runs.map((r) => r.key).sort(), lane === "edge" ? ["seam"] : homes);
  for (const r of result.runs) {
    const b = r.boot;
    assert(
      b.ready &&
        b.active === entry &&
        b.webgl &&
        b.noDebug &&
        b.trialFree &&
        r.privateFiles === sources.files &&
        !r.errors.length,
      "non-production session",
    );
    assert(r.start.layer === "L0" && r.final.layer === "L0" && r.samples.length > 0);
    const photo = lane === "edge" ? "seam-new-shore.png" : r.key + "-cold.png";
    const png = read(join(folder, id, photo));
    assert(
      hash(png) === r.images[photo] &&
        png.toString("hex", 0, 8) === "89504e470d0a1a0a" &&
        png.readUInt32BE(16) === result.viewport.width &&
        png.readUInt32BE(20) === result.viewport.height,
      "render proof",
    );
    const sample = (label) => r.samples.find((q) => q.label === label);
    if (lane === "edge") {
      assert(
        r.start.region === meadow &&
          r.start.xyz[0] < 248 &&
          r.crossed.region === creek &&
          r.crossed.xyz[0] > 248 &&
          r.returned.region === meadow &&
          r.returned.xyz[0] < 248 &&
          r.final.region === meadow &&
          sample("out").place === "溪风村" &&
          sample("back").place === "风语草原",
        "seam",
      );
    } else {
      assert(
        r.start.region === creek &&
          r.final.region === creek &&
          r.coldMm >= 0 &&
          r.coldMm < 50 &&
          distance(r.position, r.start) < 0.05 &&
          sample("handle").context.endsWith("开门") &&
          sample("opened").context.endsWith("关门") &&
          distance(r.start, r.departed) > 2.3,
        "door crossing",
      );
    }
  }
  return {
    source: hash(read(join(folder, id, "result.json"))),
    fixture: result.fixture,
    entry: result.entry,
    scenarios: result.runs.map((r) => r.key),
  };
}
const absent = load(missingId),
  map = load(mapId);
function rejectMissing(report) {
  assert(report.lane === "broken" && report.status === "PASS scoped WebGL only" && report.entry === entry);
  assert.deepEqual(report.payload, closure.web);
  assert.deepEqual(report.runs.map((r) => r.key).sort(), ["absent-b", "absent-g"]);
  for (const r of report.runs) {
    const msg = r.key === "absent-b" ? "private V01-B candidate missing" : "missing G trial resource";
    assert(
      r.rejected &&
        r.boot.ready === false &&
        r.boot.message.includes(msg) &&
        r.errors.some((x) => x.includes("404")) &&
        r.boot.noDebug &&
        r.boot.trialFree &&
        r.boot.active === entry,
      "silent fallback",
    );
  }
  return {
    source: hash(read(join(folder, missingId, "result.json"))),
    rejected: report.runs.map((r) => r.key),
  };
}
function mapEvidence(report) {
  assert(report.lane === "map" && report.entry === entry && report.runs.length === 1);
  assert.deepEqual(report.payload, closure.web);
  const [r] = report.runs;
  assert(
    r.key === "survey" &&
      r.boot.ready &&
      r.boot.active === entry &&
      r.boot.noDebug &&
      r.boot.trialFree &&
      r.privateFiles === sources.files &&
      r.errors.length === 0,
  );
  const correct = (rows) =>
    rows.length === 5 &&
    rows.every((q) => q.found === q.expected && q.found === (q.rgba.join(",") === "184,105,81,255"));
  const chart = correct(r.radar) && correct(r.atlas);
  const repeat = r.direct && r.zoom && r.direct.pixels === r.zoom.pixels;
  const stable =
    !!r.post && r.post.region === creek && r.pre.region === creek && distance(r.pre, r.post) < 0.05;
  const ok =
    report.status === "PASS scoped WebGL only" &&
    chart &&
    repeat &&
    stable &&
    r.whole.all &&
    r.old.old &&
    !r.pan.all &&
    r.zoom.less &&
    r.whole.pixels !== r.pan.pixels &&
    r.pan.pixels !== r.zoom.pixels;
  return {
    source: hash(read(join(folder, mapId, "result.json"))),
    matchedRadarAndAtlas: chart,
    repeatPanZoom: !!repeat,
    afterClose: stable ? "PASS" : r.post ? "HOLD" : "NOT RUN",
    status: ok ? "PASS scoped only" : "HOLD",
    zoomPixels: r.zoom?.pixels,
    directPixels: r.direct?.pixels,
  };
}
const runtime = {
  edge: session(edge, edgeId, "edge"),
  rooms: session(rooms, roomsId, "rooms"),
  missing: rejectMissing(absent),
  map: mapEvidence(map),
};

const rejected = [];
function negative(name, fn, reason) {
  assert.throws(fn, reason);
  rejected.push(name);
}
function modified(fixture, mutate) {
  const o = structuredClone(fixture);
  mutate(o);
  return o;
}
negative("dev", () => inspect({ ...summary, dev: true }, districts, rows, js, markup), /entry mode/);
negative(
  "trial query",
  () => inspect(summary, districts, rows, js + "?creekTrial", markup),
  /development override/,
);
negative(
  "missing source notice",
  () =>
    inspect(
      modified(summary, (s) => delete s.contract.b.license),
      districts,
      rows,
      js,
      markup,
    ),
  /source chain/,
);
negative(
  "inventory without a GLB",
  () =>
    inspect(
      summary,
      districts,
      rows.filter((q) => !q.name.endsWith("_loft_s101_col.glb")),
      js,
      markup,
    ),
  /private closure/,
);
negative(
  "legacy displacement",
  () =>
    inspect(
      summary,
      modified(districts, (d) => (d[0].start = [])),
      rows,
      js,
      markup,
    ),
  /district identity/,
);
negative(
  "extra script",
  () => inspect(summary, districts, [...rows, { name: "assets/debug.js" }], js, markup),
  /extra chunk/,
);
negative(
  "zero support",
  () =>
    supportAudit(
      modified(support, (s) => (s.normal.floors.joint[0].contacts = 0)),
      staged,
    ),
  /floor contacts/,
);
negative("empty garden", () => supportAudit(support, { ...staged, terrain: {} }), /field contacts/);
negative(
  "lost field foot",
  () =>
    supportAudit(
      support,
      staged,
      modified(mount, (m) => (Object.values(m.info.survey)[0].min = 0)),
    ),
  /streamed contacts/,
);
negative(
  "camera lurch",
  () =>
    supportAudit(
      modified(support, (s) => (s.passes.logs[1].move = 0.6)),
      staged,
    ),
  /door camera/,
);
negative(
  "stale replay",
  () =>
    session(
      modified(edge, (r) => (r.payload.sha256 = "stale")),
      edgeId,
      "edge",
    ),
  /foreign payload/,
);
negative(
  "studio override",
  () =>
    session(
      modified(edge, (r) => (r.runs[0].boot.trialFree = false)),
      edgeId,
      "edge",
    ),
  /non-production session/,
);
negative(
  "no return",
  () =>
    session(
      modified(edge, (r) => (r.runs[0].returned.region = creek)),
      edgeId,
      "edge",
    ),
  /seam/,
);
negative(
  "wrong house restore",
  () =>
    session(
      modified(rooms, (r) => (r.runs[1].coldMm = 100)),
      roomsId,
      "rooms",
    ),
  /door crossing/,
);

negative(
  "silent missing GLB",
  () => rejectMissing(modified(absent, (r) => (r.runs[0].boot.ready = true))),
  /silent fallback/,
);
assert.equal(
  mapEvidence(
    modified(map, (r) => {
      r.status = "PASS scoped WebGL only";
      r.runs[0].direct.pixels = "inconsistent";
    }),
  ).status,
  "HOLD",
);
rejected.push("map marked PASS despite different zoom");

// No untrusted summary or CLI switch can authorize source use. The reviewed
// private set is for local tests; its own contract and asset checks are HOLD.
// This review does not accept isolated support in lieu of production support.
const blockers = [];
if (
  sources.approval !== "PASS" ||
  sources.gReleaseAllowed !== true ||
  sources.declarations.some((q) => q.admission !== "PASS")
)
  blockers.push("B/G local-only contract and admission");
if (support.admission !== "PASS" || mount.admission !== "PASS")
  blockers.push("streamed field and support evidence covers only the controlled host");
if (runtime.map.status === "HOLD") blockers.push("atlas pan/zoom replay");
if (!closure.metadata) blockers.push("installed version reader absent in this F stage");
if (
  identity.probe.forgeDigest !== summary.embedded ||
  identity.probe.files !== closure.web.files ||
  identity.probe.payloadDigest !== digest(Object.fromEntries(rows.map((r) => [r.name, r.sha256])))
)
  blockers.push("B24 upgrade calibration does not contain this stage");
if (summary.admission !== "PASS") blockers.push("F comprehensive acceptance pending");
const readiness = blockers.length ? "HOLD" : "REVIEW REQUIRED";
console.log(
  JSON.stringify(
    {
      schema: "windstars.b25.f-readiness/1",
      upstream,
      closure,
      isolated,
      runtime,
      rejected,
      blockers,
      proof: "F Web stage only; no signed update, no physical device and no new save contract",
      rail: "EXCLUDED",
      android: "NOT RUN",
      signing: "NOT RUN",
      readiness,
    },
    null,
    2,
  ),
);
if (blockers.length) process.exitCode = 2;
