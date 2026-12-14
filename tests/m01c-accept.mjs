// Real WindStars boot/UI/Character + existing isolated Rapier straight.
// The test clock drives the host's actual simulate() for deterministic replay.
// No scripted control mode or vehicle/player writes are used by this driver.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { manual, ready } from "./browser.mjs";
import { openLab, entry } from "./m01c-lab-server.mjs";

const path = process.argv[2] ?? ".studio-build/m01c/live";
mkdirSync(path, { recursive: true });
const sha = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");
const { server, pin } = await openLab();
const url = "http://127.0.0.1:" + server.httpServer.address().port;
let browser;
const hist = {};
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
    viewport: { width: 970, height: 470 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on("pageerror", (e) => {
    console.error(e);
    errors.push(String(e));
  });
  page.on("console", (m) => {
    if (m.type() === "error") {
      console.error(m.text());
      errors.push(m.text());
    }
  });
  await manual(page);
  await page.addInitScript(() => {
    sessionStorage.setItem("windstars.rollback", "must-not-consume");
    localStorage.setItem("windstars.save.2", "must-not-read");
    window.checkStorage = JSON.stringify([localStorage, sessionStorage]);
  });
  const frame = async (name) => {
    const frame = await page.evaluate(() => {
      tick(performance.now());
      const { riderLab: lab, hero, renderer } = debug,
        s = lab.inspect();
      const v = hero.root.position.clone();
      const hip = hero.bone("pelvis").getWorldPosition(v.clone());
      const l = lab.cart.worldToLocal(hip);
      renderer.getContext().finish();
      return {
        tick: s.row.tick,
        role: s.role,
        phase: s.row.phase,
        position: s.s,
        speed: s.speed,
        localHip: l.toArray(),
        ...s.frame,
      };
    });
    const png = join(path, name + ".png");
    await page.screenshot({ path: png });
    if (frame.role !== "walk") {
      assert(frame.seatError < 0.0001);
      assert(
        Math.hypot(
          frame.localHip[0] - 0.89,
          frame.localHip[1] - 0.813,
          frame.localHip[2],
        ) < 0.0001,
      );
    }
    hist[name] = { ...frame, imageSHA: sha(png) };
  };
  async function boot() {
    await page.goto(entry);
    await ready(page);
    await page.evaluate(() => {
      const { riderLab: lab, p, phys } = debug;
      window.initial = JSON.stringify([
        p.toArray(),
        phys.carriers.length,
        phys.body.translation(),
      ]);
      const rows = (window.rideRows = []);
      window.rideRun = (n, stop) => {
        while (n-- > 0) {
          debug.simulate(1 / 60);
          const s = lab.inspect(),
            r = s.row;
          rows.push({
            tick: r.tick,
            role: s.role,
            s: s.s,
            v: s.speed,
            phase: r.phase,
            mode: r.mode,
            permitted: r.grant?.direction,
            gear: s.detents.gear,
            brake: s.detents.brake,
            target: r.grant?.targetSpeedMps,
            delta: r.delta,
            grant: r.grant?.moveGrantM,
            stop: r.grant?.stopReason,
            acceptedPower: r.acceptedPower,
            fault: r.gFault,
            emergency: r.emergency,
            support: s.support,
            error: r.unintended,
            seatError: s.sensorError,
            ground: s.ground,
            emergencyBrake: r.mode === "bypass-emergency",
            net: r.net,
            movingPower: r.mode === "signed-measured-power",
            reason: s.reason,
            contact: s.kcc,
            occupant: s.sensor,
            mass: s.totalMass,
            stepMs: s.stepMs,
          });
          if (
            (stop === "fast" && s.speed >= 1.35) ||
            (stop === "far" && s.parked && s.station === "p-approach-marker") ||
            (stop === "reverse" && r.phase === "returning") ||
            (stop === "home" && s.parked && r.phase === "returned") ||
            (stop === "emergency" && r.emergency && s.rest === 12) ||
            (stop === "progressive" && r.engagement > 0 && r.engagement < 1)
          )
            break;
        }
        return lab.inspect();
      };
    });
  }
  const run = (n = 1, stop) =>
    page.evaluate(([n, stop]) => rideRun(n, stop), [n, stop]);
  const key = async (code) => {
    await page.keyboard.press(code);
    return run();
  };
  const button = (id) => page.locator('[data-do="' + id + '"]');
  const tap = async (id) => {
    await page.evaluate(() => tick(performance.now()));
    await button(id).tap();
    return run();
  };
  async function approach(touch = false) {
    const early = await key("KeyF");
    assert.equal(early.reason, "NOT_PARKED");
    const parked = await run(120);
    assert(parked.parked);
    assert.equal(parked.totalMass, 280);
    const tooFar = await key("KeyF");
    assert.equal(tooFar.reason, "OUT_OF_REACH");
    assert.equal((await key("KeyW")).reason, "NO_RIDER");
    if (touch) {
      const client = await context.newCDPSession(page);
      const b = await button("right").boundingBox();
      await client.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }],
      });
      await run(70);
      await client.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await client.detach();
    } else {
      await page.keyboard.down("KeyD");
      await run(70);
      await page.keyboard.up("KeyD");
    }
    const close = await run(2);
    assert(close.near && close.ground && close.kcc);
    const on = touch ? await tap("board") : await key("KeyF");
    assert.equal(on.role, "seated");
    assert(on.sensor && !on.kcc);
    assert.equal((await key("KeyW")).reason, "NOT_DRIVER");
    return {
      early: early.reason,
      far: tooFar.reason,
      from: parked.walk,
      standing: close.walk,
      displacement: close.walk[0] - parked.walk[0],
      at: on.row.tick,
    };
  }
  async function finish(name, summary) {
    const { rows, ok } = await page.evaluate(() => {
      const { p, phys } = debug;
      return {
        rows: rideRows,
        ok:
          checkStorage === JSON.stringify([localStorage, sessionStorage]) &&
          initial ===
            JSON.stringify([
              p.toArray(),
              phys.carriers.length,
              phys.body.translation(),
            ]),
      };
    });
    const raw = join(path, name + ".json");
    writeFileSync(raw, JSON.stringify(rows) + "\n");
    assert(ok);
    assert.equal(errors.length, 0);
    assert(
      rows.every(
        (r) =>
          r.mass === 280 &&
          r.support === 4 &&
          r.s >= 2.5 &&
          r.s <= 7.55 &&
          !r.error &&
          r.seatError < 0.0001,
      ),
    );
    assert(
      rows.every(
        (r) => (r.role === "walk") === r.contact && r.occupant !== r.contact,
      ),
    );
    assert(
      rows.every(
        (r) =>
          !r.movingPower ||
          (r.acceptedPower >= 3 &&
            !r.fault &&
            r.role !== "walk" &&
            !r.stop &&
            r.brake[0]),
      ),
    );
    assert(
      rows.every(
        (r) => !r.fault || (r.fault === "EMERGENCY" && r.emergencyBrake),
      ),
    );
    const cost = rows.map((r) => r.stepMs).sort((a, b) => a - b);
    const end = rows.at(-1);
    assert.equal(end.role, "walk");
    assert(end.ground && end.contact && !end.occupant);
    const transitions = rows.filter((r) => r.phase === "transition");
    if (end.phase === "returned") {
      assert.equal(transitions.length, 1);
      const [t] = transitions;
      assert(t.grant === 0 && Math.abs(t.delta) <= 1e-6);
      assert(
        rows.some(
          (r) =>
            r.movingPower &&
            r.tick > t.tick &&
            r.permitted === -1 &&
            r.gear[1] &&
            r.delta < 0,
        ),
      );
    }
    const details = {
      ...summary,
      ticksSampled: rows.length,
      rawSHA: sha(raw),
      allSampledFourTreads: true,
      nominalMassKg: 280,
      VmaxMps: Math.max(...rows.map((r) => r.v)),
      maxSensorErrorM: Math.max(...rows.map((r) => r.seatError)),
      switchTick: transitions[0]?.tick ?? null,
      finalM: end.s,
      finalPhase: end.phase,
      safeGroundedExit: true,
      originalWorldAndStorageUnchanged: ok,
      costMs: {
        median: cost[Math.floor(0.5 * cost.length)],
        p95: cost[Math.floor(0.95 * cost.length)],
        max: cost.at(-1),
      },
    };
    console.log(name, JSON.stringify(details));
    return details;
  }
  await boot();
  const approachAuto = await approach(true);
  await frame("seated");
  const auto = await tap("auto");
  assert(auto.automatic);
  const powered = await run(210, "fast");
  assert(powered.speed >= 1.35);
  await frame("auto-out");
  const unsafe = await tap("exit");
  assert.equal(unsafe.reason, "UNSAFE_EXIT");
  assert(unsafe.sensor);
  const returning = await run(420, "reverse");
  assert.equal(returning.row.phase, "returning");
  await run(77);
  await frame("return");
  const home = await run(550, "home");
  assert(home.parked && home.row.phase === "returned");
  const foot = await tap("exit");
  assert.equal(foot.role, "walk");
  assert(foot.kcc);
  await page.keyboard.down("KeyA");
  await run(18);
  await page.keyboard.up("KeyA");
  const away = await run(4);
  assert(foot.walk[0] - away.walk[0] > 0.63 && away.ground);
  await frame("clear");
  const automatic = await finish("auto-touch", {
    approach: approachAuto,
    rejectedExitMps: unsafe.speed,
    walkAwayM: foot.walk[0] - away.walk[0],
  });
  const result = {
    scope:
      "WindStars DEV URL / isolated game, fixed tick replay / actual Rapier, Three, Liora, HTML touch & keyboard",
    clock:
      "host simulate at 1/60; sampled tick() renders, no Android or real-time FPS claim",
    pin,
    sha: Object.fromEntries(
      [
        "src/main.ts",
        "tests/m01c-rider.mjs",
        "tests/m01c-host.mjs",
        "tests/m01m-three-shaft-fixture.mjs",
        "tests/m01c-lab-server.mjs",
        "tests/m01c-accept.mjs",
        "public/liora.glb",
      ].map((p) => [p, sha(p)]),
    ),
    automatic,
    frames: hist,
    errors,
  };
  writeFileSync(
    join(path, "receipt.json"),
    JSON.stringify(result, null, 2) + "\n",
  );
} finally {
  await browser?.close();
  await server.close();
}
