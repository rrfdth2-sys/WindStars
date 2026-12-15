import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { hash, read, proof, surveyZ, verifyReview } from "./b25-stage-lock.mjs";
import {
  assertProgress,
  nativeSession,
  read as slot,
  saveViaUI,
} from "./b25-production-replay.mjs";

const [stage, attempt, only] = process.argv.slice(2);
const originalHoldOnly = only === "--original-loft-hold-only";
assert(
  (process.argv.length === 4 || (process.argv.length === 5 && originalHoldOnly)) &&
    /^[a-z][a-z0-9-]{1,31}$/.test(attempt ?? ""),
);
assert(process.env.CHROMIUM, "pinned Chromium executable required");
const { root, oldRoot, newRoot, build, identity, versionName, versionCode } =
  verifyReview(stage);
const b11 = "127248549f710fa26256dda568e2b1487cee5792",
  f05c = "4190857bbff8c97d56f05f3bc74bb2abba9ef8df";
const trial = "ef65e7a0124b9aa4d20ae90ed0833ee5688ac7a4";
const show = (sha, p) => execFileSync("git", ["show", sha + ":" + p]);
const tree = (sha) =>
  execFileSync("git", ["ls-tree", "-r", "--name-only", sha], {
    encoding: "utf8",
  }).split("\n");
const source = build.upstream;
assert.equal(source, "49de70ae96217fb7c356bb05e28964af78568383");
assert(!tree(source).includes("studio/forge/rustic-step.ts"));
assert(tree(trial).includes("studio/forge/rustic-step.ts"));
const lots = "studio/forge/rustic-lots.ts",
  probe = "studio/forge/rustic-probe.ts";
assert.match(
  show(source, lots).toString(),
  /if \(live\.get\(world\) !== mounted\) return; \/\/ B11/,
);
assert.match(
  show(source, probe).toString(),
  /for\(const image of images\)image.close\(\)/,
);
assert.match(
  show(source, "src/world/world.ts").toString(),
  /if \(swimming\) return p;\s+p.y = this.phys.surface\(p.x, p.y, p.z\);/,
);
execFileSync(
  "git",
  [
    "diff",
    "--exit-code",
    source,
    f05c,
    "--",
    "src",
    "studio",
    "tools",
    "index.html",
    "vite.config.ts",
  ],
  { stdio: "ignore" },
);
const prior = proof(trial, "checks/v01b/step-restore-proof.json");
assert.equal(prior.gateMm, 50);
const measured = prior.witnesses.find((w) => w.host === "B11-native");
const grass = "windstars.base.site.meadow",
  creek = "windstars.base.network.creekwind";
const { seed } = surveyZ(build);
const worldSurvey = proof(
  source,
  "checks/v01-f/lots/settlement.json",
).stops.find((q) => q.tag === "old B24 start");
const meadowOrigin = worldSurvey.xyz.map((x, i) => x - seed.xyz[i]);
const common = {
  id: "old-meadow",
  location: seed,
  worldXYZ: worldSurvey.xyz,
  witness: "F05 old survey; absolute Y recorded to 0.1 mm",
};
function fixture(id, label) {
  const w = measured.samples.find((r) => r.label === label);
  assert(
    w && w.worldXYZ.every(Number.isFinite) && w.localRelativeToDoor[2] > 0.7,
  );
  return {
    id,
    location: { region: creek, layer: "L0", xyz: w.worldXYZ, yaw: 0 },
    worldXYZ: w.worldXYZ,
    witness: label,
    priorNativeRestoreMm: w.centerRayErrorMm,
  };
}
function sourceOriginalHold() {
  const path = "checks/v01b/joint-step-hold.json";
  const failure = proof(b11, path);
  const row = JSON.parse(failure.error);
  assert.deepEqual(row.xyz, [322.5572, 17.9919, 106.4064]);
  assert(row.tag === "cw-loft approach" && row.step === 3315 &&
    row.region === creek && row.layer === "L0" && row.grounded &&
    row.phase === 0 && row.prompt === "开门" && !row.inside);
  assert.equal(row.restoreMm, prior.priorIssue.centerRayErrorMm);
  assert.equal(row.restoreMm, 60.003);
  // The DEV receipt was an internal restore of world.locate(p, 0), not a
  // cold render. The tested slot yaw is therefore known even though camera
  // orientation is not stored in the witness.
  assert.match(show(b11, "tests/v01b-joint.mjs").toString(), /pose = world\.locate\(p, 0\),\s*restored = world\.restore\(pose\)/);
  return {
    id: "original-loft-hold", location: {region:creek,layer:"L0",xyz:row.xyz,yaw:0},
    worldXYZ:row.xyz, witness: path+" @ "+b11+" step 3315",
    priorNativeRestoreMm:row.restoreMm,
    priorMode:"B05 DEV in-process restore; no covered or exposed framebuffer evidence",
    recordedCoordinateQuantumMm:0.1,
    thresholdStandingOutsideClosedDoorM:row.rel[2],
    slotYawSource:"previous measurement called world.locate(p, 0)"
  };
}
const cases = originalHoldOnly ? [sourceOriginalHold()] : [
  common,
  fixture("loft-path-flat", "from path before edge"),
  fixture("loft-tread-edge", "nearest recorded HOLD"),
];
if (!originalHoldOnly) assert(
  cases[1].priorNativeRestoreMm < 50 && cases[2].priorNativeRestoreMm > 50,
);

function lens(dir) {
  const names = readdirSync(join(dir, "assets")).filter((n) =>
    /^three-[\w-]+\.js$/.test(n),
  );
  assert.equal(names.length, 1);
  const raw = read(join(dir, "assets", names[0])).toString();
  const cls = raw.match(
    /class ([$\w]+) extends [$\w]+\{constructor\(\)\{super\(\),this.isScene=!0/,
  )[1];
  const last = raw.lastIndexOf("export{");
  const alias = raw
    .slice(last)
    .match(new RegExp("\\b" + cls + " as ([$\\w]+)(?:,|})"))[1];
  return { url: "/assets/" + names[0], alias };
}
// Observation only: a Scene hook records the model-root transform submitted
// to the actual default framebuffer; no animation, physics, writes, clock
// overrides, hidden user controls, test build or player-position injection.
function renderObserver({ url, alias }) {
  const r = {
    armedAt: null,
    earliestDrawAt: null,
    armedBeforeFirstDraw: null,
    visibleIndex: null,
    visibleAt: null,
    rows: [],
    error: null,
  };
  Object.defineProperty(window, "__ws_b25FrameObserver", { value: r });
  // Observe the app's own just-before-import save/backup (the UI calls save()
  // inside confirmation). Report equality/length only, not snapshot contents.
  const put = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) {
    if (this !== localStorage || key !== "windstars.backup.import")
      return put.call(this, key, value);
    const exact = this.getItem("windstars.save.2") === value;
    const result = put.call(this, key, value);
    console.debug(
      "__b25_backup_observed:" +
        JSON.stringify({
          exact,
          bytes: value.length,
          retained: this.getItem(key) === value,
        }),
    );
    return result;
  };
  const vg = WebGL2RenderingContext.prototype;
  const names = [
    "drawElements",
    "drawArrays",
    "drawArraysInstanced",
    "drawElementsInstanced",
  ];
  const originals = names.map((k) => vg[k]);
  for (let i = 0; i < names.length; i++) {
    const fn = originals[i];
    if (typeof fn !== "function") continue;
    vg[names[i]] = function (...args) {
      if (this.canvas?.id === "world" && r.earliestDrawAt === null) {
        r.earliestDrawAt = performance.now();
        r.armedBeforeFirstDraw = r.armedAt !== null;
        for (let j = 0; j < names.length; j++)
          if (originals[j]) vg[names[j]] = originals[j];
      }
      return fn.apply(this, args);
    };
  }
  document.addEventListener(
    "DOMContentLoaded",
    () => {
      const watcher = new MutationObserver(() => {
        if (
          document.body.dataset.ready === "1" &&
          !document.getElementById("loading")
        ) {
          r.visibleIndex = r.rows.length - 1;
          r.visibleAt = performance.now();
          watcher.disconnect();
        }
      });
      watcher.observe(document.body, {
        attributes: true,
        attributeFilter: ["data-ready"],
      });
    },
    { once: true },
  );
  import(url)
    .then((mod) => {
      const p = mod[alias].prototype;
      const original = p.onAfterRender;
      p.onAfterRender = function (renderer, scene, camera) {
        const result = original.call(this, renderer, scene, camera);
        if (
          renderer.domElement?.id !== "world" ||
          renderer.getRenderTarget() !== null ||
          this !== scene
        )
          return result;
        if (
          r.rows.length >= 72 ||
          (r.visibleIndex !== null && r.rows.length > r.visibleIndex + 10)
        )
          return result;
        try {
          const player = scene.getObjectByName("Liora");
          if (!player?.isSkinnedMesh) throw Error("unrecognized hero mesh");
          let node = player;
          while (node.parent && node.parent !== scene) node = node.parent;
          if (!node.isGroup || node.parent !== scene || node === player)
            throw Error("unrecognized hero root");
          const { x, y, z } = node.position;
          r.rows.push({
            worldXYZ: [x, y, z],
            atMs: performance.now(),
            covered: !!document.getElementById("loading"),
            ready: document.body.dataset.ready === "1",
            draws: renderer.info.render.calls,
          });
        } catch (error) {
          r.error = String(error);
        }
        return result;
      };
      r.armedAt = performance.now();
    })
    .catch((error) => {
      r.error = String(error);
    });
}
const traceKey = "__ws_b25FrameObserver";
const ready = (p) =>
  p.waitForFunction(() => document.body.dataset.ready === "1", null, {
    timeout: 175000,
  });
function delta(a, b) {
  return Math.hypot(...a.map((x, i) => x - b[i]));
}
const round = (x) => Math.round(x * 1e3) / 1e3;
const receipt = join(root, "rendered-restore-" + attempt + ".json");
const report = {
  schema: "windstars.b25.rendered-restore.1",
  src: { b11, source, f05c, trial },
  payload: build.web,
  old: identity.old.sha256,
  entry: build.activation,
  composition: {
    b11BitmapLease: true,
    thresholdCandidateInBuild: false,
    admission: "HOLD",
  },
  fixture:
    originalHoldOnly
      ? "one original B05 witness XYZ rounded to 0.1 mm; original slot yaw=0 verified; public settings v2 import; no prior controls repeated"
      : "three matched synthetic v2 files imported by UI; same bytes in both variants; witness XYZ rounded to 1 mm at loft; unmodified in-game saves",
  observation:
    "actual Three root transform on default-framebuffer submit; original timestamp, render, and physics continue. Inspect first submit, buffer exposed at loader removal, next uncovered submit, final 3-sample natural settle, then separately save UI position. Not compositor scanout or physics-ray sample.",
  gateMm: 50,
  cases: [],
  runs: [],
  release: "HOLD",
  android: "NOT RUN",
  status: "HOLD",
};
const flush = (newFile = false) =>
  writeFileSync(receipt, JSON.stringify(report, null, 2) + "\n", {
    flag: newFile ? "wx" : "w",
    mode: 0o600,
  });
flush(true);
const fixtureFiles = [];
const rejected = [];
let base;
const variants = originalHoldOnly ? ["B25-F05a-version"] : ["B24", "B25-F05a-version"];
for (const variant of variants) {
  const old = variant === "B24",
    dir = old ? oldRoot : newRoot;
  const profile = mkdtempSync(".studio-build/.b25-frame-profile-");
  let ctx;
  try {
    const native = await nativeSession(
      profile,
      dir,
      old ? null : { versionName, versionCode },
    );
    ({ ctx } = native);
    const { p, names, faults } = native;
    const backupWrites = [];
    p.on("console", (msg) => {
      const k = "__b25_backup_observed:";
      if (msg.type() === "debug" && msg.text().startsWith(k))
        backupWrites.push(JSON.parse(msg.text().slice(k.length)));
    });
    await p.addInitScript(renderObserver, lens(dir));
    await p.goto(build.activation, { waitUntil: "domcontentloaded" });
    await ready(p);
    if (old || originalHoldOnly) {
      const nativeSave = await slot(p);
      assert(
        nativeSave.saveSchemaVersion === 2 &&
          nativeSave.position.region === grass,
      );
      base = {
        ...nativeSave,
        prefs: {
          ...nativeSave.prefs,
          quality: 0,
          adaptive: false,
          shake: false,
          blur: false,
        },
        clock: { ...nativeSave.clock, flow: false },
      };
      for (const f of cases) {
        const data = { ...base, position: f.location };
        const payload = JSON.stringify(data),
          sha256 = hash(payload);
        fixtureFiles.push({
          data,
          bytes: Buffer.from(
            JSON.stringify({ kind: "windstars-save", payload, sha256 }),
          ),
          sha256,
        });
        report.cases.push({ ...f, payloadSHA256: sha256 });
      }
      flush();
    }
    for (let a = 0; a < cases.length; a++) {
      const f = cases[a],
        { data, bytes, sha256 } = fixtureFiles[a];
      const row = { variant, id: f.id, inputSHA256: sha256, incomplete: true };
      report.runs.push(row);
      flush();
      await p.tap("#settings");
      if (!(await p.locator("#content").evaluate((n) => n.open)))
        await p.tap("#content>summary");
      const mark = backupWrites.length;
      const [chooser] = await Promise.all([
        p.waitForEvent("filechooser"),
        p.tap("#importSave"),
      ]);
      await chooser.setFiles({
        name: "synthetic-restore-" + f.id + ".json",
        mimeType: "application/json",
        buffer: bytes,
      });
      const confirm = p.locator('#previewPack button[data-action="confirm"]');
      assert.equal(await confirm.innerText(), "恢复并重启");
      await Promise.all([p.waitForEvent("domcontentloaded"), confirm.tap()]);
      await ready(p);
      await p.waitForFunction(
        (k) => {
          const o = window[k];
          if (o?.error) throw Error(o.error);
          return (
            o.visibleIndex >= 0 &&
            o.visibleIndex !== null &&
            o.rows.length >= o.visibleIndex + 8
          );
        },
        traceKey,
        { timeout: 75000 },
      );
      assert.equal(p.url(), build.activation);
      const loaded = await p.evaluate(
        (k) => ({
          o: window[k],
          toast: document.getElementById("toast").textContent,
          interaction: document.getElementById("context").textContent,
          backup: JSON.parse(localStorage.getItem("windstars.backup.import")),
          debug: typeof window.debug,
          trial: sessionStorage.getItem("windstars.studio.trial.2"),
          contextLost: document
            .getElementById("world")
            .getContext("webgl2")
            .isContextLost(),
        }),
        traceKey,
      );
      const o = loaded.o;
      assert(
        o.earliestDrawAt !== null &&
          o.armedBeforeFirstDraw === true &&
          !o.error,
        "observer missed first draw",
      );
      assert(
        o.rows[0].covered && !o.rows[0].ready,
        "first buffer already public",
      );
      assert(
        o.rows[o.visibleIndex].atMs <= o.visibleAt &&
          o.rows[o.visibleIndex + 1].atMs > o.visibleAt,
      );
      assert(
        o.rows[o.visibleIndex + 1].ready && !o.rows[o.visibleIndex + 1].covered,
      );
      assert(
        o.rows.every((q) => q.draws > 0 && q.worldXYZ.every(Number.isFinite)),
        "invalid frame record",
      );
      assert(
        loaded.debug === "undefined" &&
          loaded.trial === null &&
          !loaded.contextLost,
      );
      assert.equal(backupWrites.length, mark + 1, "one import backup");
      assert.deepEqual(
        backupWrites.at(-1),
        {
          exact: true,
          bytes: JSON.stringify(loaded.backup).length,
          retained: true,
        },
        "pre-import backup",
      );
      assert.equal(loaded.backup.saveSchemaVersion, 2);
      const publicF = o.rows[o.visibleIndex],
        next = o.rows[o.visibleIndex + 1],
        tail = o.rows.slice(-3);
      const spreadMm =
        1000 *
        Math.max(
          delta(tail[0].worldXYZ, tail[1].worldXYZ),
          delta(tail[0].worldXYZ, tail[2].worldXYZ),
        );
      const wrote = await saveViaUI(p);
      assert.deepEqual(
        await p.evaluate(() =>
          JSON.parse(localStorage.getItem("windstars.backup.import")),
        ),
        loaded.backup,
      );
      assertProgress(data, wrote);
      const known = !old || f.id === "old-meadow";
      const { position } = wrote;
      assert.equal(position.layer, "L0");
      assert.equal(position.region, known ? f.location.region : grass);
      if (!known)
        assert(
          Math.abs(position.xyz[0]) < 1 && /存档位置不可用/.test(loaded.toast),
        );
      const asWorld =
        position.region === grass
          ? position.xyz.map((n, i) => n + meadowOrigin[i])
          : position.xyz;
      Object.assign(row, {
        observerBeforeFirstDraw: o.armedBeforeFirstDraw,
        readyIndex: o.visibleIndex,
        publicFrame: o.rows[o.visibleIndex],
        nextPublicRender: next,
        firstSceneSubmit: o.rows[0],
        trace: o.rows.map((q) => [
          round(q.atMs - o.rows[0].atMs),
          q.worldXYZ,
          q.covered,
        ]),
        tailRangeMm: round(spreadMm),
        saved: position,
        knownRegion: known,
        preImportBackupSame: true,
        preImportBackupSHA256: hash(JSON.stringify(loaded.backup)),
        emptySessionTrial: true,
        mode: old ? "old baseline" : "frozen combined production",
        ...(originalHoldOnly ? { visibleInteraction: loaded.interaction } : {}),
      });
      if (known) {
        const m = (q) => 1000 * delta(q.worldXYZ, f.worldXYZ);
        row.gateValuesMm = {
          firstSceneSubmit: m(o.rows[0]),
          firstExposedBuffer: m(publicF),
          firstNewPublicRender: m(next),
          maxTail: Math.max(...tail.map(m)),
          afterExplicitSave: 1000 * delta(asWorld, f.worldXYZ),
        };
        row.publicSignedYmm = round(
          1e3 * (publicF.worldXYZ[1] - f.worldXYZ[1]),
        );
        row.witnessQuantumMm = originalHoldOnly ? Math.sqrt(3) * 0.05 : f.id === "old-meadow" ? 0.05 : Math.sqrt(3) / 2;
        row.gateViolations = Object.entries(row.gateValuesMm)
          .filter(
            ([k, x]) =>
              k !== "firstSceneSubmit" && x + row.witnessQuantumMm > 50,
          )
          .map(([k]) => k);
        row.verdict =
          row.gateViolations.length || spreadMm > 2 ? "HOLD" : "PASS scoped";
        if (row.verdict === "HOLD")
          rejected.push([variant, f.id, row.gateViolations]);
      } else {
        row.verdict =
          "Safe original-world fallback, positional comparison not applicable";
        row.fallbackNotice = true;
      }
      assert.equal(
        [...names].filter((x) => x.startsWith("v01f/")).length,
        old ? 0 : 38,
      );
      assert.deepEqual(faults, []);
      row.incomplete = false;
      console.log(
        variant,
        f.id,
        row.verdict,
        row.gateValuesMm ?? "fallback",
        row.tailRangeMm,
      );
      flush();
    }
  } catch (e) {
    report.failure = String(e.stack ?? e)
      .replaceAll(process.cwd(), ".")
      .slice(0, 1200);
    flush();
    throw e;
  } finally {
    await ctx?.close();
    rmSync(profile, { recursive: true, force: true });
  }
}
assert(report.runs.length === cases.length * variants.length && report.runs.every((r) => !r.incomplete));
for (const f of report.cases)
  assert.deepEqual(
    report.runs.filter((r) => r.id === f.id).map((r) => r.inputSHA256),
    Array(variants.length).fill(f.payloadSHA256),
  );
report.breach = rejected;
report.status = rejected.length
  ? "HOLD public frame or settle"
  : "PASS observed cases; release HOLD";
flush();
if (rejected.length) process.exitCode = 2;
