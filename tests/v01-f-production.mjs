// Black box, normal WebView root, no app/debug hooks, no clock overrides.
// Reads the real HUD and the public canvas. All progress fixtures are synthetic
// and confined to fresh, ephemeral origin storage. No APK, user data or server.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { chromium } from "playwright";
import { observePixels, samplePixels } from "./v01-f-pixel-observer.mjs";
import { continuousWalk } from "./v01-f-production-route.mjs";
const [id, lane, run] = process.argv.slice(2);
assert(
  /^[a-z0-9][a-z0-9_-]{1,48}$/.test(id) &&
    [
      "edge",
      "rooms",
      "map",
      "observe",
      "quick",
      "field",
      "profile",
      "paired",
      "broken",
      "distance",
      "enter",
      "stone",
      "heldOpen",
      "continuous",
      "cycling",
      "pixelControl",
      "pixelTrial",
      "pixelHeld",
      "dwellingPair",
      "restoreSeam",
      "delayedFailure",
    ].includes(lane) &&
    /^[a-z0-9_-]{1,36}$/.test(run),
);
const root = path.resolve(".studio-build/f/production", id),
  web = path.join(root, "web");
const read = (p) => JSON.parse(fs.readFileSync(p));
const sha = (b) => createHash("sha256").update(b).digest("hex");
const digest = (x) => sha(JSON.stringify(x));
const summary = read(path.join(root, "summary.json")),
  inventory = read(path.join(root, "inventory.json"));
assert(
  summary.dev === false &&
    summary.mode === "production" &&
    summary.admission === "HOLD",
);
assert.equal(digest(inventory), summary.web.sha256);
assert.equal(inventory.length, summary.web.files);
const contents = new Map();
for (const row of inventory) {
  assert(
    /^[a-zA-Z0-9_./-]+$/.test(row.name) &&
      !row.name.startsWith("/") &&
      !row.name.includes("..") &&
      !contents.has(row.name),
  );
  const bytes = fs.readFileSync(path.join(web, row.name));
  assert.equal(sha(bytes), row.sha256);
  contents.set(row.name, bytes);
}
// Optional matched control: only the pinned, unpacked 33 B24 assets. A
// development build, repacked server, unsigned substitute or altered file fails.
function verifiedB24() {
  const dir = process.env.WS_B24_ASSETS;
  assert(
    dir && fs.lstatSync(dir).isDirectory(),
    "Provide the genuine B24 unpacked assets folder",
  );
  const names = fs.readdirSync(dir, { recursive: true }).sort();
  const files = new Map();
  const inventory = [];
  for (const name of names) {
    const file = path.join(dir, name),
      stat = fs.lstatSync(file);
    if (stat.isDirectory()) continue;
    assert(stat.isFile(), "Non-regular asset");
    const body = fs.readFileSync(file);
    inventory.push({ name, bytes: body.length, sha256: sha(body) });
    files.set(name, body);
  }
  assert.equal(inventory.length, 33);
  const hash = digest(inventory);
  assert.equal(
    hash,
    "333044b15029117fec69b6c70105e8c13a14bfa95bee08e2cbeb1707f6657bd8",
  );
  const bytes = inventory.reduce((n, row) => n + row.bytes, 0);
  assert.equal(bytes, 18760805);
  return {
    files,
    summary: {
      files: inventory.length,
      bytes,
      sha256: hash,
      apk: "7450f311861139f418a50fd06a62f0dab7ad19bb8cda4a19b3cb13f4c8e68658",
    },
  };
}
const control =
  lane === "paired" || lane === "stone" || lane === "continuous"
    ? verifiedB24()
    : lane === "distance"
      ? previousPayload()
      : lane === "dwellingPair"
        ? previousPayload(true)
        : undefined;
const previous =
  lane === "stone" || lane === "continuous" ? previousPayload() : undefined;
const proof = path.join(root, lane + "-" + run);
fs.mkdirSync(proof, { mode: 0o700 });
const slot = "windstars.save.2",
  trial = "windstars.studio.trial.2",
  legacy = "windstars.base.site.meadow",
  district = "windstars.base.network.creekwind";
const native = "https://appassets.androidplatform.net",
  entry = native + "/index.html";
assert.equal(summary.origin, entry);
const unchanged = {
  worldId: "windstars",
  saveSchemaVersion: 2,
  unlocked: [legacy, "windstars.base.site.mirror"],
  stars: ["windstars.base.star.006", "windstars.base.star.021"],
  quests: [],
  items: [],
  visits: [],
  enabled: [],
  clock: {
    hour: 10.5,
    elapsed: 109,
    seed: 73491,
    mode: 0,
    wet: 0,
    snow: 0,
    flow: false,
  },
  prefs: {
    quality: 0,
    volume: 0.27,
    fps: 0,
    adaptive: false,
    shake: false,
    blur: false,
    flash: false,
  },
};
const route = read("checks/v01-f/lots/settlement.json"),
  layout = read("checks/v01-f/e/layout.json");
assert.equal(summary.extension, route.pair);
const where = (tag, yaw = 0) => {
  const pose = route.stops.find((x) => x.tag === tag);
  assert(pose);
  const xyz = pose.xyz.slice();
  // The original site stores local offsets; extension regions use world-space.
  if (pose.region === legacy) {
    xyz[1] -= 18.279682575062147;
    xyz[2] -= 115;
  }
  return { region: pose.region, layer: pose.layer, xyz, yaw };
};
const types = {
  html: "text/html",
  js: "application/javascript",
  json: "application/json",
  css: "text/css",
  wasm: "application/wasm",
  glb: "model/gltf-binary",
  ktx2: "image/ktx2",
};
const viewport = { width: 844, height: 390 };
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: [
    "--no-sandbox",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--enable-precise-memory-info",
  ],
});
const report = {
  schema: "windstars.v01-f.private-blackbox.1",
  lane,
  browser: browser.version(),
  status: "HOLD",
  platform:
    "Chromium / SwiftShader mobile touch emulation, native RAF, not Android",
  viewport,
  entry,
  payload: summary.web,
  control: control?.summary,
  fixture:
    "Isolated synthetic save v2, never session storage; no gameplay hooks",
  admission: "HOLD",
  signing: "NOT RUN",
  android: "NOT RUN",
  runs: [],
};
const save = () =>
  fs.writeFileSync(
    path.join(proof, "result.json"),
    JSON.stringify(report, null, 2) + "\n",
  );
const readSlot = async (ctx) =>
  JSON.parse(
    (await ctx.storageState()).origins
      .find((x) => x.origin === native)
      ?.localStorage.find((x) => x.name === slot)?.value || "null",
  );
function stable(state) {
  for (const key of [
    "worldId",
    "saveSchemaVersion",
    "unlocked",
    "stars",
    "quests",
    "items",
    "visits",
    "enabled",
    "prefs",
  ])
    assert.deepEqual(state[key], unchanged[key], key);
  for (const key of ["hour", "flow", "seed", "mode"])
    assert.equal(state.clock[key], unchanged.clock[key], key);
  return state.position;
}
const d = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));
const frames = (p, n = 6) =>
  p.evaluate(
    (n) =>
      new Promise((resolve) => {
        let k = 0;
        function next() {
          if (++k >= n) resolve(true);
          else requestAnimationFrame(next);
        }
        requestAnimationFrame(next);
      }),
    n,
  );
async function runAt(key, position, fn, opts = {}) {
  const source = opts.resume ?? { ...unchanged, position };
  if (opts.resume) {
    assert(lane === "continuous" || lane === "restoreSeam");
    assert.deepEqual(stable(source), position);
  }
  const files =
    opts.eager && previous
      ? previous.files
      : opts.b24 || opts.eager
        ? control.files
        : contents;
  if (opts.sleeping) assert.equal(summary.residency, "near-1");
  if (opts.b24)
    assert(
      (lane === "paired" || lane === "stone" || lane === "continuous") &&
        key === "b24-control" &&
        position.region === legacy,
    );
  const ctx = await browser.newContext({
    serviceWorkers: "block",
    viewport,
    isMobile: true,
    hasTouch: true,
    storageState: {
      cookies: [],
      origins: [
        {
          origin: native,
          localStorage: [{ name: slot, value: JSON.stringify(source) }],
        },
      ],
    },
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(120000);
  const log = {
    key,
    position,
    files: 0,
    privateFiles: 0,
    ...(opts.sleeping || opts.retention ? { privateReads: 0 } : {}),
    bytes: 0,
    errors: [],
    images: {},
    samples: [],
  };
  if (lane.startsWith("pixel")) {
    log.pixelAudit = {
      shared: lane !== "pixelControl",
      scope:
        "Browser createImageBitmap + close observer on original promises; SHA-256 verified embedded PNG; RGBA8 equivalent is not measured RAM.",
      expected: await observePixels(page, files),
      samples: [],
    };
    log.privateReadBytes = 0;
  }
  const names = new Set();
  report.runs.push(log);
  save();
  page.on("pageerror", (e) => log.errors.push(e.message.slice(0, 190)));
  page.on("console", (m) => {
    if (m.type() === "error") log.errors.push(m.text().slice(0, 120));
  });
  await ctx.route("**/*", async (route) => {
    const u = new URL(route.request().url()),
      n = u.pathname.slice(1);
    if (u.origin !== native || !files.has(n) || u.search || u.hash) {
      log.errors.push("outside payload: " + n.slice(0, 144));
      return route.abort();
    }
    const body = files.get(n);
    if (!names.has(n)) {
      names.add(n);
      log.bytes += body.length;
      log.files++;
      if (n.startsWith("v01f/")) log.privateFiles++;
    }
    if ((opts.sleeping || opts.retention) && n.startsWith("v01f/")) {
      log.privateReads++;
      if (log.pixelAudit) log.privateReadBytes += body.length;
      if (opts.wait && !opts.wait.waited && n.endsWith(".json")) {
        opts.wait.waited = true;
        opts.wait.seen.resolve();
        await opts.wait.release.promise;
      }
    }
    if (opts.missing === n || opts.late === n)
      return route.fulfill({ status: 404, body: "not found" });
    return route.fulfill({
      status: 200,
      body,
      contentType: types[n.split(".").at(-1)] ?? "application/octet-stream",
    });
  });
  const cdp = await ctx.newCDPSession(page);
  const snap = async (label) => {
    const name = key + "-" + label + ".png",
      image = await page.screenshot({ path: path.join(proof, name) });
    log.images[name] = sha(image);
  };
  const label = () => page.locator("#name").textContent();
  const measure = async (label) => {
    const q = await page.evaluate(() => ({
      place: document.querySelector("#name").textContent,
      layer: document.querySelector("#en").textContent,
      context: document.querySelector("#context").textContent,
      perf: document.querySelector("#perf").textContent,
      canvas: [
        document.querySelector("#world").width,
        document.querySelector("#world").height,
      ],
      memory: performance.memory?.usedJSHeapSize ?? null,
      t: Math.round(performance.now()),
    }));
    log.samples.push({ label, ...q });
    save();
    console.log(
      key,
      label,
      q.t,
      q.place,
      q.layer,
      q.context,
      q.perf.replaceAll("\n", " / "),
    );
    return q;
  };
  const point = async (selector) => {
    const b = await page.locator(selector).boundingBox();
    assert(b);
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };
  const touch = (type, p) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: p ? [{ ...p, id: 7 }] : [],
    });
  const stick = async (x, y, fn) => {
    const b = await page.locator("#stick").boundingBox();
    assert(b && Math.abs(b.width - 110) <= 1, b?.width);
    await touch("touchStart", { x: b.x + 55 + x, y: b.y + 55 + y });
    try {
      await fn();
    } finally {
      await touch("touchEnd");
    }
  };
  const waitName = (name) =>
    page.waitForFunction(
      (name) => document.querySelector("#name").textContent === name,
      name,
      { timeout: 165000 },
    );
  const waitPrompt = (txt) =>
    page.waitForFunction(
      (t) => document.querySelector("#context").textContent.endsWith(t),
      txt,
      { timeout: 100000 },
    );
  const persist = async () => {
    await page.tap("#settings");
    await page.tap("#close");
    await frames(page, 2);
    return stable(await readSlot(ctx));
  };
  try {
    await page.goto(entry, { timeout: 180000, waitUntil: "domcontentloaded" });
    await page.waitForFunction(
      () =>
        document.body.dataset.ready === "1" ||
        document.querySelector("#loading")?.textContent.includes("加载失败"),
      null,
      { timeout: 180000 },
    );
    log.boot = await page.evaluate(
      ({ slot, trial }) => ({
        ready: document.body.dataset.ready === "1",
        time: Math.round(performance.now()),
        message: document.querySelector("#loading")?.textContent,
        active: location.href,
        noDebug: typeof window.debug === "undefined",
        trialFree:
          !sessionStorage.getItem(slot) &&
          !sessionStorage.getItem(trial) &&
          !document.body.innerText.includes("隔离试走"),
        webgl:
          !!document.querySelector("#world").getContext("webgl2") &&
          !document
            .querySelector("#world")
            .getContext("webgl2")
            .isContextLost(),
      }),
      { slot, trial },
    );
    save();
    assert(
      log.boot.noDebug &&
        log.boot.trialFree &&
        log.boot.active === entry &&
        log.boot.webgl,
    );
    if (opts.missing) {
      assert(!log.boot.ready && log.boot.message?.includes("加载失败"));
      assert.deepEqual(await readSlot(ctx), source);
      log.rejected = true;
      return;
    }
    assert(log.boot.ready, log.boot.message);
    if (opts.b24) {
      assert.equal(log.privateFiles, 0);
      assert.equal(key, "b24-control");
      log.inventory = control.summary;
    } else if (opts.sleeping) {
      assert.equal(log.privateFiles, 0);
      assert.equal(log.privateReads, 0);
      log.cold = { files: log.files, bytes: log.bytes };
    } else assert.equal(log.privateFiles, 38);
    assert.deepEqual(log.errors, []);
    await frames(page, 7);
    await measure("ready");
    await fn({
      page,
      ctx,
      cdp,
      log,
      label,
      measure,
      snap,
      point,
      touch,
      stick,
      persist,
      waitName,
      waitPrompt,
    });
    await page.goto("about:blank");
    log.final = stable(await readSlot(ctx));
    if (opts.late) assert.equal(log.refused, true);
    else assert.deepEqual(log.errors, []);
  } finally {
    save();
    await ctx.close();
  }
  return log;
}

async function edge() {
  const seed = where("old B24 start"),
    end = await runAt(
      "seam",
      seed,
      async ({
        page,
        ctx,
        stick,
        snap,
        log,
        label,
        measure,
        persist,
        waitName,
      }) => {
        log.start = await persist();
        assert(
          log.start.region === legacy &&
            log.start.layer === "L0" &&
            d(log.start.xyz, seed.xyz) < 0.05,
        );
        assert.equal(await label(), "风语草原");
        await stick(41, 0, async () => {
          await waitName("溪风村");
          await frames(page, 4);
        });
        await frames(page, 4);
        await measure("out");
        log.crossed = await persist();
        // A synthetic fixture only. Preserve *all* fields for an independent
        // cold restart, not just a hand-edited region and position.
        log.crossSave = await readSlot(ctx);
        startStable(stable(log.crossSave), log.crossed);
        assert.equal(log.crossed.region, district);
        assert(log.crossed.xyz[0] > 248 && log.crossed.xyz[0] < 261);
        await snap("new-shore");
        await stick(-41, 0, async () => {
          await waitName("风语草原");
          await frames(page, 4);
        });
        await frames(page, 4);
        await measure("back");
        log.returned = await persist();
        assert(
          log.returned.region === legacy &&
            log.returned.xyz[0] < 248 &&
            log.returned.xyz[0] > 235,
        );
        assert(Math.abs(log.returned.xyz[2] - seed.xyz[2]) < 1);
      },
    );
  assert(end.final.region === legacy);
}
async function restoreSeam() {
  const q = read(path.join(root, "edge-" + run, "result.json"));
  assert.equal(q.status, "PASS scoped WebGL only");
  assert.deepEqual(q.payload, summary.web);
  const resume = q.runs[0].crossSave;
  const start = stable(resume);
  assert.equal(start.region, district);
  startStable(start, q.runs[0].crossed);
  const r = await runAt(
    "seam-reload",
    start,
    async ({ page, stick, measure, persist, log, label, waitName }) => {
      log.snapshotSha256 = digest(resume);
      log.start = await persist();
      startStable(log.start, start);
      log.coldMm = d(log.start.xyz, start.xyz) * 1000;
      assert.equal(await label(), "溪风村");
      await stick(-41, 0, async () => {
        await waitName("风语草原");
        await frames(page, 4);
      });
      await frames(page, 4);
      await measure("back-after-cold");
      log.returned = await persist();
      assert.equal(log.returned.region, legacy);
      assert(log.returned.xyz[0] < 248 && log.returned.xyz[0] > 235);
      assert(Math.abs(log.returned.xyz[2] - q.runs[0].start.xyz[2]) < 1);
      assert.equal(log.privateReads, 38);
    },
    { resume, retention: true },
  );
  assert.equal(r.final.region, legacy);
}
async function rooms() {
  for (const lot of layout.plots.filter((p) =>
    ["cw-home", "cw-loft"].includes(p.id),
  )) {
    const start = where(lot.id + " inside closed", (-lot.yaw * Math.PI) / 180);
    const r = await runAt(
      lot.id,
      start,
      async ({
        page,
        stick,
        snap,
        log,
        label,
        measure,
        persist,
        waitPrompt,
      }) => {
        log.start = await persist();
        log.coldMm = 1000 * d(log.start.xyz, start.xyz);
        assert.equal(log.start.region, district);
        assert(log.coldMm < 50, log.coldMm);
        assert.equal(await label(), "溪风村");
        await snap("cold");
        await stick(0, 7, async () => await waitPrompt("开门"));
        await frames(page, 4);
        const door = await measure("handle");
        assert(door.context.endsWith("开门") && !door.context.includes("退后"));
        await page.tap("#F");
        await waitPrompt("关门");
        await frames(page, 6);
        await measure("opened");
        await stick(0, 35, () => frames(page, 10));
        await frames(page, 5);
        await measure("left");
        log.departed = await persist();
        assert(
          log.departed.region === district &&
            d(log.departed.xyz, start.xyz) > 2.3,
        );
      },
    );
    assert.equal(r.final.region, district);
  }
}
async function broken() {
  for (const prefix of ["v01f/b/", "v01f/g/"]) {
    const missing = [...contents.keys()].find(
      (n) => n.startsWith(prefix) && n.endsWith(".glb"),
    );
    assert(missing);
    await runAt("absent-" + prefix.slice(5, 6), where("old B24 start"), null, {
      missing,
    });
  }
}

async function observe() {
  await map(false, true);
}
async function quick() {
  await map(true, true);
}
async function map(quick = false, detached = false) {
  const start = where("west junction");
  await runAt(
    "survey",
    start,
    async ({ page, snap, log, label, touch, point, persist }) => {
      assert.equal(await label(), "溪风村");
      log.pre = await persist();
      assert(log.pre.region === district && d(log.pre.xyz, start.xyz) < 0.05);
      const sample = async (selector) =>
        page.evaluate(
          ({ selector, points, detached }) => {
            const el = document.querySelector("#" + selector);
            let c;
            if (detached) {
              const sample = document.createElement("canvas");
              sample.width = el.width;
              sample.height = el.height;
              c = sample.getContext("2d", { willReadFrequently: true });
              c.drawImage(el, 0, 0);
            } else c = el.getContext("2d");
            return points.map(({ id, uv, hit }) => {
              const [x, y] = uv.map(Math.floor);
              const rgba = Array.from(c.getImageData(x, y, 1, 1).data);
              return {
                id,
                xy: [x, y],
                rgba,
                expected: hit,
                found: rgba.join(",") === "184,105,81,255",
              };
            });
          },
          { selector, points: route.map.overview[selector], detached },
        );
      log.radar = await sample("radar");
      await snap("junction");
      await page.tap("#map");
      await page.locator("#atlas").waitFor({ state: "visible" });
      // Passive evidence only. No canvas methods, events or game globals are patched.
      const events = await page.evaluateHandle(() => {
        const log = [];
        for (const type of [
          "pointerdown",
          "pointermove",
          "pointerup",
          "pointercancel",
          "click",
        ]) {
          document.addEventListener(
            type,
            (e) => {
              if (
                !["atlas", "chartIn", "chartAll", "chartBase"].includes(
                  e.target.id,
                )
              )
                return;
              log.push([
                e.target.id,
                e.type,
                e.clientX,
                e.clientY,
                e.pointerType,
                e.timeStamp,
                e.isTrusted,
              ]);
            },
            { capture: true, passive: true },
          );
        }
        return log;
      });
      const capture = async (key) => {
        const png = Buffer.from(
          await page
            .locator("#atlas")
            .evaluate((el) => el.toDataURL().split(",")[1]),
          "base64",
        );
        const name = "atlas-" + key + ".png";
        fs.writeFileSync(path.join(proof, name), png, { flag: "wx" });
        log.images[name] = sha(png);
      };
      const buttons = new Map();
      if (detached)
        for (const selector of ["#chartAll", "#chartBase", "#chartIn"])
          buttons.set(selector, await point(selector));
      const tap = async (s) => {
        const p = detached ? buttons.get(s) : await point(s);
        await touch("touchStart", p);
        await touch("touchEnd");
      };
      await tap("#chartAll");
      const m = async () =>
        page.evaluate(async (detached) => {
          const el = document.querySelector("#atlas");
          // Read all 1,040,400 pixels after a 1:1 copy to a detached canvas.
          // Never round locations, ignore edge pixels or set flags on the game.
          let c;
          if (detached) {
            const sample = document.createElement("canvas");
            sample.width = el.width;
            sample.height = el.height;
            c = sample.getContext("2d", { willReadFrequently: true });
            c.drawImage(el, 0, 0);
          } else c = el.getContext("2d");
          const bits = c.getImageData(0, 0, el.width, el.height).data;
          const hash = Array.from(
            new Uint8Array(await crypto.subtle.digest("SHA-256", bits)),
          )
            .map((n) => n.toString(16).padStart(2, "0"))
            .join("");
          return {
            pixels: hash,
            all:
              document
                .querySelector("#chartAll")
                .getAttribute("aria-pressed") === "true",
            old:
              document
                .querySelector("#chartBase")
                .getAttribute("aria-pressed") === "true",
            less: !document.querySelector("#chartOut").disabled,
          };
        }, detached);
      log.observer = detached
        ? "detached 1:1 RGBA, exact SHA-256"
        : "direct getImageData, exact SHA-256";
      log.atlas = await sample("atlas");
      log.whole = await m();
      await snap("atlas");
      save();
      assert(log.whole.all && !log.whole.old && !log.whole.less);
      for (const hits of [log.radar, log.atlas])
        assert(
          hits.length === 5 && hits.every((k) => k.found === k.expected),
          JSON.stringify(hits),
        );
      await tap("#chartBase");
      log.old = await m();
      assert(log.old.old && log.old.less && !log.old.all);
      await tap("#chartAll");
      assert.deepEqual(await m(), log.whole);
      const b = await page.locator("#atlas").boundingBox();
      log.rect = b;
      const move = (t, x, y) =>
        touch(t, { x: b.x + b.width * x, y: b.y + b.height * y });
      const zoomPoint = buttons.get("#chartIn");
      const pan = async (chain = false) => {
        await move("touchStart", 0.8, 0.63);
        await move("touchMove", 0.62, 0.55);
        await move("touchMove", 0.44, 0.48);
        if (chain) {
          // CDP preserves FIFO order; no fake timestamps, clock or synthetic
          // DOM dispatch. Evidence must show separate trusted release+press.
          await Promise.all([
            touch("touchEnd"),
            touch("touchStart", zoomPoint),
            touch("touchEnd"),
          ]);
        } else await touch("touchEnd");
      };
      await pan();
      log.pan = await m();
      assert(
        !log.pan.less && !log.pan.all && log.pan.pixels !== log.whole.pixels,
      );
      if (quick) {
        // A readback inside only one of the gestures changes AA on an old
        // path. Exercise pan and record it separately above. Run two intact
        // gestures here; neither contains a readback between drag and tap.
        await tap("#chartAll");
        await pan();
        await frames(page, 2);
      }
      await tap("#chartIn");
      log.zoom = await m();
      await capture("reference");
      assert(
        log.zoom.less && !log.zoom.all && log.zoom.pixels !== log.pan.pixels,
      );
      await tap("#chartAll");
      if (quick) await pan(true);
      else {
        await pan();
        await tap("#chartIn");
      }
      log.direct = await m();
      await capture("direct");
      log.events = await events.jsonValue();
      assert(
        log.events.every((e) => e.at(-1)),
        "untrusted event",
      );
      const releases = log.events.filter(
        (e) => e[0] === "chartIn" && e[1] === "pointerup" && e[4] === "touch",
      );
      assert.equal(releases.length, 2);
      const idx = log.events.findLastIndex(
        (e) => e[0] === "atlas" && e[1] === "pointerup",
      );
      const following = log.events[idx + 1];
      assert(
        idx >= 0 &&
          following[0] === "chartIn" &&
          following[1] === "pointerdown",
      );
      log.rawGapMs = following[5] - log.events[idx][5];
      const ends = log.events.filter(
        (e) => e[0] === "atlas" && e[1] === "pointerup",
      );
      const clicks = log.events.filter(
        (e) => e[0] === "chartIn" && e[1] === "pointerdown",
      );
      log.delayedGapMs = clicks[0][5] - ends.at(-2)[5];
      log.dragEnds = ends.map((e) => e.slice(2, 4));
      log.dragLengths = log.events
        .filter((e) => e[0] === "atlas" && e[1] === "pointermove")
        .map((e) => e.slice(2, 4));
      save();
      assert.deepEqual(
        log.direct,
        log.zoom,
        "Immediate zoom after drag changed dose or missed",
      );
      if (quick) {
        assert.equal(log.dragEnds.length, 3);
        for (const end of log.dragEnds) assert.deepEqual(end, log.dragEnds[0]);
        assert(log.delayedGapMs > 160);
        assert(
          log.rawGapMs >= 0 && log.rawGapMs <= 160,
          "Rapid tap not measured",
        );
      }
      await snap("zoom");
      await touch("touchStart", await point("#chartIn"));
      await touch("touchCancel");
      assert.deepEqual(await m(), log.zoom, "Cancel must not move chart");
      await page.tap("#close");
      await frames(page, 3);
      log.post = await persist();
      assert(
        log.post.region === district && d(log.post.xyz, log.pre.xyz) < 0.05,
      );
    },
  );
}
async function field() {
  const start = where("garden handle"),
    to = where("garden beyond beds");
  start.yaw = Math.atan2(to.xyz[0] - start.xyz[0], start.xyz[2] - to.xyz[2]);
  await runAt(
    "gate",
    start,
    async ({ page, log, measure, snap, persist, waitPrompt, stick }) => {
      log.initial = await persist();
      assert(d(log.initial.xyz, start.xyz) < 0.05);
      await waitPrompt("开启");
      await page.tap("#F");
      await waitPrompt("关闭");
      await frames(page, 7);
      await snap("opened");
      await measure("open");
      await stick(0, -28, () => frames(page, 14));
      await frames(page, 5);
      log.beds = await persist();
      await measure("beds");
      await snap("beds");
      const moved = d(log.beds.xyz, start.xyz);
      assert(log.beds.region === district && moved > 2.5 && moved < 9, moved);
      assert(Math.abs(log.beds.xyz[2] - start.xyz[2]) < 1.8);
    },
  );
  const a = where("near landing", Math.atan2(1, 2));
  await runAt(
    "bridge",
    a,
    async ({ page, log, measure, snap, persist, stick }) => {
      log.start = await persist();
      assert(d(log.start.xyz, a.xyz) < 0.05);
      const advance = async (sign, z) => {
        let current = await persist();
        const points = [];
        while ((current.xyz[2] - z) * sign > 0.45 && points.length < 9) {
          const ticks = Math.min(
            25,
            Math.max(3, Math.round(Math.abs(current.xyz[2] - z) / 0.31) - 3),
          );
          await stick(0, -42 * sign, () => frames(page, ticks));
          await frames(page, 5);
          current = await persist();
          points.push(current.xyz);
          assert(
            current.region === district &&
              current.layer === "L0" &&
              current.xyz[1] > 16.5 &&
              current.xyz[1] < 19.4,
          );
          assert(
            Math.abs(current.xyz[0] + current.xyz[2] * 0.5 - 386.5) < 0.85,
          );
        }
        assert(
          (current.xyz[2] - z) * sign <= 0.45 &&
            Math.abs(current.xyz[2] - z) < 3.2,
          JSON.stringify(points),
        );
        return points;
      };
      log.out = await advance(1, 73);
      await snap("on-deck");
      await measure("deck");
      assert(log.out.at(-1)[1] > 17.6);
      log.bank = await advance(1, 60.3);
      await measure("opposite");
      log.returned = await advance(-1, 85);
      await measure("return");
    },
  );
}
async function paired() {
  await profile(true);
  const [a, b] = report.runs;
  assert.equal(report.runs.length, 2);
  assert.deepEqual(a.position, b.position);
  assert.equal(a.profile.renderer, b.profile.renderer);
  assert.deepEqual(a.samples[0].canvas, b.samples[0].canvas);
  assert.equal(a.samples[0].place, b.samples[0].place);
  assert.equal(a.samples[0].layer, b.samples[0].layer);
  assert(a.profile.renderer && a.profile.renderer !== "UNKNOWN");
  assert(a.gate === b.gate);
  assert(a.privateFiles === 0 && b.privateFiles === 38);
  assert(
    a.sited.layer === b.sited.layer &&
      a.sited.region === b.sited.region &&
      d(a.sited.xyz, b.sited.xyz) < 0.05,
  );
  report.paired = {
    notes:
      "Fresh contexts in one Chromium process, identical level-0 settings, fixed clock and old meadow pose; no on-device, thermal or latency inference.",
    separationMm: d(a.sited.xyz, b.sited.xyz) * 1000,
  };
}
async function profile(compare = false) {
  // Honest wall times under software rendering. Public player-facing HUD
  // reports the engine's draws and triangles, not inferred mesh statistics.
  for (const [key, pose] of compare
    ? [
        ["b24-control", "old B24 start"],
        ["f05-control", "old B24 start"],
      ]
    : [
        ["meadow", "old B24 start"],
        ["crossroad", "west junction"],
        ["garden", "garden outside"],
        ["span", "over brook"],
      ]) {
    const seed = where(
      pose,
      key === "span" ? Math.atan2(1, 2) : key === "garden" ? 1.38 : 0,
    );
    await runAt(
      key,
      seed,
      async ({ page, log, measure, persist, snap }) => {
        log.sited = await persist();
        assert(
          log.sited.region === seed.region && d(log.sited.xyz, seed.xyz) < 0.05,
        );
        log.profile = await sampleProfile(page);
        await measure("static");
        log.gate = "Device performance NOT RUN";
        if (compare) await snap("old-view");
      },
      { b24: key === "b24-control" },
    );
  }
}
try {
  await {
    edge,
    rooms,
    broken,
    map,
    quick,
    observe,
    field,
    profile,
    paired,
    distance,
    enter,
    stone,
    heldOpen,
    continuous: () =>
      continuousWalk({
        summary,
        previous,
        control,
        report,
        save,
        runAt,
        readSlot,
        startStable,
        count,
        where,
        read,
        route,
        layout,
        root,
        proof,
        legacy,
        district,
        frames,
      }),
    cycling,
    pixelControl: cycling,
    pixelTrial: cycling,
    pixelHeld: heldOpen,
    dwellingPair,
    restoreSeam,
    delayedFailure,
  }[lane]();
  report.status = "PASS scoped WebGL only";
} catch (e) {
  report.failed = String(e).slice(0, 320);
  throw e;
} finally {
  save();
  await browser.close();
  console.log(
    report.status,
    report.runs.map((q) => [q.key, q.files, q.privateFiles, q.final?.region]),
  );
}

async function sampleProfile(page) {
  const sample = () =>
    page.evaluate(
      () =>
        new Promise((resolve) => {
          const dt = [],
            hud = new Set();
          let before;
          function step(t) {
            if (before !== undefined)
              dt.push(Math.round(1000 * (t - before)) / 1000);
            before = t;
            hud.add(document.querySelector("#perf").textContent);
            if (dt.length === 24) {
              const gl = document.querySelector("#world").getContext("webgl2"),
                ext = gl.getExtension("WEBGL_debug_renderer_info");
              resolve({
                dt,
                renderer: ext
                  ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
                  : "UNKNOWN",
                hud: [...hud],
                heap: performance.memory?.usedJSHeapSize ?? null,
                contextLost: gl.isContextLost(),
              });
            } else requestAnimationFrame(step);
          }
          requestAnimationFrame(step);
        }),
    );
  const profile = await sample();
  const times = [...profile.dt].sort((a, b) => a - b);
  profile.rafMs = {
    median: (times[11] + times[12]) / 2,
    p95: times[22],
    max: times[23],
  };
  assert(
    times.length === 24 && times.every((x) => Number.isFinite(x) && x > 0),
  );
  assert(
    !profile.contextLost &&
      profile.hud.every((text) => /\d+ 次绘制\s+\d+ 三角面/.test(text)),
  );
  return profile;
}
// F06 is an opt-in branch. Always compare against the exact, sealed F05a;
// never replace its files, receipts, or the B24 control with a rebuilt proxy.
function previousPayload(near = false) {
  const root = near ? process.env.WS_F06_CONTROL : process.env.WS_F05_CONTROL;
  assert(root && fs.lstatSync(root).isDirectory());
  const prior = read(path.join(root, "inventory.json"));
  assert.equal(prior.length, 71);
  const hash = digest(prior);
  assert.equal(
    hash,
    near
      ? "35526e15b6988bc9909eecd9dd70000a8b772c10759f853ce8dcef86de6f3ee8"
      : "1c01fa25581b085ee9084a058897e833a0dff2983677912c9c7759b506e044df",
  );
  const files = new Map();
  let bytes = 0;
  for (const row of prior) {
    const p = path.join(root, "web", row.name);
    assert(fs.lstatSync(p).isFile());
    const body = fs.readFileSync(p);
    assert(
      body.length === row.bytes &&
        sha(body) === row.sha256 &&
        !files.has(row.name),
    );
    files.set(row.name, body);
    bytes += body.length;
  }
  assert.equal(bytes, near ? 19786921 : 19784056);
  return { files, summary: { sha256: hash, bytes, files: files.size } };
}
function count(q) {
  const match = q.perf.match(
    /(\d+) 次绘制\s+(\d+) 三角面\s+(\d+) 刚体\s+(\d+) 碰撞体/,
  );
  assert(match, q.perf);
  return match.slice(1).map(Number);
}
function farStart() {
  return {
    region: legacy,
    layer: "L0",
    xyz: [0, 0, 0],
    yaw: 0,
  };
}
function startStable(a, b, mm = 50) {
  assert.equal(a.region, b.region);
  assert.equal(a.layer, b.layer);
  assert(1000 * d(a.xyz, b.xyz) < mm, JSON.stringify([a, b]));
}
// Real RAF timing and HUD. No bitmap observer for either side of this pair.
async function dwellingPair() {
  assert.equal(summary.residency, "near-1");
  assert.notEqual(summary.web.sha256, control.summary.sha256);
  for (const [n, bytes] of control.files)
    if (n.startsWith("v01f/")) assert(bytes.equals(contents.get(n)), n);
  const home = layout.plots.find((p) => p.id === "cw-home");
  const seed = where("cw-home inside closed", (-home.yaw * Math.PI) / 180);
  for (const compare of [true, false]) {
    await runAt(
      compare ? "f06-home" : "f08-home",
      seed,
      async ({ page, log, persist, measure }) => {
        log.sited = await persist();
        startStable(log.sited, seed);
        log.profile = await sampleProfile(page);
        const sample = await measure("static");
        assert.equal(sample.place, "溪风村");
        assert.equal(log.privateFiles, 38);
        assert.equal(log.pixelAudit, undefined);
        log.observed = count(sample);
      },
      { eager: compare },
    );
  }
  const [a, b] = report.runs;
  startStable(a.sited, b.sited);
  startStable(a.final, b.final);
  assert.deepEqual(a.samples.at(-1).canvas, b.samples.at(-1).canvas);
  assert.deepEqual(a.observed.slice(2), b.observed.slice(2));
  assert.equal(a.profile.renderer, b.profile.renderer);
  assert.notEqual(b.profile.renderer, "UNKNOWN");
  report.paired = {
    poseDeltaMm: 1000 * d(a.sited.xyz, b.sited.xyz),
    notes:
      "Distinct cold contexts; same synthetic save and 38 identical asset files; no observer. Software browser measurements only; neither Android nor peak RAM.",
  };
}
async function distance() {
  assert.equal(summary.residency, "near-1");
  const seed = farStart();
  for (const compare of [true, false]) {
    await runAt(
      compare ? "f05-eager" : "f06-far",
      seed,
      async ({ page, log, persist, measure }) => {
        log.sited = await persist();
        startStable(log.sited, seed);
        log.profile = await sampleProfile(page);
        const snap = await measure("static");
        assert.equal(snap.place, "风语草原");
        assert(!log.profile.contextLost);
        log.observed = count(snap);
        assert.equal(log.privateFiles, compare ? 38 : 0);
      },
      { eager: compare, sleeping: !compare },
    );
  }
  const [a, b] = report.runs;
  startStable(a.sited, b.sited);
  assert.deepEqual(a.samples.at(-1).canvas, b.samples.at(-1).canvas);
  assert(
    a.profile.renderer === b.profile.renderer &&
      b.profile.renderer !== "UNKNOWN",
  );
  const [draw, tri, bodies, colliders] = a.observed.map(
    (v, i) => v - b.observed[i],
  );
  assert.equal(bodies, 0);
  assert(colliders >= 76 && a.bytes - b.bytes > 700000);
  report.savings = {
    draw,
    tri,
    bodies,
    colliders,
    bytes: a.bytes - b.bytes,
    heapDeltaB: a.profile.heap - b.profile.heap,
    poseDeltaMm: 1000 * d(a.sited.xyz, b.sited.xyz),
  };
}
async function enter() {
  assert.equal(summary.residency, "near-1");
  // Native x82 z72 sampled in the unmodified meadow, six metres from the
  // prefetch boundary; the player is never placed inside the streamed set.
  const seed = {
    region: legacy,
    layer: "L0",
    xyz: [82, -7.344865007201038, -43],
    yaw: 0,
  };
  await runAt(
    "approach",
    seed,
    async ({ page, stick, log, measure, persist }) => {
      log.before = await persist();
      startStable(log.before, seed);
      log.beforeHUD = count(await measure("before"));
      assert.equal(log.privateFiles, 0);
      await stick(41, 0, async () => {
        await page.waitForFunction(
          () =>
            performance
              .getEntriesByType("resource")
              .some((r) => r.name.includes("/v01f/g/")),
          null,
          { timeout: 100000 },
        );
        await frames(page, 8);
      });
      await frames(page, 12);
      log.after = await persist();
      log.afterHUD = count(await measure("after"));
      assert.equal(log.privateFiles, 38);
      assert.equal(log.after.region, legacy);
      assert.equal(log.after.layer, "L0");
      assert(
        log.after.xyz[0] > 88 &&
          log.after.xyz[0] < 105 &&
          Math.abs(log.after.xyz[2] + 43) < 1,
      );
      assert.equal(log.beforeHUD[2], log.afterHUD[2]);
      assert(log.afterHUD[3] - log.beforeHUD[3] >= 76);
      await stick(-41, 0, () => frames(page, 26));
      await frames(page, 6);
      log.back = await persist();
      assert(log.back.region === legacy && log.back.xyz[0] < 88);
      const q = count(await measure("still-near"));
      assert(q[3] - log.beforeHUD[3] >= 76);
      assert.equal(log.privateReads, 38);
    },
    { sleeping: true },
  );
}
async function cycling() {
  assert.equal(summary.residency, "near-1");
  const seed = farStart();
  if (lane === "pixelControl")
    assert.equal(
      summary.web.sha256,
      read("checks/v01-f/proximity/web.json").web.sha256,
    );
  const stop = Promise.withResolvers(),
    release = Promise.withResolvers();
  const wait = { seen: stop, release, waited: false };
  await runAt(
    "atlas-residency",
    seed,
    async ({ page, log, measure, persist }) => {
      log.start = await persist();
      startStable(log.start, seed);
      const baseline = count(await measure("baseline"));
      assert.equal(log.privateFiles, 0);
      if (log.pixelAudit) await samplePixels(page, log, "cold", false, 0);
      log.cycles = [];
      const houses = async () =>
        page.evaluate((points) => {
          const el = document.querySelector("#atlas"),
            clone = document.createElement("canvas");
          clone.width = el.width;
          clone.height = el.height;
          const ctx = clone.getContext("2d", { willReadFrequently: true });
          ctx.drawImage(el, 0, 0);
          return points.map(({ id, uv, hit }) => {
            const [x, y] = uv.map(Math.floor),
              rgba = [...ctx.getImageData(x, y, 1, 1).data];
            return {
              id,
              expected: hit,
              found: rgba.join(",") === "184,105,81,255",
              rgba,
            };
          });
        }, route.map.overview.atlas);
      for (let i = 0; i < 2; i++) {
        await page.tap("#map");
        const canvas = page.locator("#atlas");
        await canvas.waitFor({ state: "visible" });
        if (!i) {
          await stop.promise;
          assert.equal(await canvas.getAttribute("aria-busy"), "true");
        }
        await page.tap("#chartAll");
        if (!i) {
          log.unloaded = await houses();
          assert(
            log.unloaded.every((r) => !r.found),
            "unbound footprint",
          );
          release.resolve();
        }
        await page
          .locator("#atlas:not([aria-busy])")
          .waitFor({ state: "visible" });
        assert.equal(
          await page.locator("#chartAll").getAttribute("aria-pressed"),
          "true",
        );
        assert.equal(log.privateFiles, 38);
        const actual = await houses();
        assert(
          actual.length === 5 && actual.every((r) => r.found === r.expected),
          JSON.stringify(actual),
        );
        if (log.pixelAudit) {
          await samplePixels(page, log, "active-" + i, true, i + 1);
          if (!i) {
            await page.tap("#close");
            await page.tap("#map");
            await page.tap("#chartAll");
            assert.equal(
              await page.locator("#atlas").getAttribute("aria-busy"),
              null,
            );
            assert.deepEqual(await houses(), actual);
            await samplePixels(page, log, "warm-without-retire", true, 1);
            assert.equal(log.privateReads, 38);
          }
          assert.equal(log.privateReadBytes, summary.contract.bytes * (i + 1));
        }
        await frames(page, 9);
        const loaded = count(await measure("on-" + i));
        assert.equal(loaded[2], baseline[2]);
        assert(loaded[3] - baseline[3] >= 76);
        await page.tap("#close");
        await page.waitForFunction(
          (n) =>
            new RegExp(" " + n + " 碰撞体").test(
              document.querySelector("#perf").textContent,
            ),
          baseline[3],
          { timeout: 110000 },
        );
        if (log.pixelAudit)
          await samplePixels(page, log, "retired-" + i, false, i + 1);
        const cleared = count(await measure("off-" + i));
        assert.deepEqual(cleared.slice(2), baseline.slice(2));
        const pose = await persist();
        startStable(pose, seed);
        log.cycles.push({
          actual,
          loaded,
          cleared,
          pose,
          privateReads: log.privateReads,
        });
        save();
      }
      assert.deepEqual(
        log.cycles[0].loaded.slice(2),
        log.cycles[1].loaded.slice(2),
      );
    },
    { sleeping: true, wait },
  );
}
async function delayedFailure() {
  assert.equal(summary.residency, "near-1");
  const gap = [...contents.keys()].find(
    (n) =>
      n.startsWith("v01f/b/") && n.includes("loft") && n.endsWith("_lod0.glb"),
  );
  assert(gap);
  await runAt(
    "missing-on-open",
    farStart(),
    async ({ page, ctx, log }) => {
      assert.equal(log.privateFiles, 0);
      const before = await readSlot(ctx);
      await page.tap("#map");
      await page
        .locator("#loading[role='alert']")
        .waitFor({ state: "visible" });
      assert(!(await page.locator("dialog").isVisible()));
      await frames(page, 3);
      log.notice = await page.locator("#loading").textContent();
      assert(log.notice.includes("加载失败"));
      assert(
        log.errors.some((v) => v.includes("private V01-B candidate missing")),
      );
      assert(
        log.errors.every(
          (v) =>
            v.includes("404") || v.includes("private V01-B candidate missing"),
        ),
      );
      assert.deepEqual(await readSlot(ctx), before);
      log.refused = true;
    },
    { sleeping: true, late: gap },
  );
}

// F06a's unsuitable synthetic start must remain rejected. Do not remove
// a legacy rock in order to pass the streaming test or turn off respawn.
async function stone() {
  assert.equal(summary.residency, "near-1");
  const blocked = read("checks/v01-f/proximity/enter-r1.json").runs[0];
  assert.equal(blocked.position.region, legacy);
  assert.deepEqual(blocked.position.xyz, [82, -7.588188702220926, -47]);
  report.previous = previous.summary;
  for (const [key, opts] of [
    ["b24-control", { b24: true }],
    ["f05-blocked", { eager: true }],
    ["f06-blocked", { sleeping: true }],
  ]) {
    await runAt(
      key,
      blocked.position,
      async ({ persist, log }) => {
        log.recovered = await persist();
        startStable(log.recovered, farStart());
        startStable(log.recovered, blocked.before);
        assert(d(log.recovered.xyz, blocked.position.xyz) > 90);
        assert.equal(log.privateFiles, opts.eager ? 38 : 0);
      },
      opts,
    );
  }
}

// A real fast-travel exit is separately tested, not claimed as walking or
// a new transport path. An open house/gate may not be silently shut or erased.
async function heldOpen() {
  assert.equal(summary.residency, "near-1");
  const reference = read(
    lane === "pixelHeld"
      ? path.join(root, "pixelTrial-" + run, "result.json")
      : "checks/v01-f/proximity/cycling-r2.json",
  );
  assert.equal(reference.payload.sha256, summary.web.sha256);
  assert.equal(reference.status, "PASS scoped WebGL only");
  const { loaded, cleared } = reference.runs[0].cycles[1];
  assert(loaded[3] > cleared[3] && loaded[2] === cleared[2]);
  const home = layout.plots.find((q) => q.id === "cw-home");
  const inside = where("cw-home inside closed", (-home.yaw * Math.PI) / 180);
  const garden = where("garden handle"),
    to = where("garden beyond beds");
  garden.yaw = Math.atan2(to.xyz[0] - garden.xyz[0], garden.xyz[2] - to.xyz[2]);
  for (const [key, start, open, close] of [
    ["open-house", inside, "开门", "关门"],
    ["open-gate", garden, "开启", "关闭"],
  ]) {
    const result = await runAt(
      key,
      start,
      async ({ page, waitPrompt, stick, log, measure, persist, waitName }) => {
        log.start = await persist();
        startStable(log.start, start);
        if (key === "open-house") {
          await stick(0, 7, async () => await waitPrompt(open));
          await frames(page, 4);
        } else await waitPrompt(open);
        const handle = await measure("handle");
        assert(
          handle.context.endsWith(open) && !handle.context.includes("退后"),
        );
        await page.tap("#F");
        await waitPrompt(close);
        await frames(page, 8);
        const latched = await measure("latched");
        assert(latched.context.endsWith(close));
        await page.tap("#map");
        await page.tap("#wayFast");
        assert(await page.locator("#site-0").isEnabled());
        await page.tap("#site-0");
        await waitName("风语草原");
        assert(!(await page.locator("dialog").isVisible()));
        // Observe the same capped RAF cadence the host consumes, without
        // modifying any clocks or controls. More than two release periods.
        log.interval = await page.evaluate(
          () =>
            new Promise((resolve) => {
              let elapsed = 0,
                n = 0,
                last;
              function check(t) {
                if (last !== undefined)
                  elapsed += Math.min(Math.max(0, (t - last) / 1000), 0.1);
                last = t;
                n++;
                if (elapsed >= 4.2) resolve({ frames: n, capped: elapsed });
                else requestAnimationFrame(check);
              }
              requestAnimationFrame(check);
            }),
        );
        if (log.pixelAudit)
          await samplePixels(page, log, "held-retention", true, 1);
        const remote = count(await measure("distant"));
        assert.deepEqual(remote.slice(2), loaded.slice(2));
        assert.equal(log.privateReads, 38);
        log.end = await persist();
        startStable(log.end, farStart());
        await page.tap("#map");
        await page.tap("#chartAll");
        assert.equal(
          await page.locator("#atlas").getAttribute("aria-busy"),
          null,
        );
        await frames(page, 3);
        await page.tap("#close");
        await frames(page, 3);
        if (log.pixelAudit) await samplePixels(page, log, "held-map", true, 1);
        const retained = count(await measure("still-mounted"));
        assert.deepEqual(retained.slice(2), remote.slice(2));
        assert.equal(log.privateReads, 38);
      },
      { retention: true },
    );
    startStable(result.final, farStart());
  }
}
