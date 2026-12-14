// Run the actual B24 entry and fixed-step player, with a test observer only.
// No W11 code in the browser. Each leg starts with test-only placement, not a traversal claim.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { manual, ready, withBrowser } from "./browser.mjs";

const { control, observed } = await withBrowser(async (page) => {
  await manual(page);
  await page.goto("/");
  await ready(page);
  return page.evaluate(async () => {
    const { game: g, p, phys, waters } = window.debug;
    const { createHydroPreview } =
      await import("/studio/forge/hydro-preview.ts");
    // Deliberately absurd shadow readings make accidental application conspicuous.
    const observer = createHydroPreview(waters.plan, {
      schema: "w11-hydro/1",
      nodes: [
        { id: "src", kind: "source" },
        { id: "sink", kind: "storage", hostWaterId: "moon-lake" },
      ],
      links: [
        {
          id: "in",
          kind: "reach",
          hostWaterId: "ravine",
          from: "src",
          to: "sink",
        },
      ],
    });
    const reader = {
      storageState: () => ({ level_m: 100, volume_m3: 900 }),
      sampleReach: () => ({
        depth_m: 4,
        meanVelocity_ms: 55,
        surfaceElevation_m: 88,
        section: { bottomWidth_m: 2, sideSlope: 0, bankfullDepth_m: 9 },
      }),
      linkState: () => ({ flow_m3s: 400, overbank: false }),
      area: () => 8,
    };
    const step = g.traversal.step.bind(g.traversal),
      move = phys.move.bind(phys);
    let active = false,
      passes = 0,
      steps = 0,
      moves = 0;
    g.traversal.step = (...args) => {
      steps++;
      const col = args[2].water;
      if (args[3] !== "swim" || !col) throw Error("Expected swimming");
      if (active) {
        const orig = JSON.stringify(col);
        const sample = observer.observe(args[2].position, col, reader);
        if (
          sample.mode !== "w11-shadow" ||
          sample.hostWaterId !== col.body.id ||
          !Object.isFrozen(sample) ||
          JSON.stringify(col) !== orig
        )
          throw Error(
            "Observer did not stay detached: " + JSON.stringify(sample),
          );
        passes++;
      }
      return step(...args);
    };
    phys.move = (...args) => {
      moves++;
      return move(...args);
    };
    const river = waters.plan.bodies.find((b) => b.id === "ravine");
    const [x, , z] = river.points.find((a) => a[0] === 228);
    const initialTime = g.time;
    function trial(shadow) {
      active = shadow;
      passes = 0;
      const trace = [],
        ids = new Set();
      let swims = 0,
        rapier = 0;
      // Reset only this disposable diagnostic fixture's clock for a paired replay.
      g.time = initialTime;
      for (const point of [
        [6, -3, 43],
        [x, -1.3, z],
      ]) {
        g.warp(...point, 0);
        const zero = p.clone().set(0, 0, 0);
        for (let i = 0; i < 90; i++) {
          steps = moves = 0;
          g.tick(zero, i < 12, i >= 55 && i < 65, 0);
          if (!g.swim || steps !== 1 || moves !== 1)
            throw Error("Unexpected motion owners " + [steps, moves, g.swim]);
          const wet = waters.sample(p, g.time);
          if (!wet) throw Error("Lost water");
          ids.add(wet.body.id);
          swims += steps;
          rapier += moves;
          trace.push([
            ...p.toArray(),
            ...g.v.toArray(),
            wet.current.x,
            wet.current.y,
            wet.current.z,
            g.motion.depth,
          ]);
        }
      }
      return { swims, rapier, passes, ids: [...ids], trace };
    }
    return { control: trial(false), observed: trial(true) };
  });
});
assert.deepEqual(control.ids, ["moon-lake", "ravine"]);
assert.equal(observed.passes, 180);
assert.deepEqual(observed.trace, control.trace);
const { trace, ...summary } = observed;
console.log(
  JSON.stringify(
    {
      test: "tests/v01-c-owner.mjs",
      result: "PASS",
      mode: "Chromium / B24; paired test placements, not a through-walk",
      controlTicks: control.trace.length,
      shadowTicks: trace.length,
      ...summary,
      traceEqual: "exact position, velocity, current, depth every tick",
      traceSha256: createHash("sha256")
        .update(JSON.stringify(trace))
        .digest("hex"),
      W11InGame: "NOT RUN; observer test double only",
      Android: "NOT RUN",
    },
    null,
    2,
  ),
);
