import { manual, ready, withBrowser } from "./browser.mjs";
import assert from "node:assert/strict";
await withBrowser(async (page) => {
  await manual(page);
  await page.goto("/");
  await ready(page);
  const data = await page.evaluate(() => {
    const { optics, renderer, camera, game, scene } = debug;
    const read = (y, q, pt = [14, 36]) => {
      camera.position.set(pt[0], y, pt[1]);
      optics.update(camera, q, 1, 1);
      return { ...optics.stats };
    };
    const cross = [0.35, 0.1, 0, -0.1, -0.32, -1.2, -4].map((y) => read(y, 2));
    const grade = [0, 1, 2, 3].map((q) => read(-3, q));
    const cave = read(-30, 1, [-144, -166]);
    const flow =
      scene.getObjectByName("s4/lake-and-river").material.uniforms.flowField
        .value;
    game.warp(18, -7, 29, 0);
    tick(performance.now() + 80);
    const gl = renderer.getContext();
    gl.finish();
    return {
      cross,
      grade,
      cave,
      actual: { ...optics.stats },
      textures: renderer.info.memory.textures,
      atlas: flow.image.data.length,
      error: gl.getError(),
    };
  });
  console.log(JSON.stringify(data, null, 2));
  assert.equal(data.cross[0].submerged, 0);
  assert(data.cross.at(-1).submerged === 1);
  for (let i = 1; i < 5; i++)
    assert(data.cross[i].submerged > data.cross[i - 1].submerged);
  assert(
    data.grade[0].particles < data.grade[2].particles &&
      data.grade[0].beams === 0 &&
      data.grade[2].beams > 0,
  );
  assert(data.cave.beams === 0 && data.cave.density > data.grade[1].density);
  assert(
    data.actual.depth > 2 &&
      data.actual.submerged === 1 &&
      data.error === 0 &&
      data.atlas === 262144,
  );
  console.log(
    "PASS surface transition / tiered optics / mine isolation / 256 KiB field / real underwater draw",
  );
});
