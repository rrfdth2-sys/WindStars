// Black box, normal WebView root, no app/debug hooks, no clock overrides.
// Reads the real HUD and the public canvas. All progress fixtures are synthetic
// and confined to fresh, ephemeral origin storage. No APK, user data or server.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { chromium } from "playwright";
import { sample } from "../src/cartography/region.ts";
import { onSpan } from "../src/cartography/paths.ts";
import fronts from "../studio/forge/rustic-fronts.json" with { type: "json" };
import medievalAssembly from "../studio/forge/medieval-ridge-assembly.json" with { type: "json" };
import sharedCourt from "../studio/forge/rural-court.json" with { type: "json" };
const [id, lane, run] = process.argv.slice(2);
assert(
  /^[a-z0-9][a-z0-9_-]{1,48}$/.test(id) &&
    ["edge", "rooms", "map", "field", "profile", "broken", "facades", "court"].includes(lane) &&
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
    if (u.origin !== native || !contents.has(n) || u.search || u.hash) {
      log.errors.push("outside payload: " + n.slice(0, 144));
      return route.abort();
    }
    const body = contents.get(n);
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
    assert.equal(log.privateFiles, 38 + (summary.frontFiles ?? 0));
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

async function map() {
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
          ({ selector, points }) => {
            const el = document.querySelector("#" + selector),
              c = el.getContext("2d");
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
          { selector, points: route.map.overview[selector] },
        );
      log.radar = await sample("radar");
      await snap("junction");
      await page.tap("#map");
      await page.locator("#atlas").waitFor({ state: "visible" });
      const tap = async (s) => {
        const p = await point(s);
        await touch("touchStart", p);
        await touch("touchEnd");
      };
      await tap("#chartAll");
      const m = async () =>
        page.evaluate(async () => {
          const el = document.querySelector("#atlas"),
            c = el.getContext("2d");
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
        });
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
      const pan = async () => {
        await move("touchStart", 0.8, 0.63);
        await move("touchMove", 0.62, 0.55);
        await move("touchMove", 0.44, 0.48);
        await touch("touchEnd");
      };
      await pan();
      log.pan = await m();
      assert(
        !log.pan.less && !log.pan.all && log.pan.pixels !== log.whole.pixels,
      );
      await tap("#chartIn");
      log.zoom = await m();
      assert(
        log.zoom.less && !log.zoom.all && log.zoom.pixels !== log.pan.pixels,
      );
      await tap("#chartAll");
      await pan();
      await tap("#chartIn");
      log.direct = await m();
      save();
      assert.deepEqual(
        log.direct,
        log.zoom,
        "Immediate zoom after drag changed dose or missed",
      );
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
async function profile() {
  // Honest wall times under software rendering. Public player-facing HUD
  // reports the engine's draws and triangles, not inferred mesh statistics.
  for (const [key, pose] of [
    ["meadow", "old B24 start"],
    ["crossroad", "west junction"],
    ["garden", "garden outside"],
    ["span", "over brook"],
  ]) {
    const seed = where(
      pose,
      key === "span" ? Math.atan2(1, 2) : key === "garden" ? 1.38 : 0,
    );
    await runAt(key, seed, async ({ page, log, measure, persist }) => {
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
        times.length === 24 && times.every((x) => Number.isFinite(x) && x > 0),
      );
      assert(
        !log.profile.contextLost &&
          log.profile.hud.every((text) => /\d+ 次绘制\s+\d+ 三角面/.test(text)),
      );
      await measure("static");
      log.gate = "Device performance NOT RUN";
    });
  }
}
async function facades() {
  const control = !summary.frontFiles;
  const only = process.env.WS_FACADE_PLOT;
  const selected = only?.split(",");
  assert(!selected || selected.every((id) => fronts.rows.some((r) => r.plot === id)));
  const targets = fronts.rows.filter((r) => !selected || selected.includes(r.plot));
  const angle = process.env.WS_FACADE_CAMERA;
  assert(!angle || ["yard","walk","overview","annex"].includes(angle));
  const districtData = read(path.join(root, "districts.json")).find((d) => d.id === "creekwind");
  if (angle === "overview") {
    assert.equal(summary.frontFiles, 3);
    // Cold restore on the real loop, not on the steep shoulder above it.
    const road = districtData.ways.find((w)=>w.id==="cw-ring");
    const [x,,z] = road.points.find((v)=>v[0]===345.512 && v[2]===103.357);
    const focus = [332.5,97.5];
    const seed = {
      region:district, layer:"L0",
      xyz:[x,sample(districtData.field,x,z,()=>NaN),z],
      yaw:Math.atan2(focus[0]-x,z-focus[1]),
    };
    return runAt("three-cottages", seed, async ({page, log, persist, snap, measure, touch}) => {
      log.start = await persist();
      assert(d(log.start.xyz, seed.xyz) < .05);
      await page.tap("#photo");
      assert(await page.locator("body").evaluate(b=>b.classList.contains("lens")));
      await page.keyboard.down("Space");
      try { await frames(page, 23); } finally { await page.keyboard.up("Space"); }
      // Use the normal hide-UI action, then drag the actual canvas, not a
      // floating photo control. A native touch pointer works in mobile mode.
      await page.keyboard.press("KeyH");
      assert.equal(await page.evaluate(()=>document.elementFromPoint(408,88)?.id), "world");
      await touch("touchStart",{x:408,y:88});
      for(const y of [130,171,213,254,289]) await touch("touchMove",{x:408,y});
      await touch("touchEnd");
      await frames(page,3);
      await snap("survey");
      await measure("courts survey in native photo lens");
      await page.keyboard.press("KeyH");
      await page.tap("#back");
      log.end = await persist();
      assert(d(log.start.xyz,log.end.xyz)<.05, "photo displaced the avatar");
    });
  }
  for (const old of targets) {
    const shape = summary.medievalSample && old.plot==="cw-inn" ? { ...old, ...medievalAssembly.row } : old;
    const lot = layout.plots.find((p) => p.id === shape.plot);
    const yaw = (lot.yaw * Math.PI) / 180,
      c = Math.cos(yaw), s = Math.sin(yaw);
    const [w, depth] = shape.wallHalf;
    // First stand along the surveyed public front at the same orientation in
    // the control and candidate. Offset toward the open shoulder, never inside.
    const lx = angle ? -2.95 : -w + 1.23, lz = angle === "yard" ? old.wallHalf[1]+3.25 : depth + (angle ? 3.25 : 1.9);
    const worldXZ = (x,z) => [lot.x + c*x + s*z, lot.z - s*x + c*z];
    let [x, z] = worldXZ(lx,lz), facing = angle ? Math.atan2(lot.x-x,z-lot.z) : -yaw;
    const porch = worldXZ((shape.step.min[0]+shape.step.max[0])/2,shape.step.max[2]+.025);
    let access;
    if (angle === "walk") {
      const way=districtData.ways.find(w=>w.id===lot.to);
      assert(way && summary.frontFiles === fronts.rows.length, "real activated cottage and approach required");
      const nearest = way.points.slice(1).map((b,i)=>{
        const a=way.points[i], {d,t}=onSpan(...porch,a,b);
        return {d, x:a[0]+(b[0]-a[0])*t,z:a[2]+(b[2]-a[2])*t};
      }).sort((a,b)=>a.d-b.d)[0];
      ({x,z}=nearest);
      facing = Math.atan2(porch[0]-x,z-porch[1]);
      const [dx,dz]=[porch[0]-x,porch[1]-z], span=Math.hypot(dx,dz);
      access = {dx:dx/span,dz:dz/span,span};
    }
    if (angle === "annex") {
      assert(shape.annex && shape.plot === "cw-store" && !control);
      const p = shape.annex, sideZ = (p.min[2]+p.max[2])/2;
      [x,z] = worldXZ(p.max[0]+1.74,sideZ);
      facing = Math.atan2(-c,-s);
    }
    const height = sample(districtData.field, x, z, () => NaN);
    const seed = { region: district, layer: "L0", xyz: [x, height, z], yaw: facing };
    assert(Number.isFinite(height));
    const local = ({ xyz: [x, y, z] }) =>
      [(x - lot.x) * c - (z - lot.z) * s, y, (x - lot.x) * s + (z - lot.z) * c];
    const startError = (o) => d(o.xyz, seed.xyz);
    const stillDry = (o) => o.region === district && o.layer === "L0";
    await runAt(shape.plot, seed, async ({ page, log, measure, snap, stick, persist }) => {
      log.start = await persist();
      assert(stillDry(log.start) && startError(log.start) < .05, "bad cold exterior pose");
      await frames(page, 7);
      await snap("same-seed");
      const before = await measure("exterior");
      if (access) {
        log.walk = [];
        for (let attempt=0;attempt<4;attempt++) {
          await stick(0,-40,()=>frames(page,attempt ? 4 : 7));
          const p=await persist(), [u, ,v]=p.xyz;
          const along=access.dx*(u-x)+access.dz*(v-z);
          const cross=Math.abs(access.dz*(u-x)-access.dx*(v-z));
          log.walk.push({p,along,cross});
          assert(stillDry(p) && cross < .62 && (await page.locator("#jump").textContent()).trim()==="跃",
            "cottage approach left its dry aisle");
          // Stop at the foot of the doorstep. The separate head-on fixture
          // tests the wall; never measure a diagonal wall slide as trail travel.
          if (along >= access.span-.63) break;
        }
        const last=log.walk.at(-1), foot=local(last.p);
        assert(last.along>=access.span-.63 && foot[2]>=shape.step.max[2]-.12 &&
          foot[2]<=shape.step.max[2]+.74, JSON.stringify({missedTrack:log.walk,foot,access}));
        assert(!(await page.locator("#context").textContent()).trim(), "decorative entry prompt");
        log.pathM=access.span;log.footXZ=[foot[0],foot[2]];
        await snap("full-dry-approach");
        return;
      }
      if (angle === "annex") {
        const max=shape.annex.max[0], sideZ=(shape.annex.min[2]+shape.annex.max[2])/2;
        for(let attempt=0;attempt<2;attempt++) {
          await stick(0,-40,()=>frames(page,8));
          log.contact = await persist();
          if (local(log.contact)[0] < max+.45) break;
        }
        const hit=local(log.contact);
        assert(stillDry(log.contact) && hit[0] >= max+.18 && hit[0] <= max+.44 &&
          Math.abs(hit[2]-sideZ)<.35 &&
          (await page.locator("#jump").textContent()).trim()==="跃" &&
          !(await page.locator("#context").textContent()).trim(),
          JSON.stringify({annexContact:hit,expectedX:max,expectedZ:sideZ}));
        await snap("annex-outer-wall");
        // Keep the same x, walk toward the front beyond the real annex
        // envelope and cross its x-plane through the dry, open shoulder.
        for(let attempt=0;attempt<3;attempt++){
          await stick(-40,0,()=>frames(page,6));
          log.shoulder=await persist();
          if(local(log.shoulder)[2] > shape.annexRoof.limits.max[2]+.50) break;
        }
        const free=local(log.shoulder);
        assert(stillDry(log.shoulder) && free[2]>shape.annexRoof.limits.max[2]+.4 &&
          Math.abs(free[0]-hit[0])<.3, JSON.stringify({blockedAnnexShoulder:free}));
        for(let attempt=0;attempt<2;attempt++){
          await stick(0,-40,()=>frames(page,5));
          log.passed=await persist();
          if(local(log.passed)[0] < max-.1) break;
        }
        const pass=local(log.passed);
        assert(stillDry(log.passed) && pass[0] < max-.1 && pass[2]>shape.annex.max[2]+.4 &&
          (await page.locator("#jump").textContent()).trim()==="跃",
          JSON.stringify({blockedDryShoulder:pass}));
        log.local={hit, free, pass};
        return;
      }
      if (angle || (control && shape.plot !== "cw-store" && !only)) return;
      for (let attempt = 0; attempt < 3; attempt++) {
        await stick(0, -40, () => frames(page, 9));
        log.contact = await persist();
        if (local(log.contact)[2] < depth + (control ? -.12 : .50)) break;
      }
      const wall = local(log.contact);
      const at = await measure("held-forward");
      assert(stillDry(log.contact) && Math.abs(wall[0] - lx) < .75, "lost front approach");
      assert(!/(开门|关门|交互|退后)/.test(at.context) && !/(开门|关门|交互|退后)/.test(before.context), "decorative building offered an interaction");
      if (control) {
        assert(wall[2] < depth - .12, JSON.stringify({ notReached: wall, shape: shape.plot }));
        return;
      }
      assert(wall[2] >= depth + .27 && wall[2] <= depth + .48,
        JSON.stringify({ blockedByWall: wall, depth, shape: shape.plot }));
      await snap("closed-wall");
      assert((await page.locator("#jump").textContent()).trim() === "跃", "wall visit entered water");
      if (shape.plot !== "cw-store") return;
      // Same mobile stick and world session: steer around the shoulder then
      // move past the plane which the solid facade blocked.
      for (let attempt = 0; attempt < 3; attempt++) {
        await stick(-40, 0, () => frames(page, 7));
        log.shoulder = await persist();
        if (local(log.shoulder)[0] < -w - .55) break;
      }
      const shoulder = local(log.shoulder);
      assert(stillDry(log.shoulder) && shoulder[0] < -w - .55 &&
        shoulder[2] > depth + .19, JSON.stringify({ dryShoulder: shoulder, shape: shape.plot }));
      for (let attempt = 0; attempt < 3; attempt++) {
        await stick(0, -40, () => frames(page, 6));
        log.passed = await persist();
        if (local(log.passed)[2] < depth - .1) break;
      }
      assert(stillDry(log.passed) && local(log.passed)[2] < depth - .1 &&
        (await page.locator("#jump").textContent()).trim() === "跃",
        JSON.stringify({ besideWall: local(log.passed), shape: shape.plot }));
      log.local = { front: wall, shoulder, beside: local(log.passed) };
      await snap("passed-wall");
    });
  }
}
async function court() {
  const expected = process.env.WS_SHARED_COURT === "1";
  const area = read(path.join(root,"districts.json")).find(q=>q.id===sharedCourt.district);
  const road = area.ways.find(q=>q.id===sharedCourt.existingLane);
  const [cx,cz]=sharedCourt.center;
  const pavement = (x,z)=>road.points.slice(1).map((b,i)=>{
    const a=road.points[i], {d,t}=onSpan(x,z,a,b);
    return {d,x:a[0]+t*(b[0]-a[0]),z:a[2]+t*(b[2]-a[2])};
  }).sort((a,b)=>a.d-b.d)[0];
  const {x,z,d:span}=pavement(cx,cz), dx=(cx-x)/span,dz=(cz-z)/span;
  const at = [x,sample(area.field,x,z,()=>NaN),z];
  assert(span>3 && span<4.25);
  await runAt(expected?"with-shared-court":"before-shared-court",{
    xyz:at,region:district,layer:"L0",yaw:Math.atan2(dx,-dz),
  },async ({page,log,stick,persist,measure,snap})=>{
    log.start=await persist();
    assert(log.start.region===district&&log.start.layer==="L0"&&d(log.start.xyz,at)<.05);
    await frames(page,6);
    const q=await measure("same-ring-camera");
    const draw=q.perf.match(/(\d+) 次绘制\s+(\d+) 三角面/),
      colliders=q.perf.match(/(\d+) 碰撞体/);
    assert(draw&&colliders,"native cost counter unavailable");
    log.draw={calls:+draw[1],triangles:+draw[2],colliders:+colliders[1]};
    await snap("same-ring-camera");
    if(!expected)return;
    const approach = async (kind,y,total,n)=>{
      const a=[];
      for(let i=0;i<3;i++){
        await stick(0,y,()=>frames(page,i?4:n));
        const p=await persist(),[u,h,v]=p.xyz, along=(u-x)*dx+(v-z)*dz;
        const cross=Math.abs((u-x)*dz-(v-z)*dx);
        const ground=sample(area.field,u,v,()=>NaN);
        a.push({p,along,cross,bedMismatchM:h-ground,ringErrorM:pavement(u,v).d});
        assert(p.region===district&&p.layer==="L0"&&cross<.6&&
          Math.abs(h-ground)<.055&&(await page.locator("#jump").textContent()).trim()==="跃"&&
          !(await page.locator("#context").textContent()).trim(),
          JSON.stringify({dryRoundTrip:kind,last:a.at(-1)}));
        if(total(a.at(-1)))break;
      }
      log[kind]=a;
      assert(total(a.at(-1)),JSON.stringify({stayOnLane:kind,steps:a}));
    };
    await approach("enter",-40,v=>v.along>=span-.7&&v.along<=span+1.1,7);
    await snap("on-open-court");
    await approach("return",40,v=>Math.abs(v.along)<.85&&v.ringErrorM<.83,6);
    log.course={lane:road.id,span,exitsWithoutPrompt:true};
  });
}

try {
  await { edge, rooms, broken, map, field, profile, facades, court }[lane]();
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
