import { withBrowser, manual, ready } from "./browser.mjs";
import assert from "node:assert/strict";
await withBrowser(async (page) => {
  await manual(page);
  await page.goto("/");
  await ready(page);
  const result = await page.evaluate(async () => {
    const { waters } = await import("/src/cartography/water/map.ts");
    const { dropAt } = await import("/src/cartography/water/field.ts");
    const { cascades, phys, camera, p, scene } = debug;
    const f = waters.falls[0];
    const [crest, foot] = f.points;
    const drop = dropAt(f, Math.sqrt(f.wall.drop / (crest[1] - foot[1])));
    const a = scene.getObjectByName("s4/fall/braided"),
      b = scene.getObjectByName("s4/fall/distance");
    const origin = p.clone().set(drop.x + f.wall.offset, drop.y, drop.z + 4);
    const dir = p.clone().set(0, 0, -1);
    const wallHit = phys.ray(origin, dir, 8);
    let time = 1;
    const check = (q, c, head) => {
      const pos = p.clone().set(...head);
      camera.position.set(...c);
      return { ...cascades.update(camera, pos, q, ++time) };
    };
    const matrix = [0, 1, 2, 3].map((q) =>
      check(q, [26, 4, 14], [26, -0.65, 15]),
    );
    const far = check(1, [26, 3, 141], [26, 0, 42]);
    const underwater = check(2, [26, -3, 12], [26, -6, 15]);
    const occluded = check(2, [28, 38, 0], [28, 36, -1]);
    const absent = check(1, [-230, 0, -230], [-230, 0, -230]);
    return {
      wallHit,
      matrix,
      far,
      underwater,
      occluded,
      absent,
      nearTris: a.geometry.index.count / 3,
      farTris: b.geometry.index.count / 3,
      upstream: scene.getObjectByName("s4/source/sky-creek").geometry.attributes
        .position.count,
      impact: scene.getObjectByName("s4/fall/wash").position.toArray(),
    };
  });
  console.log(JSON.stringify(result, null, 2));
  assert(result.wallHit < 5 && result.wallHit > 1.8);
  assert(
    result.matrix.every((x) => x.detail) &&
      result.matrix[0].particles < result.matrix[2].particles,
  );
  assert(
    !result.far.detail &&
      result.far.particles === 0 &&
      result.absent.visible === 0,
  );
  assert(result.nearTris > result.farTris * 4 && result.upstream === 12);
  assert(
    result.underwater.cutoff < result.matrix[0].cutoff &&
      result.far.cutoff < result.matrix[0].cutoff &&
      result.occluded.occluded,
  );
  assert(Math.abs(result.impact[1]) < 0.045);
  console.log(
    "PASS real island source / Rapier cliff hit / water-level wash / LOD / distance and occlusion filters",
  );
});
