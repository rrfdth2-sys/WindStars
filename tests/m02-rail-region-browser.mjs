// L1 portability of the same Forge input and signed geometry pins. No game.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";

const spec = JSON.parse(
  readFileSync("studio/examples/m02-rail-regional-batch.json"),
);
const head = JSON.parse(readFileSync("checks/m02-rail-region/fixture.json"));
const vite = await createServer({
  appType: "custom",
  logLevel: "error",
  server: { host: "127.0.0.1", port: 0, hmr: false },
});
vite.middlewares.use("/m02-contract", (_req, res) => {
  res.setHeader("content-type", "text/html");
  res.end("<!doctype html><title>Rail registry contract test</title>");
});
let browser;
try {
  await vite.listen();
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  const tab = await browser.newPage();
  await tab.goto(
    "http://127.0.0.1:" + vite.httpServer.address().port + "/m02-contract",
  );
  const observed = await tab.evaluate(async (spec) => {
    const api = await import("/src/cartography/rail-region.ts");
    let active = await api.emptyRailRegions();
    // JSON author key order is not an identity or publication input.
    const reordered = (x) =>
      Array.isArray(x)
        ? x.map(reordered)
        : x && typeof x === "object"
          ? Object.fromEntries(
              Object.entries(x)
                .reverse()
                .map(([k, v]) => [k, reordered(v)]),
            )
          : x;
    for (const r of spec.regions)
      active = await api.registerRailRegion(
        active,
        reordered(r),
        active.fingerprint,
      );
    return {
      fingerprint: active.fingerprint,
      ports: active.regions.flatMap((r) => r.ports.map((p) => p.fingerprint)),
      defaultSuccessors: api.railBoundarySuccessors(
        active,
        spec.regions[0].id,
        "main",
      ).length,
    };
  }, spec);
  assert.equal(observed.fingerprint, head.fingerprint);
  assert.deepEqual(
    observed.ports,
    head.regions.flatMap((r) => r.ports.map((p) => p.fingerprint)),
  );
  assert.equal(observed.defaultSuccessors, 0);
  console.log(
    JSON.stringify(
      {
        schema: "windstars.m02.region-browser-contract/1",
        scope:
          "Exact static pins Node Forge vs Chromium WebCrypto; game/WebView/Android NOT RUN",
        chromium: browser.version(),
        ...observed,
      },
      null,
      2,
    ),
  );
} finally {
  await browser?.close();
  await vite.close();
}
