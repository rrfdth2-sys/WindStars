// Sample visible pixels of the two existing map canvases. A runtime B06
// plinth is measured independently in its own local coordinate frame.
import assert from "node:assert/strict";
export async function traceMap(page, plots, shot) {
  const station = await page.evaluate(() => debug.p.toArray());
  await page.tap("#map");
  const atlas = page.locator("#atlas");
  // Observe the real unaltered base draw's matrix to measure the result of
  // touch panning. The overview also has an independently known projection.
  await atlas.evaluate((c) => {
    const ctx = c.getContext("2d"),
      original = ctx.drawImage;
    window.v01Chart = { draws: [], touch: [] };
    const log = (event) => {
      window.v01Chart.touch.push([
        Math.round(event.timeStamp),
        event.type,
        event.target.id,
        event.pointerId ?? null,
      ]);
    };
    const events = [
      "pointerdown",
      "pointerup",
      "pointercancel",
      "lostpointercapture",
      "click",
    ];
    events.forEach((t) => document.addEventListener(t, log, true));
    ctx.drawImage = function (image, ...args) {
      if (image.width === 510 && image.height === 510) {
        const { a, b, c, d, e, f } = this.getTransform();
        window.v01Chart.draws.push([a, b, c, d, e, f]);
      }
      return original.call(this, image, ...args);
    };
    window.v01Chart.release = () => {
      ctx.drawImage = original;
      events.forEach((t) => document.removeEventListener(t, log, true));
    };
  });
  const read = () =>
    atlas.evaluate(
      (c, plots) => {
        const { p } = debug;
        const matrix = window.v01Chart.draws.at(-1);
        const test = (id, [a, b, c, d, e, f]) => {
          const surface = document.getElementById(id),
            ctx = surface.getContext("2d");
          const pixels = ctx.getImageData(
            0,
            0,
            surface.width,
            surface.height,
          ).data;
          const sample = (x, z) => {
            const u = a * x + c * z + e,
              v = b * x + d * z + f;
            if (u < 0 || v < 0 || u >= surface.width || v >= surface.height)
              throw Error("clip " + [id, u, v]);
            const off = 4 * (Math.floor(v) * surface.width + Math.floor(u));
            const rgba = [...pixels.slice(off, off + 4)];
            return { uv: [u, v], rgba };
          };
          // #b86951 is the existing house key; 50 m grid lines add white over it.
          const roof = ({ rgba: [r, g, b, a] }) =>
            a === 255 &&
            r >= 180 &&
            r <= 208 &&
            g >= 101 &&
            g <= 153 &&
            b >= 77 &&
            b <= 136 &&
            r - g >= 55 &&
            g - b >= 15;
          const result = plots.map(({ id, x, z }) => {
            const data = sample(x, z),
              unit = lots.select(id);
            if (!unit) return { id, reserve: true, ...data, hit: roof(data) };
            const { probe } = unit;
            const bounds = probe.anchors.collision_boxes.find(
              (q) => q.tag === "foundation_plinth",
            );
            const inners = [],
              outers = [];
            for (const u of [-0.55, 0, 0.55])
              for (const v of [-0.55, 0, 0.55]) {
                const hi = bounds.max,
                  lo = bounds.min;
                const point = (i, k) =>
                  (hi[i] + lo[i] + (hi[i] - lo[i]) * k) / 2;
                const at = probe.toWorld(
                  p.clone().set(point(0, u), hi[1], point(2, v)),
                );
                inners.push(roof(sample(at.x, at.z)));
              }
            // Mid-right, left and back, clear of the doorstep.
            for (const [axis, sign] of [
              [0, 1],
              [0, -1],
              [2, -1],
            ]) {
              const q = p.clone().set(0, bounds.max[1], 0);
              q.setComponent(
                axis,
                (sign === 1 ? bounds.max : bounds.min)[axis] + sign * 1.25,
              );
              const at = probe.toWorld(q);
              outers.push(roof(sample(at.x, at.z)));
            }
            return {
              id,
              ...data,
              hit: roof(data),
              inside: inners.filter(Boolean).length,
              outside: outers.filter(Boolean).length,
            };
          });
          return result;
        };
        return {
          matrix,
          atlas: test("atlas", matrix),
          radar: test("radar", [
            1.75,
            0,
            0,
            1.75,
            140 - 1.75 * p.x,
            140 - 1.75 * p.z,
          ]),
        };
      },
      plots.map(({ id, x, z }) => ({ id, x, z })),
    );
  // A touchscreen tap is not an acknowledgement of the resulting click.
  // Check the real UI and the new projected render, not a timed delay.
  const tapDraw = async (selector, expectAll) => {
    const previous = await page.evaluate(() => window.v01Chart.draws.length);
    await page.tap(selector);
    try {
      await page.waitForFunction(
        ([n, expected]) =>
          window.v01Chart.draws.length > n &&
          document.querySelector("#chartAll")?.getAttribute("aria-pressed") ===
            String(expected),
        [previous, expectAll],
        { polling: 50, timeout: 5000 },
      );
    } catch (e) {
      const log = await page.evaluate(() => window.v01Chart.touch);
      throw Error(
        selector +
          ": expected draw " +
          expectAll +
          " after touch: " +
          JSON.stringify(log),
      );
    }
  };
  await tapDraw("#chartAll", true);
  const overview = await read(),
    k = (2 * 466) / 628;
  assert(
    overview.matrix.every(
      (v, i) => Math.abs(v - [k, 0, 0, k, 510 - k * 66, 510][i]) < 0.001,
    ),
  );
  const homes = plots.filter((t) =>
    ["cottage_single", "cottage_loft"].includes(t.model),
  );
  const mean = (key) =>
    homes.reduce((sum, p) => sum + p[key], 0) / homes.length;
  const dx = ((mean("x") - 66) * k) / 1020,
    dz = (mean("z") * k) / 1020;
  const r = await atlas.boundingBox();
  const cdp = await page.context().newCDPSession(page);
  for (const [type, u, v] of [
    ["touchStart", 0.8, 0.63],
    ["touchMove", 0.8 - dx / 2, 0.63 - dz / 2],
    ["touchMove", 0.8 - dx, 0.63 - dz],
    ["touchEnd", 0, 0],
  ]) {
    await cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: u
        ? [{ x: r.x + r.width * u, y: r.y + r.height * v, id: 1 }]
        : [],
    });
  }
  await page.waitForFunction(
    () =>
      window.v01Chart.touch.some(
        (e) => e[1] === "lostpointercapture" && e[2] === "atlas",
      ),
    null,
    { polling: 40, timeout: 8000 },
  );
  await cdp.detach();
  // Chromium mobile may swallow click when the next tap overlaps the
  // post-swipe fling. Observe the actual end event and double-tap window.
  await page.waitForFunction(
    () => performance.now() - window.v01Chart.touch.at(-1)[0] > 620,
  );
  for (let i = 0; i < 4; i++) await tapDraw("#chartIn", false);
  const zoom = await read();
  await shot("map-detail");
  await tapDraw("#chartAll", true);
  const reset = await read();
  await page.evaluate(() => window.v01Chart.release());
  await page.tap("#close");
  assert.deepEqual(await page.evaluate(() => debug.p.toArray()), station);
  assert.deepEqual(overview, reset);
  assert(Math.abs(zoom.matrix[0] - k * 1.5 ** 4) < 0.001);
  const checks = [...overview.atlas, ...overview.radar, ...zoom.atlas];
  const failures = checks.filter((row) =>
    row.reserve ? row.hit : !row.hit || row.inside !== 9 || row.outside !== 0,
  );
  console.log("map failures", JSON.stringify(failures));
  return {
    overview,
    zoom,
    station,
    failures,
    reset: true,
    checked: failures.length === 0,
  };
}
