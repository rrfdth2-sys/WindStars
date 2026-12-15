// One-way DEV test instrumentation: a normal C4 drive emits observations.
// No candidate code is imported here, served, or passed a world/actuator.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { manual, ready } from "./browser.mjs";
import { openLab, entry } from "./m01c-lab-server.mjs";

const out = process.env.M01AB_RESULTS;
assert(out, "set M01AB_RESULTS to a fresh private output directory");
mkdirSync(out, { recursive: true });
const hash = (x) => createHash("sha256").update(x).digest("hex");
const write = (name, raw) => {
  writeFileSync(join(out, name), raw, { flag: "wx" });
  return hash(raw);
};
const pins = JSON.parse(readFileSync("checks/m01c/rider.json"));
for (const [file, sha] of Object.entries(pins.sha))
  assert.equal(hash(readFileSync(file)), sha, file);
const { server, pin } = await openLab();
let browser;
try {
  assert.deepEqual(pin, pins.pin, "unverified straight fixture");
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    args: [
      ...(process.env.WS_BROWSER_SANDBOX ? [] : ["--no-sandbox"]),
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
    ],
  });
  const ctx = await browser.newContext({
    baseURL: "http://127.0.0.1:" + server.httpServer.address().port,
    viewport: { width: 970, height: 470 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on("pageerror", (e) => {
    console.error(e.message);
    errors.push(e.message);
  });
  page.on("console", (m) => {
    if (m.type() === "error") {
      console.error(m.text());
      errors.push(m.text());
    }
  });
  await manual(page);
  const button = (id) => page.locator('[data-do="' + id + '"]');
  const stream = process.argv.includes("--stream");
  const emit = (event) => {
    if (stream) process.stdout.write(JSON.stringify(event) + "\n");
  };
  let active;
  const advance = async (n = 1, stop = "") => {
    const batch = await page.evaluate(
      ([n, stop]) => {
        const lab = debug.riderLab;
        while (n-- > 0) {
          debug.simulate(1 / 60);
          const a = lab.inspect();
          if (
            (stop === "speed" && a.speed >= 1.35) ||
            (stop === "far" && a.parked && a.station === "p-approach-marker") ||
            (stop === "reverse" && a.row.phase === "returning") ||
            (stop === "home" && a.row.phase === "returned" && a.parked) ||
            (stop === "rest" &&
              a.rest === 12 &&
              a.speed <= 0.001 &&
              a.brakeTicks === 3 &&
              !a.station) ||
            (stop === "emergency" && a.emergency && a.rest === 12)
          )
            break;
        }
        const rows = straight.slice(cursor);
        window.cursor = straight.length;
        return { rows, state: lab.inspect() };
      },
      [n, stop],
    );
    emit({ name: active, rows: batch.rows });
    return batch.state;
  };
  const render = () => page.evaluate(() => tick(performance.now()));
  const tap = async (id) => {
    await render();
    await button(id).tap();
    return advance();
  };
  const runs = {};
  const environment = {
    host: pin.host,
    tag: "WindStars C4 DEV / fixed game simulation / software WebGL",
    entry,
    browser: browser.version(),
    node: process.version,
    captureSHA: hash(readFileSync(new URL(import.meta.url))),
    rapier: JSON.parse(
      readFileSync("node_modules/@dimforge/rapier3d-compat/package.json"),
    ).version,
    lockSHA: hash(readFileSync("package-lock.json")),
  };
  async function boot(name) {
    active = name;
    await page.goto(entry);
    await ready(page);
    await page.evaluate(() => {
      const { riderLab: lab, p, phys } = debug,
        body = lab.chassis,
        world = lab.physics.world;
      const state = () =>
        JSON.stringify([
          p.toArray(),
          phys.body.translation(),
          phys.carriers.length,
          localStorage,
          sessionStorage,
        ]);
      const originalState = state();
      window.untouched = () => originalState === state();
      const original = lab.step,
        integrate = world.step.bind(world);
      // A retained contact manifold can outlive its collider by a tick.
      // Validate the two original fixed rail identities BEFORE each step.
      function isRail(c, side) {
        if (
          !c ||
          !c.isValid() ||
          !c.isEnabled() ||
          c.isSensor() ||
          c.parent() ||
          c.shapeType() !== 1
        )
          return false;
        const p = c.translation(),
          h = c.halfExtents();
        return (
          Math.abs(p.x + 18) < 1e-4 &&
          Math.abs(p.y - 142.124) < 1e-4 &&
          Math.abs(p.z - (31 + 0.53 * side)) < 1e-4 &&
          Math.abs(h.x - 14) < 1e-5 &&
          Math.abs(h.y - 0.056) < 1e-5 &&
          Math.abs(h.z - 0.03) < 1e-5
        );
      }
      const originals = [-1, 1].map((side) => {
        const found = [];
        world.forEachCollider((c) => {
          if (isRail(c, side)) found.push(c);
        });
        if (found.length !== 1) throw Error("ambiguous original steel");
        return found[0];
      });
      window.faultRail = originals[0];
      window.cursor = 0;
      let calls = 0,
        writes = 0;
      const add = body.addForce.bind(body);
      body.addForce = (...args) => {
        writes++;
        return add(...args);
      };
      world.step = (...args) => {
        calls++;
        return integrate(...args);
      };
      const log = (window.straight = []);
      lab.step = () => {
        const pre = lab.inspect(),
          before = calls,
          priorWrites = writes;
        const connected = originals.map(
          (c, i) => world.getCollider(c.handle) === c && isRail(c, i ? 1 : -1),
        );
        original();
        const t = lab.inspect(),
          r = t.row;
        log.push({
          tick: r.tick,
          dt: world.timestep,
          steps: calls - before,
          forceCalls: writes - priorWrites,
          connected,
          serviceRequested: r.manual,
          role: t.role,
          mass: t.totalMass,
          s: r.s,
          v: r.vx,
          s1: t.s,
          v1: body.linvel().x,
          speed: t.speed,
          omega: t.omega,
          preImpulse: pre.impulses,
          impulse: t.impulses,
          support: t.support,
          forceX: body.userForce().x,
          net: r.net,
          mode: r.mode,
          grant: r.grant,
          gear: r.gear.seat,
          power: r.power.seat,
          brake: r.brake.seat,
          accepted: r.acceptedPower,
          engagement: r.engagement,
          phase: r.phase,
          station: t.station,
          parked: t.parked,
          rest: t.rest,
          emergency: r.emergency,
          fault: r.gFault,
          unintended: r.unintended,
          ground: t.ground,
          sensor: t.sensor,
          kcc: t.kcc,
          cameraM: t.inertiaM,
          stepMs: t.stepMs,
        });
      };
    });
    assert((await advance(120)).parked);
    await render();
    const b = await button("right").boundingBox();
    const client = await ctx.newCDPSession(page);
    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }],
    });
    await advance(70);
    await client.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await client.detach();
    const a = await advance(2);
    assert(a.near && a.ground && a.kcc);
    assert.equal((await tap("board")).role, "seated");
    assert.equal((await tap("drive")).role, "driving");
    await tap("power");
    assert((await advance(225, "speed")).speed >= 1.35);
  }
  async function finish(name, extra) {
    const { rows, ok } = await page.evaluate(() => ({
      rows: straight,
      ok: untouched(),
    }));
    assert(ok && errors.length === 0);
    const traceSHA = write(name + ".json", JSON.stringify(rows) + "\n");
    assert(
      rows.every(
        (r, i) =>
          r.tick === rows[0].tick + i &&
          r.steps === 1 &&
          r.forceCalls === 1 &&
          r.mass === 280 &&
          Math.abs(r.dt - 1 / 60) < 1e-8,
      ),
    );
    runs[name] = {
      traceSHA,
      rows: rows.length,
      worldAndStorageUnchanged: ok,
      ...extra,
    };
    assert.equal(active, name);
    emit({ name, receipt: runs[name] });
    console.error(name, JSON.stringify(runs[name]));
  }
  await boot("drive");
  const denied = (await tap("reverse")).reason;
  assert.equal(denied, "UNSAFE_REVERSE");
  assert.equal((await tap("neutral")).row.mode, "unpowered-coast");
  await advance(12);
  await tap("service");
  const atRest = await advance(205, "rest");
  assert(!atRest.station && atRest.rest === 12 && atRest.brakeTicks === 3);
  const exitDenied = (await tap("exit")).reason;
  assert.equal(exitDenied, "UNSAFE_EXIT");
  await tap("power");
  const far = await advance(565, "far");
  assert(far.parked && far.station === "p-approach-marker");
  assert((await tap("reverse")).reverse);
  assert((await advance(240, "reverse")).detents.gear[1]);
  await tap("power");
  const home = await advance(635, "home");
  assert(home.parked && home.row.phase === "returned");
  const foot = await tap("exit");
  assert(foot.role === "walk" && foot.kcc && !foot.sensor);
  await advance(5);
  await finish("drive", {
    denied,
    exitDenied,
    farM: far.s,
    homeM: home.s,
    serviceM: atRest.s,
  });
  await boot("emergency");
  const warn = await tap("emergency");
  assert(warn.emergency && warn.row.mode === "bypass-emergency");
  const noExit = (await tap("exit")).reason;
  assert.equal(noExit, "UNSAFE_EXIT");
  const stop = await advance(320, "emergency");
  assert(stop.rest === 12 && !stop.station && stop.speed <= 0.001);
  const evac = await tap("exit");
  assert(evac.kcc && !evac.sensor && evac.emergency);
  await finish("emergency", {
    noExit,
    speedMps: warn.row.vx,
    brakingM: stop.s - warn.row.s,
  });
  await boot("rail-loss");
  // Sacrificial DEV world only. Remove one actual rail and measure the response;
  // never fabricate a dropped contact or a stop. The visual is not evidence.
  const missing = await page.evaluate(() => {
    const w = debug.riderLab.physics.world,
      rail = window.faultRail,
      at = rail.translation();
    window.removedAt = straight.at(-1).tick + 1;
    w.removeCollider(rail, false);
    return { at, tick: removedAt };
  });
  const lost = await advance(90);
  await finish("rail-loss", {
    missing,
    finalEmergency: lost.emergency,
    finalSupport: lost.support,
  });
  write("capture.json", JSON.stringify({ environment, runs }, null, 2) + "\n");
  emit({ environment });
} finally {
  await browser?.close();
  await server.close();
}
