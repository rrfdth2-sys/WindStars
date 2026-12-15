// Geometry only. Real pointer + WebGL receipts come from v01-f-production.mjs.
import { createServer } from "vite";
import assert from "node:assert/strict";
const server = await createServer({
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, watch: null, hmr: false },
  logLevel: "error",
});
try {
  const { moveChart } = await server.ssrLoadModule(
    "/src/cartography/chart-input.ts",
  );
  const { unproject } = await server.ssrLoadModule(
    "/src/cartography/surface-chart.ts",
  );
  const lim = { bounds: [-248, -248, 380, 248], min: 0.75, max: 6 };
  let n = 0,
    err = 0;
  for (const zoom of [1, 1.38, 1.75, 3.65, 4, 6])
    for (const u of [-87, 0, 93])
      for (const v of [-110, 0, 34])
        for (const gap of [0, 1, 15, 37, 74, 500]) {
          const old = { ox: 12, oz: -14, zoom };
          const a = { u, v, gap: 37 },
            b = { u: u + 29, v: v - 11, gap };
          const direct = moveChart(old, a, b, lim);
          const A = unproject(old, u, v),
            B = unproject(direct, b.u, b.v);
          const error = Math.hypot(A[0] - B[0], A[1] - B[1]);
          assert(error < 1e-10);
          assert(
            Math.abs(
              direct.zoom - Math.min(6, Math.max(0.75, (zoom * gap) / 37)),
            ) < 1e-10,
          );
          err = Math.max(err, error);
          n++;
        }
  const f = { ox: 0, oz: 0, zoom: 2 };
  const anchor = { u: 0, v: 0, gap: 0 };
  const moved = moveChart(f, anchor, { u: 100, v: -80, gap: 0 }, lim);
  assert.deepEqual(moved, { ox: -50, oz: 40, zoom: 2 });
  assert.deepEqual(moveChart(f, anchor, { u: -3000, v: 4000, gap: 0 }, lim), {
    ox: 380,
    oz: -248,
    zoom: 2,
  });
  assert.deepEqual(moveChart(f, anchor, { u: 3000, v: -4000, gap: 0 }, lim), {
    ox: -248,
    oz: 248,
    zoom: 2,
  });
  console.log(
    JSON.stringify({
      scope: "projection only",
      n,
      err,
      units: "world metres",
      boundedPan: 3,
    }),
  );
} finally {
  await server.close();
}
