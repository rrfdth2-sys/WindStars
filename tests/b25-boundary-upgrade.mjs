// Real B24 app import -> cross payload update -> creek save -> return -> local
// rollback. Disposable Chromium profile. Never writes to page storage directly.
import assert from "node:assert/strict";
import { writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { hash, surveyZ, verifyReview } from "./b25-stage-lock.mjs";
import {
  assertProgress,
  nativeSession,
  frames,
  drag,
  compare,
  connectNative,
  saveViaUI,
  directExport,
} from "./b25-production-replay.mjs";
const [run, attempt] = process.argv.slice(2);
assert(
  process.argv.length === 4 && /^[a-z][a-z0-9-]{1,31}$/.test(attempt ?? ""),
);
const { root, oldRoot, newRoot, build, identity, versionName, versionCode } =
  verifyReview(run);
const receipt = join(root, "boundary-" + attempt + ".json");
const { seed, worldZ, reference, offset } = surveyZ(build);
const grass = "windstars.base.site.meadow",
  district = "windstars.base.network.creekwind";
assert(seed.region === grass && seed.layer === "L0" && seed.xyz[0] < 248);
const report = {
  schema: "windstars.b25.touch-seam-recovery/1",
  upstream: build.upstream,
  web: build.web,
  old: identity.old.sha256,
  endpoint: build.activation,
  zReferenceM: reference,
  meadowOriginZM: offset,
  method:
    "Chromium SwiftShader on appassets HTTPS; B24 import and export via UI; real clock, touch and cold process restarts.",
  fixture:
    "One synthetic v2 import made from B24 default settings + F seam position. No injected local/session storage. No user save.",
  substitutes:
    "Chromium transport, file chooser, export sink, manifest metadata from SDK control. Not an Android upgrade, downgrade or field-physics claim.",
  phases: [],
  status: "HOLD",
  release: "HOLD",
  android: "NOT RUN",
};
const flush = (first = false) =>
  writeFileSync(receipt, JSON.stringify(report, null, 2) + "\n", {
    mode: 0o600,
    flag: first ? "wx" : "w",
  });
flush(true);
const profile = mkdtempSync(".studio-build/.b25-boundary-");
const ready = async (p) => {
  await p.waitForFunction(() => document.body.dataset.ready === "1", null, {
    timeout: 180000,
  });
  assert.equal(p.url(), build.activation);
  assert(
    await p.evaluate(
      () =>
        typeof window.debug === "undefined" &&
        !document.body.innerText.includes("隔离试走") &&
        !sessionStorage.getItem("windstars.save.2") &&
        !sessionStorage.getItem("windstars.studio.trial.2") &&
        !document.querySelector("#world").getContext("webgl2").isContextLost(),
    ),
  );
  await frames(p, 3);
};
async function importFixture(p) {
  await p.tap("#settings");
  for (const k of ["#flow", "#shake", "#adaptive"])
    if (await p.isChecked(k)) await p.tap(k);
  await p.tap("#close");
  const imported = { ...(await saveViaUI(p)), position: seed };
  assert.equal(imported.saveSchemaVersion, 2);
  const payload = JSON.stringify(imported),
    sha256 = hash(payload);
  await p.tap("#settings");
  await p.tap("#content>summary");
  const [chooser] = await Promise.all([
    p.waitForEvent("filechooser"),
    p.tap("#importSave"),
  ]);
  await chooser.setFiles({
    name: "isolated-legacy-boundary.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({ kind: "windstars-save", payload, sha256 }),
    ),
  });
  const confirm = p.locator('#previewPack button[data-action="confirm"]');
  await confirm.waitFor({ state: "visible" });
  assert.equal(await confirm.innerText(), "恢复并重启");
  await Promise.all([p.waitForEvent("domcontentloaded"), confirm.tap()]);
  await ready(p);
  const backup = await p.evaluate(() =>
    JSON.parse(localStorage.getItem("windstars.backup.import")),
  );
  assert(
    backup?.position?.region === grass && Math.abs(backup.position.xyz[0]) < 1,
  );
  return { imported, sha256, backup };
}
const cross = async (p, dx, name) =>
  drag(p, dx, 0, async () => {
    await p.waitForFunction(
      (name) => document.querySelector("#name").textContent === name,
      name,
      { timeout: 150000 },
    );
    await frames(p, 4);
  });
let previous = null,
  backup = null;
try {
  for (const phase of [
    "B24-import",
    "overlay-entry",
    "overlay-resume",
    "B24-roundtrip",
  ]) {
    const legacy = phase.startsWith("B24");
    const { ctx, p, names, faults, metadataReads } = await nativeSession(
      profile,
      legacy ? oldRoot : newRoot,
      legacy ? null : { versionName, versionCode },
    );
    try {
      const row = { phase };
      report.phases.push(row);
      flush();
      await p.goto(build.activation, { waitUntil: "domcontentloaded" });
      await ready(p);
      if (!previous) {
        const seeded = await importFixture(p);
        previous = seeded.imported;
        backup = seeded.backup;
        row.importSha256 = seeded.sha256;
        row.originalBackupSha256 = hash(JSON.stringify(backup));
      }
      const start = await saveViaUI(p);
      row.start = start.position;
      row.startZM = worldZ(start.position);
      row.restoreMm = compare(previous, start);
      assert.equal(
        start.position.region,
        phase === "overlay-resume" ? district : grass,
      );
      const summary = () => p.locator("#name").textContent();
      assert.equal(
        await summary(),
        phase === "overlay-resume" ? "溪风村" : "风语草原",
      );
      await connectNative(p);
      if (!legacy) {
        await p.tap("#settings");
        const expected = "版本 " + versionName + " · B" + versionCode;
        await p.waitForFunction(
          (s) => document.querySelector("#installed-build").textContent === s,
          expected,
        );
        await p.tap("#close");
        row.settings = expected;
        const enter = phase === "overlay-entry";
        await cross(p, enter ? 41 : -41, enter ? "溪风村" : "风语草原");
        const after = await saveViaUI(p);
        assert.equal(after.position.region, enter ? district : grass);
        assert.equal(after.position.layer, "L0");
        row.crossing = after.position;
        row.crossingZM = worldZ(after.position);
        row.crossTrackM = Math.abs(row.crossingZM - reference);
        flush();
        const [x] = after.position.xyz;
        assert(
          enter ? x > 248 && x < 261 : x > 235 && x < 248,
          "crossing did not persist",
        );
        assert(row.crossTrackM < 1, "cross track drift relative to seed");
      }
      await saveViaUI(p);
      const out = await directExport(p);
      if (legacy) row.exportMm = compare(start, out.saved);
      else assertProgress(start, out.saved);
      previous = out.saved;
      row.end = previous.position;
      row.endZM = worldZ(previous.position);
      assert(Math.abs(row.endZM - reference) < 1, "off-axis export");
      row.exportSha256 = out.payloadSha256;
      assert.deepEqual(
        await p.evaluate(() =>
          JSON.parse(localStorage.getItem("windstars.backup.import")),
        ),
        backup,
      );
      row.preImportBackupUnchanged = true;
      row.metadataGETs = metadataReads();
      assert.equal(row.metadataGETs, legacy ? 0 : 1);
      row.localResources = [...names].filter((x) =>
        x.startsWith("v01f/"),
      ).length;
      assert.equal(row.localResources, legacy ? 0 : 38);
      assert.deepEqual(faults, []);
      flush();
      console.log(phase, row.restoreMm, row.end.region, row.end.xyz);
    } finally {
      await ctx.close();
    }
  }
  report.status = "PASS scoped browser import and round trip only";
} catch (e) {
  report.failure = String(e).slice(0, 250);
  throw e;
} finally {
  flush();
  rmSync(profile, { recursive: true, force: true });
}
