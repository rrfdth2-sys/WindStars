/** Verify candidate decisions per packaged *file*. A local test decision does
 * not approve general assets, install, signing, or distribution. */
import assert from "node:assert/strict";
import { join } from "node:path";
import { hash, read, proof, verifyReview } from "./b25-stage-lock.mjs";
assert.equal(
  process.argv.length,
  3,
  "usage: node tests/b25-item-review.mjs <frozen-stage>",
);
const { build, summary, inventory, newRoot } = verifyReview(process.argv[2]);
const matrixRev = "9b527091cad9c3e754a31c839ff50e0ec7e6e7be",
  coldRev = "b383e7862c7999bf2a6c10c7e1097657a8f8811d";
const baseline = proof(matrixRev, "checks/b25/release-blockers.json");
const { refs } = baseline,
  f = refs.f05c,
  g = refs.g14,
  b = refs.b11;
const candidate = inventory.filter((x) => x.name.startsWith("v01f/"));
assert.deepEqual(
  candidate,
  baseline.scope.map((x) => ({
    name: x.file,
    bytes: x.bytes,
    sha256: x.sha256,
  })),
);
assert.deepEqual(build.web, baseline.web);
const donor = (p) => proof(f, "checks/v01-f/" + p + ".json");
const support = donor("lots/settlement"),
  mounting = donor("lots/mount"),
  rooms = donor("private/rooms"),
  b11 = donor("private/b11"),
  field = donor("private/field"),
  decode = donor("private/b11-decode");
const cold = proof(coldRev, "checks/b25/rendered-restore.json");
assert.equal(cold.status, "PASS observed cases; release HOLD");
assert.equal(cold.composition.thresholdCandidateInBuild, false);
assert.deepEqual(cold.payload, build.web);
const placement = proof(g, "checks/v01g/garden-host.json");
const provenance = proof(g, "checks/v01g/private-budget.json");
const bOrigin = proof(b, "checks/v01b/provenance.json");
const a = proof(matrixRev, "checks/b25/sources.json");
const ps = a.declarations;
assert(
  ps.every(
    (x) =>
      x.admission === "HOLD" &&
      x.declaration === "CC0-1.0 / WindStars internal",
  ),
);
assert(
  a.originalNoticesVerified &&
    !a.gReleaseAllowed &&
    summary.contract.admission === "HOLD",
);
assert.deepEqual(
  ps.map((x) => x.archive),
  [bOrigin.archiveSha256, provenance.source.sha256],
);
assert.equal(placement.snapshot, provenance.snapshot);
assert.equal(placement.garden.objects, 33);
assert.equal(placement.garden.result.delta, 0);
assert.equal(placement.garden.result.stats.steps, 387);
assert(
  placement.garden.info.staticError < 0.00002 &&
    placement.garden.info.cropBoxes === 5,
);
assert.equal(placement.garden.info.counters.contactless, 3);
assert.equal(field.status, "PASS scoped WebGL only");
assert.deepEqual(
  field.runs.map((q) => q.key),
  ["gate", "bridge"],
);
assert(field.runs.every((q) => q.privateFiles === 38 && q.errors.length === 0));
assert.equal(rooms.status, "PASS scoped WebGL only");
assert.deepEqual(field.payload, rooms.payload);
assert.equal(support.pair, summary.extension);
assert.equal(mounting.colliders, 76);
assert.equal(b11.status, "PASS scoped only");
assert.equal(decode.result.proof.after.atlas.decoded, 5);
assert.equal(decode.result.proof.after.atlas.bound, 5);
const gManifestFile = "v01f/g/" + provenance.snapshot + ".json";
const snapshot = JSON.parse(read(join(newRoot, gManifestFile)));
assert(Object.values(snapshot.models).every((m) => m.approved === false));
assert(
  snapshot.state === "HOLD" &&
    snapshot.instances.length === 14 &&
    Object.keys(snapshot.models).length === 12,
);
const instanceById = new Map(snapshot.instances.map((q) => [q.instanceId, q]));
const roots = new Map(placement.garden.info.roots.map((q) => [q.id, q]));
const supportFor = (id) => placement.garden.info.survey[id];

function rural(id, type) {
  const v = instanceById.get(id);
  assert(v, "unknown instance " + id);
  const m = snapshot.models[v.modelId];
  assert.equal(m.local.asset_type, type);
  const isCrop = type.startsWith("crop_");
  const collider = m.lods.col.sha256 ?? null;
  if (isCrop) {
    const root = roots.get(id);
    assert(root.count >= 7 && root.miss_m < 0.00001 && root.under_m >= 0);
    assert.equal(!collider, m.params.growth_stage === "seedling");
    return {
      id,
      type,
      anchor: v.position,
      control: "measured bed/root contact",
      contactSamples: root.count,
      penetrationM: root.under_m,
      missM: root.miss_m,
      collisionGeometry: collider,
      colliderMode: collider
        ? "fixed prop proxy"
        : "explicit no collision for seedling",
    };
  }
  const s = supportFor(id);
  assert(s.n > 0 && s.supports > 0 && s.min >= 0.02 && s.max <= 0.15);
  assert(collider);
  return {
    id,
    type,
    anchor: v.position,
    control: "real ground support, scoped donor fixture",
    supportSamples: s.n,
    supportCount: s.supports,
    buryMinM: s.min,
    buryMaxM: s.max,
    collisionGeometry: collider,
    colliderMode:
      type === "fence_gate"
        ? "hinge-coupled moving gate + static posts"
        : type === "irrigation_trough"
          ? "separate dry channel section; no running water"
          : "fixed scoped structure",
  };
}
const outputs = [];
const fieldInstances = {};
for (const q of baseline.scope) {
  const bytes = read(join(newRoot, q.file));
  assert.equal(hash(bytes), q.sha256);
  assert.equal(bytes.length, q.bytes);
  let lineage, uses, collision, performance, hold;
  if (q.group === "B11") {
    const [usage] = q.sceneUses,
      { lot, slot } = usage;
    const file = bOrigin.files.find((r) => q.file.endsWith("/" + r.candidate));
    assert(file?.candidateSha256 === q.sha256);
    const h = support.homes.find((x) => x.id === lot),
      floor = b11.normal.floors.joint.find((x) => x.id === lot),
      close = rooms.runs.find((x) => x.key === lot);
    assert(
      h.fit.samples > 500 &&
        h.fit.minEmbed > 0 &&
        h.fit.minFreeboard > 0 &&
        h.finish.envelopeUnchanged &&
        h.colliders === 38,
    );
    assert(floor.points > 350 && floor.incorrect === 0 && close.coldMm < 50);
    const edge = lot === "cw-loft";
    const render = cold.runs.find(
      (x) => x.variant === "B25-F05a-version" && x.id === "loft-tread-edge",
    );
    if (edge) assert(render.gateValuesMm.firstExposedBuffer <= 50);
    lineage = {
      original: file.originalSha256,
      derived: q.sha256,
      embeddedMatchedImages: file.pngSha256.length,
    };
    uses = [
      {
        lot,
        slot,
        scaled: 1,
        frontDoor: h.key,
        finishTriangles: h.tris,
        exactScenes:
          "fixed L0 lot only; lower room permitted, no upper loft or furniture claim",
      },
    ];
    collision = {
      role:
        slot === "collision"
          ? "38 mounted components for lot including physical active door"
          : "visual only; paired COL provides physical body",
      lotGroundSamples: h.fit.samples,
      foundationMinEmbedM: h.fit.minEmbed,
      interiorFloorSamples: floor.points,
      maxObservedFloorOffsetMm: floor.maxMm,
      donorNormalColdMm: close.coldMm,
      edgeFirstExposedMm: edge ? render.gateValuesMm.firstExposedBuffer : null,
    };
    performance = {
      measuredTriangles: q.metrics.indexTriangles,
      measuredPrimitives: q.metrics.primitives,
      decodedEmbeddedImages: q.metrics.embeddedImages,
      lod: "lod0 + paired COL only",
      startup: "eager",
      device: "NOT RUN",
    };
    hold = edge
      ? "Retain earlier live/DEV threshold failures outside the controlled public sample; upper storey is not admitted."
      : "Runtime limited to the scoped house; no design-wide approval.";
  } else {
    const file = provenance.files.find((r) => q.file.endsWith("/" + r.file));
    assert(file?.bytes === q.bytes);
    const flags = q.file.endsWith(".png"),
      control = q.file === gManifestFile;
    const roleIds = q.sceneUses.flatMap((s) =>
      (s.ids ?? []).map((id) => [id, s.type]),
    );
    const bound = control
      ? snapshot.instances.map((x) => [
          x.instanceId,
          snapshot.models[x.modelId].local.asset_type,
        ])
      : Array.from(new Map(roleIds));
    uses = bound.map(([id, type]) => rural(id, type));
    assert(uses.length > 0);
    if (flags)
      assert(q.metrics.pixels.join(",") === "128,128" && file.original);
    lineage = {
      sourceDeclaration: provenance.source.version,
      hash: q.sha256,
      original: file.original ?? null,
      transformation: flags
        ? "exact original PNG"
        : "hashed derived model or manifest",
    };
    collision = {
      fileRole: control
        ? "schema closure, not a body"
        : flags
          ? "texture only, no body"
          : q.sceneUses.every((x) => x.slot === "col")
            ? "scoped collider proxy"
            : "visual only; collision comes from paired asset or documented none",
      slots: q.sceneUses.map((x) => x.slot),
      boundCount: uses.length,
    };
    performance = {
      indices: q.metrics.indexTriangles ?? null,
      pixels: q.metrics.pixels ?? null,
      lod:
        flags || control
          ? "shared dependency"
          : Array.from(new Set(q.sceneUses.map((x) => x.slot))),
      sharedDecodePixels: flags ? 128 * 128 : null,
      device: "NOT RUN",
      startup: "eager in exact F05",
    };
    hold = uses.some((x) => x.type === "irrigation_trough")
      ? "Dry channel section only; G13 unresolved supply and missing live hydrology."
      : "Scope-limited field gate/plant/bed use only; not whole-package or field operating approval.";
  }
  if (q.group === "G12")
    for (const u of uses) {
      if (fieldInstances[u.id]) assert.deepEqual(fieldInstances[u.id], u);
      else fieldInstances[u.id] = u;
    }
  outputs.push({
    file: q.file,
    sha256: q.sha256,
    bytes: q.bytes,
    origin: q.group,
    lineage,
    uses: q.group === "G12" ? uses.map((u) => u.id) : uses,
    collision,
    performance,
    decision: {
      packagingInspection: "Allowed as exact local unsigned test input only",
      installAndDistribution: "HOLD",
      why: hold,
    },
  });
}
assert.equal(outputs.length, 38);
assert.equal(new Set(outputs.map((x) => x.file)).size, 38);
assert.deepEqual(outputs.filter((x) => x.file.startsWith("v01f/b/")).length, 4);
assert.equal(
  outputs.reduce((n, r) => n + r.bytes, 0),
  767702,
);
console.log(
  JSON.stringify({
    schema: "windstars.b25.candidate-use-decision/1",
    refs: { matrixRev, coldRev, ...refs },
    web: build.web,
    reportScope:
      "All 38 sealed files checked individually against their actual use. Physical evidence is either disclosed donor scoped testing or combined render proof, not general release approval.",
    integrity:
      "38 file reads, exact byte count and SHA-256 equality, no new approvals or renamed asset IDs",
    origins: { B11: ps[0], G12: ps[1] },
    fieldInstances,
    formalRelease: "HOLD",
    runtimeAdmission: "HOLD",
    externalAssetDistribution: false,
    fieldMeasured: {
      snapshot: placement.snapshot,
      structuredSupports: 6,
      measuredRoots: 8,
      steps: 387,
      netReleaseColliders: 0,
      testedSharedPngDecodes: 5,
      maxSharedDecodeBytes: 327680,
      gpuReality: "NOT RUN",
    },
    atlas: decode.result.proof.after.atlas,
    limits: [
      "Game/platform build approval is separate. Do not set approved or releaseAllowed.",
      "Bytes, geometry indices and controlled browser draws are not Android peak GPU/CPU or frame-time evidence.",
      "No dry-field item is evidence for operating irrigation; no cabin is evidence for the upper loft or cabinet.",
    ],
    items: outputs,
  }),
);
