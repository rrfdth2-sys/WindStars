/**
 * Read-only release-blocker inventory for the exact B25 F05a + version stage.
 * Reuses sealed Web and existing game receipts; does not build, install,
 * sign, change approval, read any save or export any candidate resource.
 */
import assert from "node:assert/strict";
import { accessSync, constants, existsSync } from "node:fs";
import { delimiter, dirname, join } from "node:path";
import { execFileSync } from "node:child_process";
import { hash, read, proof, verifyReview } from "./b25-stage-lock.mjs";

assert.equal(
  process.argv.length,
  3,
  "usage: node tests/b25-release-blockers.mjs <verified-stage-id>",
);
const { build, summary, inventory, newRoot } = verifyReview(process.argv[2]);
const refs = {
  rc: "852a534c85eeaccf4b0b498735b5eea0bec652d2",
  f05c: "4190857bbff8c97d56f05f3bc74bb2abba9ef8df",
  f07: "3fb4e2d886461f02ca77559f4eba2f298baa86ec",
  b11: "127248549f710fa26256dda568e2b1487cee5792",
  g14: "ac4bee6b66ffbe449e7e4502fddafd30b0adda85",
  e10b: "f2d695ef7d68a0428661fa8247d57e0a26652a4d",
};
const rp = (ref, p) => execFileSync("git", ["show", ref + ":" + p]);
const rawB = rp(refs.b11, "checks/v01b/provenance.json");
const rawG = rp(refs.g14, "checks/v01g/private-budget.json");
const b = JSON.parse(rawB),
  g = JSON.parse(rawG),
  { contract } = summary;
const rc = proof(refs.rc, "checks/b25/f05a-joint-review.json");
const source = proof(refs.rc, "checks/b25/sources.json");
const licensed = (c, b, g) => {
  assert.equal(b.admission, "HOLD", "B scope");
  assert(g.status === "HOLD" && g.releaseAllowed === false, "G scope");
  assert(
    c.admission === "HOLD" &&
      c.scope === "Local unsigned packaging tests only, no public release",
    "private scope",
  );
};
licensed(contract, b, g);
assert.equal(hash(rawB), contract.b.provenance);
assert.equal(hash(rawG), contract.g.provenance);
assert.equal(g.source.sha256, contract.g.archive);
assert.equal(b.archiveSha256, contract.b.archive);
assert.equal(b.licenseSha256, contract.b.license);
assert.equal(g.source.licenseSha256, contract.g.license);
assert(
  source.originalNoticesVerified &&
    source.approval === "HOLD" &&
    !source.gReleaseAllowed,
);
assert.deepEqual(build.web, rc.web);
assert.equal(rc.gates.release, "HOLD");
assert.equal(rc.sameSignerReadiness.actualSignerMatch, "NOT RUN");
assert.equal(summary.type, "OFFLINE_UNSIGNED_WEB_ONLY");

const fmt = /\.([a-z]+)$/;
const closure = (rows, b, g) => {
  const x = [
    ...b.files.map((f) => ({
      name: "v01f/b/" + f.candidate,
      bytes: f.bytes,
      sha256: f.candidateSha256,
    })),
    ...g.files.map((f) => ({
      name: "v01f/g/" + f.file,
      bytes: f.bytes,
      sha256: f.file.split(".")[0],
    })),
  ].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  assert(
    rows.length === 38 && new Set(rows.map((r) => r.name)).size === 38,
    "private file count",
  );
  assert.deepEqual(rows, x, "private closure mismatch");
  assert.equal(
    hash(JSON.stringify(rows.map((r) => [r.name, r.sha256, r.bytes]))),
    source.assetsSha256,
  );
};
const rows = inventory.filter((r) => r.name.startsWith("v01f/"));
closure(rows, b, g);
const bytes = new Map(rows.map((r) => [r.name, read(join(newRoot, r.name))]));
for (const r of rows) assert.equal(hash(bytes.get(r.name)), r.sha256);

const decodeGlb = (raw) => {
  assert.equal(raw.subarray(0, 4).toString(), "glTF");
  assert.equal(raw.readUInt32LE(4), 2);
  assert.equal(raw.readUInt32LE(8), raw.length);
  assert.equal(raw.subarray(16, 20).toString(), "JSON");
  const doc = JSON.parse(raw.subarray(20, 20 + raw.readUInt32LE(12)));
  assert.equal(doc.asset.copyright, b.embedded.copyright);
  assert(doc.buffers.every((x) => x.uri === undefined));
  const primitives = doc.meshes.flatMap((m) => m.primitives);
  const indexTriangles = primitives.reduce((n, p) => {
    assert.equal(p.mode ?? 4, 4);
    const v = doc.accessors[p.indices ?? p.attributes.POSITION].count;
    assert(v > 0 && v % 3 === 0);
    return n + v / 3;
  }, 0);
  const images = doc.images ?? [];
  const textureMembers = images
    .filter((x) => x.uri !== undefined)
    .map((x) => {
      assert(/^\.\.\/textures\/[a-f0-9]{64}\.png$/.test(x.uri));
      return x.uri.split("/").at(-1);
    });
  return {
    indexTriangles,
    primitives: primitives.length,
    embeddedImages: images.length - textureMembers.length,
    textureMembers,
  };
};
const pngPixels = (raw) => {
  assert.equal(raw.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  assert.equal(raw.subarray(12, 16).toString(), "IHDR");
  return [raw.readUInt32BE(16), raw.readUInt32BE(20)];
};
const member = "v01f/g/" + g.snapshot + ".json";
const batch = JSON.parse(bytes.get(member));
function fieldUses(batch, g) {
  assert(
    batch.state === "HOLD" &&
      batch.source.sha256 === contract.g.archive &&
      batch.source.licenseSha256 === contract.g.license,
    "field scope",
  );
  assert.equal(batch.district, "creekwind");
  assert.equal(batch.instances.length, 14);
  assert.equal(Object.keys(batch.models).length, 12);
  const byFile = new Map(),
    map = (file, o) => byFile.set(file, [...(byFile.get(file) ?? []), o]);
  let seedlings = 0;
  for (const m of g.models) {
    const d = batch.models[m.modelId],
      type = m.type;
    assert(d.approved === false, "field model admission");
    assert(d.upstreamId === m.upstreamId && d.local.asset_type === type);
    const ids = batch.instances
      .filter((q) => q.modelId === m.modelId)
      .map((q) => q.instanceId);
    assert.deepEqual([...ids].sort(), [...m.instances].sort());
    for (const role of ["lod0", "lod1", "col"]) {
      if (role === "lod1" && !type.startsWith("crop_")) continue;
      const l = d.lods[role];
      if (!l.sha256) {
        assert(
          role === "col" &&
            m.col === null &&
            d.params.growth_stage === "seedling" &&
            l.mode === "none",
          "missing structure collider",
        );
        seedlings++;
        continue;
      }
      const f = l.sha256 + ".glb";
      assert.equal(f, m[role]);
      assert(bytes.has("v01f/g/" + f), "missing field mesh");
      const usage = { type, slot: role, ids, adaptation: m.adaptation };
      map(f, usage);
      for (const tex of l.textures) {
        const png = tex + ".png";
        assert(bytes.has("v01f/g/" + png), "missing dependent texture");
        map(png, { ...usage, through: f });
      }
    }
  }
  assert.equal(seedlings, 3);
  assert.equal(byFile.size, 33);
  return byFile;
}
const uses = fieldUses(batch, g);
const evaluateG = (valid, q) => {
  assert.equal(valid.indexTriangles, q.indexTriangles, "G mesh triangles");
  assert.deepEqual(
    [...valid.textureMembers].sort(),
    [...q.textures].sort(),
    "G texture closure",
  );
  assert.equal(valid.embeddedImages, 0);
};
const scope = rows.map(({ name, bytes: sourceBytes, sha256 }) => {
  const file = name.split("/").at(-1);
  const group = name.startsWith("v01f/b/") ? "B11" : "G12";
  const ext = fmt.exec(file)[1],
    raw = bytes.get(name);
  let metrics =
    ext === "glb"
      ? decodeGlb(raw)
      : ext === "png"
        ? { pixels: pngPixels(raw) }
        : {};
  let sceneUses, gates;
  if (group === "B11") {
    const lot = file.includes("_loft_") ? "cw-loft" : "cw-home";
    const slot = file.endsWith("_col.glb") ? "collision" : "visual";
    const p = b.files.find((q) => q.candidate === file);
    assert.equal(metrics.embeddedImages, p.pngSha256.length);
    assert.equal(metrics.textureMembers.length, 0);
    sceneUses = [{ lot, slot }];
    gates = [
      "asset-admission",
      "b11-housing",
      slot === "collision" ? "bearing-door-cold" : "housing-render-budget",
    ];
  } else {
    const p = g.files.find((q) => q.file === file);
    if (ext === "glb") evaluateG(metrics, p);
    if (ext === "png") assert.deepEqual(metrics.pixels, p.pixels);
    if (ext === "json") {
      assert.equal(name, member);
      sceneUses = [
        { slot: "whole field manifest", instances: 14, modelDefinitions: 12 },
      ];
    } else sceneUses = uses.get(file);
    assert(sceneUses?.length, "unused G file");
    gates = [
      "asset-admission",
      "g12-field",
      ext === "png" ? "decoded-residency" : "field-render-collision",
    ];
    if (sceneUses.some((s) => s.type === "irrigation_trough"))
      gates.push("dry-only");
    if (sceneUses.some((s) => s.type === "fence_gate"))
      gates.push("gate-physics");
  }
  return {
    file: name,
    group,
    sha256,
    bytes: sourceBytes,
    metrics,
    sceneUses,
    gates,
    release: "HOLD",
  };
});

const f = proof(refs.f05c, "checks/v01-f/private/unsigned-web.json");
assert.equal(f.web.sha256, rc.fControl.web.sha256);
execFileSync(
  "git",
  [
    "diff",
    "--exit-code",
    build.upstream,
    refs.f05c,
    "--",
    "src",
    "studio",
    "tools",
    "index.html",
    "vite.config.ts",
  ],
  { stdio: "ignore" },
);
const code = rp(build.upstream, "src/main.ts").toString();
assert(
  code.indexOf(".mountSettlement(scene") > 0 &&
    code.indexOf(".mountSettlement(scene") <
      code.indexOf("world.restore(book.data.position)"),
  "root boot ordering",
);
const broken = proof(refs.f05c, "checks/v01-f/private/missing.json");
assert.deepEqual(broken.payload, f.web);
assert.deepEqual(
  broken.runs.map((q) => [q.key, q.rejected]),
  [
    ["absent-b", true],
    ["absent-g", true],
  ],
);
const proximity = proof(refs.f07, "checks/v01-f/proximity/continuous-r1.json");
assert.equal(proximity.status, "HOLD");
assert.deepEqual(proximity.previous, f.web);
assert.equal(proximity.control.sha256, rc.fControl.control.sha256);
assert.equal(proximity.control.apk, rc.sameSignerReadiness.reference.sha256);
const stop = JSON.parse(proximity.failed.split("Missed endpoint ")[1]);
const warmLane = proof(
  refs.f07,
  "checks/v01-f/proximity/continuous-r1-motion.json",
).cases.find((r) => r.id === "f06-without-break");
assert(warmLane.allPrivateRequests === 38 && warmLane.privateAfterCold === 38);
assert.equal(stop.tag, "prefetch strip");
assert(stop.error > 0.255 && proximity.runs[1].privateFiles === 38);
const failure = proof(refs.b11, "checks/v01b/joint-step-hold.json");
assert.equal(failure.status, "HOLD");
const threshold = JSON.parse(failure.error);
assert(threshold.restoreMm > 50);
const floor14 = proof(refs.g14, "checks/v01g/floor-summary.json");
assert(
  floor14.admission === "HOLD" &&
    !floor14.runtimeChanged &&
    /not reproduced is not fixed/.test(floor14.previousFailure),
);
const irrigation = proof(refs.g14, "checks/v01g/water-options.json");
assert(
  irrigation.admission === "HOLD" &&
    irrigation.waterTransfer === "NOT RUN" &&
    irrigation.high.evenIdealVelocityHeadDeficit_m > 0 &&
    irrigation.relocation.counts.centerBelowBedWindow === 0,
);

const native = proof(refs.rc, "src/resources/e09-data.json");
const e09 = Object.values(native)
  .flatMap((q) => q.models)
  .filter((q) => q.approved);
const e10 = proof(refs.e10b, "src/resources/e10b-approved.json").rows;
assert.equal(e09.length, 15);
assert.equal(e10.length, 68);
assert(
  e10.every((r) =>
    ["mount-decor", "floor-decor", "solid-offpath"].includes(r.role),
  ),
);
const knownFences = e09.filter((r) => r.name.includes("Fence"));
assert.deepEqual(
  knownFences.map((r) => r.name),
  ["Prop_WoodenFence_Single"],
);
const facade = e10
  .filter((r) => r.id.startsWith("qtn:village:"))
  .map((r) => ({ id: r.id, role: r.role, scope: r.approval.scope }));
assert(
  facade.some((r) => r.id.endsWith("DoorFrame_Flat_WoodDark")) &&
    facade.every((r) => r.role !== "functional"),
);
const negative = [];
function fails(name, fn, pattern) {
  assert.throws(fn, pattern);
  negative.push(name);
}
fails("drop file", () => closure(rows.slice(1), b, g), /private file count/);
fails(
  "swap B file identity",
  () =>
    closure(
      rows.map((q, i) => (i === 0 ? { ...q, sha256: rows[1].sha256 } : q)),
      b,
      g,
    ),
  /private closure mismatch/,
);
fails(
  "promote G budget",
  () => licensed(contract, b, { ...g, releaseAllowed: true }),
  /G scope/,
);
fails(
  "promote F boundary",
  () => licensed({ ...contract, scope: "owner deliverable" }, b, g),
  /private scope/,
);
const mutated = structuredClone(batch);
mutated.models[g.models[0].modelId].approved = true;
fails("promote G model", () => fieldUses(mutated, g), /field model admission/);
const fake = structuredClone(batch);
fake.models[g.models[0].modelId].lods.lod0.textures = ["f".repeat(64)];
fails(
  "unregistered dependent atlas",
  () => fieldUses(fake, g),
  /missing dependent texture/,
);

const executable = (p) => {
  try {
    accessSync(p, constants.X_OK);
    return true;
  } catch {
    return false;
  }
};
const sdk = [
  process.env.BUILD_TOOLS_DIR && dirname(dirname(process.env.BUILD_TOOLS_DIR)),
  process.env.ANDROID_HOME,
  process.env.ANDROID_SDK_ROOT,
  "/opt/android-sdk",
  "/opt/android",
  "/usr/lib/android-sdk",
  "/usr/local/lib/android/sdk",
].filter(Boolean);
const available = (tool, subdir) =>
  [
    ...(process.env.PATH ?? "")
      .split(delimiter)
      .filter(Boolean)
      .map((p) => join(p, tool)),
    ...sdk.map((p) => join(p, subdir, tool)),
  ].some(executable);
const tests = {
  buildTools: ["aapt2", "d8", "zipalign", "apksigner"].every(
    (x) =>
      process.env.BUILD_TOOLS_DIR &&
      executable(join(process.env.BUILD_TOOLS_DIR, x)),
  ),
  androidJar: !!(
    process.env.ANDROID_JAR && existsSync(process.env.ANDROID_JAR)
  ),
  adb: available("adb", "platform-tools"),
  emulator: available("emulator", "emulator"),
  sdkManager: available("sdkmanager", "cmdline-tools/latest/bin"),
  systemImageDir: sdk.some((p) => existsSync(join(p, "system-images"))),
  kvm: existsSync("/dev/kvm"),
  binder: existsSync("/dev/binder") || existsSync("/dev/binderfs"),
  usbBus: existsSync("/dev/bus/usb"),
  deviceInstall: "NOT RUN",
  androidPerformance: "NOT RUN",
  note: "Capability check in this execution environment, no SDK downloads, adb daemon, device discovery by network, install or native execution. Hardware and registered lab access are separate.",
};
const byGroup = Object.fromEntries(
  ["B11", "G12"].map((id) => {
    const r = scope.filter((q) => q.group === id);
    return [
      id,
      {
        files: r.length,
        bytes: r.reduce((n, q) => n + q.bytes, 0),
        visualAndCollisionIndexTrianglesNotRuntime: r.reduce(
          (n, q) => n + (q.metrics.indexTriangles ?? 0),
          0,
        ),
      },
    ];
  }),
);
assert.deepEqual([byGroup.B11.files, byGroup.G12.files], [4, 34]);
assert.deepEqual([byGroup.B11.bytes, byGroup.G12.bytes], [492868, 274834]);
const out = {
  schema: "windstars.b25.release-blockers/1",
  refs,
  web: build.web,
  status: "HOLD",
  sourceDeclaration: {
    cc0DeclaresProjectUse: true,
    licenseNoticesAndBytes: "VERIFIED",
    independentRightsAdjudication: "NOT RUN",
    runtimeAdmission: "HOLD",
    privateOwnerStagingPermission: "NOT AUTHORIZED",
  },
  byGroup,
  scope,
  negative,
  block: {
    "asset-admission":
      "38 files mapped to local test uses only; approve exact derived files and exact scene placements only after evidence. Do not edit approved/releaseAllowed to make a package.",
    "b11-housing":
      "2 visual + 2 collision files for the two real rooms; validated cold positions do not resolve the retained threshold failure.",
    "bearing-door-cold": {
      thresholdRestoreMm: threshold.restoreMm,
      gateMm: 50,
      knownBadLot: threshold.id,
    },
    "housing-render-budget":
      "Check real art and door sweep, native touch, memory/GPU/lighting and full scene regressions on exact candidate.",
    "g12-field": {
      instances: 14,
      definitions: 12,
      fieldOnlyProof: {
        drawCalls: g.measurement.draws,
        indices: g.measurement.triangles,
        colliders: g.measurement.incrementalColliders,
        decodedPng: [
          g.measurement.decode.before.atlas.decoded,
          g.measurement.decode.after.atlas.decoded,
        ],
      },
      gate: "G9 draw/triangles/decode are scoped; combined scene and device gate required. Not a working farm simulator.",
    },
    "decoded-residency":
      "Texture dimensions and reported G9 shared-decode savings are not Android peak GPU/WebView memory.",
    "field-render-collision":
      "All GLB roles present, support and collider semantics remain limited to existing trial; no global scope.",
    "gate-physics":
      "Only the dry field gate's tested use. Missing assets reject, no silent or static replacement.",
    "dry-only": {
      minimumDeficitWithIdealHeadM:
        irrigation.high.evenIdealVelocityHeadDeficit_m,
      bedWindowSolutions: irrigation.relocation.counts.centerBelowBedWindow,
      pumpMinimumJPerKg: irrigation.pump.minJPerKg,
      liveFlow: "NOT RUN",
    },
    excludedCabinets: {
      inScopeFiles: 0,
      prior: floor14.previousFailure,
      repeatSteps: [floor14.step.routeSteps, floor14.cycle.routeSteps],
      status: "HOLD optional; not required for present two-house scope",
    },
  },
  fallback: {
    approvedE09andE10B: [e09.length, e10.length],
    formalAlternateForHousesAndField: false,
    scopedVillageParts: facade,
    e09Fence: {
      name: knownFences[0].name,
      meaning:
        "static decoration neither equivalent gate nor validated field substitution",
    },
    removedBOrG:
      "F05 production root explicitly rejects missing candidates/screens, does not stage a terrain-only release",
    oldMapZeroLoad: {
      f05CanColdStartWithoutBOrG: false,
      f05RequestedBeforeReady: 38,
      option: "F06 opt-in only",
      F07: {
        oldStartLoads: warmLane.allPrivateRequests - warmLane.privateAfterCold,
        loaded: proximity.runs[1].privateFiles,
        intendedStopX: stop.target[0],
        actualStopX: stop.actual[0],
        errorM: stop.error,
        maxAllowedM: 0.255,
        longVillageReturn: "NOT RUN",
        decision: "HOLD under F07; no default promotion",
      },
    },
  },
  tests,
  gates: {
    privateWebExact: "Scoped evidence, see RC; no new run",
    privateInstallStage:
      "HOLD: exact scope admission, combined route benchmark, approved test host and separate authorization before any signing/installation/delivery",
    formalShip:
      "HOLD: final exact version identity, true same-signer upgrade, OS-level savedata and mobile stress/recovery receipts; no public publication authorized",
  },
};
console.log(JSON.stringify(out, null, 2));
process.exitCode = 2;
