/** Continuous native touch smoke on the frozen appassets production Web.
 * Path and fixture from F's surveyed corridor; does not load test runtime.
 * Wearable caps, restore and map checks retain the existing receipts.
 */
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { hash, json, proof, surveyZ, verifyReview } from "./b25-stage-lock.mjs";
import {
  nativeSession,
  read as slot,
  saveViaUI,
  frames,
  assertProgress,
  connectNative,
  directExport,
} from "./b25-production-replay.mjs";

const [id, take, render] = process.argv.slice(2);
assert((process.argv.length === 4 || (process.argv.length === 5 && render === "--half-dpr")) && /^[a-z][a-z0-9-]{1,31}$/.test(take ?? ""));
const dpr = render === "--half-dpr" ? 0.5 : 1;
assert(process.env.CHROMIUM, "pinned Chromium path");
const { root, build, summary, newRoot, inventory, versionName, versionCode } =
  verifyReview(id);
const { seed } = surveyZ(build);
const legacy = "windstars.base.site.meadow",
  ext = "windstars.base.network.creekwind";
const land = json(
  join(root, ".studio-build/f/production/joint/districts.json"),
).find((d) => d.id === "creekwind");
assert.equal(hash(JSON.stringify([land])), summary.extension);
const survey = proof(build.upstream, "checks/v01-f/lots/settlement.json");
assert.equal(survey.pair, summary.extension);
assert.equal(survey.status, "PASS scoped only");
const plot = proof(build.upstream, "checks/v01-f/e/layout.json").plots;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const xy = ([x, , z]) => [x, z];
const valid = (p) => [p.xyz[0], p.xyz[2] + (p.region === legacy ? 115 : 0)];
const y = (p) => p.xyz[1] + (p.region === legacy ? 18.279682575062147 : 0);
const mark = (k) => {
  const s = survey.stops.find((q) => q.tag === k);
  assert(s?.grounded && s.layer === "L0", "missing grounded " + k);
  return s.xyz;
};
const at = (k) => xy(mark(k)),
  rev = (l) => l.slice().reverse();
const line = (key) => land.ways.find((w) => w.id === key).points.map(xy);
const main = line("cw-main"),
  west = line("cw-west"),
  ring = line("cw-ring"),
  east = line("cw-east"),
  span = line("cw-brook-span");
const idx = (a, p) => a.findIndex((q) => dist(q, p) < 0.001);
const near = (a, p) =>
  a.reduce((j, q, i) => (dist(q, p) < dist(a[j], p) ? i : j), 0);
const a = idx(main, west[0]),
  b = idx(ring, east[0]);
assert(a > 0 && b > 0 && dist(main.at(-1), ring[0]) < 0.001);
const home = plot.find((p) => p.id === "cw-home"),
  loft = plot.find((p) => p.id === "cw-loft");
const wline = west.slice(0, near(west, home.laneXZ) + 1),
  rline = rev(ring);
const lline = rline.slice(0, near(rline, loft.laneXZ) + 1);
const bridgeMid = near(span, at("over brook"));
assert(bridgeMid > 0 && bridgeMid < span.length - 1);
assert.equal(seed.region, legacy);
// Closing position is derived from the exact live assembly, rather than
// weakening the existing swept capsule or moving the character via test code.
const fieldManifest = inventory.filter((r) => /^v01f\/g\/[a-f0-9]{64}\.json$/.test(r.name));
assert.equal(fieldManifest.length, 1);
const fieldBatch = json(join(newRoot, fieldManifest[0].name));
const gate = fieldBatch.instances.find((r) => r.instanceId === "creekwind/cw-crop-gate");
const gateModel = fieldBatch.models[gate.modelId];
assert.equal(gateModel.local.asset_type, "fence_gate");
assert.equal(gateModel.approved, false);
const gateAngle = gate.yawDeg * Math.PI / 180,
  [gateX, , gateZ] = gate.position,
  gCos = Math.cos(gateAngle), gSin = Math.sin(gateAngle);
const gateLocal = ([x, z]) => [
  (x - gateX) * gCos - (z - gateZ) * gSin,
  (x - gateX) * gSin + (z - gateZ) * gCos,
];
const gateWorld = ([x, z]) => [gateX + x * gCos + z * gSin, gateZ - x * gSin + z * gCos];
const gateLatch = gateModel.local.interaction_anchors.find((a) => a.id === "gate_latch");
assert(gateLatch && gateLatch.radius >= 1.05 && gateLocal(at("garden back"))[1] > 0.55);
const closeStance = gateWorld([0.15, 0.86]);


const phase = {
  schema: "windstars.b25.continuous-touch.1",
  entry: build.activation,
  web: build.web,
  upstream: build.upstream,
  privateScope: "LOCAL UNSIGNED ONLY",
  terrain: summary.extension,
  stageStyle: "F05 exact; no proximity experiment",
  testHost: { viewportCSS: [844, 390], deviceScaleFactor: dpr, engine: "Chromium SwiftShader; not Android performance evidence" },
  method:
    "native CDP touch and read-only public radar transform; one world and no pause/warp after importing one synthetic v2 old-world slot",
  legs: [],
  house: [],
  operations: [],
  status: "HOLD",
  release: "HOLD",
  android: "NOT RUN",
};
const receipt = join(root, "continuous-" + take + ".json"),
  trace = join(root, "continuous-" + take + "-trace.json");
const flush = (fresh = false) =>
  writeFileSync(receipt, JSON.stringify(phase, null, 2) + "\n", {
    flag: fresh ? "wx" : "w",
    mode: 0o600,
  });
flush(true);
const profile = mkdtempSync(".studio-build/.b25-continuous-profile-");
let ctx,
  page,
  cdp,
  radar = false;
const ready = (p) =>
  p.waitForFunction(() => document.body.dataset.ready === "1", null, {
    timeout: 180000,
  });
try {
  const n = await nativeSession(profile, newRoot, { versionName, versionCode }, { deviceScaleFactor: dpr });
  ctx = n.ctx;
  page = n.p;
  const p = page;
  await p.goto(build.activation, { waitUntil: "domcontentloaded" });
  await ready(p);
  const boot = await saveViaUI(p);
  const data = {
    ...boot,
    position: seed,
    prefs: {
      ...boot.prefs,
      quality: 0,
      adaptive: false,
      shake: false,
      blur: false,
    },
    clock: { ...boot.clock, flow: false, hour: 10.5 },
  };
  assert.equal(data.saveSchemaVersion, 2);
  const payload = JSON.stringify(data);
  phase.seedPayload = hash(payload);
  await p.tap("#settings");
  if (!(await p.locator("#content").evaluate((v) => v.open)))
    await p.tap("#content>summary");
  const [pick] = await Promise.all([
    p.waitForEvent("filechooser"),
    p.tap("#importSave"),
  ]);
  await pick.setFiles({
    name: "b25-synthetic-shore.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        kind: "windstars-save",
        payload,
        sha256: phase.seedPayload,
      }),
    ),
  });
  const apply = p.locator('#previewPack button[data-action="confirm"]');
  assert.equal(await apply.innerText(), "恢复并重启");
  await Promise.all([p.waitForEvent("domcontentloaded"), apply.tap()]);
  await ready(p);
  assert.equal(p.url(), build.activation);
  const validHost = await p.evaluate(
    () =>
      typeof window.debug === "undefined" &&
      !sessionStorage.getItem("windstars.studio.trial.2") &&
      !sessionStorage.getItem("windstars.save.2") &&
      !document.getElementById("world").getContext("webgl2").isContextLost(),
  );
  assert(validHost);
  phase.testHost.initialFrame = await p.evaluate(() => { const c = document.getElementById("world"); return { dpr: devicePixelRatio, canvas: [c.width,c.height], css: [innerWidth,innerHeight] }; });
  assert.equal(phase.testHost.initialFrame.dpr, dpr);
  assert.deepEqual(phase.testHost.initialFrame.css, phase.testHost.viewportCSS);
  flush();
  const backup = await p.evaluate(() =>
    localStorage.getItem("windstars.backup.import"),
  );
  assert(backup && JSON.parse(backup).saveSchemaVersion === 2);
  phase.backupSHA256 = hash(backup);
  const begin = await saveViaUI(p);
  assertProgress(data, begin);
  assert(begin.position.region === legacy && begin.position.layer === "L0");
  assert(dist(valid(begin.position), at("old B24 start")) < 0.05);
  phase.start = begin.position;
  await connectNative(p);
  await p.evaluate(() => {
    const c = document.getElementById("radar").getContext("2d"),
      s = c.scale,
      t = c.translate;
    const rows = [],
      touches = [];
    let step = 0,
      zoom = 0;
    c.scale = function (a, b) {
      if (step === 1 && a === b && (a === 1.75 || a === 4)) {
        step = 2;
        zoom = a;
      }
      return s.apply(this, arguments);
    };
    c.translate = function (a, b) {
      if (step === 2)
        rows.push([
          performance.now(),
          -a,
          -b,
          document.getElementById("name").textContent,
          document.getElementById("en").textContent,
          document.getElementById("run").textContent,
          zoom,
        ]);
      step = a === 140 && b === 140 ? 1 : 0;
      return t.apply(this, arguments);
    };
    const ack = (e) => {
      if (e.target.closest("#stick,#world,#F"))
        touches.push([
          e.type,
          e.target.id,
          e.clientX,
          e.clientY,
          e.isTrusted,
          performance.now(),
        ]);
    };
    for (const k of ["pointerdown", "pointerup", "pointercancel"])
      document.addEventListener(k, ack, true);
    window.__b25Route = { rows, touches };
  });
  radar = true;
  cdp = await ctx.newCDPSession(p);
  const stick = await p.locator("#stick").boundingBox();
  assert(stick.width >= 95 && stick.height >= 95);
  const sx = stick.x + 55,
    sy = stick.y + 55;
  const drag = (type, x, y) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints:
        x === undefined
          ? []
          : [{ x, y, id: 71, radiusX: 3, radiusY: 3, force: 1 }],
    });
  const observe = async (i = 0, count = 1) => {
    const h = await p.waitForFunction(
      ([i, count]) => {
        const d = window.__b25Route?.rows;
        return d?.length >= i + count
          ? { n: d.length, p: d.at(-1).slice(1, 3), t: d.at(-1)[0] }
          : false;
      },
      [i, count],
      { timeout: 90000 },
    );
    try {
      return await h.jsonValue();
    } finally {
      await h.dispose();
    }
  };
  let yaw = 0;
  async function face(angle) {
    const pixels = Math.round((angle - yaw) / 0.005);
    if (!pixels) return;
    assert(Math.abs(pixels) < 350);
    assert.equal(
      await p.evaluate(() => document.elementFromPoint(420, 185).id),
      "world",
    );
    await drag("touchStart", 420, 185);
    try {
      await drag("touchMove", 420 + pixels, 185);
    } finally {
      await drag("touchEnd");
    }
    yaw += pixels * 0.005;
    await frames(p, 2);
  }
  // Keep the settled endpoint gates. Brake earlier using actual low analog
  // amplitudes. A small corrective touch is genuine movement, not a warp.
  async function walk(tag, path, { arrival = 0.16, pass = 0.63 } = {}) {
    assert(path.length > 0);
    phase.pending = tag;
    flush();
    let s = await observe(),
      points = path.map((q) => q.slice());
    const prior = s.n,
      start = s.p,
      target = points.at(-1),
      cap = arrival + 0.095;
    let i = 0,
      previousIndex = -1,
      best = Infinity,
      noImprovement = 0,
      updates = 0,
      fine = 0,
      stale = 0;
    const m = points.reduce(
      (m, q, j) => m + dist(q, j ? points[j - 1] : start),
      0,
    );
    const limit = Math.ceil(130 + 32 * m);
    for (; fine < 4; fine++) {
      let lastControl = "";
      await drag("touchStart", sx, sy);
      try {
        while (updates++ < limit) {
          while (i < points.length - 1 && dist(s.p, points[i]) < pass) i++;
          const here = points[i],
            d = dist(s.p, here),
            last = i === points.length - 1;
          if (last && d <= arrival) break;
          // Slow near intermediate bends too. Full joystick around a sharp
          // bend can orbit the target, even when there is clear terrain.
          if (i !== previousIndex || d < best - 0.014) {
            previousIndex = i;
            best = d;
            noImprovement = 0;
          } else noImprovement++;
          if (updates % 16 === 0 || noImprovement > 48) {
            phase.progress = { tag, i, n: points.length, xy: s.p, target: here, d, frames: s.n, updates, noImprovement };
            flush();
          }
          assert(noImprovement <= 48, "no meaningful progress " + JSON.stringify(phase.progress));
          const speed = Math.min(1, d / (last ? 1.72 : 1.85), noImprovement >= 8 ? 0.44 : 1);
          const dx = here[0] - s.p[0],
            dz = here[1] - s.p[1];
          const c = Math.cos(yaw),
            z = Math.sin(yaw),
            k = (39.8 * speed) / Math.max(d, 1e-8);
          const vx = sx + k * (dx * c + dz * z),
            vy = sy + k * (dz * c - dx * z);
          const key = [vx.toFixed(1), vy.toFixed(1)].join(",");
          if (lastControl !== key) {
            await drag("touchMove", vx, vy);
            lastControl = key;
          }
          const before = s;
          s = await observe(before.n, last ? (d > 3 ? 3 : 1) : d > 2.4 ? 3 : 1);
          stale = dist(before.p, s.p) < 0.003 && d > arrival ? stale + 1 : 0;
          assert(
            stale < 28,
            "no movement " +
              JSON.stringify({ tag, point: i, pos: s.p, target: here, d }),
          );
        }
      } finally {
        await drag("touchEnd");
      }
      const before = s;
      s = await observe(before.n, 3);
      assert.equal(
        await p.locator("#stick>div").evaluate((v) => v.style.transform),
        "",
        "pointer release",
      );
      if (i === points.length - 1 && dist(s.p, target) <= cap) break;
      assert(
        i === points.length - 1,
        "waypoint limit " + JSON.stringify({ tag, pos: s.p, i }),
      );
      assert(
        dist(s.p, target) < 1.1,
        "large overshoot " + JSON.stringify({ tag, pos: s.p, target }),
      );
    }
    const error = dist(s.p, target);
    phase.legs.push({
      tag,
      from: prior,
      to: s.n,
      xy: s.p,
      target,
      endpointM: error,
      gateM: cap,
      updates,
      corrections: fine,
    });
    flush();
    console.log(
      tag,
      s.p.map((x) => x.toFixed(3)).join(","),
      error.toFixed(3),
      s.n - prior,
    );
    assert(
      fine < 4 && error <= cap,
      "settled endpoint " +
        JSON.stringify({ tag, target, actual: s.p, error, cap }),
    );
    phase.pending = null;
    flush();
  }
  // Keep line topology and corners; avoid stopping at every densely sampled
  // centre-line point. Intermediate point skipping is only along near-collinear
  // samples; endpoints and the already surveyed physical bridge are retained.
  function thin(l) {
    if (l.length < 3) return l;
    const out = [l[0]];
    for (let i = 1; i < l.length - 1; i++) {
      const q = l[i],
        b = l[i + 1],
        a = out.at(-1);
      const [u, v] = [b[0] - a[0], b[1] - a[1]];
      const offset =
        Math.abs(u * (q[1] - a[1]) - v * (q[0] - a[0])) /
        (Math.hypot(u, v) || 1);
      if (offset > 0.035 || dist(a, b) > 1.9) out.push(q);
    }
    out.push(l.at(-1));
    return out;
  }
  const prompt = async (str) => {
    await p.waitForFunction(
      (s) => document.getElementById("context").textContent.includes(s),
      str,
      { timeout: 35000 },
    );
    const t = await p.locator("#context").textContent();
    assert(!t.includes("退后"), t);
    return t;
  };
  async function tap(before, after, label) {
    phase.pending = label;
    flush();
    const a = await prompt(before);
    await p.tap("#F");
    const b = await prompt(after);
    await frames(p, 4);
    phase.operations.push({ label, before: a, after: b });
    phase.pending = null;
    flush();
  }
  async function saved(label, region, k, delta = 0.3) {
    const s = (await saveViaUI(p)).position;
    assert(
      s.region === region && s.layer === "L0",
      JSON.stringify({ label, s }),
    );
    if (k)
      assert(
        dist(valid(s), at(k)) < delta,
        "witness placement " + JSON.stringify({ label, s, target: at(k) }),
      );
    return s;
  }

  await walk("old site to new shore", [[246, 132], main[0]]);
  phase.seam = await saved("seam", ext, "new shore");
  assert(y(phase.seam) > 22);
  flush();
  await walk("shore to western junction", thin(main.slice(1, a + 1)));
  await walk("west road to cottage", thin(wline.slice(1)));
  async function visit(h) {
    const k = h.id;
    await walk(k + " outside", [h.laneXZ, at(k + " outside")]);
    await face((-h.yaw * Math.PI) / 180);
    await walk(k + " handle", [at(k + " approach")], { arrival: 0.11 });
    await tap("开门", "关门", k + " open");
    await walk(k + " inside", [at(k + " room")], { arrival: 0.15 });
    const inside = await saved(k, ext, k + " room");
    assert(Math.abs(y(inside) - mark(k + " room")[1]) < 0.09, "floor");
    await walk(k + " exit", [at(k + " approach")], { arrival: 0.11 });
    await tap("关门", "开门", k + " close");
    await walk(k + " rejoin road", [at(k + " outside"), h.laneXZ]);
    await face(0);
    phase.house.push({
      id: k,
      inside,
      opened: true,
      walkedThrough: true,
      closed: true,
    });
    flush();
  }
  await visit(home);
  await walk("west to main", thin(rev(wline)));
  await walk("main to loop", thin(main.slice(a + 1)));
  await walk("loop to loft", thin(lline.slice(1)));
  await visit(loft);
  await walk("loft to main", thin(rev(lline)));
  await walk("main to garden fork", thin(rev(main.slice(a))));
  await walk("garden handle", [at("garden outside"), at("garden handle")], {
    arrival: 0.13,
  });
  await tap("开启", "关闭", "garden gate open");
  await walk("garden inside", [at("garden beyond beds")]);
  const bed = await saved("bed", ext, "garden beyond beds");
  await walk("garden exit", [at("garden back")], { arrival: 0.13 });
  await walk("garden clear closing sweep", [closeStance], { arrival: 0.075 });
  const gateStop = gateLocal((await observe()).p);
  assert(gateStop[1] > 0.67, "player still too near the closing sweep");
  assert(Math.hypot(gateStop[0] - gateLatch.pos[0], gateStop[1] - gateLatch.pos[2]) < gateLatch.radius,
    "player outside the latch interaction radius");
  phase.gardenCloseStance = { targetM: closeStance, localM: gateStop, latchRadiusM: gateLatch.radius };
  flush();
  await tap("关闭", "开启", "garden gate close");
  await walk("garden back to main", [at("garden outside"), main[a]]);
  phase.garden = { bed, dry: true, opened: true, closed: true };
  flush();
  await walk("fork to loop", thin(main.slice(a + 1)));
  await walk(
    "east to bridge",
    thin([...ring.slice(1, b + 1), ...east.slice(1)]),
  );
  await face(
    Math.atan2(span.at(-1)[0] - span[0][0], span[0][1] - span.at(-1)[1]),
  );
  await walk("bridge deck", span.slice(0, bridgeMid + 1), {
    arrival: 0.19,
    pass: 0.55,
  });
  const deck = await saved("deck", ext, "over brook", 0.5);
  assert(y(deck) > 17.6);
  await walk(
    "beyond bridge",
    [...span.slice(bridgeMid + 1), at("beyond bridge")],
    { pass: 0.55 },
  );
  const far = await saved("bank", ext, "beyond bridge");
  await walk("same bridge return", rev(span), { pass: 0.55 });
  const back = (await observe()).p;
  assert(dist(back, span[0]) < 0.27);
  await face(0);
  phase.bridge = { deck, far, back };
  flush();
  await walk(
    "east road back to loop",
    thin([...rev(east), ...rev(ring.slice(0, b + 1))]),
  );
  await walk("loop to new shore", thin(rev(main)));
  await walk("return original site", [[246, 132], at("old B24 start")]);
  const end = await saved("return", legacy, "old B24 start");
  const out = await directExport(p);
  assertProgress(data, out.saved);
  assert(dist(valid(end), valid(out.saved.position)) < 0.05);
  assert.equal(out.saved.position.region, legacy);
  phase.end = out.saved.position;
  phase.exportDigest = out.payloadSha256;
  assert.equal(
    await p.evaluate(() => localStorage.getItem("windstars.backup.import")),
    backup,
  );
  assert.equal([...n.names].filter((x) => x.startsWith("v01f/")).length, 38);
  assert.deepEqual(n.faults, []);
  phase.requestedPrivateFiles = 38;
  phase.pending = null;
  flush();
} catch (error) {
  phase.failure = String(error.stack ?? error)
    .replaceAll(process.cwd(), ".")
    .slice(0, 1600);
  throw error;
} finally {
  try {
    if (radar) {
      const raw = await page.evaluate(() => window.__b25Route);
      const bytes = JSON.stringify(raw);
      writeFileSync(trace, bytes, { flag: "wx", mode: 0o600 });
      const spans = raw.rows
        .slice(1)
        .map((q, i) => dist(q.slice(1, 3), raw.rows[i].slice(1, 3)));
      const seam = raw.rows
        .slice(1)
        .filter((q, i) => q[1] > 248 !== raw.rows[i][1] > 248)
        .map((q) => [q[1], q[2], q[3], q[4]]);
      phase.trace = {
        sha256: hash(bytes),
        bytes: Buffer.byteLength(bytes),
        samples: raw.rows.length,
        actualPathM: spans.reduce((a, b) => a + b, 0),
        maxGapM: Math.max(0, ...spans),
        seam,
        trustedPressAndRelease: raw.touches.every((t) => t[4]),
        disallowedMotion: raw.rows.filter(
          (q) => q[5] !== "奔跑" || q[6] !== 1.75 || !q[4].startsWith("L0"),
        ).length,
        sampledEvery64: raw.rows.filter((_, i) => i % 64 === 0),
      };
      if (!phase.failure) {
        const t = phase.trace;
        assert.equal(t.disallowedMotion, 0);
        assert.deepEqual(
          t.seam.map((q) => q[2]),
          ["溪风村", "风语草原"],
        );
        assert(
          t.trustedPressAndRelease && t.maxGapM < 0.85 && t.actualPathM > 235,
        );
        assert(
          phase.house.length === 2 && phase.garden && phase.bridge && phase.end,
        );
        phase.status = "PASS one continuous production Web journey";
      }
    }
  } catch (e) {
    if (!phase.failure) {
      phase.failure = String(e.stack ?? e)
        .replaceAll(process.cwd(), ".")
        .slice(0, 1600);
      throw e;
    }
  } finally {
    flush();
    await cdp?.detach().catch(() => {});
    await ctx?.close();
    rmSync(profile, { recursive: true, force: true });
  }
}
