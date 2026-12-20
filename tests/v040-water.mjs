// Diagnostic placements only. The continuous, warp-free tests are grand-tour and s4-dive.
import { manual, withBrowser, ready } from "./browser.mjs";
import assert from "node:assert/strict";
await withBrowser(async (page) => {
  await manual(page);
  await page.goto("/");
  await ready(page);
  const report = await page.evaluate(() => {
    const { game: g, p, scene, phys, waters, ground } = debug;
    const check = (a, msg) => {
      if (!a) throw Error(msg + " at " + p.toArray());
    };
    const wakes = [];
    scene.traverse((o) => {
      if (o.name === "s4/interaction/wake") wakes.push(o);
    });
    check(
      wakes.length === 1 && wakes[0].isInstancedMesh && !g.fx.ripple,
      "one wake renderer",
    );
    const step = g.traversal.step.bind(g.traversal),
      move = phys.move.bind(phys);
    let calls = 0,
      movements = 0,
      submerged = 0,
      catches = 0,
      ticks = 0,
      checks = 0;
    g.traversal.step = (...args) => {
      calls++;
      if (args[3] === "swim") {
        submerged++;
        const pre = waters.sample(p, g.time),
          col = args[2].water;
        check(
          pre &&
            col?.body === pre.body &&
            pre.surfaceY === col.surfaceY &&
            JSON.stringify(pre.current) === JSON.stringify(col.current),
          "fixed-step host used the S4 current",
        );
      }
      return step(...args);
    };
    phys.move = (...args) => {
      movements++;
      return move(...args);
    };
    const play = (n, forward = 0, dive = false, up = false) => {
      const d = p.clone().set(0, 0, -forward);
      for (let j = 0; j < n; j++) {
        calls = movements = 0;
        const before = g.traversalAnim?.strokePhase ?? 0;
        const initial = g.wake.counts.stroke;
        g.tick(d, dive, up, 0);
        const wet = waters.sample(p, g.time, 0);
        check(
          calls <= 1 && movements === 1,
          "duplicate traversal or Rapier move",
        );
        check(!g.swim || calls === 1, "missing swim owner");
        check(
          g.motion.depth === (wet ? Math.max(0, wet.surfaceY - p.y) : 0),
          "depth did not follow resolved feet",
        );
        if (g.wake.counts.stroke !== initial) {
          const phase = g.traversalAnim?.strokePhase ?? 0;
          check(
            g.swim &&
              initial + 1 === g.wake.counts.stroke &&
              Math.floor(before * 2) !== Math.floor(phase * 2),
            "unpaired wake",
          );
          catches++;
        }
        if (wet) checks++;
        ticks++;
      }
    };
    g.warp(6, -0.69, 43, 0);
    play(130, 1);
    check(g.swim && !g.ascendInWater && catches >= 2, "surface crawl");
    g.handle("jump");
    check(!g.swim && g.v.y > 6, "surface jump suppressed");
    play(7);
    check(p.y > -0.1, "surface jump did not rise");
    g.warp(6, -3, 43, 0);
    play(3);
    check(g.swim && g.ascendInWater, "deep ascent");
    g.handle("R");
    g.handle("jump");
    check(
      !g.fly && g.action !== "jump" && g.swim,
      "submerged flight or upward impulse",
    );
    const y = p.y;
    play(95, 0, false, true);
    check(p.y > y + 1 && !g.fly, "did not rise under swim force");
    g.warp(-84, -27.69, -176, 0);
    play(6);
    check(g.swim && g.ascendInWater, "gallery has low roof");
    g.handle("jump");
    check(g.swim && g.action !== "jump", "gallery jump");
    play(75, 0, true);
    check(g.motion.depth > 1.5 && g.swim, "gallery plunge");
    g.wake.draw(g.time);
    check(wakes[0].count > 0, "dive wake");
    g.warp(0, ground(0, 115), 115, 0);
    check(
      !g.swim && !g.ascendInWater && !g.motion.depth && !wakes[0].count,
      "warp leak",
    );
    play(22);
    return {
      ticks,
      submerged,
      checks,
      catches,
      wakes: wakes.length,
      counts: g.wake.counts,
      position: p.toArray(),
    };
  });
  assert(report.submerged > 200 && report.catches >= 2);
  console.log(
    "PASS C03 + S4 single-owner steps, shared drift, stroke event, jump/ascend, dive/warp",
    JSON.stringify(report),
  );
});
