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
      const skin = hero.actor.getObjectByName("Liora");
      const bones = {},
        pt = v.clone(),
        matrix = lab.cart.matrixWorld
          .clone()
          .invert()
          .multiply(skin.matrixWorld);
      let depth = 0,
        hits = 0,
        loadGap = Infinity;
      for (let i = 0; i < skin.geometry.attributes.position.count; i++) {
        skin.getVertexPosition(i, pt).applyMatrix4(matrix);
        const d = Math.max(
          Math.min(
            1.02 - Math.abs(pt.x),
            0.25 - Math.abs(pt.y - 0.413),
            0.515 - Math.abs(pt.z),
          ),
          Math.min(
            1.2 - Math.abs(pt.x),
            0.34 - Math.abs(pt.y + 0.16),
            0.62 - Math.abs(pt.z),
          ),
        );
        if (Math.abs(pt.x) < 1.02 && Math.abs(pt.z) < 0.515)
          loadGap = Math.min(loadGap, pt.y - 0.663);
        if (d > 0.002) {
          const j = skin.geometry.attributes.skinWeight.getX(i) > 0.5 ? 0 : 1;
          const name =
            skin.skeleton.bones[
              skin.geometry.attributes.skinIndex.getComponent(i, j)
            ]?.name;
          bones[name] = (bones[name] ?? 0) + 1;
          hits++;
          depth = Math.max(depth, d);
        }
      }
      const clipping = {
        vertices: skin.geometry.attributes.position.count,
        hits,
        depth,
        bones,
        loadGap,
      };
      renderer.getContext().finish();
      return {
        tick: s.row.tick,
        role: s.role,
        phase: s.row.phase,
        position: s.s,
        speed: s.speed,
        localHip: l.toArray(),
        clipping,
        ...s.frame,
      };
    });
    const png = join(path, name + ".png");
    await page.screenshot({ path: png });
    if (frame.role !== "walk") {
      console.log("sample", name, JSON.stringify(frame.clipping));
      assert.equal(frame.clipping.hits, 0);
      assert(Math.abs(frame.clipping.loadGap) < 0.001);
      assert(frame.seatError < 0.0001);
      assert(
        Math.hypot(
          frame.localHip[0] - 0.89,
          frame.localHip[1] - 0.7922,
          frame.localHip[2],
        ) < 0.0001,
      );
    }
    hist[name] = { ...frame, imageSHA: sha(png) };
  };
  async function boot() {
    await page.goto(entry);
    await ready(page);
    assert(!(await page.locator("#touch").isVisible()));
    await page.evaluate(() => {
      const { riderLab: lab, p, phys } = debug;
      window.initial = JSON.stringify([
        p.toArray(),
        phys.carriers.length,
        phys.body.translation(),
      ]);
      const rows = (window.rideRows = []);
      const original = lab.step;
      lab.step = () => {
        original();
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
          cameraResponseM: s.inertiaM,
          impulses: s.impulses,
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
      };
      window.rideRun = (n, stop) => {
        while (n-- > 0) {
          debug.simulate(1 / 60);
          const s = lab.inspect(),
            r = s.row;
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
    assert(rows.every((r, i) => r.tick === rows[0].tick + i));
    assert(
      rows.every(
        (r) =>
          r.impulses.length === 4 &&
          r.impulses.every((f) => f > 0) &&
          Math.abs(r.cameraResponseM) <= 0.016,
      ),
    );
    assert(rows.some((r) => Math.abs(r.cameraResponseM) > 0.005));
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
      maxCameraResponseM: Math.max(
        ...rows.map((r) => Math.abs(r.cameraResponseM)),
      ),
      perTreadMinImpulseNs: rows[0].impulses.map((_, i) =>
        Math.min(...rows.map((r) => r.impulses[i])),
      ),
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
  await boot();
  const approachDriver = await approach();
  const driver = await tap("drive");
  assert.equal(driver.role, "driving");
  assert.equal((await tap("reverse")).reason, "UNSAFE_REVERSE");
  await tap("power");
  const before = await run(225, "fast");
  assert(before.speed >= 1.35);
  const reverseRefusal = await tap("reverse");
  assert.equal(reverseRefusal.reason, "UNSAFE_REVERSE");
  const free = await tap("neutral");
  assert.equal(free.row.mode, "unpowered-coast");
  assert(free.speed < reverseRefusal.speed + 0.2);
  const start = await tap("service");
  assert(!start.power);
  const middle = await run(40, "progressive");
  assert(middle.row.engagement > 0 && middle.row.engagement < 1);
  await frame("service");
  const braked = await run(146);
  assert(
    !braked.station &&
      braked.rest === 12 &&
      braked.brakeTicks === 3 &&
      braked.speed <= 0.001,
  );
  const denied = await tap("exit");
  assert.equal(denied.reason, "UNSAFE_EXIT");
  await tap("power");
  const far = await run(565, "far");
  assert(far.parked && far.station === "p-approach-marker");
  const requested = await tap("reverse");
  assert(requested.reverse && !requested.reason);
  assert.equal((await key("KeyW")).reason, "WAIT_REVERSE");
  const reverse = await run(240, "reverse");
  assert.equal(reverse.row.phase, "returning");
  assert(reverse.detents.gear[1]);
  const startReturn = await tap("power");
  assert(!startReturn.service && startReturn.power);
  const home2 = await run(635, "home");
  assert(home2.parked && home2.row.phase === "returned");
  const barrier = async (active) =>
    page.evaluate((active) => {
      const { physics, inspect } = debug.riderLab;
      if (active) {
        const [x, y, z] = inspect().stand;
        window.testObstruction = physics.box(x, y, z, 0.56, 1.5, 0.55);
      } else physics.world.removeCollider(testObstruction, false);
      physics.world.updateSceneQueries();
    }, active);
  await barrier(true);
  const blocked = await tap("exit");
  assert.equal(blocked.reason, "BLOCKED_EXIT");
  assert(!blocked.kcc && blocked.sensor);
  await barrier(false);
  const off2 = await tap("exit");
  assert.equal(off2.role, "walk");
  await run(5);
  const manualDrive = await finish("manual-drive", {
    approach: approachDriver,
    deniedDirection: reverseRefusal.reason,
    coast: free.row.mode,
    serviceSpeed: start.speed,
    travelFraction: middle.row.engagement,
    serviceStopM: braked.s,
    offStationExit: denied.reason,
    obstructedExit: blocked.reason,
    farM: far.s,
  });
  await boot();
  const approachStop = await approach();
  await tap("drive");
  await tap("power");
  await run(210, "fast");
  const warn = await tap("emergency");
  assert(warn.emergency && warn.row.mode === "bypass-emergency");
  const premature = await tap("exit");
  assert.equal(premature.reason, "UNSAFE_EXIT");
  assert(premature.sensor);
  const restart = await key("KeyW");
  assert.equal(restart.reason, "STOP_LATCHED");
  assert.equal(restart.row.mode, "bypass-emergency");
  const stopped = await run(320, "emergency");
  assert(stopped.rest === 12 && !stopped.station && stopped.speed <= 0.001);
  await frame("emergency-stopped");
  const walking = await tap("exit");
  assert(walking.kcc && !walking.sensor && walking.emergency);
  const reentry = await key("KeyF");
  assert.equal(reentry.reason, "NOT_PARKED");
  const emergency = await finish("emergency", {
    approach: approachStop,
    emergencyAt: warn.row.s,
    emergencySpeed: warn.row.speed,
    locked: restart.reason,
    exitInMotion: premature.reason,
    emergencyStopM: stopped.s,
    brakingDistanceM: stopped.s - warn.row.s,
    toRestTicks: stopped.row.tick - warn.row.tick,
    confirmedRestSamples: stopped.rest,
    attemptToReboard: reentry.reason,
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
    manualDrive,
    emergency,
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
