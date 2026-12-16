import assert from "node:assert/strict";
import { build, preview } from "vite";
import { chromium } from "playwright";
import { mkdirSync, mkdtempSync, readFileSync, copyFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, resolve } from "node:path";

const digest = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");
const model = process.env.M02_LIORA ?? "public/liora.glb";
const actor = digest(model);
assert.equal(
  actor,
  "1fe99a8d6badd1eeaeeadf9f8bfe9e60318dccf594b793dfaaf34397f5ef7e9e",
  "supply the approved existing Liora fixture via M02_LIORA",
);
mkdirSync(".studio-build", { recursive: true });
const outDir = resolve(mkdtempSync(".studio-build/z-web-"));
const common = {
  configFile: false,
  publicDir: false,
  logLevel: "error",
  define: {
    __WS_PRIVATE_CREEK__: "false",
    __WS_PRIVATE_FACADES__: "false",
  },
  build: { outDir, target: "es2022", rollupOptions: { input: "tests/m02-z-web.html" } },
};
await build(common);
copyFileSync(model, join(outDir, "liora.glb"));
const server = await preview({ ...common, preview: { host: "127.0.0.1", port: 0 } });
const address = server.httpServer.address(),
  url = "http://127.0.0.1:" + address.port + "/tests/m02-z-web.html?test";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_BIN ?? "/tmp/chromium",
  headless: true,
  args: [
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
});
const screen = { width: 880, height: 510 },
  shots = {};
const p = await browser.newPage({ hasTouch: true, isMobile: true, viewport: screen });
const faults = [];
p.on("pageerror", (e) => {
  faults.push(e.message);
  console.error(e);
});
p.on("console", (m) => {
  if (m.type() === "error") console.error(m.text());
});
const state = () => p.evaluate(() => JSON.parse(document.body?.dataset.relay ?? "null"));
async function wait(fn, label, allowFault = false) {
  const until = Date.now() + 100000;
  while (Date.now() < until && !faults.length) {
    const r = await state();
    if (r) {
      if (r.v.fault && !allowFault) throw Error(label + ": " + JSON.stringify(r));
      if (fn(r)) return r;
    }
    await p.waitForTimeout(90);
  }
  throw Error("timeout: " + label + " " + JSON.stringify(await state()));
}
const tap = async (id) => p.locator("#" + id).tap({ timeout: 12000 });
const shot = async (label) => {
  const path = join(outDir, label + ".png");
  await p.screenshot({ path });
  shots[label] = digest(path);
};
try {
  await p.goto(url);
  const initial = await wait((r) => r.v.eligible, "bootstrap");
  assert(initial.production && initial.webgl2 && initial.scope === "preview");
  assert.equal(initial.links, 0);
  assert.equal(initial.ports, 8);
  assert.equal(initial.liveRailRuns, 4);
  assert.equal(initial.vehicles, 1);
  assert(initial.sweeps.every(([count, hits]) => count === 52 && !hits));
  assert.deepEqual(initial.roof, [4, 4, 4]);
  await tap("up");
  await wait((r) => r.v.level === 1 && r.v.x < -0.5, "first bridge");
  await shot("bridge");
  await p.setViewportSize({ width: 1540, height: 944 });
  await wait((r) => r.v.flight === 1 && r.v.y > 9, "middle lift");
  await shot("stage-two");
  await p.setViewportSize(screen);
  const top = await wait((r) => r.v.level === 3 && r.v.action === "hold" && r.v.eligible, "top");
  assert.equal(top.stop, "m02.z.reserve.stop.3");
  assert.equal(top.v.v, 0);
  await shot("summit");
  await tap("down");
  const round = await wait((r) => r.v.level === 0 && r.v.action === "hold" && r.v.eligible, "return");
  assert.equal(round.stop, "m02.z.reserve.stop.0");
  const capture = round.v.events.filter((e) => e.kind === "capture"),
    release = round.v.events.filter((e) => e.kind === "release");
  assert.deepEqual(
    capture.map((e) => e.stage),
    [0, 1, 2, 2, 1, 0],
  );
  assert.deepEqual(
    release.map((e) => e.level),
    [1, 2, 3, 2, 1, 0],
  );
  assert.deepEqual(
    release.map((e) => e.y),
    [8, 16, 19.73, 16, 8, 0],
  );
  const gaps = round.v.events.flatMap((e) => e.gaps);
  assert.equal(gaps.length, 24);
  assert(gaps.every((x) => x > 0.009 && x < 0.012));
  assert(Math.abs(round.result.totalHorizontalM - 82.3) < 0.001);
  assert(Math.abs(round.result.totalVerticalM - 39.46) < 0.001);
  assert.equal(round.v.overlapCount, 0);
  const m = round.result;
  assert.equal(m.dockReads.length, 12);
  assert.equal(m.order.length, 6);
  assert(m.maxMovingPinM < 0.00001);
  for (const r of m.dockReads) {
    assert(
      r.aligned &&
        r.pinned &&
        r.pinM > 0.199 &&
        r.gateOpen &&
        r.oppositeClosed &&
        r.chockClear &&
        r.stationary &&
        r.owner === round.v.cartId,
      JSON.stringify(r),
    );
    assert.equal(r.traction, r.kind === "release" ? (r.side ? "high" : "low") : null);
  }
  for (const [j, r] of m.order.entries()) {
    assert(
      r.terminal + 1 === r.extend && r.movingPinM < 0.00001 && r.pinM > 0.01 && r.pinM < 0.013,
      JSON.stringify(r),
    );
    assert(
      r.extend < r.pinned && r.pinned < r.opened && r.opened < r.clear && r.clear < r.grant,
      JSON.stringify(r),
    );
    assert.equal(r.grant, release[j].tick);
  }
  assert.equal(round.reset.length, 3);
  assert(round.reset.every((r) => r.side === "low" && r.free && r.home));
  assert.equal(m.unsupported, 0);
  assert.equal(m.railTicksOnDeck, 0);
  assert.equal(m.overlapAxes, 0);
  assert(m.cartHandleStable && m.seatHandleStable && m.maxCabErrorM < 0.00002 && m.maxSeatErrorM < 0.00002);
  assert(m.maxStepM < 0.021 && m.maxDyM < 0.020002 && m.lockedSteps > 1900 && !m.lockLoss, JSON.stringify(m));
  assert(m.headClearanceM > 0.1 && m.widthClearanceM > 0.1, JSON.stringify(m));
  assert(round.maxPelvisErrorM < 0.00002);
  await tap("up");
  await wait((r) => r.v.v < -0.8, "approach");
  await tap("hold");
  const stop = await wait((r) => r.v.action === "hold" && r.v.eligible, "braked");
  assert(stop.v.x > 0 && stop.v.x < 8.57 && stop.v.v === 0);
  await tap("next");
  const manual = await wait((r) => r.v.action === "hold" && r.v.level === 1 && r.v.eligible, "manual single");
  assert(Math.abs(manual.v.x) < 0.001 && manual.v.y === 8);
  await tap("up");
  await wait((r) => r.v.flight === 1 && r.v.y > 8.25, "takeover");
  await tap("hold");
  const park = await wait((r) => r.v.action === "hold" && r.v.level === 2 && r.v.eligible, "safe handover");
  assert(park.v.y === 16 && park.v.v === 0);
  await tap("cam");
  await shot("seated");
  await tap("down");
  await wait((r) => r.v.flight === 1 && r.v.y < 15.6, "power loss");
  await tap("cut");
  const f = await wait((r) => r.state?.phase === "fault", "safety arrest", true);
  assert.equal(f.v.fault, "power");
  assert.equal(f.v.level, 2);
  assert.equal(f.v.flight, 1);
  assert(f.v.y > 8 && f.v.y < 16 && f.mechanics.chockLocked && f.mechanics.gateClosed.every(Boolean));
  assert.equal(f.state.v, 0);
  assert.equal(f.state.traction, null);
  assert.equal(f.v.events.at(-1).kind, "fault");
  assert(f.touches >= 10 && f.accepted === f.touches);
  assert.equal(faults.length, 0);
  const keys = await p.evaluate(() => Object.keys(localStorage));
  assert.deepEqual(keys, ["windstars.m02-z-reserve.last-stop"]);
  console.error("local-only captures: " + outDir);
  console.log(
    JSON.stringify(
      {
        scope:
          "Isolated production Vite fixture: existing Three Character, native Physics/Rapier, cart envelope + test shell. No game-world rail connection.",
        browser: browser.version(),
        softwareRenderer: "SwiftShader",
        screen,
        actor,
        webgl2: round.webgl2,
        fingerprint: round.fingerprint,
        registeredPreviewRuns: round.liveRailRuns,
        ports: round.ports,
        worldEdges: round.links,
        preflight: round.sweeps,
        plinthContacts: round.roof,
        roundTrip: {
          events: round.v.events,
          homeAfterReturn: round.reset,
          minGapM: Math.min(...gaps),
          maxGapM: Math.max(...gaps),
          ...m,
          overlaps: round.v.overlapCount,
          cartSweeps: round.v.queryCount,
          pelvisErrorM: round.maxPelvisErrorM,
          renderFrames: round.frames,
          drawsAtHome: round.draws,
          trianglesAtHome: round.triangles,
        },
        controls: {
          realTouches: f.touches,
          accepted: f.accepted,
          brakedAtX: stop.v.x,
          singleStageM: manual.v.y,
          takeoverAtLockM: park.v.y,
          cutStopM: f.v.y,
          release: f.state.traction,
          closed: f.mechanics.gateClosed,
          chocked: f.mechanics.chockLocked,
        },
        saveScope: keys,
        captures: shots,
        worldPlacement: "HOLD",
        worldSaveRestore: "NOT RUN",
        Android: "NOT RUN",
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
  server.httpServer.close();
}
