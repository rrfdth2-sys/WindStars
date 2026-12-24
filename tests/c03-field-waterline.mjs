// Replay the 30 Hz field movie, recording actual rendered landmark heights
// and camera distance on consecutive frames near the moon lake surface.
import assert from "node:assert/strict";

export function observeWaterline(page, out) {
  const readings = [];
  const stills = process.env.FAST
    ? []
    : [
        271, 273, 274, 275, 283, 296, 297, 298, 299, 301, 313, 323, 357, 387,
        431,
      ];
  async function advance(start, count) {
    for (const end of [
      ...stills.filter((k) => k > start && k < start + count),
      start + count,
    ]) {
      const draw = stills.includes(end);
      const samples = await page.evaluate(
        ({ start, end, draw }) => {
          const { renderer, hero, game: g, camera } = debug;
          const original = renderer.render;
          const a = [];
          try {
            for (let i = start + 1; i <= end; i++) {
              renderer.render = draw && i === end ? original : () => {};
              tick((now += 1000 / 30));
              if (i < 265) continue;
              // The lake has a horizontal still-water surface at y = 0.
              const at = (n) => hero.bone(n).getWorldPosition(g.p.clone());
              const eye = at("eyes");
              const tip = hero
                .bone("blade")
                .localToWorld(g.p.clone().set(0, 1.085, 0));
              const sheath = hero
                .bone("scabbard")
                .localToWorld(
                  g.p
                    .clone()
                    .set(0, 1.085 * Math.cos(1.83), 1.085 * Math.sin(1.83)),
                );
              camera.updateMatrixWorld();
              const view = eye.clone().project(camera);
              a.push({
                i,
                wet: g.swim,
                pose: hero.poseState,
                root: g.p.y,
                eye: eye.y,
                chest: at("chest").y,
                tip: tip.y,
                draw: g.motion.draw,
                misalignment: tip.distanceTo(sheath),
                lens: camera.position.y,
                distance: eye.distanceTo(camera.position),
                speed: g.traversalAnim?.horizontalSpeed,
                x: view.x,
                y: view.y,
                submerged: debug.optics.stats.submerged,
                range: camera.position.distanceTo(hero.root.position),
              });
            }
          } finally {
            renderer.render = original;
          }
          return a;
        },
        { start, end, draw },
      );
      readings.push(...samples);
      if (draw)
        await page.screenshot({
          path: out + "/lake" + end + ".png",
          timeout: 90000,
        });
      start = end;
    }
  }
  function verify() {
    for (const row of readings)
      console.log(
        "lake",
        JSON.stringify(row, (_, v) =>
          typeof v === "number" ? +v.toFixed(3) : v,
        ),
      );
    const split = readings.filter(
      (r) => r.wet && r.eye < -0.05 && r.lens > 0.05,
    );
    const crawl = readings.filter((r) => r.i >= 321 && r.i <= 378);
    const floating = readings.filter((r) => r.i > 477);
    const sheathed = readings.filter((r) => r.wet && !r.draw);
    const max = (rows, k) => Math.max(...rows.map((r) => r[k]));
    const min = (rows, k) => Math.min(...rows.map((r) => r[k]));
    const average = (rows, k) =>
      rows.reduce((sum, r) => sum + r[k], 0) / rows.length;
    console.log(
      "lake summary",
      JSON.stringify(
        {
          occluded: split.map((r) => r.i),
          crawlEye: min(crawl, "eye"),
          crawlChest: average(crawl, "chest"),
          range: average(crawl, "distance"),
          highestScabbardTip: max(crawl, "tip"),
          maxMisalignment: max(sheathed, "misalignment"),
          floatEye: min(floating, "eye"),
          floatChest: min(floating, "chest"),
        },
        (_, v) => (typeof v === "number" ? +v.toFixed(4) : v),
      ),
    );
    assert.equal(readings.length, 499 - 264);
    assert.equal(split.length, 0, "swimmer hidden behind lake surface");
    assert(min(crawl, "eye") > 0.08 && average(crawl, "distance") < 5);
    assert(sheathed.length > 175 && max(sheathed, "misalignment") < 0.0001);
    assert(max(crawl, "tip") < 0.1, "the sheath must trail the prone swimmer");
    assert(crawl.every((r) => r.wet && r.pose === "crawl"));
    assert(floating.every((r) => r.wet && r.pose === "float"));
    assert(readings.every((r) => Math.abs(r.x) < 0.7 && Math.abs(r.y) < 0.9));
  }
  return { advance, verify };
}
