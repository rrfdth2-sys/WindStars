import assert from "node:assert/strict";
import { withBrowser } from "./browser.mjs";
import { pilot } from "./network-controls.mjs";
import { cfg, start, save, d, sha } from "./v01-f-bridge.mjs";

// Read real Three geometry and native S4 columns; no decoration fixture.
export async function scanRoots() {
  const { height } = await import("/src/land.ts");
  const { oldWorld } = await import("/src/cartography/exterior.ts");
  const { waters, scene } = debug;
  let stats = {
    tiles: 0,
    blades: 0,
    stems: 0,
    submitted: 0,
    wet: 0,
    wetStems: 0,
    wetSubmitted: 0,
    wetDeep: 0,
    worstDepth: 0,
    floatBoth: 0,
    examples: [],
  };
  scene.traverse((m) => {
    if (
      !m.isMesh ||
      !m.visible ||
      !m.material.uniforms?.walker ||
      !m.geometry.attributes.sway ||
      !m.geometry.attributes.tint
    )
      return;
    const {
      drawRange,
      attributes: { position: p, sway: s },
    } = m.geometry;
    if (!m.matrixWorld.equals(m.matrixWorld.clone().identity()))
      throw Error("meadow frame changed");
    stats.tiles++;
    for (let i = 0; i < p.count; i += 3) {
      if (s.getX(i) !== 0 || s.getX(i + 1) !== 0 || s.getX(i + 2) <= 0)
        continue;
      let dx = p.getX(i + 1) - p.getX(i);
      const stem = Math.abs(dx - 0.024) < 0.0001;
      if (!stem && Math.abs(dx - 0.044) > 0.0001)
        throw Error("unknown root geometry");
      const x = (p.getX(i) + p.getX(i + 1)) / 2,
        z = (p.getZ(i) + p.getZ(i + 1)) / 2;
      if (oldWorld(x, z)) continue;
      const y = p.getY(i),
        col = waters.surface(x, z, 0),
        hit = col?.body.layer === "L0" && col.depth > 0;
      const submitted =
        i >= drawRange.start && i + 3 <= drawRange.start + drawRange.count;
      if (stem) stats.stems++;
      else stats.blades++;
      if (submitted) stats.submitted++;
      if (
        [i, i + 1].every(
          (j) => p.getY(j) > height(p.getX(j), p.getZ(j)) + 0.015,
        )
      )
        stats.floatBoth++;
      if (hit) {
        stats.wet++;
        if (stem) stats.wetStems++;
        if (submitted) stats.wetSubmitted++;
        if (col.depth > 0.5) stats.wetDeep++;
        stats.worstDepth = Math.max(stats.worstDepth, col.depth);
        if (stats.examples.length < 3 && submitted && stem)
          stats.examples.push([x, y, z, col.body.id, col.depth]);
      }
    }
  });
  return stats;
}

if (import.meta.main) {
  let result = {
    build: process.argv.includes("--before") ? "F03 before" : "F04 after",
    district: sha([d]),
    status: "HOLD",
  };
  await withBrowser(async (page, _, __, browser) => {
    result.chromium = browser.version();
    await page.addInitScript(
      (c) =>
        sessionStorage.setItem("windstars.studio.trial.2", JSON.stringify(c)),
      cfg,
    );
    const { drive, go } = await pilot(page, {
      url: "/?studio=2",
      start: [start[0], start[2]],
    });
    await drive(35);
    for (const pair of [
      [342, 85],
      [344, 85],
      [345, 83],
      [346, 81],
      [347, 79],
      [348, 77],
      [349, 75],
      [350, 73],
    ])
      result.stop = await go(...pair, "L0");
    assert(!result.stop.swimFrames && result.stop.ground);
    await drive(10);
    await page.evaluate(() => tick(performance.now()));
    result.measured = await page.evaluate(scanRoots);
    console.log(JSON.stringify(result));
    save("riparian", result);
    const s = result.measured;
    assert(s.tiles && s.blades && s.stems && s.submitted);
    if (process.argv.includes("--before")) {
      assert(s.wet > 0 && s.wetSubmitted > 0);
      result.status = "HOLD terrestrial plants in S4";
    } else {
      result.bank = await page.evaluate(scanBank);
      save("riparian", result);
      console.log(result.bank);
      const b = result.bank;
      assert(b.probes > b.cuts && b.wet > 1000 && b.under > 0 && b.legacy > 0);
      assert.deepEqual(b.first, b.second);
      assert.equal(
        b.oldCut +
          b.outsideCut +
          b.missing +
          b.edgeMiss +
          b.underWet +
          s.floatBoth,
        0,
      );
      assert.equal(s.wet, 0);
      result.status = "PASS scoped bank trial";
    }
    save("riparian", result);
  });
}
// Check sampling coverage against native S4, not the mask's internal lookup.
// This is a grid probe, not a traversal or evidence of water rendering.
async function scanBank() {
  const { bankMask } = await import("/src/cartography/water/bank-roots.ts");
  const { insideRing, oldWorld } = await import("/src/cartography/exterior.ts");
  const { waters, scene } = debug;
  if (waters.ports.length !== 1) throw Error("wrong count");
  const [port] = waters.ports;
  const { mask, stats } = bankMask(waters, port);
  let probes = 0,
    legacy = 0,
    cuts = 0,
    wet = 0,
    missing = 0,
    oldCut = 0,
    outsideCut = 0,
    edgeMiss = 0,
    under = 0,
    underWet = 0;
  const [x0, z0, x1, z1] = mask.bounds;
  for (let x = x0 - 0.21; x <= x1 + 0.5; x += 0.5)
    for (let z = z0 - 0.117; z <= z1 + 0.5; z += 0.5) {
      const c = waters.surface(x, z, 0),
        retainOld = oldWorld(x, z),
        cut = mask.contains(x, z, 0);
      if (cut) cuts++;
      if (retainOld) {
        legacy++;
        if (cut) oldCut++;
        continue;
      }
      if (!insideRing(port.ring, x, z)) {
        if (cut) outsideCut++;
        continue;
      }
      probes++;
      if (c && (c.body.id === port.body.id || c.body.id === port.target.id)) {
        wet++;
        if (!cut) missing++;
        for (const [i, j] of [
          [0.17, 0],
          [-0.17, 0],
          [0, 0.17],
          [0, -0.17],
        ]) {
          if (
            !oldWorld(x + i, z + j) &&
            insideRing(port.ring, x + i, z + j) &&
            !mask.contains(x + i, z + j, 0)
          )
            edgeMiss++;
        }
      }
    }
  const first = stats();
  for (let x = x0 - 0.21; x <= x1 + 0.5; x += 0.5)
    for (let z = z0 - 0.117; z <= z1 + 0.5; z += 0.5) mask.contains(x, z, 0);
  const second = stats();
  scene.traverse((m) => {
    if (
      !m.isMesh ||
      !m.visible ||
      !m.geometry.attributes.softness ||
      !m.geometry.attributes.shade
    )
      return;
    const p = m.geometry.attributes.position;
    if (p.count % 5) throw Error("undergrowth geometry drift");
    for (let i = 0; i < p.count; i += 5) {
      const x = p.getX(i),
        z = p.getZ(i);
      if (oldWorld(x, z)) continue;
      under++;
      if (waters.surface(x, z, 0)) underWet++;
    }
  });
  return {
    probes,
    legacy,
    cuts,
    wet,
    missing,
    oldCut,
    outsideCut,
    edgeMiss,
    under,
    underWet,
    first,
    second,
  };
}
