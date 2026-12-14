/**
 * Verify the *combined* local Web payload and its browser evidence. A report
 * for another payload cannot silently become a new pass. Returning 2 is a
 * valid HOLD, not an error requiring a force switch. No signing switch.
 */
import assert from "node:assert/strict";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { readBadging, readSignedCert } from "../android/r01/policy.mjs";
import {
  hash,
  json,
  read,
  proof,
  verifyReview,
  surveyZ,
} from "./b25-stage-lock.mjs";
const args = process.argv.slice(2);
assert(
  args.length === 3 && args.every((k) => /^[a-z][a-z0-9-]{1,31}$/.test(k)),
  "usage: node tests/b25-joint-review.mjs stage boundaryRun quickRun",
);
const [stage, edgeId, chartId] = args;
const {
  root,
  local,
  build,
  inventory,
  summary,
  identity,
  measuredB24,
  versionName,
  versionCode,
} = verifyReview(stage);

function signedReference() {
  const file = process.env.WS_B24_SIGNED,
    sdk = process.env.BUILD_TOOLS_DIR;
  assert(
    sdk && file,
    "require BUILD_TOOLS_DIR and WS_B24_SIGNED; no private key input",
  );
  const run = (cmd, ...args) =>
    execFileSync(join(sdk, cmd), [...args, file], { encoding: "utf8" }).trim();
  const b = read(file);
  const sha256 = hash(b);
  assert.equal(
    sha256,
    "7450f311861139f418a50fd06a62f0dab7ad19bb8cda4a19b3cb13f4c8e68658",
    "old artifact",
  );
  const metadata = readBadging(run("aapt2", "dump", "badging"));
  assert.equal(
    run("aapt2", "dump", "permissions"),
    "package: art.windstars.realm.release",
  );
  run("zipalign", "-c", "-P", "16", "4");
  const signer = readSignedCert(
    run("apksigner", "verify", "--verbose", "--print-certs"),
    true,
  );
  assert.equal(
    signer,
    "1bf07bcb9a4d56968f89082c5dd29bb1390bad86a9e66c6fe10f38c3244c3393",
    "wrong B24 signer",
  );
  return {
    ...metadata,
    permissions: [],
    aligned16KiB: true,
    sha256,
    bytes: b.length,
    v2: true,
    v3: true,
    singleCertificateSha256: signer,
  };
}
const anchor = signedReference();
function identityCheck({ old, probe }) {
  assert.equal(
    old.singleCertificateSha256,
    anchor.singleCertificateSha256,
    "wrong signer",
  );
  assert.deepEqual(old, anchor, "B24 reference");
  assert(
    probe.applicationId === old.applicationId &&
      probe.applicationId === "art.windstars.realm.release",
    "wrong package",
  );
  assert(
    Number.isSafeInteger(probe.versionCode) &&
      probe.versionCode > old.versionCode &&
      probe.versionCode >= 25,
    "upgrade code",
  );
  assert(
    probe.signature === "UNSIGNED fixture only" &&
      probe.files === 33 &&
      probe.extractedParity,
    "wrong control",
  );
  assert(
    probe.versionName === old.versionName &&
      probe.minSdk === old.minSdk &&
      probe.targetSdk === old.targetSdk &&
      !probe.declaresNetwork &&
      probe.permissions.length === 0 &&
      probe.aligned16KiB,
    "wrapper policy",
  );
  return {
    reference: old,
    control: {
      scope:
        "Only B24 world plus settings UI. Separate unsigned SDK fixture, not a village package.",
      sha256: probe.sha256,
      applicationId: probe.applicationId,
      versionCode: probe.versionCode,
      versionName: probe.versionName,
    },
    samePackagePreflight: true,
    monotonicCodePreflight: true,
    villageApk: "NOT RUN",
    actualSignerMatch: "NOT RUN",
    androidUpdate: "NOT RUN",
    authorization: "HOLD",
  };
}
const sameSignerReadiness = identityCheck(identity);
const label = "版本 " + versionName + " · B" + versionCode;
const old = "windstars.base.site.meadow",
  creek = "windstars.base.network.creekwind";
const diag = "1ce9f62249587b4e2c3118aa60f15470d2640a5f";
const d = (a, b) => Math.hypot(...a.xyz.map((v, i) => v - b.xyz[i]));
const sha = (x) => /^[0-9a-f]{64}$/.test(x);
const readTrace = (where) => ({ sha256: hash(read(where)), data: json(where) });
const regular = readTrace(join(root, "touch.json"));
const edge = readTrace(join(root, "boundary-" + edgeId + ".json"));
const mapRoot = join(local, "quick-" + chartId);
const chart = readTrace(join(mapRoot, "projected.json"));
assert.equal(
  chart.data.raw,
  hash(read(join(mapRoot, "result.json"))),
  "map evidence bytes",
);
assert.deepEqual(
  chart.data.trace,
  json(join(mapRoot, "result.json")),
  "map evidence",
);
for (const [name, sha256] of Object.entries(chart.data.trace.runs[0].images)) {
  assert(/^[a-z0-9_-]+\.png$/.test(name));
  assert.equal(hash(read(join(mapRoot, name))), sha256, "screenshot evidence");
}
function playback(v) {
  assert(
    v.url === build.activation &&
      v.upstream === build.upstream &&
      v.control === build.control &&
      v.metadataSource === identity.probe.sha256,
    "source mismatch",
  );
  assert.deepEqual(v.payload, build.web, "stale Web");
  assert.deepEqual(
    v.runs.map((r) => r.phase),
    ["B24", "F05a-version", "F05a-version-reopen"],
  );
  const [b, u, c] = v.runs;
  assert(
    b.walkM > 9 &&
      u.walkM > 0.3 &&
      u.attackCue === "haptic:slash" &&
      u.mapOpened,
    "input",
  );
  assert(
    u.atlas.baseRestored &&
      sha(u.atlas.base) &&
      sha(u.atlas.expanded) &&
      u.atlas.base !== u.atlas.expanded,
    "chart",
  );
  for (const [i, q] of v.runs.entries()) {
    assert(
      q.region === old &&
        q.layer === "L0" &&
        q.persistedStarCount === 1 &&
        sha(q.exportedSha256),
      "old progress",
    );
    assert(q.assetFailures === 0 && q.localResources === (i ? 38 : 0), "load");
    assert(
      q.installMetadataGETs === (i ? 1 : 0) &&
        q.settings === (i ? label : undefined),
      "metadata",
    );
    if (i)
      assert(
        Number.isFinite(q.restoreErrorMm) &&
          q.restoreErrorMm >= 0 &&
          q.restoreErrorMm < 50,
        "cold",
      );
    const m = q.metrics;
    assert(
      m.frameSampleCount === 16 &&
        m.drawCalls > 0 &&
        m.triangles > 0 &&
        m.rafMedianMs > 0 &&
        m.rafMaxMs >= m.rafMedianMs &&
        m.jsHeapBytes > 0,
      "telemetry",
    );
  }
  return {
    source: regular.sha256,
    star: 1,
    walkM: b.walkM,
    restoreMm: [u.restoreErrorMm, c.restoreErrorMm],
    label,
    changedCamera:
      "Not a matched benchmark. Different player poses and shared-load software rendering.",
    grassland: v.runs.map((r) => ({
      phase: r.phase,
      bootMs: r.bootMs,
      ...r.metrics,
    })),
  };
}
function crossing(v) {
  assert.equal(v.status, "PASS scoped browser import and round trip only");
  assert.equal(v.old, identity.old.sha256);
  assert.equal(v.upstream, build.upstream);
  assert.equal(v.endpoint, build.activation);
  const { worldZ, reference, offset } = surveyZ(build);
  assert.equal(v.zReferenceM, reference);
  assert.equal(v.meadowOriginZM, offset);
  assert.deepEqual(v.web, build.web, "stale boundary");
  assert.deepEqual(
    v.phases.map((r) => r.phase),
    ["B24-import", "overlay-entry", "overlay-resume", "B24-roundtrip"],
  );
  const [seed, u, c, b] = v.phases;
  assert(sha(seed.importSha256) && sha(seed.originalBackupSha256), "import");
  let previous = proof(build.upstream, "checks/v01-f/private/seam.json").runs[0]
    .position;
  for (const [i, q] of v.phases.entries()) {
    const regionBefore = i === 2 ? creek : old,
      regionAfter = i === 1 ? creek : old,
      overlay = i === 1 || i === 2;
    assert(
      q.start.region === regionBefore &&
        q.end.region === regionAfter &&
        q.start.layer === "L0" &&
        q.end.layer === "L0",
      "boundary path",
    );
    assert(
      q.preImportBackupUnchanged === true && sha(q.exportSha256),
      "backup",
    );
    assert(
      q.localResources === (overlay ? 38 : 0) &&
        q.metadataGETs === (overlay ? 1 : 0) &&
        q.settings === (overlay ? label : undefined),
      "combined variant",
    );
    assert(
      Math.abs(q.restoreMm - d(q.start, previous) * 1e3) <= 0.00051 &&
        d(q.start, previous) < 0.05,
      "seam restore",
    );
    assert(
      q.startZM === worldZ(q.start) &&
        q.endZM === worldZ(q.end) &&
        Math.abs(q.endZM - reference) < 1,
      "export frame",
    );
    if (overlay)
      assert(
        q.crossing.region === regionAfter &&
          q.crossing.layer === "L0" &&
          q.crossingZM === worldZ(q.crossing) &&
          q.crossTrackM === Math.abs(q.crossingZM - reference) &&
          q.crossTrackM < 1,
        "world transverse",
      );
    previous = q.end;
  }
  assert(
    u.start.xyz[0] < 248 &&
      u.end.xyz[0] > 248 &&
      u.end.xyz[0] < 261 &&
      c.start.xyz[0] > 248 &&
      c.end.xyz[0] < 248 &&
      c.end.xyz[0] > 235 &&
      b.end.xyz[0] < 248,
    "crossing",
  );
  return {
    source: edge.sha256,
    importBackup: "unchanged",
    crossedXmeters: [
      u.start.xyz[0],
      u.end.xyz[0],
      c.start.xyz[0],
      c.end.xyz[0],
    ],
    restoredMm: v.phases.map((x) => x.restoreMm),
    maxDriftZmm: Math.max(u.crossTrackM, c.crossTrackM) * 1e3,
    returnOnly:
      "Old version replayed only AFTER returning to the old meadow; not an Android downgrade.",
  };
}
function map(v) {
  assert.equal(v.harnessCommit, diag);
  assert.equal(
    v.harness,
    "b7fdf303fd41c07e5d0802667f508f2092b4714aa9d0e425e19dc50eea66bab7",
  );
  assert(
    v.donor === build.upstream &&
      v.control === build.control &&
      v.metadataSource === identity.probe.sha256,
  );
  const t = v.trace;
  assert.deepEqual(t.payload, build.web, "stale map");
  assert(
    t.entry === build.activation &&
      t.status === "PASS scoped WebGL only" &&
      t.lane === "quick" &&
      t.runs.length === 1,
  );
  const [r] = t.runs;
  assert(
    r.boot.ready &&
      r.boot.noDebug &&
      r.boot.trialFree &&
      r.boot.webgl &&
      r.privateFiles === 38 &&
      r.errors.length === 0 &&
      r.metadataGETs === 1,
    "boot",
  );
  assert(r.observer === "detached 1:1 RGBA, exact SHA-256");
  for (const rows of [r.radar, r.atlas]) {
    assert.deepEqual(
      rows.map((q) => q.id),
      ["cw-home", "cw-loft", "cw-store", "cw-shop", "cw-inn"],
    );
    for (const [i, q] of rows.entries())
      assert(
        q.found === i < 2 &&
          q.found === q.expected &&
          q.found === (q.rgba.join(",") === "184,105,81,255"),
        "wrong map anchor",
      );
  }
  assert(r.whole.all && r.old.old && !r.pan.all && r.zoom.less && !r.zoom.all);
  assert(
    new Set([r.whole, r.old, r.pan, r.zoom].map((x) => x.pixels)).size === 4,
  );
  assert(sha(r.zoom.pixels) && r.direct.pixels === r.zoom.pixels, "RGBA");
  assert(
    sha(r.images["atlas-direct.png"]) &&
      r.images["atlas-direct.png"] === r.images["atlas-reference.png"],
    "PNG",
  );
  const ends = r.events.filter((e) => e[0] === "atlas" && e[1] === "pointerup");
  const taps = r.events.filter(
    (e) => e[0] === "chartIn" && e[1] === "pointerdown",
  );
  assert(
    r.events.every((e) => e.at(-1) === true) &&
      ends.length === 3 &&
      taps.length === 2,
    "untrusted input",
  );
  assert(
    ends.every((e) => e[2] === ends[0][2] && e[3] === ends[0][3]),
    "unequal pan",
  );
  assert(
    r.rawGapMs === taps[1][5] - ends[2][5] &&
      r.rawGapMs >= 0 &&
      r.rawGapMs <= 160 &&
      r.delayedGapMs === taps[0][5] - ends[1][5] &&
      r.delayedGapMs > 160,
    "timing",
  );
  assert(
    r.pre.region === creek &&
      r.post.region === creek &&
      d(r.pre, r.post) < 0.05,
    "chart changed position",
  );
  return {
    source: chart.sha256,
    positiveAnchors: 2,
    negativeAnchors: 3,
    radarAndAtlas: true,
    rapidGapMs: r.rawGapMs,
    controlGapMs: r.delayedGapMs,
    rgba: r.zoom.pixels,
    png: r.images["atlas-direct.png"],
    postCloseErrorMm: d(r.pre, r.post) * 1000,
  };
}
const prepared = {
  regular: playback(regular.data),
  boundary: crossing(edge.data),
  map: map(chart.data),
};
const negatives = [];
function reject(input, verify, edit, error) {
  const x = structuredClone(input.data);
  edit(x);
  assert.throws(() => verify(x), error);
  negatives.push(error.source);
}
reject(
  { data: identity },
  identityCheck,
  (x) => (x.probe.applicationId = "art.windstars.realm.official"),
  /wrong package/,
);
reject(
  { data: identity },
  identityCheck,
  (x) => (x.probe.versionCode = 24),
  /upgrade code/,
);
reject(
  { data: identity },
  identityCheck,
  (x) => (x.old.singleCertificateSha256 = "0".repeat(64)),
  /wrong signer/,
);
reject(
  edge,
  crossing,
  (x) => (x.phases[1].crossingZM -= 115),
  /world transverse/,
);
reject(regular, playback, (x) => (x.payload.sha256 = "stale"), /stale Web/);
reject(
  regular,
  playback,
  (x) => (x.runs[2].persistedStarCount = 0),
  /old progress/,
);
reject(
  regular,
  playback,
  (x) => (x.runs[1].settings = "版本 0.4.0 · B24"),
  /metadata/,
);
reject(
  edge,
  crossing,
  (x) => (x.phases[2].preImportBackupUnchanged = false),
  /backup/,
);
reject(
  edge,
  crossing,
  (x) => (x.phases[2].start.xyz[0] += 0.1),
  /seam restore/,
);
reject(
  chart,
  map,
  (x) => (x.trace.runs[0].direct.pixels = "different"),
  /RGBA/,
);
reject(
  chart,
  map,
  (x) =>
    (x.trace.runs[0].atlas[4].expected = x.trace.runs[0].atlas[4].found = true),
  /wrong map anchor/,
);
reject(
  chart,
  map,
  (x) => x.trace.runs[0].events[0].splice(-1, 1, false),
  /untrusted input/,
);
reject(chart, map, (x) => (x.trace.runs[0].rawGapMs = 161), /timing/);
const sourceAudit = proof(build.control, "checks/b25/sources.json");
assert.equal(summary.contract.manifest, sourceAudit.manifest);
assert.equal(sourceAudit.inspectScope, summary.contract.scope);
assert.equal(sourceAudit.files, 38);
assert(
  sourceAudit.approval === "HOLD" &&
    sourceAudit.originalNoticesVerified === true &&
    sourceAudit.gReleaseAllowed === false &&
    sourceAudit.bytes === summary.contract.bytes,
  "local-only authorization",
);
assert(
  summary.admission === "HOLD" &&
    summary.contract.admission === "HOLD" &&
    !summary.dev &&
    summary.origin === build.activation &&
    summary.mode === "production" &&
    summary.loads === 1 &&
    summary.embedded === build.districts &&
    summary.baseline === identity.probe.forgeDigest,
  "scope",
);
assert(
  build.storageTests === 21 &&
    build.typecheck &&
    build.unchangedFromF === 67 &&
    build.linkedSceneImportOnly,
  "projection",
);
for (const [i, key] of ["b", "g"].entries()) {
  const { archive, licenseSha256, provenanceSha256, admission } =
    sourceAudit.declarations[i];
  assert.deepEqual(summary.contract[key], {
    archive,
    license: licenseSha256,
    provenance: provenanceSha256,
  });
  assert.equal(admission, "HOLD");
}
assert.equal(
  hash(
    JSON.stringify(
      inventory
        .filter((r) => r.name.startsWith("v01f/"))
        .map(({ name, sha256, bytes }) => [name, sha256, bytes]),
    ),
  ),
  sourceAudit.assetsSha256,
);
const fBase = proof(build.upstream, "checks/v01-f/private/unsigned-web.json");

const f05c = "4190857bbff8c97d56f05f3bc74bb2abba9ef8df";
function pairedControl() {
  const path = "checks/v01-f/private/";
  const a = proof(f05c, path + "paired.json"),
    fast = proof(f05c, path + "quick.json");
  assert.deepEqual(proof(f05c, path + "unsigned-web.json"), fBase);
  for (const q of [a, fast]) {
    assert.deepEqual(q.payload, fBase.web);
    assert(
      q.status === "PASS scoped WebGL only" && q.entry === build.activation,
    );
  }
  assert.deepEqual(a.control, { ...measuredB24, apk: anchor.sha256 });
  assert.deepEqual(
    a.runs.map((q) => q.key),
    ["b24-control", "f05-control"],
  );
  assert.deepEqual(a.runs[0].position, a.runs[1].position);
  assert.equal(
    fast.runs[0].direct.pixels,
    prepared.map.rgba,
    "upstream pixel mismatch",
  );
  const rows = a.runs.map((q, i) => {
    assert(
      q.profile.dt.length === 24 &&
        !q.profile.contextLost &&
        q.errors.length === 0 &&
        q.privateFiles === (i ? 38 : 0),
    );
    const s = q.samples.at(-1);
    assert.equal(s.label, "static");
    const [, draw, tri, bodies, colliders] = s.perf.match(
      /(\d+) 次绘制\s+(\d+) 三角面\s+(\d+) 刚体\s+(\d+) 碰撞体/,
    );
    return {
      variant: q.key,
      privateFiles: q.privateFiles,
      drawCalls: +draw,
      triangles: +tri,
      bodies: +bodies,
      colliders: +colliders,
      heapBytes: s.memory,
      rafMs: q.profile.rafMs,
    };
  });
  return {
    source: f05c,
    control: a.control,
    web: a.payload,
    position: a.runs[0].position,
    separationMm: a.paired.separationMm,
    rows,
    scope:
      "F controls, not the combined UI build: old meadow pose, 24 SwiftShader RAFs, final static HUD counters (not averages); no Android timing inference.",
  };
}
const fControl = pairedControl();
const oldBytes = measuredB24.bytes;
const report = {
  schema: "windstars.b25.combined-web-evidence/1",
  source: build.upstream,
  control: build.control,
  diagnostics: diag,
  web: build.web,
  uncompressedBytes: {
    b24: oldBytes,
    f05a: fBase.web.bytes,
    vsB24: build.web.bytes - oldBytes,
    vsF05a: build.web.bytes - fBase.web.bytes,
  },
  prepared,
  negatives,
  sameSignerReadiness,
  fControl,
  gates: {
    bAndG: summary.contract.admission,
    scope: summary.contract.scope,
    acceptance: summary.admission,
    release: "HOLD",
  },
  limits: [
    "No candidate signer or install; Android device, performance budget and user save NOT RUN.",
    "Web replay includes 38 local-only B/G resources at old-region cold start. Local testing permission does not imply runtime admission.",
    "Not a complete village or original-world or water regression. No track or vehicle included.",
  ],
};
console.log(JSON.stringify(report, null, 2));
process.exitCode = 2;
