import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
import { withBrowser, manual, ready } from "./browser.mjs";
const [zip, out] = process.argv.slice(2);
const contactMatrix = process.env.M01D_CONTACT_MATRIX === "1";
const compliantMatrix = process.env.M01D_COMPLIANT_MATRIX === "1";
assert.ok(
  zip && out,
  "supply approved source ZIP and private output directory",
);
mkdirSync(out, { recursive: true });
const { fixtures, media, archive } = JSON.parse(
  execFileSync("python3", ["-B", "tools/m01d/station.py", zip], {
    maxBuffer: 8 * 1024 * 1024,
  }),
);
await withBrowser(async (page, context, baseURL, browser) => {
  await page.route("**/__m01d/**", (route) => {
    const path = new URL(route.request().url()).pathname.slice(
      "/__m01d/".length,
    );
    if (!Object.hasOwn(media, path)) return route.abort();
    return route.fulfill({
      contentType: path.endsWith(".png") ? "image/png" : "model/gltf-binary",
      body: Buffer.from(media[path], "base64"),
    });
  });
  await manual(page);
  await page.goto("/");
  await ready(page);
  if (compliantMatrix) {
    const batch = await page.evaluate(async (f) => {
      const { compliantCommissioning } =
        await import("/tests/m01d-station-rig.mjs");
      const { compliance } = await import("/tests/m01d-compliant-buffer.mjs");
      return { config: compliance, ...(await compliantCommissioning(f)) };
    }, fixtures);
    const {
      buffer_stop: { id, colSha256, visualSha256 },
    } = fixtures;
    const review = reviewCompliance(batch);
    const report = {
      mode: "isolation / 280 kg passive stop, no route authority",
      archive,
      id,
      colSha256,
      visualSha256,
      browser: browser.version(),
      ...batch,
      review,
      device: "NOT RUN",
      poweredBrake: "NOT RUN",
      admission: "HOLD",
    };
    writeFileSync(
      join(out, "compliant.json"),
      JSON.stringify(report, null, 2) + "\n",
    );
    console.log(JSON.stringify(review));
    return;
  }
  const { result, frames } = await page.evaluate(
    async ({ f, contactMatrix }) => {
      const { commissioning } = await import("/tests/m01d-station-rig.mjs");
      return commissioning(f, contactMatrix);
    },
    { f: fixtures, contactMatrix },
  );
  const hashes = {};
  for (const [name, png] of frames) {
    const bytes = Buffer.from(png.split(",")[1], "base64");
    writeFileSync(join(out, name + ".png"), bytes);
    hashes[name] = createHash("sha256").update(bytes).digest("hex");
  }
  const report = {
    mode: "isolated real Physics rig; no rail movement authority",
    archive,
    assets: Object.fromEntries(
      Object.entries(fixtures).map(([k, v]) => [
        k,
        { id: v.id, col: v.colSha256, visual: v.visualSha256 },
      ]),
    ),
    browser: browser.version(),
    frames: hashes,
    ...result,
    device: "NOT RUN",
    realVehicle: "passive lab mass only, powered vehicle NOT RUN",
    liveTurnout: "NOT RUN",
    admission: "HOLD",
  };
  writeFileSync(
    join(out, "station.json"),
    JSON.stringify(report, null, 2) + "\n",
  );
  if (contactMatrix) {
    const probe = headOrder(report);
    writeFileSync(
      join(out, "head-order.json"),
      JSON.stringify(probe, null, 2) + "\n",
    );
    assert.equal(probe.rows.length, 13);
    assert.equal(probe.controlProof?.length, 2);
    for (const row of result.controls.filter((c) => c.solid)) {
      assert.equal(row.proofs.length, 2);
      for (const x of row.proofs)
        assert.deepEqual(x.negative, ["OPEN_HEAD", "NON_CONVEX_HEAD"]);
    }
    for (const shape of ["trimesh", "sameConvex"]) {
      const pair = probe.rows.filter(
        (row) => row.shape === shape && row.pgs === 1 && row.extra === 0,
      );
      assert.deepEqual(
        pair.map((r) => r.firstSide),
        ["-X", "+X"],
      );
      assert.ok(
        pair.every(
          (r) =>
            r.loss === 0 &&
            r.contact?.flangeBeforeNs === 0 &&
            r.headNs.every((n) => n > 0),
        ),
      );
      const [a, b] = pair.map((r) => r.headNs[0] - r.headNs[1]);
      // This is a negative reproduction test, not an admission test.
      assert.ok(
        a * b < 0 && pair.every((r) => r.screen === "HOLD"),
        "impact order sensitivity changed; re-audit both heads",
      );
    }
    console.log(
      JSON.stringify({
        matrixRows: probe.rows.length,
        held: probe.rows.filter((r) => r.screen === "HOLD").length,
        admission: probe.admission,
      }),
    );
  }
  for (const phase of result.phases) {
    const { end, raw, observed, settledAt } = phase;
    assert.deepEqual(raw.lever.contacts, [false, false]);
    assert.deepEqual(raw.position.contacts, [true, true]);
    assert.equal(raw.position.error, "AMBIGUOUS_CONTACTS");
    for (const [key, r] of Object.entries(observed)) {
      assert.equal(r.end, end, key + ": " + JSON.stringify(r));
      assert.ok(settledAt[key] && settledAt[key] <= 120, key + " motion dwell");
      if (phase !== result.phases[0])
        assert.ok(settledAt[key] > 3, key + " instantaneous motion");
    }
  }
  assert.equal(
    new Set(Object.values(hashes)).size,
    6,
    "missing or occluded motion in rendered frames",
  );
  assert.equal(result.terrainSamples, 96);
  const [friction, segmented, segmentedExtra, continuousExtra] =
    result.controls;
  assert.equal(friction.contact, null);
  assert.ok(friction.finalZTravelM < 0.02 && friction.muRail === 0.5);
  for (const control of [segmented, segmentedExtra]) {
    assert.equal(control.rails, 8);
    assert.equal(control.muRail, 0);
    assert.ok(
      control.lostBefore.some((n) => n > 0),
      "segmented reference changed; re-review seam evidence",
    );
  }
  for (const b of [result.coast, continuousExtra]) {
    assert.equal(b.rails, 2);
    assert.deepEqual(b.faultGate, [
      "RAIL_NUMBER",
      "RAIL_MISALIGNED",
      "RAIL_NUMBER",
      "RAIL_MISALIGNED",
    ]);
    assert.equal(b.unknownContactNs, 0);
    assert.ok(b.lostAfter.every((n) => n === 0));
    assert.equal(b.massKg, 280);
    assert.equal(b.occupiedTicks, b.coastSteps);
    assert.ok(Math.abs(b.launchMps - 0.3) < 0.001);
    assert.ok(b.headNs.every((n) => n > 0));
    assert.ok(Math.abs(b.contact.hullNoseM - 0.7) < 0.01);
    assert.ok(b.lostBefore.every((n) => n === 0));
    assert.equal(b.sleeperNs + b.strutNs + b.beamNs, 0);
    assert.ok(b.supportNs.every((n) => n > 0));
    assert.ok(Math.abs(b.contact.speedBeforeMps - 0.3) < 0.005);
    assert.ok(Math.abs(b.contact.speedAfterMps) < 0.02);
    assert.ok(Math.abs(b.finalVelMps[2]) < 0.02);
    assert.ok(b.verticalRangeM < 0.002);
    assert.ok(
      b.peakTreadOffsetMm.every((n) => n < 30),
      "tread no longer fully spans head",
    );
  }
  const { stock, revised, faults } = result.sweep;
  assert.equal(stock.error, "FRONT_INTERFERENCE");
  assert.ok(stock.delta < -0.49);
  assert.equal(revised.clearUntilHead, true);
  assert.ok(Math.abs(revised.delta) < 0.002);
  assert.ok(revised.headZ.every((z) => Math.abs(z - 0.7) < 0.002));
  assert.deepEqual(faults, ["HEAD_OR_HULL_MISSING", "HEAD_OR_HULL_MISSING"]);
  assert.equal(result.hostUnchanged, true);
  assert.equal(result.foreignTarget, "INVALID_PROBE_OR_HINGE");
  assert.ok(result.peakPivotDriftM < 0.002);
  assert.equal(result.jam.end, null);
  assert.ok(result.jam.impulseNs > 0);
  assert.equal(result.duplicate, "INVALID_PROBE_OR_HINGE");
  assert.equal(result.removed, "INVALID_PROBE_OR_HINGE");
  assert.equal(result.unplugged.signal, 0);
  assert.equal(result.unplugged.stop.error, "MISSING_STOP_COLLIDER");
  assert.equal(result.unplugged.block.clear, false);
  assert.equal(result.unplugged.brake, "emergency");
  const r = result.interlock;
  assert.deepEqual(r.reasons, ["M2_MISSING_STALE_OR_ALIASED_SENSOR"]);
  assert.deepEqual(
    r.blocks.map((b) => b.clear),
    [true, false, true],
  );
  assert.ok(r.firstFlag > r.blocks[1].tick && r.firstFlag < r.blocks[2].tick);
  assert.ok(r.firstStop > 0 && r.firstStop < 120);
  assert.equal(r.final.signal.end, 0);
  assert.equal(r.final.flag.end, 1);
  assert.ok(
    r.headImpulseNs > 0.95 && r.mainBeamImpulseNs === 0 && r.first.zM < 0.7,
  );
  assert.ok(Math.abs(r.lastSpeedMps) < 0.01);
  console.log(
    JSON.stringify({
      ticks: result.benchTicks,
      phases: result.phases.map((p) => p.settledAt),
      jam: result.jam,
      interlock: r,
    }),
  );
});

function headOrder(report) {
  const rows = [report.coast, ...report.controls.slice(3)].map((v) => {
    const [x, y] = v.headNs,
      total = x + y;
    const balance = total > 0 ? +(Math.abs(x - y) / total).toFixed(6) : null;
    const loss = v.lostBefore.concat(v.lostAfter).reduce((a, b) => a + b, 0);
    const hit = v.contact;
    const oldGate =
      v.massKg === 280 &&
      v.occupiedTicks === 480 &&
      v.rails === 2 &&
      v.sleeperNs + v.strutNs + v.beamNs + v.unknownContactNs === 0 &&
      Math.abs(v.launchMps - 0.3) < 0.001 &&
      loss === 0 &&
      x > 0 &&
      y > 0 &&
      hit &&
      Math.abs(hit.hullNoseM - 0.7) < 0.01 &&
      Math.abs(hit.speedBeforeMps - 0.3) < 0.005 &&
      Math.abs(hit.speedAfterMps) < 0.02 &&
      Math.abs(v.finalVelMps[2]) < 0.02 &&
      v.verticalRangeM < 0.002 &&
      v.supportNs.every((n) => n > 0) &&
      v.peakTreadOffsetMm.every((n) => n < 30);
    return {
      shape: v.solid ? "sameConvex" : "trimesh",
      firstSide: v.swap ? "+X" : "-X",
      outer: v.outer,
      extra: v.extraSolverIterations,
      pgs: v.pgs,
      headNs: v.headNs,
      balance,
      loss,
      runoutMm: +(v.runoutM * 1000).toFixed(3),
      peakTreadMm: Math.max(...v.peakTreadOffsetMm),
      flangeNs: v.railFlangeNs,
      contact: hit,
      worldStepMs: v.worldStepMs,
      screen:
        oldGate && balance <= 0.05 && v.runoutM <= 0.002 && v.railFlangeNs === 0
          ? "PASS"
          : "HOLD",
    };
  });
  return {
    scope:
      "same 280kg fixture / two independent heads / isolated contact sensitivity only",
    archive: report.archive,
    fixture: report.assets.buffer_stop,
    rapier: report.rapier,
    browser: report.browser,
    frameHash: report.frames.coastContact,
    dt: report.coast.dt,
    settleSteps: report.coast.settleSteps,
    coastSteps: report.coast.coastSteps,
    criteria:
      "v3 impulse and support checks plus |L-R|/(L+R)<=5%, no flange impulse, peak body offset<=2mm; experimental, no release",
    controlProof: report.controls.find((c) => c.solid)?.proofs,
    rows,
    admission: "HOLD",
    device: "NOT RUN",
  };
}

function reviewCompliance({
  rows,
  config,
  groundSamples,
  groundErrorM,
  hostUnchanged,
}) {
  assert.equal(groundSamples, 39);
  assert.ok(groundErrorM < 0.002);
  assert.equal(hostUnchanged, true);
  assert.equal(rows.length, 4);
  assert.deepEqual(
    rows.map((r) => r.swap),
    [false, true, false, true],
  );
  assert.deepEqual(
    rows.map((r) => !!r.compliance),
    [false, false, true, true],
  );
  assert.equal(rows[0].outer, 4, "host defaults changed");
  for (const r of rows) {
    assert.equal(r.rails, 2);
    assert.equal(r.massKg, 280);
    assert.equal(r.impulseNs, 84);
    assert.equal(r.occupiedTicks, 480);
    assert.equal(r.extraSolverIterations, 0);
    assert.equal(r.pgs, 1);
    assert.equal(r.outer, rows[0].outer);
    assert.ok(Math.abs(r.launchMps - 0.3) < 0.001);
    assert.ok(Math.abs(r.contact.speedBeforeMps - 0.3) < 0.005);
    assert.ok(Math.abs(r.contact.hullNoseM - 0.7) < 0.01);
    assert.ok(r.headNs.every((n) => n > 0));
    assert.equal(r.contact.flangeBeforeNs, 0);
    assert.ok([...r.lostBefore, ...r.lostAfter].every((n) => n === 0));
    assert.equal(r.sleeperNs + r.beamNs + r.strutNs + r.unknownContactNs, 0);
    if (r.compliance) {
      const c = r.compliance;
      assert.ok(
        c.maxStrokeMm.every((m) => m > 5 && m < 55),
        "non-compressing or bottomed-out device",
      );
      assert.ok(c.minStrokeMm.every((m) => m > -2));
      assert.ok(c.finalStrokeMm.every((m) => Math.abs(m) < 2));
      assert.ok(c.finalHeadMps.every((v) => Math.abs(v) < 0.01));
      assert.deepEqual(c.headContactNs, r.headNs);
      assert.ok(c.lastContactTick > c.firstContactTick);
      assert.ok(
        c.stopContactNs.every((n) => n === 0),
        "low-speed witness bottomed out",
      );
      assert.ok(c.appliedWorkJ.every((j) => j < 0));
      assert.ok(
        c.peakSpringJ > 0 && c.peakMechanicalJ <= 1.03 * c.initialEnergyJ,
      );
      assert.ok(
        c.trace.some(
          (t) =>
            t.strokeMm.every((m) => m > 5) && t.contactNs.some((n) => n > 0),
        ),
      );
      assert.equal(c.loadPaths.length, 2);
      for (const x of c.loadPaths) {
        assert.ok(Math.abs(x.stopM - config.travelM) < 0.00025);
        assert.deepEqual(x.missing, [
          "DISCONTINUOUS_BACKING",
          "DISCONTINUOUS_BACKING",
          "DISCONTINUOUS_BACKING",
          "DISCONTINUOUS_BACKING",
          "MISSING_GUIDE",
          "MISSING_GUIDE",
          "DISCONNECTED_STEM",
        ]);
        assert.deepEqual(x.shape.negative, ["OPEN_HEAD", "NON_CONVEX_HEAD"]);
      }
    }
  }
  // This gate is only for the 0.30 m/s bench. Hitting a buffer is not a
  // substitute for the controlled station brake or formal equipment review.
  const summary = rows.map((r) => {
    const [a, b] = r.headNs,
      balance = Math.abs(a - b) / (a + b);
    const reasons = [];
    if (balance > 0.05) reasons.push("IMPULSE_IMBALANCE");
    if (r.runoutM > 0.002) reasons.push("LATERAL_RUNOUT");
    if (r.railFlangeNs > 0) reasons.push("FLANGE_IMPULSE");
    if (Math.abs(r.finalVelMps[2]) > 0.02) reasons.push("REBOUND");
    return {
      fixture: r.compliance ? "compliant" : "rigid",
      first: r.swap ? "+X" : "-X",
      imbalance: +balance.toFixed(6),
      runoutMm: +(r.runoutM * 1e3).toFixed(3),
      finalZMps: r.finalVelMps[2],
      screen: reasons.length ? "HOLD" : "PASS",
      reasons,
    };
  });
  for (const [s, r] of summary.slice(2).entries()) {
    assert.ok(r.imbalance < summary[s].imbalance);
    assert.ok(r.runoutMm < summary[s].runoutMm);
  }
  return {
    criteria: {
      maxImbalance: 0.05,
      maxRunoutM: 0.002,
      maxFlangeNs: 0,
      maxAbsFinalMps: 0.02,
    },
    summary,
  };
}
