/** Local Android packaging QA; does not install, sign, upload, or give a
 * distribution clearance. Never use a signing key. Only the exact combined
 * production Web bytes after local touch/use review can enter this envelope.
 */
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { hash, json, read, verifyReview } from "./b25-stage-lock.mjs";
import { readBadging, readSignedCert } from "../android/r01/policy.mjs";

const [stage, leg] = process.argv.slice(2);
assert(process.argv.length === 4 && /^[a-z][a-z0-9-]{1,31}$/.test(leg ?? ""));
const pinned = "b383e7862c7999bf2a6c10c7e1097657a8f8811d";
execFileSync("git", ["diff", "--exit-code", pinned, "--", "android"], {
  stdio: "ignore",
});
const { root, newRoot, build, identity, inventory, summary } =
  verifyReview(stage);
const itemFile = join(root, "item-review.json"),
  journeyFile = join(root, "continuous-" + leg + ".json");
const matrix = json(itemFile),
  journey = json(journeyFile);
assert(matrixtest(), "local per-use evidence not complete");
assert(
  read(itemFile).equals(
    execFileSync(process.execPath, ["tests/b25-item-review.mjs", stage]),
  ),
  "stale per-file evidence",
);
assert(
  journey.status === "PASS one continuous production Web journey",
  "continuous path gate not passed",
);
assert.deepEqual(journey.web, build.web);
assert.equal(journey.upstream, build.upstream);
assert.equal(journey.entry, build.activation);
assert.equal(journey.terrain, summary.extension);
assert.equal(journey.privateScope, "LOCAL UNSIGNED ONLY");
assert.equal(journey.requestedPrivateFiles, 38);
assert.deepEqual(
  journey.house.map((r) => [r.id, r.opened, r.walkedThrough, r.closed]),
  [
    ["cw-home", true, true, true],
    ["cw-loft", true, true, true],
  ],
);
assert.deepEqual(
  journey.operations.map((r) => r.label),
  [
    "cw-home open",
    "cw-home close",
    "cw-loft open",
    "cw-loft close",
    "garden gate open",
    "garden gate close",
  ],
);
assert(journey.garden.opened && journey.garden.closed && journey.garden.dry);
assert(
  journey.bridge.deck.xyz[1] > 17.6 &&
    journey.bridge.far.region === "windstars.base.network.creekwind",
);
assert.equal(journey.end.region, "windstars.base.site.meadow");
assert(journey.legs.every((l) => l.endpointM <= l.gateM));
assert(
  journey.trace.actualPathM > 235 &&
    journey.trace.trustedPressAndRelease &&
    journey.trace.maxGapM < 0.85 &&
    journey.trace.disallowedMotion === 0,
);
const raw = read(join(root, "continuous-" + leg + "-trace.json"));
assert.equal(raw.length, journey.trace.bytes);
assert.equal(hash(raw), journey.trace.sha256);
assert.equal(JSON.parse(raw).rows.length, journey.trace.samples);
assert.deepEqual(
  journey.trace.seam.map((q) => q[2]),
  ["溪风村", "风语草原"],
);
function matrixtest() {
  if (
    matrix.formalRelease !== "HOLD" ||
    matrix.runtimeAdmission !== "HOLD" ||
    matrix.externalAssetDistribution !== false ||
    matrix.items.length !== 38
  )
    return false;
  assert.deepEqual(matrix.web, build.web);
  for (const q of matrix.items) {
    assert(
      q.decision.packagingInspection ===
        "Allowed as exact local unsigned test input only",
    );
    assert(q.decision.installAndDistribution === "HOLD");
  }
  assert.deepEqual(
    matrix.items.map((q) => [q.file, q.bytes, q.sha256]),
    inventory
      .filter((r) => r.name.startsWith("v01f/"))
      .map((r) => [r.name, r.bytes, r.sha256]),
  );
  return (
    summary.type === "OFFLINE_UNSIGNED_WEB_ONLY" &&
    summary.contract.scope ===
      "Local unsigned packaging tests only, no public release"
  );
}

const required = (k) => {
  assert(process.env[k], k + " required");
  return resolve(process.env[k]);
};
const jar = required("ANDROID_JAR"),
  ecj = required("ECJ_JAR"),
  sdk = required("BUILD_TOOLS_DIR"),
  ref = required("WS_B24_SIGNED");
assert.equal(hash(read(jar)), identity.sdk.androidJar);
assert.equal(hash(read(ecj)), identity.sdk.ecj);
assert.equal(hash(read(ref)), identity.old.sha256);
assert.equal(
  read(join(sdk, "source.properties"))
    .toString()
    .match(/^Pkg.Revision=(.*)$/m)?.[1],
  identity.sdk.revision,
);
const bin = (n) => join(sdk, n);
const run = (cmd, args, opts = {}) =>
  execFileSync(cmd, args, { encoding: "utf8", ...opts }).trim();
assert.equal(
  readSignedCert(
    run(bin("apksigner"), ["verify", "--verbose", "--print-certs", ref]),
    true,
  ),
  identity.old.singleCertificateSha256,
);

const qa = join(root, "android-local-unsigned-qa");
assert(
  !existsSync(qa) && !existsSync(join(root, "android-local-qa-receipt.json")),
  "A prior QA stage is preserved; do not overwrite.",
);
process.umask(0o077);
mkdirSync(qa, { mode: 0o700 });
const tmp = mkdtempSync(join(qa, ".compile-"));
const profileRoot = join(tmp, "classes");
const output = join(qa, "WindStars-0.4.0-B25-QA-UNSIGNED.apk");
const aligned = join(tmp, "aligned.apk");
try {
  mkdirSync(profileRoot);
  run("java", [
    "-jar",
    ecj,
    "-8",
    "-bootclasspath",
    jar,
    "-d",
    profileRoot,
    "android/Game.java",
  ]);
  const classes = join(profileRoot, "art/windstars/realm");
  run(bin("d8"), [
    "--lib",
    jar,
    "--min-api",
    "26",
    "--output",
    tmp,
    ...readdirSync(classes)
      .filter((n) => n.endsWith(".class"))
      .sort()
      .map((n) => join(classes, n)),
  ]);
  const dex = read(join(tmp, "classes.dex"));
  for (const marker of [
    "getLongVersionCode",
    "getPackageInfo",
    "__windstars_installed_build.json",
  ])
    assert(dex.includes(marker), marker);
  const res = join(tmp, "res.zip"),
    rawApk = join(tmp, "raw.apk"),
    manifest = join(tmp, "AndroidManifest.xml");
  run(bin("aapt2"), ["compile", "--dir", "android/res", "-o", res]);
  const sourceManifest = read("android/AndroidManifest.xml").toString();
  assert(
    sourceManifest.includes('package="art.windstars.realm"') &&
      sourceManifest.includes('android:name=".Game"'),
  );
  writeFileSync(
    manifest,
    sourceManifest
      .replace(
        'package="art.windstars.realm"',
        'package="art.windstars.realm.release"',
      )
      .replace(
        'android:name=".Game"',
        'android:name="art.windstars.realm.Game"',
      ),
    { flag: "wx" },
  );
  run(bin("aapt2"), [
    "link",
    "-I",
    jar,
    "--manifest",
    manifest,
    "--replace-version",
    "--version-code",
    "25",
    "-A",
    newRoot,
    "-o",
    rawApk,
    res,
  ]);
  const utc = { cwd: tmp, env: { ...process.env, TZ: "UTC" } };
  run("touch", ["-t", "200901010000", "classes.dex"], utc);
  run("zip", ["-X", "-q", rawApk, "classes.dex"], utc);
  run(bin("zipalign"), ["-P", "16", "4", rawApk, aligned]);
  run(bin("zipalign"), ["-c", "-P", "16", "4", aligned]);
  run("unzip", ["-t", aligned]);
  const list = run("unzip", ["-Z1", aligned]).split("\n");
  assert.equal(new Set(list).size, list.length);
  assert(
    list.every(
      (x) =>
        /^[a-zA-Z0-9._/-]+$/.test(x) &&
        !x.startsWith("/") &&
        !x.split("/").includes("..") &&
        !x.startsWith("META-INF/"),
    ),
  );
  assert(list.includes("classes.dex"));
  assert.deepEqual(
    list.filter((q) => q.startsWith("assets/")).sort(),
    inventory.map((r) => "assets/" + r.name).sort(),
  );
  for (const r of inventory) {
    const b = execFileSync("unzip", ["-p", aligned, "assets/" + r.name], {
      maxBuffer: 32 * 1024 * 1024,
    });
    assert(
      b.length === r.bytes && hash(b) === r.sha256,
      "embedded hash mismatch " + r.name,
    );
  }
  const info = run(bin("aapt2"), ["dump", "badging", aligned]),
    decoded = readBadging(info);
  assert.deepEqual(decoded, {
    applicationId: "art.windstars.realm.release",
    versionCode: 25,
    versionName: "0.4.0",
    minSdk: 26,
    targetSdk: 35,
    declaresNetwork: false,
  });
  assert.match(
    info,
    /^launchable-activity: name='art\.windstars\.realm\.Game'/m,
  );
  assert.equal(
    run(bin("aapt2"), ["dump", "permissions", aligned]),
    "package: " + decoded.applicationId,
  );
  const check = spawnSync(bin("apksigner"), ["verify", aligned], {
    encoding: "utf8",
  });
  assert.equal(check.status, 1);
  assert.match(check.stderr + check.stdout, /DOES NOT VERIFY/);
  const packed = read(aligned);
  const result = {
    schema: "windstars.b25.local-android-envelope/1",
    scope:
      "Only locally inspect this unsigned APK. Not installable and must not be delivered or released.",
    web: build.web,
    emptyNetworkPermissions: true,
    dexSha256: hash(dex),
    exactEntry: build.activation,
    certificate: {
      referenceB24: identity.old.singleCertificateSha256,
      candidate: "UNSIGNED - SIG CHECK REJECTED",
    },
    oldPackage: {
      sha256: identity.old.sha256,
      versionCode: identity.old.versionCode,
      bytes: identity.old.bytes,
    },
    package: {
      ...decoded,
      sha256: hash(packed),
      bytes: packed.length,
      extraComparedToSignedB24Bytes: packed.length - identity.old.bytes,
      signed: false,
      alignment16KiB: true,
      fullAssetParity: true,
    },
    evidence: {
      items: hash(read(itemFile)),
      journey: hash(read(journeyFile)),
      journeyTrace: journey.trace.sha256,
    },
    android: {
      install: "NOT RUN",
      performance: "NOT RUN",
      sameSignerUpdate: "NOT RUN",
      saveCompatibility: "NOT RUN",
    },
    readyForUser: false,
    release: "HOLD",
  };
  writeFileSync(output, packed, { flag: "wx", mode: 0o600 });
  chmodSync(output, 0o600);
  writeFileSync(
    join(root, "android-local-qa-receipt.json"),
    JSON.stringify(result, null, 2) + "\n",
    { flag: "wx", mode: 0o600 },
  );
  console.log(JSON.stringify(result, null, 2));
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
