// Real Chromium 2D pixels with a controlled fixture. Not the M01 game host.
import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";

const vite = await createServer({
  appType: "custom",
  logLevel: "error",
  server: { host: "127.0.0.1", port: 0, hmr: false },
});
vite.middlewares.use("/rail-atlas-fixture", (_req, res) => {
  res.setHeader("content-type", "text/html");
  res.end(
    '<!doctype html><html lang="zh-CN"><meta charset="UTF-8"><canvas width="160" height="120"></canvas></html>',
  );
});
let browser;
try {
  await vite.listen();
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium",
    headless: true,
    args: ["--no-sandbox"],
  });
  const page = await browser.newPage({
    viewport: { width: 640, height: 390 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const { port } = vite.httpServer.address();
  await page.goto("http://127.0.0.1:" + port + "/rail-atlas-fixture");
  const receipt = await page.evaluate(async () => {
    const { compileRailAtlas, projectRailAtlas, drawRailAtlas } =
      await import("/src/cartography/rail-atlas.ts");
    const { project } = await import("/src/cartography/surface-chart.ts");
    const c = document.querySelector("canvas").getContext("2d");
    const id = { id: "canvas.rail", revision: "fixture", scope: "preview" };
    const at = (s, z) => ({ position: [s, -12, z] });
    const layer = "L-1";
    const span = (key, fromM, toM) => ({ id: key, layer, fromM, toM });
    const atlas = compileRailAtlas({
      ...id,
      runs: [
        {
          id: "outbound",
          lengthM: 40,
          direction: 1,
          spans: [span("o-1", 0, 32), span("o-2", 35, 40)],
          at: (s) => at(s, -4),
        },
        {
          id: "return",
          lengthM: 40,
          direction: 1,
          spans: [span("return", 0, 40)],
          at: (s) => at(40 - s, 4),
        },
      ],
      stops: [{ id: "west", title: "归谷站", layer, position: [10, -12, 4] }],
    });
    const view = {
      scope: "preview",
      layer,
      w: 160,
      h: 120,
      circle: true,
      project: (x, z) => project({ ox: 20, oz: 0, zoom: 4 }, x, z),
    };
    const live = {
      ...id,
      vehicles: [
        { id: "car", layer, position: [28, -11.8, -4], forwardXZ: [1, 0] },
      ],
      selected: [{ runId: "outbound", fromM: 16, toM: 24 }],
    };
    c.fillStyle = "#0d2235";
    c.fillRect(0, 0, 160, 120);
    const p = projectRailAtlas(atlas, view, live);
    c.save();
    c.translate(80, 60);
    drawRailAtlas(c, p, view, true);
    c.restore();
    const pixel = (x, y) => [...c.getImageData(x, y, 1, 1).data].slice(0, 3);
    const contains = (u, v, w, h, rgb) => {
      const data = c.getImageData(u, v, w, h).data;
      for (let i = 0; i < data.length; i += 4)
        if (rgb.every((n, ch) => data[i + ch] === n)) return rgb;
      return null;
    };
    return {
      palette: {
        // An anti-aliased arrow or station label may cover individual pixels.
        activeRoute: contains(72, 42, 16, 5, [255, 202, 105]),
        inactiveTrack: contains(83, 74, 26, 5, [179, 225, 223]),
        station: pixel(40, 76),
        car: pixel(112, 44),
        clippedOutside: pixel(5, 44),
      },
      lines: p.network.length,
      route: p.route.length,
    };
  });
  assert.deepEqual(receipt.palette, {
    activeRoute: [255, 202, 105],
    inactiveTrack: [179, 225, 223],
    station: [255, 225, 163],
    car: [255, 247, 218],
    clippedOutside: [13, 34, 53],
  });
  assert.equal(receipt.route, 1);
  assert.equal(receipt.lines, 3);
  console.log(
    JSON.stringify(
      {
        schema: "windstars.rail.atlas.ink/1",
        scope: "Chromium canvas only; game host NOT RUN",
        engine: browser.version(),
        ...receipt,
      },
      null,
      2,
    ),
  );
} finally {
  await browser?.close();
  await vite.close();
}
