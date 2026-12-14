// Edge screenshots are not evidence of restored collisions. All witness slots
// below come from real movement and debug.save (the game's real save journal).
import { strict as a } from "node:assert";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { pilot } from "./network-controls.mjs";
import { withBrowser } from "./browser.mjs";

const read = (p) => JSON.parse(readFileSync(p));
const sha = (v) => createHash("sha256").update(JSON.stringify(v)).digest("hex");
const base = read(".studio-build/production-probe/districts.json");
const ext = read(
  process.env.V01_STEP_DISTRICTS ||
    ".studio-build/f/roads/paired/districts.json",
);
const layout = read("checks/v01-f/e/layout.json");
const original = read("checks/v01b/joint-step-hold.json");
const guard = process.argv[2] === "after";
const out = process.argv[3];
a(out && ["before", "after"].includes(process.argv[2]));
const start = original.start;
const cfg = {
  id: "windstars-underground-review",
  districts: [...base, ...ext],
  weather: 0,
  hour: 10.5,
  start,
};
const home = layout.plots.find((p) => p.id === "cw-loft");
const q = (-home.yaw * Math.PI) / 180;
const url =
  (process.env.V01_STEP_F05 === "1"
    ? "/?studio=2&creekTrial=1&rusticView=1"
    : "/?studio=2&rusticTrial=1&rusticView=1") + (guard ? "&rusticStep=1" : "");
const payload = {
  schema: "windstars.v01b.step-restore/1",
  mode: guard ? "after" : "before",
  base: sha(base),
  exterior: sha(ext),
  start,
  direction: ["outside-in", "inside-out"],
  live: [],
  cold: [],
  negative: [],
  status: "HOLD",
  android: "NOT RUN",
};
const record = () =>
  writeFileSync(out, JSON.stringify(payload, null, 2) + "\n");
a.equal(payload.base, original.base);
a.equal(ext.length, 1);
const main = ext[0].ways.find((w) => w.id === "cw-main").points;
const ring = ext[0].ways
  .find((w) => w.id === home.to)
  .points.slice()
  .reverse();
const stop = ring
  .map(([x, , z], i) => [Math.hypot(x - home.laneXZ[0], z - home.laneXZ[1]), i])
  .sort((x, y) => x[0] - y[0])[0];
a(stop[0] <= 0.35);
const region = "windstars.base.network.creekwind";
const init = async (page, save) => {
  page.setDefaultTimeout(180000);
  await page.addInitScript(
    ({ cfg, save }) => {
      sessionStorage.setItem("windstars.studio.trial.2", JSON.stringify(cfg));
      localStorage.setItem("windstars.save.2", "sentry-outside-trial");
      if (save)
        sessionStorage.setItem("windstars.save.2", JSON.stringify(save));
    },
    { cfg, save },
  );
  return pilot(page, {
    url,
    start: save
      ? [save.position.xyz[0], save.position.xyz[2]]
      : [start[0], start[2]],
  });
};
try {
  await withBrowser(async (page, context, _, browser) => {
    payload.chromium = browser.version();
    const c = await init(page);
    const track = async (pts) => {
      for (let i = 0; i < pts.length; i += 3)
        await c.go(pts[i][0], pts[i][2], "L0");
      const p = pts.at(-1);
      await c.go(p[0], p[2], "L0");
    };
    await c.go(246, 132, "L0");
    await track(main);
    await track(ring.slice(0, stop[1] + 1));
    await c.go(...home.laneXZ, "L0");
    await page.mouse.move(352, 163);
    await page.mouse.down({ button: "right" });
    await page.mouse.move(352 + Math.round(q / 0.005), 163, { steps: 12 });
    await page.mouse.up({ button: "right" });
    await page.evaluate(async () => {
      const { homesOf } = await import("/studio/forge/rustic-lots.ts");
      window.loft = homesOf(debug.world).find((h) => h.plot.id === "cw-loft");
      window.loftSentinel = debug.game.warp;
      debug.game.warp = () => {
        throw Error("unexpected movement warp onto test witness");
      };
    });
    const driveTo = (z, x = 0) =>
      page.evaluate(
        ([z, x, yaw]) => {
          const { probe } = window.loft;
          const target = probe.toWorld(
            probe.entry.clone().add(debug.p.clone().set(x, 0, z)),
          );
          const { p, game } = debug;
          for (let i = 0; i < 420; i++) {
            const dx = target.x - p.x - game.v.x * 0.063,
              dz = target.z - p.z - game.v.z * 0.063;
            if (
              Math.hypot(dx, dz) < 0.009 &&
              Math.hypot(game.v.x, game.v.z) < 0.14
            ) {
              pilot.drive(12);
              return probe.toLocal(p).sub(probe.entry).toArray();
            }
            const right = dx * Math.cos(yaw) + dz * Math.sin(yaw),
              forward = dx * Math.sin(yaw) - dz * Math.cos(yaw);
            const keys = ["ControlLeft"];
            if (Math.abs(right) > 0.004) keys.push(right < 0 ? "KeyA" : "KeyD");
            if (Math.abs(forward) > 0.004)
              keys.push(forward < 0 ? "KeyS" : "KeyW");
            pilot.drive(1, keys);
          }
          throw Error(
            "blocked near loft " +
              [z, x].join(",") +
              " at " +
              probe.toLocal(p).toArray(),
          );
        },
        [z, x, Math.round(q / 0.005) * 0.005],
      );
    const samples = [];
    const sample = async (direction, label, z, x = 0) => {
      const rel = await driveTo(z, x);
      a(Math.hypot(rel[0] - x, rel[2] - z) < 0.021, JSON.stringify(rel));
      const { data, row } = await page.evaluate(
        ([direction, label, z, x]) => {
          const { p, game, world, phys } = debug;
          const { probe } = window.loft;
          debug.save();
          const data = JSON.parse(sessionStorage.getItem("windstars.save.2"));
          const loc = world.locate(p, data.position.yaw),
            restored = world.restore(data.position);
          if (label === "nearest recorded HOLD")
            window.stepAuditPose = structuredClone(data.position);
          const ctr = p.clone().copy(phys.capsule.translation());
          ctr.y -= phys.capsule.halfHeight();
          const support = phys.world.projectPoint(
            ctr,
            true,
            undefined,
            undefined,
            phys.capsule,
          );
          return {
            data,
            row: {
              direction,
              label,
              target: [x, z],
              xyz: p.toArray(),
              local: probe.toLocal(p).sub(probe.entry).toArray(),
              grounded: phys.grounded,
              inside: world.inside(p),
              water: game.swim,
              fly: game.fly,
              layer: loc.layer,
              region: loc.region,
              savedAtObservedPosition:
                JSON.stringify(data.position.xyz) === JSON.stringify(loc.xyz),
              centerRayY: phys.surface(p.x, p.y, p.z),
              rawGroundDisplacementMm:
                Math.abs(p.y - phys.surface(p.x, p.y, p.z)) * 1000,
              roundToeContactErrorMm: support
                ? 1000 *
                  Math.abs(
                    ctr.distanceTo(support.point) - phys.capsule.radius(),
                  )
                : null,
              closestPoint: support ? Object.values(support.point) : null,
              liveDriftMm: restored ? 1000 * p.distanceTo(restored) : null,
              doorPhase: probe.state().phase,
              frames: pilot.state().frames,
              nativeSlotUntouched:
                localStorage.getItem("windstars.save.2") ===
                "sentry-outside-trial",
            },
          };
        },
        [direction, label, z, x],
      );
      a(
        row.grounded &&
          row.savedAtObservedPosition &&
          !row.water &&
          !row.fly &&
          row.region === region &&
          row.layer === "L0" &&
          row.nativeSlotUntouched,
        JSON.stringify(row),
      );
      a(row.roundToeContactErrorMm !== null && row.roundToeContactErrorMm < 50);
      samples.push({ row, data });
      payload.live.push(row);
      record();
      console.log(
        "edge live",
        label,
        row.local.map((n) => +n.toFixed(4)),
        +row.rawGroundDisplacementMm.toFixed(3),
        +row.liveDriftMm.toFixed(3),
      );
    };
    await driveTo(2.6);
    await sample("outside-in", "from path before edge", 1.02);
    await sample("outside-in", "nearest recorded HOLD", 0.792, 0.0098);
    await sample("outside-in", "outer lip neighboring hit", 0.754, -0.012);
    await sample("outside-in", "on level tread", 0.59);
    await page.evaluate(() => window.tick(performance.now()));
    await page.tap("#F");
    await c.drive(42);
    a.equal(await page.evaluate(() => loft.probe.state().phase), 1);
    await driveTo(-1.4);
    await sample("inside-out", "from room onto tread", 0.585);
    await sample("inside-out", "return through toe edge", 0.756, 0.011);
    await sample("inside-out", "return through recorded rim", 0.794, -0.006);
    await sample("inside-out", "back onto natural path", 1.016);

    payload.negative = await page.evaluate(() => {
      const { world, p, game } = debug;
      const base = world.locate(p, 0);
      const native = Object.getPrototypeOf(world).restore.bind(world);
      const elevated = structuredClone(stepAuditPose);
      elevated.xyz[1] += 0.085;
      const fallback = world.restore(elevated),
        reference = native(elevated);
      const legacy = world.locate(p.clone().set(240, 21.51, 132), 0);
      const agrees = (x, y) => x === y || (x && y && x.distanceTo(y) < 1e-8);
      return [
        [
          "unwitnessed elevated edge save stays on native path",
          agrees(fallback, reference),
        ],
        [
          "old segment remains native",
          agrees(world.restore(legacy), native(legacy)),
        ],
        ["always outside the room at path stop", !world.inside(p)],
        [
          "unknown region",
          world.restore({ ...base, region: "missing" }) === null,
        ],
        [
          "wrong native layer",
          world.restore({ ...base, layer: "L-2" }) === null,
        ],
        ["room unchanged by trial at exterior point", !world.inside(p)],
      ];
    });
    a(payload.negative.every(([, pass]) => pass));
    // Fresh page for every observed save; no hand-edited witness coordinates,
    // no fallbacks masked by test-side correction. The native slot remains guarded.
    for (const { row, data } of samples) {
      const fresh = await context.newPage();
      try {
        const f = await init(fresh, data);
        const readPos = () =>
          fresh.evaluate(() => ({
            xyz: debug.p.toArray(),
            region: debug.world.locate(debug.p, 0).region,
            layer: debug.world.layer(debug.p),
            gameReady: document.body.dataset.ready === "1",
            grounded: debug.phys.grounded,
            nativeSlotUntouched:
              localStorage.getItem("windstars.save.2") ===
              "sentry-outside-trial",
            progress: ["stars", "items", "visits", "quests", "unlocked"].map(
              (k) => JSON.stringify(debug.book.data[k]),
            ),
          }));
        const first = await readPos();
        await f.drive(38);
        const after = await readPos();
        const delta = (xyz) =>
          1000 * Math.hypot(...xyz.map((n, i) => n - row.xyz[i]));
        const opened = {
          label: row.label,
          direction: row.direction,
          snapshotDigest: sha(data),
          firstMm: delta(first.xyz),
          settledMm: delta(after.xyz),
          first,
          after,
        };
        payload.cold.push(opened);
        record();
        a(
          first.gameReady &&
            after.grounded &&
            after.region === region &&
            after.layer === "L0" &&
            after.nativeSlotUntouched &&
            first.nativeSlotUntouched,
        );
        a.deepEqual(
          after.progress,
          ["stars", "items", "visits", "quests", "unlocked"].map((k) =>
            JSON.stringify(data[k]),
          ),
        );
        console.log(
          "edge cold",
          row.label,
          +opened.firstMm.toFixed(3),
          +opened.settledMm.toFixed(3),
        );
      } finally {
        await fresh.close();
      }
    }
  });
  a.equal(payload.live.length, 8);
  a.equal(payload.cold.length, 8);
  const bad = payload.live
    .filter((r) => r.liveDriftMm === null || r.liveDriftMm > 50)
    .map((r) => r.label);
  const badCold = payload.cold
    .filter((r) => r.firstMm > 50 || r.settledMm > 50)
    .map((r) => r.label);
  payload.breach = { live: bad, cold: badCold };
  if (guard) {
    a.deepEqual(bad, []);
    a.deepEqual(badCold, []);
  } else
    a(
      bad.includes("nearest recorded HOLD"),
      "failed to reproduce original live gate",
    );
  payload.status = guard ? "PASS scoped B only" : "HOLD original";
  record();
} catch (e) {
  payload.error = String(e.message)
    .replaceAll(process.cwd(), "project-root")
    .slice(0, 450);
  record();
  throw e;
}
