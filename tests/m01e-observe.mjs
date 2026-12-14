// Boot the exact, separately staged DEV C4 host. Observe, never mint a grant,
// write a pose, insert a collider, install an engine or change a source file.
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { chromium } from "playwright";

const [source, output] = process.argv.slice(2);
assert(source && output, "need C4 checkout and a fresh review directory");
const cwd = process.cwd(),
  folder = resolve(output);
const digest = (data) => createHash("sha256").update(data).digest("hex");
const save = (key, value) =>
  writeFileSync(
    join(folder, key + ".json"),
    JSON.stringify(value, null, 2) + "\n",
    { flag: "wx" },
  );
process.chdir(source);
function testModule(file, expected) {
  const path = resolve("tests", file + ".mjs");
  assert.equal(digest(readFileSync(path)), expected, file);
  return pathToFileURL(path).href;
}
testModule(
  "m01m-stage-signed-return",
  "fb9b9169c27077626a37836036752816f366a6ebd8c2bb58bc287b6a21bc07c6",
);
const { openLab, entry } = await import(
  testModule(
    "m01c-lab-server",
    "4cca1570c8bc6553fc958cac7c9aa2d6ab9aa9fec35f378918a7212d2f5d2c85",
  )
);
const { manual, ready } = await import(
  testModule(
    "browser",
    "8360fd284109c23372f0512c4df51e249297b759abcddf35e6afd5a6a5d3e157",
  )
);
const { server, pin } = await openLab();
let browser;
try {
  assert.equal(
    pin.host,
    "c86248181a9e5606a70abc773c248510cc7d8dd09fe6c55a0fc7f098693e9203",
  );
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({
    viewport: { width: 970, height: 470 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(100000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  page.on("console", (e) => {
    if (e.type() === "error") {
      errors.push(e.text());
      console.error(e.text().slice(0, 160));
    }
  });
  await manual(page);
  await page.goto(
    "http://127.0.0.1:" + server.httpServer.address().port + entry,
  );
  await ready(page);
  const { config, pin: served } = await page.evaluate(async () =>
    (await fetch("/__m01c_cfg.json")).json(),
  );
  assert.deepEqual(served, pin);
  assert.equal(digest(JSON.stringify(config)), pin.configSha);
  const observation = await page.evaluate(async () => {
    const { riderLab: lab, p, phys } = debug;
    const { R } = await import("/tests/m01p-host-deps.ts");
    const before = () =>
      JSON.stringify([
        localStorage,
        sessionStorage,
        p.toArray(),
        phys.carriers.length,
        phys.body.translation(),
      ]);
    const start = before();
    window.unchanged = () => before() === start;
    const boxes = [];
    // Require one independently drawn, axis-aligned mesh per load-bearing box.
    const visible = lab.cart.parent.children.filter(
      (m) => m.visible && m.geometry?.type === "BoxGeometry",
    );
    let maxMeshErrorM = 0;
    const dim = (v) => [v.x, v.y, v.z];
    lab.physics.world.forEachCollider((c) => {
      if (
        c.parent() ||
        c.isSensor() ||
        !c.isEnabled() ||
        c.shapeType() !== R.ShapeType.Cuboid
      )
        return;
      const center = dim(c.translation()),
        size = dim(c.halfExtents()).map((n) => 2 * n);
      if (!(size[0] > 27 || (size[0] < 0.3 && size[2] > 1.5))) return;
      const rotation = dim(c.rotation());
      if (rotation.some((n) => n !== 0)) throw Error("oblique collision");
      const matches = visible.filter((m) => {
        const g = m.geometry.parameters;
        const diff = Math.max(
          ...[...dim(m.position), g.width, g.height, g.depth].map((v, j) =>
            Math.abs(v - [...center, ...size][j]),
          ),
        );
        if (
          diff > 2e-5 ||
          dim(m.quaternion).some((n) => n !== 0) ||
          dim(m.scale).some((n) => n !== 1)
        )
          return false;
        maxMeshErrorM = Math.max(maxMeshErrorM, diff);
        return true;
      });
      if (matches.length !== 1)
        throw Error(
          "unpaired fixed cuboid: " +
            JSON.stringify([center, size, matches.length]),
        );
      boxes.push([...center, ...size]);
    });
    const rails = boxes
      .filter((b) => b[3] > 27 && b[5] < 0.1)
      .sort((a, b) => a[2] - b[2]);
    const sleepers = boxes
      .filter((b) => b[3] < 0.3)
      .sort((a, b) => a[0] - b[0]);
    const beds = boxes.filter((b) => b[3] > 27 && b[5] > 3);
    if (
      rails.length !== 2 ||
      beds.length !== 1 ||
      boxes.length !== rails.length + sleepers.length + 1
    )
      throw Error("unknown rail profile");
    return {
      geometry: { rails, sleepers, bed: beds[0], massKg: lab.chassis.mass() },
      maxMeshErrorM,
    };
  });
  const { returnHardEndS, forwardHardEndS } = config.evidence.roundTrip;
  const survey = {
    schema: "windstars.forge.flat-survey.v1",
    frame: "windstars.lab.xyz-m-y-up-north-minus-z",
    pin,
    network: config.a.network,
    cartId: config.a.carts[0].id,
    hardEndsM: [returnHardEndS, forwardHardEndS],
    geometry: observation.geometry,
  };
  console.log(
    "Measured",
    observation.geometry.rails,
    observation.geometry.sleepers.length,
    "sleepers",
  );
  const step = (count, stop = false) =>
    page.evaluate(
      ([count, stop]) => {
        const lab = debug.riderLab;
        for (let i = 0; i < count; i++) {
          debug.simulate(1 / 60);
          const state = lab.inspect();
          if (stop && state.parked && state.row?.phase === "returned") break;
        }
        const s = lab.inspect();
        return {
          role: s.role,
          automatic: s.automatic,
          near: s.near,
          parked: s.parked,
          phase: s.row?.phase,
          station: s.station,
        };
      },
      [count, stop],
    );
  const tap = async (id) => {
    await page.evaluate(() => tick(performance.now()));
    await page.locator('[data-do="' + id + '"]').tap();
    return step(1);
  };
  assert((await step(120)).parked);
  await page.keyboard.down("KeyD");
  await step(70);
  await page.keyboard.up("KeyD");
  assert((await step(2)).near);
  assert.equal((await tap("board")).role, "seated");
  // The host owns the single world step. This observer retains the unrounded
  // chassis world position rather than replaying a path or moving the cart.
  await page.evaluate(() => {
    const lab = debug.riderLab;
    const old = lab.step,
      samples = (window.samples = []);
    lab.step = () => {
      old();
      const s = lab.inspect(),
        r = s.row,
        { x, y, z } = lab.chassis.translation();
      if (
        s.totalMass !== 280 ||
        r.unintended ||
        r.gFault ||
        r.emergency ||
        s.support !== 4 ||
        s.impulses.length !== 4 ||
        !s.impulses.every((v) => Number.isFinite(v) && v > 0)
      )
        throw Error("invalid contact or control");
      samples.push({
        tick: r.tick,
        s: s.s,
        xyz: [x, y, z],
        station: s.station,
        phase: r.phase,
        minimumNs: Math.min(...s.impulses),
        stepMs: s.stepMs,
      });
    };
  });
  assert((await tap("auto")).automatic);
  const home = await step(1500, true);
  assert(
    home.parked &&
      home.phase === "returned" &&
      home.station === "p-dispatch-marker",
  );
  const rows = await page.evaluate(() => window.samples);
  assert.equal((await tap("exit")).role, "walk");
  assert(await page.evaluate(() => window.unchanged()));
  assert.deepEqual(errors, []);
  process.chdir(cwd);
  mkdirSync(folder, { recursive: false });
  save("survey", survey);
  save("ticks", rows);
  save("host", {
    entry,
    maxMeshErrorM: observation.maxMeshErrorM,
    unmodifiedBaseAndStorage: true,
    home,
    exit: "walk",
    browser: browser.version(),
    tickCount: rows.length,
  });
  console.log("C4 touch return", rows.length, home, folder);
} finally {
  await browser?.close();
  await server.close();
  process.chdir(cwd);
}
