// Probe registered S4 positions against actual /?studio=2 map canvases. No
// movement/teleport, no test-only colour, no alternate render or water data.
import assert from "node:assert/strict";

export async function wetAtlas(page, survey, capture) {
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
    atlas.evaluate((c, survey) => {
      const { p, waters: w } = debug,
        matrix = window.v01Chart.draws.at(-1);
      const [a, b, cc, d, e, f] = matrix,
        project = (x, z) => [x * a + z * cc + e, x * b + z * d + f];
      const data = c
        .getContext("2d")
        .getImageData(0, 0, c.width, c.height).data;
      const radar = document.getElementById("radar"),
        small = radar
          .getContext("2d")
          .getImageData(0, 0, radar.width, radar.height).data;
      const color = (data, width, [u, v]) => {
        const i = 4 * (Math.floor(u) + width * Math.floor(v));
        return Array.from(data.slice(i, i + 4));
      };
      // Shallow/deep tile colours; the pre-existing chart has a white 50m
      // grid with 35/255 alpha over the pixels, including some intersections.
      const water = ([r, g, b, a]) =>
        a === 255 && b - r > 52 && g - r > 48 && b >= 190 && g >= 151;
      const [px, py] = project(p.x, p.z);
      let sx = 0,
        sy = 0,
        n = 0;
      for (let j = 0; j < data.length; j += 4)
        if (data[j] === 255 && data[j + 1] === 130 && data[j + 2] === 110) {
          n++;
          sx += ((j / 4) % c.width) + 0.5;
          sy += Math.floor(j / 4 / c.width) + 0.5;
        }
      const make = () => ({
        count: 0,
        fieldMiss: 0,
        chartMiss: 0,
        maxHeadError: 0,
      });
      const report = {
        matrix,
        old: make(),
        apron: make(),
        brook: make(),
        radar: { count: 0, chartMiss: 0 },
        dry: [],
        pin: {
          pixels: n,
          errorPx: n ? Math.hypot(px - sx / n, py - sy / n) : null,
        },
        faults: [],
      };
      const end = survey.points.at(-1);
      const downstream = w.plan.bodies.find((v) => v.id === survey.flowTo);
      if (!downstream || downstream.points[0].some((v, i) => v !== end[i]))
        throw Error("downstream port mismatch");
      const points = [...survey.points, ...downstream.points.slice(1, 5)];
      for (let i = 1; i < points.length; i++) {
        const [x0, y0, z0] = points[i - 1],
          [x1, y1, z1] = points[i];
        const count = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.25);
        for (let j = i === 1 ? 0 : 1; j <= count; j++) {
          const x = x0 + ((x1 - x0) * j) / count,
            z = z0 + ((z1 - z0) * j) / count,
            y = y0 + ((y1 - y0) * j) / count;
          const q = project(x, z);
          if (q[0] < 0 || q[0] >= c.width || q[1] < 0 || q[1] >= c.height)
            throw Error("centreline clipped");
          const col = w.surface(x, z, 0),
            src = x > end[0] ? survey.id : survey.flowTo;
          const part =
            src === survey.id
              ? report.brook
              : x > 248
                ? report.apron
                : report.old;
          part.count++;
          if (!col || col.body.id !== src || col.depth <= 0) part.fieldMiss++;
          else
            part.maxHeadError = Math.max(
              part.maxHeadError,
              Math.abs(col.surfaceY - y),
            );
          const rgba = color(data, c.width, q);
          if (!water(rgba)) {
            part.chartMiss++;
            if (report.faults.length < 4)
              report.faults.push({ at: [x, z], colour: rgba, device: q });
          }
          const ru = 140 + 1.75 * (x - p.x),
            rv = 140 + 1.75 * (z - p.z);
          if (Math.hypot(ru - 140, rv - 140) < 118) {
            report.radar.count++;
            const smallRGBA = color(small, radar.width, [ru, rv]);
            if (!water(smallRGBA)) {
              report.radar.chartMiss++;
              if (report.faults.length < 4)
                report.faults.push({
                  at: [x, z],
                  colour: smallRGBA,
                  radar: [ru, rv],
                });
            }
          }
        }
      }
      // Dry controls on each side of the upper reach; no painting an AABB.
      for (const [x, z] of [
        [345, 50],
        [358, 92],
        [344, 85],
      ]) {
        const col = w.surface(x, z, 0);
        report.dry.push({
          x,
          z,
          dry: !col,
          blue: water(color(data, c.width, project(x, z))),
        });
      }
      return report;
    }, survey);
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
  const full = await read(),
    k = (2 * 466) / 628;
  assert(
    full.matrix.every(
      (q, i) => Math.abs(q - [k, 0, 0, k, 510 - k * 66, 510][i]) < 0.001,
    ),
  );
  await tapDraw("#chartIn", false);
  const r = await atlas.boundingBox();
  const cdp = await page.context().newCDPSession(page);
  for (const [type, u, v] of [
    ["touchStart", 0.76, 0.57],
    ["touchMove", 0.565, 0.52],
    ["touchMove", 0.3, 0.48],
    ["touchEnd", 0, 0],
  ]) {
    await cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: u
        ? [{ x: r.x + u * r.width, y: r.y + v * r.height, id: 1 }]
        : [],
    });
  }
  // Wait for the real swipe to leave pointer capture. Keep the same
  // session until the final tap has actually reset the atlas.
  await page.waitForFunction(
    () =>
      window.v01Chart.touch.some(
        (e) => e[1] === "lostpointercapture" && e[2] === "atlas",
      ),
    null,
    { polling: 20, timeout: 4500 },
  );
  const panned = await read();
  assert(
    Math.abs(panned.matrix[0] - k * 1.5) < 0.001 &&
      Math.abs(panned.matrix[3] - k * 1.5) < 0.001,
  );
  assert(
    panned.matrix[4] < full.matrix[4] - 300,
    "touch pan did not reach eastern reach",
  );
  capture(
    Buffer.from(
      (await atlas.evaluate((c) => c.toDataURL())).split(",")[1],
      "base64",
    ),
  );
  await tapDraw("#chartAll", true);
  const reset = await read();
  assert.deepEqual(
    reset,
    full,
    "the same field and pixels must survive a zoom reset",
  );
  const touch = await page.evaluate(() => {
    window.v01Chart.release();
    return window.v01Chart.touch;
  });
  await cdp.detach();
  return { full, panned, resetMatch: true, touch };
}
