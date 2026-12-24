// The marker centres are reference landmarks, never modified or hidden.
// Project the camera-to-head line segment against their glowing cores.
import assert from "node:assert/strict";
const gems = {
  village: [111, 9.55, 194],
  garden: [145, 113.55, -132],
  pier: [196, 113.55, -132],
  spire: [207, 123.55, -180],
};
export async function checkViews({ page, choose, shot }) {
  const spots = await page
    .locator("#field-list button")
    .evaluateAll((bs) =>
      bs.map((b) => [b.dataset.spawn, b.querySelector("b").textContent]),
    );
  assert.equal(spots.length, 16);
  const blocked = [];
  for (const [name, layer] of spots) {
    await choose(name);
    const data = await page.evaluate((gem) => {
      const { camera, hero, game: g, phys, world } = debug;
      const eye = hero.bone("eyes").getWorldPosition(g.p.clone());
      camera.updateMatrixWorld();
      const view = eye.clone().project(camera);
      const v = eye.clone().sub(camera.position);
      let gap;
      if (gem) {
        const s = g.p.clone().fromArray(gem).sub(camera.position);
        const t = Math.min(1, Math.max(0, s.dot(v) / v.lengthSq()));
        gap = s.addScaledVector(v, -t).length();
      }
      return {
        visible: camera.layers.isEnabled(1),
        x: view.x,
        y: view.y,
        range: v.length(),
        gap,
        at: g.p.toArray(),
        layer: world.layer(g.p),
        land: phys.grounded && !g.swim && !g.fly,
      };
    }, gems[name]);
    console.log(
      "view",
      name,
      JSON.stringify(data, (_, v) =>
        typeof v === "number" ? +v.toFixed(3) : v,
      ),
    );
    if (gems[name]) await shot(name);
    if (
      !data.land ||
      data.layer !== layer ||
      !data.visible ||
      data.range < 1.14 ||
      Math.abs(data.x) > 0.74 ||
      Math.abs(data.y) > 0.8 ||
      (gems[name] && !(data.gap > 1))
    )
      blocked.push(name);
  }
  assert.deepEqual(blocked, []);
  console.log(
    "PASS 16 supported arrivals, visible character, clear of village and sky markers",
  );
}
