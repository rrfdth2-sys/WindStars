// Audit the moving vehicle, not only the actor/platform centre. These are
// Rapier intersection queries against streamed game geometry including roofs.
import { withBrowser, manual, ready } from "./browser.mjs";
import assert from "node:assert/strict";
await withBrowser(async (page) => {
  await manual(page);
  await page.goto("/");
  await ready(page);
  const data = await page.evaluate(async () => {
    const V = debug.p.constructor;
    const { phys } = debug,
      c = phys.carriers.find((c) => c.line?.id === "ridge-cable");
    const S = (near) => new c.collider.shape.constructor(...near);
    const shells = [
      ["deck", [0, -0.21, 0], [2.48, 0.2, 1.89]],
      ["roof", [0, 3.2, 0], [2.72, 0.38, 2.31]],
      ["passengers", [0, 1.46, 0], [2.28, 1.42, 1.94]],
      ["hanger", [0, 5.02, 0], [0.82, 1.4, 0.37]],
      ["trolley", [0, 6.84, 0], [0.98, 0.47, 0.55]],
    ];
    const report = [];
    const crew = (d) => {
      if (d.parent() || !d.isEnabled()) return false;
      const p = d.translation(),
        h = d.shape.halfExtents;
      // The intentionally raised boarding lip may overlap the lower edge
      // of the swept deck by centimetres. Ignore only its surveyed support.
      return (
        !h ||
        !c.stops.some(
          ({ safe }) =>
            Math.abs(p.x - safe.x) < 0.01 &&
            Math.abs(p.z - safe.z) < 0.01 &&
            Math.abs(p.y - safe.y + 0.19) < 0.01 &&
            Math.abs(h.y - 0.19) < 0.01,
        )
      );
    };
    function around(f) {
      const contacts = [];
      for (const [name, dis, half] of shells) {
        const shape = S(half);
        const delta = new V(...dis).add(c.pos);
        phys.world.intersectionsWithShape(
          delta,
          { w: 1, x: 0, y: 0, z: 0 },
          shape,
          (col) => {
            contacts.push({
              name,
              frame: f,
              cabin: c.pos.toArray(),
              block: [...Object.values(col.translation())],
              kind: col.shapeType(),
              size: col.shape.halfExtents,
            });
            return true;
          },
          undefined,
          undefined,
          undefined,
          undefined,
          crew,
        );
      }
      return contacts;
    }
    phys.stream(c.pos);
    phys.world.updateSceneQueries();
    report.push(...around(0));

    const runs = [];
    for (const target of [1, 0]) {
      c.interact(c.pos)?.action();
      let n = 1;
      for (; n <= 2600 && c.moving; n++) {
        c.advance(c.pos, false);
        phys.stream(c.pos);
        phys.world.step();
        report.push(...around(n));
      }
      if (c.moving || c.station !== target) throw Error("no arrival " + n);
      runs.push(n);
    }
    return {
      report: report.slice(0, 10),
      total: report.length,
      runs,
      end: c.pos.toArray(),
    };
  });
  console.log(JSON.stringify(data, null, 2));
  if (!process.env.DIAG)
    assert.equal(data.total, 0, "swept cable cabin intersects world");
});
