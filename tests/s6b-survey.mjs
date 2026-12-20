// Acceptance gate, not a migration helper. All data here is synthetic.
// Survey old read-only runtime independently before taking a candidate; never
// let a candidate define its own legal locations or write any player save.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { withBrowser, manual, ready, steps } from "./browser.mjs";

const sha = (object) =>
  createHash("sha256").update(JSON.stringify(object)).digest("hex");
const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const [oldRoot, frozen, candidate, output] = process.argv.slice(2);
if (!oldRoot || !frozen || !candidate || !output)
  throw Error("usage: node tests/s6b-survey.mjs pinned-worktree frozen-districts.json [--baseline|candidate-districts.json] report.json");
const oldDir = resolve(oldRoot),
  testDir = process.cwd(),
  oldDistricts = read(frozen),
  study = oldDistricts.find((o) => o.caveStudy),
  original = oldDistricts.find((o) => !o.caveStudy),
  controls = [original],
  targets = study.caveStudy.beds.map((b) => b.target),
  reference = "d9bebc27aee5046c33a8afc9301e5e038add3c57",
  tree = "873e8ccfe4d855d51a5c0caf89134ff32ce21788",
  source = "288aa1d14e9daebdbfb7436762a07f1a0268695db5aee3118092dc318914e04a",
  controlsSha = "f66bbf1ceefa49b7f9b2aaac699fcee6c9c8ec2bd388cd4a7c9377cbe1603173",
  epsilon = 0.000025, // 25 μm: only accommodate floating-point floor rays.
  round = (n) => Math.round(n * 1e7) / 1e7,
  reportPath = resolve(output);
assert.equal(sha(oldDistricts), source, "must use untouched S6 candidate");
assert.equal(sha(controls), controlsSha, "must use unchanged old district");
function git(...args) {
  return execFileSync("git", ["-C", oldDir, ...args], { encoding: "utf8" }).trim();
}
assert.equal(git("rev-parse", "HEAD^{tree}"), tree, "pinned original tracked tree");
assert.equal(git("status", "--porcelain", "--untracked-files=no"), "", "old world must be clean");
const rotated = candidate === "--baseline" ? oldDistricts : read(candidate);
const newStudy = rotated.find((d) => d.id === study.id);
assert.deepEqual(newStudy.start, study.start, "no spawn move");
assert.deepEqual(newStudy.caveStudy.beds, study.caveStudy.beds, "existing geology areas unchanged");
assert.deepEqual(rotated.filter((o) => !o.caveStudy), controls, "non-study land data unchanged");
const knownBad = read(resolve(oldDir, "checks/s6/pilot/blocked.json"));
const guard = JSON.stringify({ reference, exercise: "original profile must not be read or changed" });

async function survey(cwd, districts, selection, oldRows) {
  process.chdir(cwd);
  try {
    const overlayIds = study.features.map(f=>f.id);
    let receipt;
    await withBrowser(async (page) => {
      await manual(page);
      await page.addInitScript(({ districts, id, start, guard }) => {
        sessionStorage.setItem("windstars.studio.trial.2", JSON.stringify({ districts, id, start, hour: 10.5, weather: 0 }));
        localStorage.setItem("windstars.save.2", guard);
      }, { districts, id: selection.id, start: study.start, guard });
      await page.goto("/?studio=2");
      await ready(page);
      await steps(page, 72);
      const result = await page.evaluate(async ({ targets, oldRows, epsilon, overlayIds, displayOnlyOrigin }) => {
        const { cells, cellAt, openJoin } = await import("/src/cartography/cells.ts");
        const { layout } = await import("/src/cartography/layout.ts");
        const { baseWater } = await import("/src/cartography/water/catalog.ts");
        const { studies, districts } = await import("/src/cartography/active.ts");
        const { scene, phys, p, world } = debug;
        const shell = scene.getObjectByName("network/rock"),
          geology = scene.getObjectByName("network/geology");
        async function hashBytes(buffer) {
          return [...new Uint8Array(await crypto.subtle.digest("SHA-256", buffer))].map((b) => b.toString(16).padStart(2, "0")).join("");
        }
        const make = (x, y, z) => p.clone().set(x, y, z);
        const take = (c, x, z, kind) => {
          const q = make(x, c.floor(x, z), z);
          if (!phys.canStand(q)) return;
          const loc = JSON.parse(JSON.stringify(world.locate(q, 0.414)));
          const back = world.restore(loc);
          const error = back?.distanceTo(q);
          // Historical center count explicitly uses the S6 16cm condition.
          // All accepted old points are later checked against a strict epsilon
          // with y relative to their OLD measured restore, not a new floor.
          if (back && error < 0.16 &&
              loc.region === "windstars.base.network." + c.id &&
              loc.layer === c.layer && c.layer === "L-1")
            rows.push([kind, c.id, q.toArray(), loc, back.toArray()]);
        };
        const markerRows = world.markers.map((m) => [m.id, m.title, m.at.toArray(), m.layer]);
        const origins = [...world.origins].filter(([k])=>k!==displayOnlyOrigin).map(([k, v]) => [k, v.toArray()]).sort((a, b) => a[0].localeCompare(b[0]));
        const hostLayout = {...layout, features: layout.features.filter(f=>!overlayIds.includes(f.id))};
        const traffic = phys.carriers.map((i) => [i.line?.id, i.line?.kind, i.line?.points]);
        const protectedState = [markerRows, origins, traffic, hostLayout, baseWater];
        const faults = [], rows = [], tallies = {};
        let maximum = 0;
        let originalMove = 0;
        if (oldRows === null) {
          const step = [0.16, 0.34, 0.475];
          const rim = [0.275, 0.29, 0.300, 0.312, 0.325, 0.39, 0.47, 0.53];
          const directions = [[-1,0],[0,1],[1,0],[0,-1]];
          for (const c of cells.values()) {
            if (!targets.includes(c.id)) continue;
            const x = c.x + 0.5, z = c.z + 0.5;
            take(c, x, z, "center");
            for (const d of step) {
              for (const [dx, dz] of directions) take(c, x + dx*d, z + dz*d, "edge");
              for (const u of [-d, d])
                for (const v of [-d, d]) take(c, x + u, z + v, "corner");
            }
            for (const [dx, dz] of directions) {
              const near = cellAt(x + dx, z + dz);
              if (near && near.id === c.id) continue;
              const kind = near ? "seam" : openJoin(c, dx) ? "open-join" : "wall";
              for (const d of (near ? [0.011,0.048,0.12,0.24] : rim)) {
                if (d > 0.5) continue; // its sample belongs to next grid cell
                for (const t of [-0.35, 0, 0.35]) {
                  const r = 0.5 - d;
                  take(c, x + dx*r + dz*t, z + dz*r - dx*t, kind);
                }
              }
            }
          }
          // Original transport route samples are part of the same survey.
          for (const f of layout.features.filter((i) => targets.includes(i.id)))
            for (let i = 1; i < f.points.length; i++) {
              const [x, , z] = f.points[i - 1], [u, , v] = f.points[i];
              const n = Math.hypot(u - x, v - z);
              for (let m = 0.125; m < n; m += 0.5)
                for (const o of [-0.68,0,0.68]) {
                  const a=x+((u-x)*m+(v-z)*o)/n, b=z+((v-z)*m-(u-x)*o)/n;
                  const c=cellAt(a,b);
                  if(c && targets.includes(c.id)) take(c,a,b,"route");
                }
            }
        }
        for (const [kind, target, xyz, loc, prior] of oldRows ?? rows) {
          const q = make(...xyz), expected = make(...prior);
          const was = expected.distanceTo(q), stand = phys.canStand(q), back = world.restore(loc);
          const read = back ? world.locate(back, loc.yaw) : null;
          const error = back ? back.distanceTo(expected) : null;
          const absolute = back ? back.distanceTo(q) : null;
          if (error !== null) maximum = Math.max(maximum, error);
          originalMove = Math.max(originalMove, was);
          tallies[kind] ??= { checked: 0, failed: 0 };
          tallies[kind].checked++;
          if (!stand || !back || !phys.canStand(back) ||
              error > epsilon || absolute > was + epsilon ||
              read.region !== loc.region || read.layer !== loc.layer ||
              read.yaw !== loc.yaw) {
            faults.push([kind, target, xyz, loc, prior, back?.toArray() ?? null, stand]);
            tallies[kind].failed++;
          }
        }
        return {
          tallies, faults, rows, originalMove, maximum, studies: studies.length,
          geology: !!geology, trail: !!world.drip, ids: districts.map(d=>d.id),
          guarded: localStorage.getItem("windstars.save.2"),
          protectedState, markerCount: markerRows.length, carrierCount: traffic.length,
          oldShell: {
            positions: await hashBytes(shell.geometry.attributes.position.array),
            indices: await hashBytes(new Uint32Array(shell.geometry.index.array)),
            colors: await hashBytes(shell.geometry.attributes.color.array),
          },
        };
      }, { targets, oldRows, epsilon, overlayIds, displayOnlyOrigin: "windstars.base.network."+study.id });
      assert.equal(result.guarded, guard);
      assert.equal(result.studies, Number(!!selection.caveStudy));
      assert.equal(result.geology, !!selection.caveStudy);
      assert.equal(result.trail, !!selection.caveStudy);
      receipt = result;
    });
    return receipt;
  } finally {
    process.chdir(testDir);
  }
}
let verified;
const old = await survey(oldDir, controls, original, null);
assert.equal(old.tallies.center.checked, 932);
assert.equal(old.faults.length, 0, "old self-check");
assert.deepEqual(old.ids, [original.id]);
const snapshot = {
  reference,
  tree,
  control: controlsSha,
  originalStudy: source,
  epsilon,
  data: sha(old.rows.map(([kind, id, xyz, loc, back]) => [kind, id, xyz.map(round), loc, back.map(round)])),
  centers: sha(old.rows.filter(([k]) => k === "center").map(([,id,xyz]) => [id, ...xyz.map(round)])),
  pointCounts: old.tallies,
  markerCount: old.markerCount,
  carrierCount: old.carrierCount,
  protectedState: sha(old.protectedState),
  disabledShell: old.oldShell,
  oldRestoreMaxDisplacement: old.originalMove
};
console.log("Independent baseline", JSON.stringify(snapshot));
if (candidate !== "--baseline") {
  const fixturePath = process.env.WS_INDEPENDENT_FIXTURE;
  const both = [...old.rows];
  if (fixturePath) {
    const bytes = readFileSync(fixturePath);
    assert.equal(createHash("sha256").update(bytes).digest("hex"),
      "1245e09c8ccb8d744b341c4cfa3d58733a9fbf3d6f20dff4592b67b05f95438e",
      "Independent second-review fixture");
    const checked = JSON.parse(bytes);
    for (const [x,z,loc,back,kind] of [...checked.center,...checked.offsets])
      both.push(["independent-"+(kind??"center"),loc.region.split(".").at(-1),[x,back[1],z],loc,back]);
  }
  const pinned = read(resolve(testDir, "checks/s6b/baseline.json"));
  assert.deepEqual(snapshot, pinned, "historical legal positions and original host must not drift");
  // Intentionally embed the overlay but DON'T select it: exact old gameplay
  // should run as before without hidden map geometry or a new save namespace.
  const disabled = await survey(testDir, rotated, original, both);
  assert.deepEqual(disabled.faults, [], "disabled overlay changed legacy feet");
  assert.deepEqual(disabled.ids, old.ids);
  assert.deepEqual(disabled.oldShell, old.oldShell);
  assert.deepEqual(disabled.protectedState, old.protectedState);
  console.log("PASS overlay present but disabled: exact original triangle/pigment bytes, original routes, markers, origins and water");
  verified = await survey(testDir, rotated, newStudy, both);
} else {
  verified = await survey(oldDir, oldDistricts, study, old.rows);
  const oldFailures = verified.faults
    .filter(([k,,[x,,z],,,back])=>k === "center" &&
      (!back || Math.hypot(x-back[0], z-back[2]) > 0.1))
    .map(([,id,[x,,z]])=>[x,z,"windstars.base.network."+id]);
  assert.deepEqual(oldFailures, knownBad.synthetic, "same frozen 233 conflicts");
  console.log("REPRODUCED exactly all 233 frozen blockers; no moved coordinates");
}
assert.deepEqual(verified.protectedState, old.protectedState,
  "markers, all origins, transit, world layout and original water unchanged");
console.log("Study acceptance", JSON.stringify(verified.tallies), "max horizontal+vertical displacement from original restoration (m)", verified.maximum);
const result = {
  baseline: snapshot,
  candidate: sha(rotated), selected: newStudy.id, tallies: verified.tallies,
  maxDisplacement: verified.maximum, protectedState: sha(verified.protectedState),
  failures: verified.faults,
};
writeFileSync(reportPath, JSON.stringify(result, null, 2) + "\n", { flag: "wx" });
if (verified.faults.length) {
  console.error("BLOCKED; no save correction or rollout. Failed:", verified.faults.length);
  process.exitCode = 2;
} else {
  console.log("PASS unchanged coordinates and L-1 stable ID of every original legal sample; real Rapier capsule standability at exact old and restored positions; no player data used.");
}
