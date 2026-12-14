// One continuous pass through the shipped-shape offline web entry. The only
// position observer reads the EXISTING radar paint transform. Never patch the
// simulation, feed a fake event/clock, edit progress or issue a warp in flight.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createHash } from "node:crypto";

const oldWay = [
  [82, 72],
  [106, 72],
  [128, 81],
  [147, 95],
  [169, 103],
  [178, 105],
  [202, 105],
  [217, 112],
  [224, 119],
  [233, 121],
  [237, 131],
  [240, 132],
];
const horizontal = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const xz = ([x, , z]) => [x, z];
const rev = (line) => line.slice().reverse();
const digest = (p) => createHash("sha256").update(p).digest("hex");
const fix = (n) => +n.toFixed(3);

async function observe(page) {
  await page.evaluate(() => {
    const ctx = document.querySelector("#radar").getContext("2d");
    const name = document.querySelector("#name"),
      en = document.querySelector("#en");
    const run = document.querySelector("#run");
    const scale = ctx.scale,
      translate = ctx.translate;
    const rows = [];
    let phase = 0,
      zoom = 0;
    // Radar starts with translate(140,140), scale(zoom,zoom), translate(-x,-z).
    // The marker draws also translate but lack the same scale prefix. No
    // canvas readback, renderer flush, overriding the RAF, or copied wins.
    ctx.scale = function (a, b) {
      if (phase === 1 && a === b && (a === 1.75 || a === 4)) {
        phase = 2;
        zoom = a;
      }
      return scale.apply(this, arguments);
    };
    ctx.translate = function (a, b) {
      if (phase === 2)
        rows.push([
          performance.now(),
          -a,
          -b,
          name.textContent,
          en.textContent,
          run.textContent,
          zoom,
        ]);
      phase = a === 140 && b === 140 ? 1 : 0;
      return translate.apply(this, arguments);
    };
    window.__footView = {
      rows,
      detach() {
        delete ctx.scale;
        delete ctx.translate;
        delete window.__footView;
      },
    };
  });
}
async function legDriver({ page, point, touch, log, tag }, frames) {
  const base = await point("#stick");
  let yaw = 0;
  const read = () =>
    page.evaluate(() => {
      const { rows } = window.__footView;
      return { i: rows.length, p: rows.at(-1)?.slice(1, 3) };
    });
  await page.waitForFunction(() => window.__footView.rows.length > 1);
  async function next(i, n = 1) {
    await page.waitForFunction(
      ([i, n]) => window.__footView.rows.length >= i + n,
      [i, n],
      { timeout: 60000 },
    );
    return read();
  }
  async function look(angle) {
    const pixels = Math.round((angle - yaw) / 0.005);
    if (!pixels) return;
    const p = { x: 400, y: 194 };
    assert.equal(
      await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.id, p),
      "world",
    );
    assert(p.x + pixels > 20 && p.x + pixels < 824);
    await touch("touchStart", p);
    try {
      await touch("touchMove", { x: p.x + pixels, y: p.y });
    } finally {
      await touch("touchEnd");
    }
    yaw += pixels * 0.005;
    await frames(page, 3);
  }
  async function walk(line, { arrival = 0.16, pass = 0.63 } = {}) {
    assert(
      line.length &&
        line.every((a) => a.length === 2 && a.every(Number.isFinite)),
    );
    let state = await read();
    let moved = 0,
      stuck = 0,
      index = 0,
      advances = 0;
    let ended = false;
    const started = state;
    const routeM = line.reduce(
      (n, p, i) => n + horizontal(p, i ? line[i - 1] : state.p),
      0,
    );
    const limit = Math.ceil(190 + 37 * routeM);
    await touch("touchStart", base);
    try {
      while (advances++ < limit) {
        const p = state.p;
        while (index < line.length - 1 && horizontal(p, line[index]) < pass)
          index++;
        const a = line[index],
          d = horizontal(p, a);
        const last = index === line.length - 1;
        if (last && d <= arrival) {
          ended = true;
          break;
        }
        // Precise final metres, with a wide-field controller and no screen
        // overlays/delays over the measured transition. Read one or several
        // new real draws before changing the analog joystick direction.
        const fraction = Math.min(1, d / (last ? 1.08 : 0.92));
        const [dx, dz] = [a[0] - p[0], a[1] - p[1]];
        const c = Math.cos(yaw),
          s = Math.sin(yaw),
          k = (39.8 * fraction) / Math.max(d, 1e-10);
        const x = base.x + k * (dx * c + dz * s),
          y = base.y + k * (dz * c - dx * s);
        await touch("touchMove", { x, y });
        const prior = state;
        state = await next(prior.i, d > 4 ? 4 : d > 2 ? 2 : 1);
        const delta = horizontal(state.p, prior.p);
        moved += delta;
        stuck = delta < 0.004 && d > arrival ? stuck + 1 : 0;
        assert(
          stuck < 32,
          "Blocked input: " +
            JSON.stringify({
              tag: tag(),
              target: a,
              actual: state.p,
              index,
              stuck,
            }),
        );
      }
    } finally {
      await touch("touchEnd");
    }
    await frames(page, 4);
    const now = await read(),
      error = horizontal(now.p, line.at(-1));
    assert(
      ended && error <= arrival + 0.095,
      "Missed endpoint " +
        JSON.stringify({
          tag: tag(),
          index,
          actual: now.p,
          error,
          t: now.i,
          target: line.at(-1),
        }),
    );
    const stage = {
      name: tag(),
      from: started.i,
      to: now.i,
      points: line.length,
      updates: advances,
      xy: now.p.map(fix),
      endpointM: fix(error),
    };
    log.stages.push(stage);
    console.log(
      "walk",
      log.key,
      stage.name,
      stage.xy.join(","),
      stage.to - stage.from,
      "draw samples",
    );
    return stage;
  }
  return { walk, look, read };
}
function stats(raw) {
  const a = raw.slice().sort((x, y) => x - y);
  return a.length
    ? {
        n: a.length,
        p50: fix(
          (a[Math.floor((a.length - 1) / 2)] +
            a[Math.ceil((a.length - 1) / 2)]) /
            2,
        ),
        p95: fix(a[Math.ceil(0.95 * a.length) - 1]),
        max: fix(a.at(-1)),
        over100Ms: a.filter((v) => v > 100).length,
      }
    : null;
}
function scan(raw) {
  const { rows, resources } = raw;
  assert(rows.length > 24);
  const intervals = [];
  let distance = 0,
    maxGapM = 0,
    wrongMode = 0,
    seam = [];
  for (let i = 1; i < rows.length; i++) {
    const [t, x, z, name, l, m, zoom] = rows[i],
      prev = rows[i - 1];
    assert([t, x, z].every(Number.isFinite));
    if (m !== "奔跑" || zoom !== 1.75 || !l.startsWith("L0")) wrongMode++;
    const move = Math.hypot(x - prev[1], z - prev[2]);
    distance += move;
    maxGapM = Math.max(maxGapM, move);
    intervals.push(t - prev[0]);
    if (x > 248 !== prev[1] > 248)
      seam.push({ i, xy: [fix(x), fix(z)], name, dt: fix(t - prev[0]) });
  }
  const region = ([, x, z]) => x > 83 && x < 105 && Math.abs(z - 72) < 0.4;
  const matched = intervals.filter(
    (_, i) => region(rows[i]) && region(rows[i + 1]),
  );
  assert(matched.length >= 24, "Too few native prefetch-strip samples");
  const resourcesInMotion = resources.filter((r) => r[1] >= rows[0][0]);
  const loading = resourcesInMotion.length
    ? [
        Math.min(...resourcesInMotion.map((r) => r[1])),
        Math.max(...resourcesInMotion.map((r) => r[2])),
      ]
    : null;
  return {
    frames: rows.length,
    distance: fix(distance),
    maxGapM: fix(maxGapM),
    wrongMode,
    seam,
    moveWallMs: fix(rows.at(-1)[0] - rows[0][0]),
    matchedStrip: stats(matched),
    aroundTransfer: loading
      ? stats(
          intervals.filter(
            (_, i) => rows[i][0] <= loading[1] && rows[i + 1][0] >= loading[0],
          ),
        )
      : null,
    resourceTiming: loading?.map(fix) ?? null,
    resourcesInMotion: resourcesInMotion.length,
    allIntervals: stats(intervals), // includes authored pauses, not device FPS
  };
}
async function capture(api, data, task) {
  const { page, log } = data,
    { frames, proof, save } = api;
  log.stages = [];
  log.mode = "native game time, radar draw observation + trusted CDP touch";
  log.hostStartLoad = os.loadavg().map(fix);
  let name = "prefetch strip";
  await observe(page);
  const { walk, look, read } = await legDriver(
    { ...data, tag: () => name },
    frames,
  );
  const leg = async (label, points, fit) => {
    log.pending = label;
    name = label;
    save();
    const res = await walk(points, fit);
    save();
    return res;
  };
  try {
    const p = await read();
    assert(horizontal(p.p, oldWay[0]) < 0.05, JSON.stringify(p));
    await task({ leg, look, read });
    log.pending = null;
  } finally {
    const raw = await page.evaluate(() => {
      const { rows, detach } = window.__footView;
      const items = performance
        .getEntriesByType("resource")
        .filter((r) => new URL(r.name).pathname.startsWith("/v01f/"))
        .map((r) => [
          new URL(r.name).pathname.split("/")[2],
          r.startTime,
          r.responseEnd,
        ]);
      detach();
      return {
        rows,
        resources: items,
        clock: "native page performance.now at actual radar paint",
      };
    });
    const bytes = JSON.stringify(raw);
    const trace = log.key + "-track.json";
    fs.writeFileSync(path.join(proof, trace), bytes, {
      flag: "wx",
      mode: 0o600,
    });
    log.trace = {
      file: trace,
      sha256: digest(bytes),
      bytes: Buffer.byteLength(bytes),
    };
    log.hostEndLoad = os.loadavg().map(fix);
    save();
    // On a failed planned route preserve evidence without replacing the
    // preceding error with an assertion for a stage that was never reached.
    if (log.pending === null) log.trace.body = scan(raw);
    save();
  }
  const t = log.trace.body;
  assert.equal(t.wrongMode, 0, "No fly/swim or other floor");
  assert(t.maxGapM < 0.85, "Unexplained position discontinuity");
}
export async function continuousWalk(api) {
  const {
    summary,
    previous,
    control,
    report,
    save,
    runAt,
    readSlot,
    startStable,
    count,
    where,
    read,
    route,
    layout,
    root,
    proof,
    legacy,
    district,
    frames,
  } = api;
  assert.equal(summary.residency, "near-1");
  const inland = JSON.parse(
    fs.readFileSync("checks/v01-f/proximity/enter-r2.json"),
  );
  assert.equal(inland.status, "PASS scoped WebGL only");
  const seed = inland.runs[0].position;
  assert.deepEqual(seed.xyz, [82, -7.344865007201038, -43]);
  const height = (q) =>
    q.region === legacy ? q.xyz[1] + 18.279682575062147 : q.xyz[1];
  const canonical = (q) =>
    q.region === legacy ? [q.xyz[0], q.xyz[2] + 115] : xz(q.xyz);
  const map = read(path.join(root, "districts.json")).find(
    (d) => d.id === "creekwind",
  );
  assert.equal(digest(JSON.stringify([map])), summary.extension);
  assert.equal(route.status, "PASS scoped only");
  report.previous = previous.summary;
  report.route = {
    oldProfile: {
      start: oldWay[0],
      way: oldWay,
      plotsSha: digest(fs.readFileSync("src/world/plots.json")),
      dryProbedSlope: 0.358516,
      purpose: "Isolated controls, no new road construction",
    },
    source:
      "Exact district centre lines + already measured F04 entrance targets",
    oldControl:
      "F05 same early strip only; full F05 native continuous route NOT RUN",
    mode: "No direct go/warp or game write after legacy slot restore; headings with Canvas touch; 3 images maximum",
  };
  save();
  const lines = (k) => map.ways.find((w) => w.id === k).points.map(xz);
  const main = lines("cw-main"),
    west = lines("cw-west"),
    ring = lines("cw-ring"),
    east = lines("cw-east"),
    span = lines("cw-brook-span");
  const branchIdx = (line, p) =>
    line.findIndex((q) => horizontal(q, p) < 0.001);
  const nearest = (line, p) =>
    line.reduce(
      (i, q, j) => (horizontal(q, p) < horizontal(line[i], p) ? j : i),
      0,
    );
  const a = branchIdx(main, west[0]),
    b = branchIdx(ring, east[0]);
  assert(a > 0 && b > 0 && horizontal(main.at(-1), ring[0]) < 0.001);
  const home = layout.plots.find((p) => p.id === "cw-home"),
    loft = layout.plots.find((p) => p.id === "cw-loft");
  const wline = west.slice(0, nearest(west, home.laneXZ) + 1);
  const sline = rev(ring);
  const lline = sline.slice(0, nearest(sline, loft.laneXZ) + 1);
  const endpoint = (key) => canonical(where(key));
  assert(
    digest(fs.readFileSync("src/world/plots.json")) ===
      "668bf91d20cbac07bb8be8f83ac0a1e66d007adf24ed2c02a142b152d8b793fe",
  );
  const aim = (to) => [endpoint(to)];
  const go = async (run, isControl) =>
    capture(api, run, async ({ leg, look, read }) => {
      const { page, log, persist, ctx, measure, waitPrompt, snap } = run;
      log.inland = await persist();
      startStable(log.inland, seed);
      log.begin = count(await measure("before warm strip"));
      await leg("prefetch strip", [oldWay[1]]);
      log.warm = count(await measure("after warm strip"));
      if (isControl) return;
      assert.equal(log.privateFiles, 38);
      assert.equal(log.privateReads, 38);
      assert.equal(log.begin[2], log.warm[2]);
      assert(log.warm[3] - log.begin[3] >= 76);
      await leg("old field to shore", oldWay.slice(2));
      log.shore = await persist();
      assert.equal(log.shore.region, legacy);
      assert(horizontal(canonical(log.shore), oldWay.at(-1)) < 0.35);

      await leg("seam from B24", [[246, 132], main[0]]);
      log.seam = await persist();
      assert.equal(log.seam.region, district);
      assert(
        horizontal(canonical(log.seam), main[0]) < 0.35 &&
          height(log.seam) > 22,
      );
      await leg("main to western fork", main.slice(1, a + 1));
      await leg("western way to cottage", wline.slice(1));
      const doors = [];
      const tap = async (open, close) => {
        await waitPrompt(open);
        assert(
          !(await page.locator("#context").textContent()).includes("退后"),
        );
        await page.tap("#F");
        await waitPrompt(close);
        await frames(page, 5);
      };
      const visitHouse = async (plot) => {
        const k = plot.id;
        await leg(k + " foyer", [plot.laneXZ, ...aim(k + " outside")]);
        await look((-plot.yaw * Math.PI) / 180);
        await leg(k + " handle", aim(k + " approach"), { arrival: 0.11 });
        await tap("开门", "关门");
        await leg(k + " entered", aim(k + " room"), { arrival: 0.15 });
        const inside = await persist();
        assert.equal(inside.region, district);
        assert(
          inside.layer === "L0" &&
            horizontal(canonical(inside), endpoint(k + " room")) < 0.3,
        );
        assert(Math.abs(height(inside) - where(k + " room").xyz[1]) < 0.09);
        await snap(k + "-inside");
        // Leave through the same actual opening, then close while the avatar
        // is clear. Retention controls for leaving a door open were done in F06d.
        await leg(k + " exit and close", aim(k + " approach"), {
          arrival: 0.11,
        });
        await tap("关门", "开门");
        await leg(k + " rejoin trail", [...aim(k + " outside"), plot.laneXZ]);
        await look(0);
        doors.push({ id: k, opened: true, closedAfter: true, inside });
        log.doors = doors;
        save();
      };
      await visitHouse(home);
      await leg("west return to main", rev(wline));
      await leg("main to loop", main.slice(a + 1));
      await leg("loop to loft", lline.slice(1));
      await visitHouse(loft);
      await leg("loft return to main", rev(lline));

      await leg("main return to garden fork", rev(main.slice(a)));
      await leg(
        "garden handle",
        [...aim("garden outside"), ...aim("garden handle")],
        { arrival: 0.13 },
      );
      await tap("开启", "关闭");
      const bed = await leg("planted beds reached", aim("garden beyond beds"));
      await leg("garden return to handle", aim("garden back"), {
        arrival: 0.13,
      });
      await tap("关闭", "开启");
      await leg("garden return to the established fork", [
        ...aim("garden outside"),
        main[a],
      ]);
      log.garden = { opened: true, closedAfter: true, bed: bed.xy };
      save();

      await leg("fork to loop", main.slice(a + 1));
      await leg("loop onto bridge approach", [
        ...ring.slice(1, b + 1),
        ...east.slice(1),
      ]);
      await look(
        Math.atan2(span.at(-1)[0] - span[0][0], span[0][1] - span.at(-1)[1]),
      );
      const mid = nearest(span, endpoint("over brook"));
      assert(mid > 0 && mid < span.length - 1);
      await leg("bridge crown", span.slice(0, mid + 1), {
        arrival: 0.19,
        pass: 0.55,
      });
      const deck = await persist();
      assert(
        deck.layer === "L0" && deck.region === district && height(deck) > 17.6,
      );
      assert(horizontal(canonical(deck), endpoint("over brook")) < 0.5);
      await snap("wood-span");
      await leg(
        "opposite shore",
        [...span.slice(mid + 1), ...aim("beyond bridge")],
        { pass: 0.55 },
      );
      const opposite = await persist();
      assert(
        opposite.region === district &&
          horizontal(canonical(opposite), endpoint("beyond bridge")) < 0.3,
      );
      await leg("same bridge return", rev(span), { pass: 0.55 });
      await look(0);
      log.bridge = { deck, opposite, back: (await read()).p.map(fix) };
      assert(horizontal(log.bridge.back, span[0]) < 0.27);
      save();

      await leg("east and loop return", [
        ...rev(east),
        ...rev(ring.slice(0, b + 1)),
      ]);
      await leg("main return to seam", rev(main));
      await leg("seam to legacy without warp", [[246, 132], oldWay.at(-1)]);
      log.end = await persist();
      assert(log.end.region === legacy && log.end.layer === "L0");
      assert(horizontal(canonical(log.end), oldWay.at(-1)) < 0.3);
      assert.equal(log.privateReads, 38);
      const whole = await readSlot(ctx);
      assert.deepEqual(whole.position, log.end);
      report.resumeDigest = digest(JSON.stringify(whole));
      report.resumeKeys = Object.keys(whole).sort();
      save();
      return whole;
    });
  const reference = await runAt("f05-strip", seed, (r) => go(r, true), {
    eager: true,
  });
  assert.equal(reference.privateFiles, 38);
  assert.equal(reference.trace.body.resourcesInMotion, 0);

  let exported;
  const newer = await runAt(
    "f06-without-break",
    seed,
    async (r) => {
      await go(r, false);
      exported = await readSlot(r.ctx);
    },
    { sleeping: true },
  );
  const trace = newer.trace.body;
  assert.equal(trace.seam.length, 2);
  assert.equal(trace.seam[0].name, "溪风村");
  assert.equal(trace.seam[1].name, "风语草原");
  assert.equal(trace.resourcesInMotion, 38);
  assert(trace.distance >= 480);
  assert.equal(newer.doors?.length, 2);
  assert.deepEqual(
    newer.doors.map((d) => d.id),
    ["cw-home", "cw-loft"],
  );
  assert.equal(exported.position.region, legacy);
  assert.equal(digest(JSON.stringify(exported)), report.resumeDigest);
  report.motionCompare = {
    coldMs: [reference.boot.time, newer.boot.time],
    matchedX83To105: [reference.trace.body.matchedStrip, trace.matchedStrip],
    requestWindowMs: trace.resourceTiming,
    note: "Draw intervals from the same short moving strip; shared software renderer. Not Android, and controls cannot apportion all latency to I/O.",
  };
  save();

  for (const [key, flags] of [
    ["f06-legacy-cold", {}],
    ["f05-legacy-cold", { eager: true }],
    ["b24-control", { b24: true }],
  ]) {
    await runAt(
      key,
      exported.position,
      async ({ ctx, persist, log, label, measure }) => {
        const before = await readSlot(ctx);
        log.beforeKeys = Object.keys(before).sort();
        assert.deepEqual(log.beforeKeys, report.resumeKeys);
        log.actual = await persist();
        startStable(log.actual, exported.position);
        assert.equal(await label(), "风语草原");
        const shown = await measure("old cold slot");
        assert(shown.layer.startsWith("L0"));
        const current = await readSlot(ctx);
        const invariant = (v) => {
          const { position, clock, ...rest } = v;
          const { elapsed, ...restClock } = clock;
          return { ...rest, clock: restClock };
        };
        assert.deepEqual(invariant(current), invariant(exported));
        log.sameWholeExceptNativeElapsedAndPose = true;
        log.restoreMm = fix(
          1000 *
            Math.hypot(
              ...log.actual.xyz.map((v, i) => v - exported.position.xyz[i]),
            ),
        );
      },
      { ...flags, resume: exported },
    );
  }
}
