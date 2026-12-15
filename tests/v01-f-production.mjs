// Black box, normal WebView root, no app/debug hooks, no clock overrides.
// Reads the real HUD and the public canvas. All progress fixtures are synthetic
// and confined to fresh, ephemeral origin storage. No APK, user data or server.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { chromium } from "playwright";
const [id, lane, run] = process.argv.slice(2);
assert(
  /^[a-z0-9][a-z0-9_-]{1,48}$/.test(id) &&
    [
      "maptouch",
      "mapindex",
      "mapconfirm",
      "edge",
      "rooms",
      "map",
      "observe",
      "quick",
      "field",
      "profile",
      "paired",
      "broken",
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
const control = lane === "paired" ? verifiedB24() : undefined;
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
  const source = { ...unchanged, position };
  const files = opts.b24 ? control.files : contents;
  if (opts.b24)
    assert(
      lane === "paired" && key === "b24-control" && position.region === legacy,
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
    bytes: 0,
    errors: [],
    images: {},
    samples: [],
  };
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
    if (opts.missing === n)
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
    assert.deepEqual(log.errors, []);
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
      async ({ page, stick, snap, log, label, measure, persist, waitName }) => {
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
async function map(quick = false, detached = false, confirm = false) {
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
        // A paused atlas can now draw at display cadence instead of retaining
        // the WebGL frame time. Keep the control lane truly slower than 160 ms.
        await page.evaluate(() => new Promise(resolve => {
          const start = performance.now();
          const next = () => performance.now()-start > 175 ? resolve() : requestAnimationFrame(next);
          requestAnimationFrame(next);
        }));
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
      if (confirm) {
        // This lane adds a positive legacy travel to the full quick test.
        // Stay in the map until a SECOND, explicit tap on the enabled button.
        save();
        const trace = await page.evaluateHandle(() => {
          const series = [];
          document.addEventListener("pointerup", (e) => {
            const button=e.target.closest("button");
            if(button) series.push([button.id || button.dataset.poi, e.pointerType, e.timeStamp, e.isTrusted]);
          }, {capture:true, passive:true});
          return series;
        });
        try {
          await page.tap("#map");
          await page.tap("#chartIndex");
          await page.tap('[data-poi="windstars.base.site.meadow"]');
          await page.tap("#poiTravel");
          assert(await page.locator("dialog").isVisible());
          assert.equal(await page.evaluate(() => document.activeElement?.id), "site-0");
          assert.equal(await label(), "溪风村");
          const site = page.locator("#site-0");
          assert(await site.isEnabled());
          await snap("confirm");
          await site.tap();
          await page.locator("dialog").waitFor({state:"hidden"});
          await page.waitForFunction(()=>document.querySelector("#name")?.textContent==="风语草原");
          const landed = (log.landed = await persist());
          assert.equal(landed.layer, "L0");
          assert.equal(landed.region, legacy);
          assert(Math.hypot(landed.xyz[0],landed.xyz[2])<.05, "legacy local XZ offset");
          await snap("landed");
        } finally {
          log.confirmations = await trace.jsonValue();
        }
        assert(log.confirmations.every(e=>e[1]==="touch" && e[3]));
        assert.deepEqual(log.confirmations.slice(0,5).map(e=>e[0]), ["map","chartIndex",legacy,"poiTravel","site-0"]);
      }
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
                    const gl = document
                        .querySelector("#world")
                        .getContext("webgl2"),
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
        log.profile = await sample();
        const times = [...log.profile.dt].sort((a, b) => a - b);
        log.profile.rafMs = {
          median: (times[11] + times[12]) / 2,
          p95: times[22],
          max: times[23],
        };
        assert(
          times.length === 24 &&
            times.every((x) => Number.isFinite(x) && x > 0),
        );
        assert(
          !log.profile.contextLost &&
            log.profile.hud.every((text) =>
              /\d+ 次绘制\s+\d+ 三角面/.test(text),
            ),
        );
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
    maptouch: async () =>
      runAt("map", where("old B24 start"), (await import("./v01-map-touch.mjs")).default),
    mapindex: async () =>
      runAt("index", where("west junction"), (await import("./v01-map-index.mjs")).default),
    mapconfirm: async () => map(true, true, true),
    edge, rooms, broken, map, quick, observe, field, profile, paired,
  }[
    lane
  ]();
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
