import { withBrowser, manual, ready } from "./browser.mjs";
import assert from "node:assert/strict";
await withBrowser(async (page) => {
  await manual(page);
  await page.goto("/");
  await ready(page);
  const result = await page.evaluate(async () => {
    const { school, phys, waters, game, p } = debug;
    const { stock } = await import("/src/cartography/water/habitat.ts");
    let residentCount = 0,
      plantCount = 0,
      peak = 0,
      deflections = 0,
      minClear = 1e3,
      inside = 0,
      fast = 0,
      glow = 0,
      travel = 0;
    const summary = [];
    for (const { site, boids } of school.shoals) {
      if (JSON.stringify(stock(waters, site.h)) !== JSON.stringify(site))
        throw Error(site.h.id + " non-repeatable");
      const centre = boids.center;
      game.warp(...site.h.at, 0);
      const residents = boids.fish;
      if (site.h.id === "bridge") {
        // A deliberate head-on approach to an actual bridge pier.
        const [x, z] = site.b.obstacles[4];
        residents[0].p.set(x + 1.35, -1.05, z);
        residents[0].v.set(-1, 0, 0);
      }
      const orig = residents.map((f) => f.p.clone());
      for (let i = 0; i < 220; i++) {
        boids.tick(0.05, p, 2);
        for (const f of residents) {
          const v = waters.sample(f.p, i * 0.05);
          if (
            !v ||
            !phys.clearForFish(f.p) ||
            v.body.id !== site.b.id ||
            f.p.y < v.bedY + 0.18 ||
            f.p.y > v.surfaceY - 0.18 ||
            f.p.distanceTo(centre) > site.h.radius + 0.01
          )
            throw Error("stray " + site.h.id + " " + f.p.toArray());
          for (const [x, z, r] of site.b.obstacles ?? []) {
            const c = Math.hypot(f.p.x - x, f.p.z - z) - r;
            minClear = Math.min(minClear, c);
            if (c < 0.16) inside++;
          }
          peak = Math.max(peak, f.v.length());
        }
      }
      const active = boids.moving;
      travel += residents.reduce(
        (sum, f, i) => sum + f.p.distanceTo(orig[i]),
        0,
      );
      deflections += boids.deflections;
      residentCount += residents.length;
      plantCount += site.plants.length;
      glow += residents.filter((f) => f.special).length;
      fast += site.plants.filter((a) => Math.hypot(...a.lean) > 0.29).length;
      boids.tick(0.1, p.clone().set(-219, 145, 224), 3);
      if (boids.moving !== 0) throw Error("far shoal active");
      summary.push([site.h.id, active, site.plants.length, boids.deflections]);
    }
    return {
      summary,
      residentCount,
      plantCount,
      peak,
      deflections,
      minClear,
      inside,
      fast,
      glow,
      travel,
    };
  });
  console.log(JSON.stringify(result, null, 2));
  assert(
    result.inside === 0 && result.minClear > 0.17 && result.deflections > 0,
  );
  assert(
    result.residentCount > 100 &&
      result.plantCount > 300 &&
      result.peak < 1.5 &&
      result.travel > 125,
  );
  assert(
    result.glow > 0 &&
      result.fast > 0 &&
      result.summary.find((r) => r[0] === "bridge")[3] > 0,
  );
  console.log(
    "PASS deterministic stocks, 11 s/site shoal containment, actual pier approach, plant flow, luminous rays, sleep",
  );
});
