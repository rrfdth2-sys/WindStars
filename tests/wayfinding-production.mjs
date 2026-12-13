import assert from "node:assert/strict";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve, join } from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";
import { build } from "vite";
import {
  approvedForDistricts,
  approvedVite,
  fromStage,
} from "../tools/e10b-build.mjs";

/* Production Web payload at Android's real origin, in a fresh Chromium
   context. No APK, signers, installed app, or actual player data. */
const [receipt, out] = process.argv.slice(2);
assert(
  receipt && out,
  "Usage: tests/wayfinding-production.mjs EXACT_B14_DELIVERY_DIR NEW_PRIVATE_QA_DIR",
);
const outDir = resolve(out, "web"),
  oldDir = resolve(receipt),
  sha = (b) => createHash("sha256").update(b).digest("hex");
const B14 = JSON.parse(readFileSync(join(oldDir, "delivery.json"), "utf8"));
const districts = JSON.parse(
  readFileSync(join(oldDir, "districts.json"), "utf8"),
);
const data = JSON.stringify(districts);
assert.equal(
  sha(data),
  "b4e220f71a96198847bc65f1c12e15695af24d393f420ec1dbd66537fce0ae76",
);
assert(
  !existsSync(outDir),
  "Use a fresh output directory, do not replace earlier evidence",
);
mkdirSync(out, { recursive: true });
const art = approvedForDistricts(districts);
let count = 0;
await build({
  mode: "production",
  logLevel: "error",
  build: { outDir },
  plugins: [
    approvedVite(art),
    {
      name: "wayfinding-qa-exact-b14-data",
      enforce: "pre",
      load(id) {
        if (id === resolve("src/cartography/districts.json")) {
          count++;
          return data;
        }
      },
    },
  ],
});
assert.equal(count, 1);
fromStage(art, resolve("studio/approved-west"), outDir);
execFileSync(process.execPath, ["tools/offline.mjs", outDir], {
  stdio: "inherit",
});
const webFiles = Object.keys(B14.compiled.tree);
const mime = {
  css: "text/css",
  html: "text/html",
  js: "application/javascript",
  json: "application/json",
  wasm: "application/wasm",
  glb: "model/gltf-binary",
  ktx2: "image/ktx2",
  gltf: "model/gltf+json",
  bin: "application/octet-stream",
  png: "image/png",
};
const base = "https://appassets.androidplatform.net",
  entry = base + "/index.html";
for (const file of webFiles) {
  const old = readFileSync(join(oldDir, "web", file));
  assert.equal(sha(old), B14.compiled.tree[file], file);
  if (!file.endsWith(".js") && !file.endsWith(".css") && file !== "index.html")
    assert.equal(
      sha(readFileSync(join(outDir, file))),
      sha(old),
      "production asset changed: " + file,
    );
}
for (const f of webFiles.filter((x) => x.startsWith("e10b-assets/")))
  assert.equal(sha(readFileSync(join(outDir, f))), B14.compiled.tree[f]);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
});
const context = await browser.newContext({
  viewport: { width: 393, height: 852 },
  isMobile: true,
  hasTouch: true,
  serviceWorkers: "block",
});
const problems = [],
  requests = new Set();
let version = "old",
  dir = join(oldDir, "web");
await context.route("**/*", async (route) => {
  const u = new URL(route.request().url());
  if (u.origin !== base) {
    problems.push("Unexpected request " + u.href);
    return route.abort();
  }
  const n = u.pathname.slice(1);
  if (n === "__fixture")
    return route.fulfill({
      body: '<!doctype html><link rel="icon" href="data:,">fixture',
      contentType: "text/html",
    });
  if (!n || n.includes("..") || !existsSync(join(dir, n))) {
    problems.push("Missing " + version + " " + n);
    return route.fulfill({ status: 404, body: "Missing" });
  }
  requests.add(version + ":" + n);
  return route.fulfill({
    status: 200,
    body: readFileSync(join(dir, n)),
    contentType: mime[n.split(".").at(-1)] || "application/octet-stream",
    headers: { "Cache-Control": "no-store" },
  });
});
const p = await context.newPage();
p.setDefaultTimeout(120000);
p.on("pageerror", (e) => problems.push(e.message));
p.on("console", (m) => {
  if (m.type() === "error") problems.push(m.text());
});
const slot = "windstars.save.2",
  key = "windstars.wayfinding.1",
  prism = "windstars.base.network.prism-atrium";
const read = () => p.evaluate((s) => JSON.parse(localStorage.getItem(s)), slot);
const ready = async () => {
  await p.waitForFunction(
    () =>
      document.body.dataset.ready === "1" ||
      document.querySelector("#loading")?.textContent.includes("加载失败"),
  );
  assert.equal(
    await p.evaluate(() => document.body.dataset.ready),
    "1",
    (await p.evaluate(() => document.querySelector("#loading")?.textContent)) +
      " " +
      JSON.stringify(problems),
  );
  assert(
    await p.evaluate(
      () =>
        !window.debug &&
        !document.querySelector("#world").getContext("webgl2").isContextLost(),
    ),
  );
  assert.equal(p.url(), entry);
};
const compare = (a, b) => {
  for (const k of [
    "worldId",
    "saveSchemaVersion",
    "unlocked",
    "stars",
    "quests",
    "visits",
    "items",
    "enabled",
    "prefs",
  ])
    assert.deepEqual(b[k], a[k], k);
  assert.equal(b.position.region, a.position.region);
  assert.equal(b.position.layer, a.position.layer);
  const drift = Math.hypot(
    ...b.position.xyz.map((v, i) => v - a.position.xyz[i]),
  );
  assert(
    drift < 0.085,
    JSON.stringify({ drift, a: a.position, b: b.position }),
  );
  return drift;
};
try {
  await p.goto(entry);
  await ready();
  const ordinary = await read();
  console.log("PASS original B14 production entrance");
  const fixture = {
    ...ordinary,
    position: { region: prism, layer: "L-1", xyz: [3, 0.012, 0.6], yaw: 0 },
    stars: ["windstars.base.star.020"],
    items: ["windstars.base.test.wayfinding"],
    clock: { ...ordinary.clock, flow: false, hour: 10.5 },
    prefs: { ...ordinary.prefs, quality: 0, adaptive: false },
  };
  await p.goto(base + "/__fixture");
  await p.evaluate(
    ({ slot, fixture }) => {
      localStorage.setItem(slot, JSON.stringify(fixture));
      localStorage.setItem("windstars.backup.import", JSON.stringify(fixture));
    },
    { slot, fixture },
  );
  await p.goto(entry);
  await ready();
  const prior = await read();
  const baseline = compare(fixture, prior);
  console.log(
    "PASS original B14 restored synthetic underground fixture",
    baseline,
  );
  const originalBackup = await p.evaluate(() =>
    localStorage.getItem("windstars.backup.import"),
  );
  assert.match(await p.locator("#name").innerText(), /矿厅/);
  version = "new";
  dir = outDir;
  await p.reload();
  await ready();
  const upgraded = await read();
  const upgrade = compare(prior, upgraded);
  console.log("PASS new production entry restores old synthetic save", upgrade);
  await p.tap("#map");
  assert.equal(
    await p
      .locator('#layerNav [aria-pressed="true"]')
      .getAttribute("data-layer"),
    "L-1",
  );
  const goal = "windstars.base.strata.vault";
  await p.tap('[data-layer="L-2"]');
  await p.locator('[data-way-goal="' + goal + '"]').tap();
  await p.waitForSelector('#way-hud[data-state="walk"]');
  assert.match(await p.locator("#way-hud").innerText(), /密殿/);
  assert(await p.locator("dialog").isHidden());
  const selected = await read(),
    selection = compare(upgraded, selected);
  await p.reload();
  await ready();
  await p.waitForSelector('#way-hud[data-state="walk"]');
  const refresh = compare(selected, await read());
  await p.screenshot({ path: join(out, "native-origin-portrait-guide.png") });
  const prefs = await p.evaluate(
    (k) => JSON.parse(localStorage.getItem(k)),
    key,
  );
  assert.equal(prefs.target, goal);
  await p.tap("#map");
  await p.tap("#waySigns");
  await p.tap("#wayClear");
  await p.tap("#close");
  assert(await p.locator("#way-hud").isHidden());
  await p.reload();
  await ready();
  assert(await p.locator("#way-hud").isHidden());
  assert.deepEqual(
    await p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key),
    { target: null, signs: false },
  );
  assert.equal(
    await p.evaluate(() => localStorage.getItem("windstars.backup.import")),
    originalBackup,
  );
  assert.equal(
    await p.evaluate((slot) => sessionStorage.getItem(slot), slot),
    null,
  );
  const disabled = compare(selected, await read());
  assert.deepEqual(problems, []);
  assert(
    webFiles
      .filter((x) => x.startsWith("e10b-assets/"))
      .every((n) => requests.has("new:" + n)),
  );
  const result = {
    oldOrigin: entry,
    newOrigin: entry,
    webgl2: true,
    oldSaveDrift: [baseline, upgrade, selection, refresh, disabled],
    backupUntouched: true,
    guideRestored: true,
    signToggleRetained: true,
    assetClosure: art.objects.length,
    testedLocalStorageOnly: true,
    newServiceWorker: sha(readFileSync(join(outDir, "sw.js"))),
    requests: requests.size,
  };
  writeFileSync(
    join(out, "production-replay.json"),
    JSON.stringify(result, null, 2) + "\n",
  );
  console.log(
    "PASS actual production HTML at the Android entry point in Chromium, safe same-origin synthetic old save and navigation refresh",
    JSON.stringify(result),
  );
} finally {
  await browser.close();
}
