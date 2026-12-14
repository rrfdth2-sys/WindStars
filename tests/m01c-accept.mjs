// Real WindStars boot/UI/Character + existing isolated Rapier straight.
// The test clock drives the host's actual simulate() for deterministic replay.
// No scripted control mode or vehicle/player writes are used by this driver.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { manual, ready } from "./browser.mjs";
import { openLab, entry, stage } from "./m01c-lab-server.mjs";

const path = process.argv[2] ?? ".studio-build/m01c/live";
mkdirSync(path, { recursive: true });
const sha = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");
const { server, pin } = await openLab();
const url = "http://127.0.0.1:" + server.httpServer.address().port;
let browser;
const hist = {};
try {
  // The temporary build directory must not invalidate a parked record.
  assert.equal((await stage()).pin.host, pin.host);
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
      const min = [Infinity, Infinity, Infinity],
        max = [-Infinity, -Infinity, -Infinity];
      let depth = 0,
        hits = 0,
        loadGap = Infinity;
      for (let i = 0; i < skin.geometry.attributes.position.count; i++) {
        skin.getVertexPosition(i, pt).applyMatrix4(matrix);
        pt.toArray().forEach((v, j) => {
          min[j] = Math.min(min[j], v);
          max[j] = Math.max(max[j], v);
        });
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
        min,
        max,
        envelope: s.riderVolume,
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
      const { min, max, envelope } = frame.clipping;
      assert(
        min.every((v, i) => v >= envelope.min[i]) &&
          max.every((v, i) => v <= envelope.max[i]),
      );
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
          vxBefore: r.vx,
          vxAfter: lab.chassis.linvel().x,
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
            (stop === "cap" && s.speed >= 2.499) ||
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
  // Temporary, visible overhead loading gauge: only the seated envelope can
  // touch its crossbar. The column is outside the rails, on the real walkway.
  async function obstacle(offsetM = null) {
    return page.evaluate(async (offset) => {
      const { physics, chassis } = debug.riderLab,
        w = physics.world;
      if (offset === null) {
        for (const { body, mesh } of window.obstacleSet) {
          w.removeCollider(body, false);
          mesh.removeFromParent();
          mesh.geometry.dispose();
          mesh.material.dispose();
        }
        window.obstacleSet = [];
        w.updateSceneQueries();
        return;
      }
      const { T } = await import("/tests/m01p-host-deps.ts");
      const set = (window.obstacleSet = []);
      const { x, y, z } = chassis.translation();
      function part(cx, cy, cz, w, h, d) {
        const mesh = new T.Mesh(
          new T.BoxGeometry(w, h, d),
          new T.MeshLambertMaterial({ color: 0xc95b38 }),
        );
        mesh.position.set(cx, cy, cz);
        debug.scene.add(mesh);
        set.push({ body: physics.box(cx, cy, cz, w, h, d), mesh });
      }
      const center = x + offset;
      part(center, y + 1.53, z - 0.13, 0.16, 0.2, 1.42);
      part(center, y + 1.046, z - 0.78, 0.16, 0.768, 0.12);
      w.updateSceneQueries();
      return {
        centerM: center + 32,
        halfM: 0.08,
        bottomM: 1.43,
        aboveLoadM: 1.43 - 0.663,
      };
    }, offsetM);
  }
  async function approach(touch = false, testBarrier = false) {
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
    let blockedBoard;
    if (testBarrier) {
      await obstacle(0.04);
      const denial = await key("KeyF");
      blockedBoard = denial.reason;
      assert.equal(blockedBoard, "BLOCKED_BOARD");
      assert(denial.kcc && !denial.sensor);
      await obstacle();
      await run(2);
    }
    const on = touch ? await tap("board") : await key("KeyF");
    assert.equal(on.role, "seated");
    assert(on.sensor && !on.kcc);
    assert.equal((await key("KeyW")).reason, "NOT_DRIVER");
    return {
      early: early.reason,
      far: tooFar.reason,
      blockedBoard,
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
  await page.keyboard.press("KeyM");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("dialog").evaluate((el) => el.open), false);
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
  // Same seated volume and safety bypass work in both directions. Exercise
  // the actual loading-gauge obstacle, not a scripted fake sensor signal.
  const hazardChecks = [];
  for (const [direction, target] of [
    [1, "fast"],
    [-1, "fast"],
    [1, "cap"],
    [-1, "cap"],
  ]) {
    await boot();
    const how = await approach(false, true);
    await tap("auto");
    if (direction === -1)
      assert.equal((await run(810, "reverse")).row.phase, "returning");
    const fast = await run(300, target);
    assert(
      fast.speed >= (target === "fast" ? 1.35 : 2.499) &&
        direction * fast.row.vx > 0,
    );
    const e = fast.riderVolume,
      edge = direction > 0 ? e.max[0] : e.min[0];
    const obstacleConfig = await obstacle(
      edge + direction * (target === "fast" ? 1.76 : 1.6),
    );
    const held = await run(440, "emergency");
    const hit = held.obstruction;
    assert(
      held.emergency &&
        held.rest === 12 &&
        held.row.mode === "bypass-emergency" &&
        held.speed <= 0.001,
    );
    assert(hit?.direction === direction && hit.kind === "AHEAD");
    const actualAtTrigger =
      (obstacleConfig.centerM - hit.atM - edge) * direction -
      obstacleConfig.halfM;
    const finalClearanceM =
      (obstacleConfig.centerM - held.s - edge) * direction -
      obstacleConfig.halfM;
    assert(Math.abs(actualAtTrigger - hit.hitM) < 0.002);
    assert(
      finalClearanceM >= 0.07 &&
        actualAtTrigger > finalClearanceM &&
        hit.hitM <= hit.horizonM + 0.002,
    );
    const label = (direction > 0 ? "forward" : "reverse") + "-" + target;
    // Compute full-step deceleration from the actual rigid body. Ignore only
    // the final partial stop impulse, not the actuator-limited low speeds.
    const brake = await page.evaluate((start) => {
      const rows = rideRows.filter((r) => r.tick >= start);
      const braking = rows.filter((r) => Math.abs(r.vxAfter) > 0.01);
      const decels = braking.map(
        (r) => (Math.abs(r.vxBefore) - Math.abs(r.vxAfter)) * 60,
      );
      const firstStill = rows.find((r) => Math.abs(r.vxAfter) <= 0.001);
      return {
        fullSteps: decels.length,
        ticksToStill: firstStill.tick - start + 1,
        allBypass: rows.every((r) => r.emergencyBrake && !r.movingPower),
        minMps2: Math.min(...decels),
        maxMps2: Math.max(...decels),
        peakDemand: Math.max(...braking.map((r) => Math.abs(r.net))),
        below2p8: decels.filter((d) => d < 2.8).length,
      };
    }, hit.tick);
    assert(brake.fullSteps > 0 && brake.allBypass && brake.minMps2 >= 2.6);
    if (target === "cap")
      assert(
        hit.atMps >= 2.49,
        JSON.stringify({ hit, fast: fast.s, obstacleConfig }),
      );
    console.log(label, hit, finalClearanceM);
    await frame("gauge-" + label);
    const blockedPower = await key("KeyW");
    assert.equal(blockedPower.reason, "STOP_LATCHED");
    const evacuate = await tap("exit");
    assert(evacuate.kcc && !evacuate.sensor);
    const info = await finish("gauge-" + label, {
      how,
      obstacleConfig,
      hit,
      brake,
      actualAtTrigger,
      finalClearanceM,
      travelAfterTriggerM: (held.s - hit.atM) * direction,
      resume: blockedPower.reason,
    });
    hazardChecks.push(info);
  }
  // A cold start reconstructs only the isolated fixture, from bounded UI input.
  const dockKey = "windstars.dev.m01c.dock.v1";
  const readRecord = () =>
    page.evaluate((key) => localStorage.getItem(key), dockKey);
  const seedRecord = (text) =>
    page.evaluate(
      ([key, value]) => localStorage.setItem(key, value),
      [dockKey, text],
    );
  const intact = () =>
    page.evaluate(() => {
      const { p, phys } = debug;
      return (
        initial ===
          JSON.stringify([
            p.toArray(),
            phys.carriers.length,
            phys.body.translation(),
          ]) &&
        localStorage["windstars.save.2"] === "must-not-read" &&
        sessionStorage["windstars.rollback"] === "must-not-consume"
      );
    });
  async function restoreDock(role, phase, raw, label) {
    const record = JSON.parse(raw);
    assert.equal(record.dock.phase, phase);
    assert.equal(record.dock.role, role);
    assert.equal(record.build, pin.host);
    assert(await intact());
    await boot();
    const restored = await run(6);
    console.log(
      "restored",
      label,
      restored.checkpoint,
      restored.replayedTicks,
      restored.s,
      restored.replayMs,
    );
    assert.equal(restored.checkpoint, "RESTORED");
    assert.equal(restored.replayedTicks, record.ticks);
    assert.equal(restored.row.phase, phase);
    assert.equal(restored.role, role);
    assert.equal(restored.station, record.dock.station);
    assert(
      restored.parked &&
        restored.sensor &&
        !restored.kcc &&
        !restored.power &&
        !restored.emergency,
    );
    assert(restored.impulses.every((f) => f > 0) && restored.speed <= 0.001);
    assert(Math.abs(restored.s - record.dock.positionM) < 0.001);
    assert.equal(await readRecord(), raw);
    assert(await intact());
    await frame(label);
    return {
      bytes: Buffer.byteLength(raw),
      events: record.changes.length,
      steps: record.ticks,
      role,
      phase,
      station: restored.station,
      replayMs: restored.replayMs,
      settledErrorM: Math.abs(restored.s - record.dock.positionM),
      speedMps: restored.speed,
      restTicks: restored.rest,
      gear: record.dock.gear,
    };
  }
  await boot();
  await approach(true);
  await tap("drive");
  await tap("power");
  assert((await run(225, "fast")).speed >= 1.35);
  const mid = await tap("bookmark");
  assert.equal(mid.checkpoint, "REFUSED");
  assert.equal(await readRecord(), null);
  const dock = await run(650, "far");
  assert(dock.parked);
  assert.equal((await tap("bookmark")).checkpoint, "SAVED");
  const warm = await readRecord();
  const restoredFar = await restoreDock(
    "driving",
    "outbound",
    warm,
    "cold-far",
  );
  assert((await tap("reverse")).reverse);
  assert.equal((await run(240, "reverse")).row.phase, "returning");
  await tap("power");
  const next = await run(660, "home");
  assert(next.parked && next.row.phase === "returned");
  assert.equal((await tap("bookmark")).checkpoint, "SAVED");
  const raw = await readRecord();
  const restoredHome = await restoreDock(
    "driving",
    "returned",
    raw,
    "cold-home",
  );
  const released = await tap("exit");
  assert.equal(released.role, "walk");
  assert(released.kcc && released.ground && !released.sensor);
  assert(await intact());
  const badCases = {};
  for (const [kind, modify] of [
    [
      "MISMATCH",
      (r) => {
        r.dock.role = "seated";
      },
    ],
    [
      "PIN",
      (r) => {
        r.build = "old-build";
      },
    ],
    [
      "INPUT",
      (r) => {
        r.changes[0][2] = ["grant"];
      },
    ],
    [
      "DURATION",
      (r) => {
        r.ticks = 3601;
      },
    ],
  ]) {
    const record = JSON.parse(raw);
    modify(record);
    const text = JSON.stringify(record);
    await seedRecord(text);
    await boot();
    const s = await run(105);
    assert.equal(s.checkpoint, "REJECTED_" + kind);
    assert.equal(s.role, "walk");
    assert(s.kcc && !s.sensor);
    assert(
      s.parked &&
        s.station === "p-dispatch-marker" &&
        s.row.phase === "outbound" &&
        s.row.tick < 125,
    );
    assert.equal(await readRecord(), text);
    assert(await intact());
    badCases[kind] = s.checkpoint;
  }
  const cleared = await tap("clear");
  assert.equal(cleared.checkpoint, "CLEARED");
  assert.equal(await readRecord(), null);
  assert(await intact());
  assert.equal(errors.length, 0);
  const cold = {
    slot: dockKey,
    refusedWhileMoving: mid.checkpoint,
    speedMps: mid.speed,
    far: restoredFar,
    home: restoredHome,
    badCases,
    manualReturnFromRestoredFar: true,
    walkAfterRestore: true,
    explicitClear: true,
    noGameplaySaveWrites: true,
  };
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
        "tests/m01c-dock.mjs",
        "tests/m01c-accept.mjs",
        "public/liora.glb",
      ].map((p) => [p, sha(p)]),
    ),
    automatic,
    manualDrive,
    emergency,
    cold,
    hazardChecks,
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
