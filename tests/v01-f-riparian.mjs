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
      assert.equal(s.wet, 0);
      result.status = "PASS scoped bank trial";
    }
    save("riparian", result);
  });
}
