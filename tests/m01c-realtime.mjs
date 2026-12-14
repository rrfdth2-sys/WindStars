// Wall-clock touch walkthrough of the same opt-in game URL.
// Uses only touch for control; reads DEV samples after each rendered frame.
// No synthetic clock, world.step(), pose writes, or simulation calls here.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { entry, openLab } from "./m01c-lab-server.mjs";

const dir = process.argv[2] ?? ".studio-build/m01c/raf";
mkdirSync(dir, { recursive: true });
const sha = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");
const { server, pin } = await openLab();
const url = "http://127.0.0.1:" + server.httpServer.address().port;
let browser;
const viewport = { width: 844, height: 390 };
const errors = [];
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    args: [
      ...(process.env.WS_BROWSER_SANDBOX ? [] : ["--no-sandbox"]),
      ...(process.env.WS_GPU
        ? []
        : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]),
    ],
  });
  const context = await browser.newContext({
    baseURL: url,
    viewport,
    hasTouch: true,
    deviceScaleFactor: 1,
    isMobile: true,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(120000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto(entry);
  await page.waitForFunction(
    () =>
      document.body.dataset.ready === "1" &&
      window.debug?.riderLab?.inspect()?.parked,
  );
  const before = await page.evaluate(() => {
    const { riderLab: lab, renderer } = debug;
    const gl = renderer.getContext(),
      ext = gl.getExtension("WEBGL_debug_renderer_info");
    const frames = (window.rideCapture = []);
    function sample(t) {
      const s = lab.inspect();
      const {
        role,
        speed,
        kcc,
        sensor,
        station,
        parked,
        near,
        impulses,
        stepMs,
        frame,
      } = s;
      frames.push({
        t,
        role,
        position: s.s,
        speed,
        kcc,
        sensor,
        station,
        parked,
        near,
        impulses,
        tick: s.row.tick,
        phase: s.row.phase,
        delta: s.row.delta,
        mode: s.row.mode,
        power: s.row.acceptedPower,
        emergency: s.emergency,
        error: s.row.unintended,
        fault: s.row.gFault,
        stepMs,
        calls: frame.calls,
        triangles: frame.triangles,
        hipError: frame.seatError,
        seatError: s.sensorError,
        response: frame.cameraResponseM,
      });
      if (frames.length < 20000) requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
    return {
      renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "UNKNOWN",
      start: lab.inspect().walk,
      storage: JSON.stringify([localStorage, sessionStorage]),
      p: debug.p.toArray(),
    };
  });
  const btn = (id) => page.locator('[data-do="' + id + '"]');
  const tap = async (id) => {
    await btn(id).tap();
    console.log(
      "tap",
      id,
      await page.evaluate(
        () => document.querySelector("#ride-panel output").textContent,
      ),
    );
  };
  const snap = async (id) => {
    const p = join(dir, id + ".png");
    await page.screenshot({ path: p });
    return sha(p);
  };
  const client = await context.newCDPSession(page);
  const move = async (id, goal) => {
    const b = await btn(id).boundingBox();
    const p = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [p],
    });
    try {
      await page.waitForFunction(goal);
    } finally {
      await client.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    }
  };
  await move("right", () => debug.riderLab.inspect().near);
  const close = await page.evaluate(() => debug.riderLab.inspect());
  assert(
    close.near &&
      close.kcc &&
      close.ground &&
      close.walk[0] - before.start[0] > 2.2,
  );
  await tap("board");
  await page.waitForFunction(() => debug.riderLab.inspect().sensor);
  const seated = await snap("at-seat");
  await tap("auto");
  await page.waitForFunction(() => debug.riderLab.inspect().speed >= 1.25);
  const moving = await snap("outbound");
  await page.waitForFunction(() => {
    const s = debug.riderLab.inspect();
    return s.row.phase === "returning" && s.speed >= 1;
  });
  const back = await snap("back");
  await page.waitForFunction(() => {
    const s = debug.riderLab.inspect();
    return s.row.phase === "returned" && s.parked;
  });
  await tap("exit");
  await page.waitForFunction(() => debug.riderLab.inspect().kcc);
  await move("left", () => {
    const s = debug.riderLab.inspect();
    return s.stand[0] - s.walk[0] > 0.55;
  });
  await client.detach();
  const end = await page.evaluate(() => ({
    frames: rideCapture,
    last: debug.riderLab.inspect(),
    storage: JSON.stringify([localStorage, sessionStorage]),
    p: debug.p.toArray(),
  }));
  const raw = join(dir, "frames.json");
  writeFileSync(raw, JSON.stringify(end.frames) + "\n");
  const { frames, last } = end;
  assert(
    last.ground &&
      last.kcc &&
      !last.sensor &&
      !last.emergency &&
      last.parked &&
      last.row.phase === "returned",
  );
  assert.equal(end.storage, before.storage);
  assert.deepEqual(end.p, before.p);
  assert.deepEqual(errors, []);
  assert(frames.length > 10);
  assert(
    frames.every(
      (f) =>
        !f.emergency &&
        !f.error &&
        !f.fault &&
        f.impulses.length === 4 &&
        f.impulses.every((v) => v > 0),
    ),
  );
  assert(
    frames.every((f) => f.kcc === (f.role === "walk") && f.sensor !== f.kcc),
  );
  const seatedFrames = frames.filter((f) => f.sensor);
  assert(
    seatedFrames.every(
      (f) =>
        Number.isFinite(f.hipError) &&
        f.hipError < 0.0001 &&
        f.seatError < 0.0001,
    ),
  );
  const out = seatedFrames.filter(
    (f) => f.phase === "outbound" && f.delta > 0 && f.speed > 1,
  );
  const reversing = seatedFrames.filter(
    (f) => f.phase === "returning" && f.delta < 0 && f.speed > 1,
  );
  assert(out.length >= 3 && reversing.length >= 3);
  const ms = frames
    .slice(1)
    .map((f, i) => f.t - frames[i].t)
    .sort((a, b) => a - b);
  const cost = frames.map((f) => f.stepMs).sort((a, b) => a - b);
  const elapsed = frames.at(-1).t - frames[0].t;
  const summary = {
    scope:
      "isolated DEV browser real RAF and CDP touch only; sampled after draw; NO Android or release",
    entry,
    pin,
    script: sha("tests/m01c-realtime.mjs"),
    viewport,
    engine: before.renderer,
    approachM: close.walk[0] - before.start[0],
    walkAwayM: last.stand[0] - last.walk[0],
    sampledFrames: frames.length,
    tickSpan: frames.at(-1).tick - frames[0].tick,
    elapsedMs: elapsed,
    outward: out.length,
    returning: reversing.length,
    stopM: last.s,
    VmaxMps: Math.max(...frames.map((f) => f.speed)),
    hipErrorM: Math.max(...seatedFrames.map((f) => f.hipError)),
    sensorErrorM: Math.max(...seatedFrames.map((f) => f.seatError)),
    minSampledTreadNs: Math.min(...frames.flatMap((f) => f.impulses)),
    maxCalls: Math.max(...frames.map((f) => f.calls)),
    maxTriangles: Math.max(...frames.map((f) => f.triangles)),
    averageRafHz: (1000 * (frames.length - 1)) / elapsed,
    frameIntervalP50ms: ms[Math.floor(ms.length * 0.5)],
    frameIntervalP95ms: ms[Math.floor(ms.length * 0.95)],
    lastLabStepP95ms: cost[Math.floor(cost.length * 0.95)],
    unmodifiedStorage: true,
    basePosePreserved: true,
    errors,
    hashes: { seated, moving, back, frames: sha(raw) },
  };
  await Promise.all([page.waitForURL(url + "/"), btn("leave").tap()]);
  await page.waitForFunction(
    () =>
      location.search === "" &&
      document.body.dataset.ready === "1" &&
      window.debug &&
      !debug.riderLab &&
      !document.querySelector("#ride-panel"),
  );
  assert.deepEqual(errors, []);
  summary.normalEntryRestored = true;
  writeFileSync(
    join(dir, "receipt.json"),
    JSON.stringify(summary, null, 2) + "\n",
  );
  console.log(JSON.stringify(summary));
} finally {
  await browser?.close();
  await server.close();
}
