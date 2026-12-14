// Real /?studio=2 in a fresh Playwright context. A supplied compiled array
// replaces the synthetic chart fixture; no district or save file is written.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { withBrowser, ready, manual, snap } from "./browser.mjs";
const sha = (x) => createHash("sha256").update(x).digest("hex");
const b24 = JSON.parse(readFileSync(process.argv[2], "utf8"));
assert.equal(
  sha(JSON.stringify(b24)),
  "928ce5750be753d9886bc13ffe125608511c950004550ea55b5514970ea1b080",
);
function fixture() {
  // Synthetic exterior only. A notch, a hill, a platform, a hall, a river
  // crossing and a road; these are map probes, NOT village content.
  const ring = [
    [248, 6],
    [262, 2],
    [298, 3],
    [320, 18],
    [350, 29],
    [352, 49],
    [319, 57],
    [344, 84],
    [337, 106],
    [294, 106],
    [260, 94],
    [248, 86],
  ];
  const heights = [];
  for (let z = 2; z <= 106; z++)
    for (let x = 248; x <= 352; x++)
      heights.push(
        x <= 266
          ? null
          : 15 + 40 * Math.exp(-(((x - 315) / 16) ** 2 + ((z - 36) / 10) ** 2)),
      );
  const way = (id, kind, width, points) => ({
    id,
    title: id,
    kind,
    width,
    points: points.map(([x, z]) => [x, kind === "path" ? 15.055 : 2, z, "L0"]),
    drape: kind === "path",
    support: 3,
    color: 0xb18631,
  });
  return {
    id: "chart-fixture",
    title: "测绘样段",
    field: { bounds: [248, 2, 352, 106], heights, tints: {} },
    start: [303, 15, 92, "L0"],
    exterior: { version: 1, ring, seam: [ring[0], ring.at(-1)] },
    ways: [
      way("fixture-path", "path", 4, [
        [269, 68],
        [303, 68],
        [312, 86],
      ]),
      way("fixture-span", "timber", 4, [
        [254, 9],
        [254, 17],
        [254, 26],
      ]),
    ],
    structures: [
      {
        id: "fixture-hall",
        title: "厅舍",
        kind: "hall",
        scale: 1,
        color: 0xeeddaa,
        yaw: 30,
        at: [297, 15, 79, "L0"],
      },
      {
        id: "fixture-platform",
        title: "台",
        kind: "platform",
        scale: 1,
        color: 0xc8ba97,
        yaw: -30,
        at: [281, 15, 45, "L0"],
      },
    ],
    features: [],
    atmosphere: [],
  };
}
const synthetic = !process.argv[3],
  extra = synthetic
    ? [fixture()]
    : JSON.parse(readFileSync(process.argv[3], "utf8"));
const a = extra[0],
  ring = a.exterior.ring;
const bound = [
  Math.min(-248, ...ring.map((p) => p[0])),
  Math.min(-248, ...ring.map((p) => p[1])),
  Math.max(248, ...ring.map((p) => p[0])),
  Math.max(248, ...ring.map((p) => p[1])),
];
const start = [240, 21.42, 132, "L0"],
  suite = synthetic ? "fixture" : "survey";
const state = {
  districts: [...b24, ...extra],
  start,
  id: "windstars-underground-review",
  hour: 10.5,
  weather: 0,
};
const report = {
  suite,
  trial: "studio=2",
  productionDistricts: sha(JSON.stringify(b24)),
  extra: sha(JSON.stringify(extra)),
  bound,
  oldMovement: "NOT RUN",
  android: "NOT RUN",
};
const result = await withBrowser(async (page) => {
  await page.addInitScript((state) => {
    sessionStorage.setItem("windstars.studio.trial.2", JSON.stringify(state));
    localStorage.setItem("windstars.save.2", "isolated-control");
  }, state);
  await manual(page);
  await page.goto("/?studio=2");
  await ready(page);
  const body = () =>
    page.evaluate(() => ({
      p: debug.p.toArray(),
      ids: debug.world.markers.map((m) => m.id),
      visits: debug.world.save.visits,
      slot: localStorage.getItem("windstars.save.2"),
    }));
  const atlas = page.locator("#atlas"),
    digest = async () => sha(await atlas.evaluate((c) => c.toDataURL()));
  const snapshot = async (key) => {
    const url = await atlas.evaluate((c) => c.toDataURL());
    const bytes = Buffer.from(url.split(",")[1], "base64");
    writeFileSync("v03-shots/v01-d-" + suite + "-" + key + ".png", bytes);
    return sha(bytes);
  };
  const before = await body();
  assert.equal(before.slot, "isolated-control");
  assert.equal(before.ids.length, 36);
  const out = { start: before.p, markers: before.ids.length };
  await snap(page, "v01-d-" + suite + "-radar");
  const still = await body();
  await page.tap("#map");
  assert.equal(
    await page.locator("#chartBase").getAttribute("aria-pressed"),
    "true",
  );
  const old = await digest();
  await page.tap("#chartAll");
  assert.notEqual(await digest(), old);
  out.full = await snapshot("full");
  await page.screenshot({ path: "v03-shots/v01-d-" + suite + "-touch.png" });
  const fullZoom = 466 / Math.max(bound[2] - bound[0], bound[3] - bound[1]);
  const frame = {
    ox: (bound[2] + bound[0]) / 2,
    oz: (bound[1] + bound[3]) / 2,
    zoom: fullZoom,
  };
  const pixels = await atlas.evaluate(
    (c, { f, synthetic }) => {
      const ctx = c.getContext("2d");
      const pixel = (x, z) =>
        Array.from(
          ctx.getImageData(
            Math.floor(510 + 2 * (x - f.ox) * f.zoom),
            Math.floor(510 + 2 * (z - f.oz) * f.zoom),
            1,
            1,
          ).data,
        );
      return {
        notch: pixel(synthetic ? 339 : 374, synthetic ? 61 : 122),
        land: pixel(314, 36),
        bridge: pixel(254, 17),
        road: pixel(286, 68),
        hall: pixel(297, 79),
        platform: pixel(281, 45),
        wet: pixel(258, 16),
      };
    },
    { f: frame, synthetic },
  );
  out.pixels = pixels;
  assert.deepEqual(
    pixels.notch,
    [41, 70, 88, 255],
    "outside ragged boundary is not a land rectangle",
  );
  assert.notDeepEqual(pixels.land, pixels.notch);
  if (synthetic) {
    assert.deepEqual(pixels.land, [224, 214, 193, 255]);
    assert.deepEqual(pixels.bridge, [187, 102, 55, 255]);
    assert.deepEqual(pixels.road, [248, 225, 173, 255]);
    assert.deepEqual(pixels.hall, [184, 105, 81, 255]);
    assert.deepEqual(pixels.platform, [190, 148, 87, 255]);
    assert.deepEqual(pixels.wet, [129, 214, 221, 255]);
  }
  const cache = await page.evaluate(async () => {
    const { surfaceSurvey: s } = await import("/src/map.ts");
    const before = s.stats();
    document.getElementById("chartAll").click();
    const warm = s.stats();
    s.invalidate(s.entries[0].d.id, [270, 40, 273, 43]);
    document.getElementById("chartAll").click();
    return { before, warm, dirty: s.stats(), bounds: s.bounds };
  });
  assert.deepEqual(cache.bounds, bound);
  assert.equal(cache.before.builds, cache.warm.builds);
  assert.equal(cache.dirty.builds - cache.warm.builds, 1);
  assert(cache.before.tiles <= 64 && cache.before.rgbaBytes <= 262144);
  out.cache = cache;
  await page.tap("#chartBase");
  assert.equal(await digest(), old);
  await page.tap("#chartIn");
  const zoomed = await digest();
  assert.notEqual(zoomed, old);
  const b = await atlas.boundingBox();
  const cdp = await page.context().newCDPSession(page);
  for (const [type, t] of [
    ["touchStart", 0.69],
    ["touchMove", 0.56],
    ["touchMove", 0.34],
    ["touchEnd", 0],
  ]) {
    await cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: t
        ? [{ x: b.x + t * b.width, y: b.y + 0.54 * b.height, id: 1 }]
        : [],
    });
  }
  assert.notEqual(await digest(), zoomed, "touch drag pans");
  assert(await page.locator("dialog[open]").isVisible());
  await page.tap("#chartAll");
  await page.tap('[data-layer="L-1"]');
  assert.equal(await page.locator("#chartAll").count(), 0);
  await page.tap("#locate");
  assert.equal(await page.locator("#chartAll").count(), 1);
  assert.equal(await digest(), old);
  await page.tap("#wayFast");
  await page.tap("#chartAll");
  out.travel = await snapshot("travel");
  const hit = async (x, z, dx = 0, dz = 0) => {
    const r = await atlas.boundingBox();
    await page.touchscreen.tap(
      r.x + (r.width * (255 + (x - frame.ox) * fullZoom + dx)) / 510,
      r.y + (r.height * (255 + (z - frame.oz) * fullZoom + dz)) / 510,
    );
  };
  await hit(0, 115);
  out.focus = await page.evaluate(() => document.activeElement.id);
  assert.equal(out.focus, "site-0");
  await page.tap("#wayNavigate");
  await page.tap("#chartAll");
  await hit(-144, -34, -16, 7);
  out.selected = await page.evaluate(() => debug.wayfinding.target?.id);
  assert.equal(out.selected, "windstars.base.strata.adit");
  assert.deepEqual(
    await body(),
    still,
    "map gestures and selection must not move the player or unlock visits",
  );
  out.probe = await page.evaluate(async () => {
    const { radar, surfaceSurvey: s } = await import("/src/map.ts");
    const { project, unproject, fit, zoomAt, surfaceChart } =
      await import("/src/cartography/surface-chart.ts");
    const { p, world, points, route, stats } = debug;
    const d = s.entries[0].d;
    let rejected = 0;
    for (const bad of [
      { ...d.exterior, version: 2 },
      { ...d.exterior, ring: [] },
      {
        ...d.exterior,
        ring: [
          [1, 1],
          [2, 2],
          [3, 3],
        ],
      },
    ]) {
      try {
        surfaceChart([{ ...d, exterior: bad }], () => ({ h: 0, depth: 0 }));
      } catch {
        rejected++;
      }
    }
    const f = fit(s.bounds);
    let error = 0;
    for (const a of [f, { ox: 0, oz: 0, zoom: 1 }, zoomAt(f, 67, -123, 4)]) {
      for (const [x, z] of [
        ...d.exterior.ring,
        ...world.markers.map((m) => [m.at.x, m.at.z]),
      ]) {
        const [u, v] = project(a, x, z),
          [X, Z] = unproject(a, u, v);
        error = Math.max(error, Math.hypot(X - x, Z - z));
      }
    }
    // A sweep of the real radar function with controlled observation points,
    // NOT physical movement or a claim of traversability beyond the border.
    const times = [],
      ctx = document.getElementById("radar").getContext("2d");
    let blank = 0,
      leaked = 0,
      outside = 0;
    for (let x = 239; x <= 303; x++) {
      const t = performance.now();
      radar(x, 62, 0, points, stats().open, route, "L0", world);
      times.push(performance.now() - t);
      for (let j = 0; j < 2; j++) {
        const color = ctx.getImageData(j ? 178 : 102, 140, 1, 1).data;
        // Independent oracle: the east-facing triangular notch from
        // (319,57) to (344,84) intersects this radar scan; both samples
        // past that oblique edge MUST remain outside, not painted terrain.
        const wx = x + ((j ? 178 : 102) + 0.5 - 140) / 1.75,
          wz = 62 + 0.5 / 1.75;
        const inNotch =
          d.id === "chart-fixture" &&
          wx > 319 + ((wz - 57) * (344 - 319)) / (84 - 57);
        const background =
          color[0] === 41 && color[1] === 70 && color[2] === 88;
        if (inNotch) {
          outside++;
          if (!background) leaked++;
        } else if (background) blank++;
      }
    }
    times.sort((a, b) => a - b);
    return {
      rejected,
      error,
      calls: times.length,
      blank,
      leaked,
      outside,
      p50Ms: times[32],
      p95Ms: times[61],
      p: p.toArray(),
    };
  });
  assert.equal(out.probe.rejected, 3);
  assert(out.probe.error < 1e-8);
  assert.equal(out.probe.blank, 0);
  assert.equal(out.probe.leaked, 0);
  assert.equal(out.probe.outside, synthetic ? 2 : 0);
  return out;
});
console.log(JSON.stringify({ ...report, ...result }, null, 2));
