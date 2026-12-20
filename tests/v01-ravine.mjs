// Exercise the native WindStars Rapier controller on the new strip and
// streamed production terrain. No user save and no real-time WebGL claim.
// Run node tests/v01-ravine.mjs <unsigned-production-run-id>.
import assert from "node:assert/strict";
import { createServer } from "vite";
import { createHash } from "node:crypto";
import fs from "node:fs";
import { Vector3 as V } from "three";
const id = process.argv[2];
assert(/^[a-z0-9][a-z0-9_-]{1,48}$/.test(id));
const root = ".studio-build/f/production/" + id;
const input = fs.readFileSync(root + "/districts.json");
const hash = (b) => createHash("sha256").update(b).digest("hex");
const d = JSON.parse(input).find((q) => q.id === "creekwind");
assert(d.exterior);
const server = await createServer({
  configFile: false,
  ssr: { noExternal: ["@dimforge/rapier3d-compat"] },
  appType: "custom",
  define: { __WS_PRIVATE_CREEK__: "false" },
  logLevel: "error",
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
});
globalThis.location = { search: "?studio=2" };
globalThis.sessionStorage = {
  getItem: () => JSON.stringify({ districts: [d], id: d.id, start: d.start }),
};
try {
  const {
    riverPass: r,
    height: h,
    priorSurvey: b,
    river,
    reserved,
    sites,
  } = await server.ssrLoadModule("/src/land.ts");
  const { timberBend } = await server.ssrLoadModule(
    "/src/cartography/timber-bend.ts",
  );
  const { edges, distance, onSpan } = await server.ssrLoadModule(
    "/src/cartography/paths.ts",
  );
  const { hillsideClusters, ravineTransition } = await server.ssrLoadModule(
    "/src/cartography/valley-pass.ts",
  );
  const wood = timberBend(r.deck, h);
  const out = {
    schema: "windstars.valley-touch.3",
    districtSHA: hash(input),
    source:
      "WindStars Physics + streamed metre grid, Vite SSR isolated terrain; not a WebGL or APK test",
    android: "NOT RUN",
    release: "HOLD",
  };
  const canopy = hillsideClusters(r, reserved, []);
  assert.deepEqual(canopy, hillsideClusters(r, reserved, []));
  assert(
    canopy.trees.length <= 14 &&
      canopy.trees.length >= 10 &&
      canopy.bushes.length <= 22 &&
      canopy.bushes.length >= 18,
  );
  for (const o of [...canopy.trees, ...canopy.bushes]) {
    const gap = h(o.x, o.z) - o.root;
    assert(gap >= 0.05 && gap <= 0.2 && !r.clear(o.x, o.z, 1.3));
  }
  for (const [, x, z] of sites) assert.equal(h(x, z), b(x, z));
  const { points } = r.deck;
  const original = points.filter(([x]) => x >= 133 && x <= 133 + 57 * 1.23);
  assert.equal(original.length, 58);
  for (const [i, [x, y, z]] of original.entries()) {
    assert.equal(x, 133 + i * 1.23);
    assert.equal(y, 4.3 + i * 0.233);
    assert.equal(z, river(x) + 9);
  }
  // Eligibility is measured against the untouched *same* bank across the
  // actual 3.6 m deck, not against our cut, the opposite bank or a path tag.
  const sections = edges(r.deck);
  const bank = wood.feet
    .filter((f) => f.type === "beam")
    .map((beam) => {
      const i = beam.bearing;
      const [x, y, z] = points[i],
        [water, rock] = sections[i];
      const knee = wood.feet.find((o) => o.bearing === i && o.type === "knee");
      const raw = ([a, , b1]) => b(a, b1);
      const rise = raw(rock) - raw(water);
      const w = d.exterior.tributary.points;
      const j =
        water[0] > 256
          ? w.findIndex(
              (q, j) => j > 0 && q[0] <= water[0] && water[0] <= w[j - 1][0],
            )
          : -1;
      const waterline =
        j < 0
          ? 0
          : w[j][1] +
            ((w[j - 1][1] - w[j][1]) * (water[0] - w[j][0])) /
              (w[j - 1][0] - w[j][0]);
      const drop = y - Math.max(waterline, raw(water));
      for (const [u, , v] of [water, rock]) {
        const k = w.findIndex((q, j) => j > 0 && q[0] <= u && u <= w[j - 1][0]);
        const centre =
          k < 0
            ? river(u)
            : w[k][2] +
              ((w[k - 1][2] - w[k][2]) * (u - w[k][0])) /
                (w[k - 1][0] - w[k][0]);
        assert(v > centre);
      }
      assert(
        knee &&
          knee.lo > 0.45 &&
          beam.cross > r.deck.width * 0.5 &&
          knee.cross > 0,
      );
      assert(
        rise / r.deck.width > 0.8 &&
          drop > 3 &&
          beam.cross <= 5.6 &&
          knee.cross < beam.cross,
      );
      return {
        i,
        x,
        z,
        y,
        grade: rise / r.deck.width,
        drop,
        upperSocket: beam.cross,
        lowerSocket: knee.cross,
      };
    });
  assert(bank.length === wood.bearing.length - 2);
  const sill = wood.feet.filter((f) => f.type === "sill");
  assert(
    sill.length === 4 &&
      sill.every((f) => f.bearing === 0 || f.bearing === points.length - 1),
  );
  assert.throws(
    () =>
      timberBend(r.deck, (x, z) =>
        Math.abs(x - 184.66) < 5 && z > river(x) + 9 ? 0 : h(x, z),
      ),
    /Missing bank beam bearing 45/,
  );
  out.bank = {
    measurement:
      "B25 pre-cut points at both deck edges on +z side of river. Drop to higher of river level and ground, metres. Grade is rise/run.",
    sections: bank,
    sills: sill.length,
    lostUphillRock: "REJECTED with opposite bank unchanged",
  };
  const spans = [...r.approaches, points].map((arr) => {
    let length = 0,
      worst = 0;
    const top = (q) => (arr === points ? q[1] : h(q[0], q[2]));
    for (let j = 1; j < arr.length; j++) {
      const a = arr[j - 1],
        b = arr[j],
        s = distance(a, b);
      length += s;
      worst = Math.max(worst, Math.abs(top(b) - top(a)) / s);
    }
    assert(worst <= 0.22);
    return { length, peakStationGrade: worst };
  });
  const slope = (g, x, z) =>
    Math.hypot(
      (g(x + 1, z) - g(x - 1, z)) / 2,
      (g(x, z + 1) - g(x, z - 1)) / 2,
    );
  const walls = { examined: 0, unchanged: 0, steepBefore: 0, stillSteep: 0 };
  const lip = { examined: 0, gentleBefore: 0, gentleNow: 0, maxTrim: 0 };
  for (let x = 125; x <= 271; x++)
    for (let z = -64; z < 86; z++) {
      const d = Math.abs(z - river(x));
      if (d > 9.5 && d <= 16) {
        walls.examined++;
        if (h(x, z) === b(x, z)) walls.unchanged++;
        if (slope(b, x, z) > 1) {
          walls.steepBefore++;
          if (slope(h, x, z) > 1) walls.stillSteep++;
        }
      }
      if (
        d > 16 &&
        r.dry(x, z) >= 13.9 &&
        r.shelves.some((p) => Math.hypot(p.x - x, p.z - z) < 8.5)
      ) {
        lip.examined++;
        if (slope(b, x, z) < 0.58) lip.gentleBefore++;
        if (slope(h, x, z) < 0.58) lip.gentleNow++;
        assert(h(x, z) <= b(x, z));
        lip.maxTrim = Math.max(lip.maxTrim, b(x, z) - h(x, z));
      }
    }
  assert(
    walls.unchanged > 0.93 * walls.examined &&
      walls.stillSteep > 0.97 * walls.steepBefore,
  );
  assert(lip.gentleNow > lip.gentleBefore && lip.maxTrim <= 2.2 + 1e-8);
  out.terrain = {
    scope:
      "1 m grid x125..271 z-64..85. Walls: 9.5 < |z-river| <=16 m, steep >100%. Lips: >16 m and within surveyed 8.5 m shelter pockets excluding earth cuts. Gentle gradient <58%; not an automatic planting permit.",
    walls,
    lip,
  };
  const groundCount = wood.feet.length;
  assert.equal(groundCount, wood.bearing.length * 2);
  for (const { x, z, lo, hi } of wood.feet) {
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++)
        assert(lo <= h(x + i * 0.17, z + j * 0.17) - 0.2);
    assert(hi > lo);
  }
  for (const i of [0, points.length - 1])
    for (const [x, y, z] of edges(r.deck)[i])
      assert(Math.abs(h(x, z) - y) <= 0.05);
  assert.equal(wood.shades.length, wood.indices.length / 3);
  assert(wood.positions.every(Number.isFinite));
  assert(
    wood.indices.every(
      (i) => Number.isInteger(i) && i >= 0 && 3 * i < wood.positions.length,
    ),
  );
  let supportSpan = 0;
  for (let i = 1; i < points.length; i++) {
    supportSpan += distance(points[i - 1], points[i]);
    assert(supportSpan <= r.deck.support + 1e-8);
    if (wood.bearing.includes(i)) supportSpan = 0;
  }
  assert.throws(() => timberBend(r.deck, () => NaN), /bearing/);
  assert.throws(() => timberBend({ ...r.deck, width: 1 }, h), /survey/);
  const shifted = structuredClone(d);
  shifted.ways.find((q) => q.id === "cw-west").points.at(-1)[0]++;
  assert.throws(() => ravineTransition(shifted, river, b), /Resurvey/);
  out.ways = {
    spans,
    stations: points.length,
    oldStations: original.length,
    footings: groundCount,
    footTests: 25 * groundCount,
    triangles: wood.indices.length / 3,
  };
  out.clusterBudgetProbe = {
    trees: canopy.trees.length,
    bushes: canopy.bushes.length,
    scope: "Before existing scenery exclusions",
  };
  let wet = 0,
    protectedInlet = 0,
    protectedBranch = 0;
  for (let x = 105; x <= 256; x += 0.25)
    for (let z = river(x) - 11; z < river(x) + 11; z += 0.25) {
      const old = b(x, z),
        next = h(x, z);
      if (Math.min(old, next) < 0.23) {
        assert.equal(next, old);
        wet++;
      }
      if (x >= 248 && Math.abs(z - river(x)) <= 10.5) {
        assert.equal(next, old);
        protectedInlet++;
      }
    }
  for (let x = 256; x <= 308; x += 0.25)
    for (let z = -5; z < 80; z += 0.25) {
      const a = d.exterior.tributary.points;
      if (a.slice(1).some((p, i) => onSpan(x, z, a[i], p).d <= 10.5)) {
        assert.equal(h(x, z), b(x, z));
        protectedBranch++;
      }
    }
  assert(wet && protectedInlet && protectedBranch);
  out.protected = { wet, protectedInlet, protectedBranch, maxDifference: 0 };
  const quant = (list, p) =>
    [...list].sort((a, b) => a - b)[Math.round((list.length - 1) * p)];
  const before = [],
    after = [];
  for (let x = 125; x <= 269; x++)
    for (let z = -72; z < 88; z++) {
      if (!r.changed(x, z)) continue;
      const grade = (fn) =>
        Math.hypot(
          (fn(x + 1, z) - fn(x - 1, z)) * 0.5,
          (fn(x, z + 1) - fn(x, z - 1)) * 0.5,
        );
      before.push(grade(b));
      after.push(grade(h));
    }
  assert(
    quant(after, 0.5) < quant(before, 0.5) &&
      quant(after, 0.95) < quant(before, 0.95),
  );
  out.dryRelief = {
    scope: "x125..269 z-72..87 touched metre grid samples, not a walking grade",
    count: before.length,
    median: [quant(before, 0.5), quant(after, 0.5)],
    p95: [quant(before, 0.95), quant(after, 0.95)],
    profilesAt45: [245, 248, 251, 255].map((x) => [x, b(x, 45), h(x, 45)]),
  };
  // Compare both faces of the rejected cut and the local envelope, not
  // just the new centreline. Original dry old-world and village land.
  const limits = {
    cut: 0,
    fill: 0,
    cells: 0,
    oldPass: [215, 43, b(215, 43), h(215, 43)],
    saddleGridChanges: 0,
  };
  for (let x = 104; x <= 308; x++)
    for (let z = -34; z <= 80; z++) {
      const change = h(x, z) - b(x, z);
      if (change === 0) continue;
      limits.cells++;
      limits.fill = Math.max(limits.fill, change);
      limits.cut = Math.max(limits.cut, -change);
      if (x >= 213 && x <= 223 && z >= 35 && z <= 55)
        limits.saddleGridChanges++;
    }
  assert(
    !limits.saddleGridChanges &&
      limits.oldPass[2] === limits.oldPass[3] &&
      limits.cut < 3 &&
      limits.fill < 3,
  );
  const rawLanding = r.approaches[1].map(([x, y, z]) => ({
    x,
    z,
    y,
    pre: b(x, z),
    post: h(x, z),
  }));
  const eastDeviation = Math.max(
    ...rawLanding.map((p) => Math.abs(p.pre - p.post)),
  );
  assert(eastDeviation < 0.5);
  const ledgeAt = rawLanding[0];
  out.contour = { limits, ledgeAt, eastDeviation };
  const local = [];
  for (const p of r.approaches) {
    const rows = edges({ points: p, width: 2.2 });
    let cross = 0,
      warp = 0,
      samples = 0;
    for (let i = 0; i < p.length; i++) {
      const [x, , z] = p[i];

      samples++;
      const [a, c] = rows[i].map(([u, , v]) => h(u, v));
      cross = Math.max(cross, Math.abs(a - c) / 2.2);
      warp = Math.max(warp, Math.abs((a + c) / 2 - h(x, z)));
    }
    assert(samples && cross <= 0.2 && warp <= 0.05);
    local.push({ samples, cross, warp });
  }
  out.road = {
    width: 2.2,
    extent:
      "Old stone bridge and new ground link into the pre-existing cw-west only.",
    local,
  };
  const { initPhysics, Physics, step } =
    await server.ssrLoadModule("/src/physics.ts");

  await initPhysics();
  const phys = new Physics(),
    v = new V();
  phys.shell(wood.positions, wood.indices, 0, true);

  let migrated = 0,
    unchanged = 0,
    maxShift = 0,
    blocked = 0;
  for (let j = 0; j < 58; j++) {
    const ax = 133 + j * 1.23,
      az = river(ax) + 9,
      ay = 4.3 + j * 0.233 + 0.012;
    for (const dx of [-0.59, 0, 0.59])
      for (const dz of [0, -0.65, 0.65, -1, 1, -1.3, 1.3, -1.73, 1.73]) {
        const old = new V(ax + dx, ay, az + dz);
        if (phys.canStand(old)) {
          unchanged++;
          continue;
        }
        const face = r.restoredDeck(old.x, old.z, old.y);
        if (!face) throw Error("Missing old deck");
        const candidate = new V(...face.slice(0, 3));
        candidate.y = phys.surface(candidate.x, candidate.y, candidate.z);
        maxShift = Math.max(maxShift, candidate.distanceTo(old));
        if (!phys.canStand(candidate)) {
          blocked++;
          if (blocked < 4) console.log({ old, candidate });
        }
        migrated++;
      }
  }
  assert(unchanged > 0 && migrated > 0 && !blocked && maxShift < 1.5);
  out.oldPlankQueries = { unchanged, migrated, maxShift, blocked };
  assert.equal(r.restoredDeck(133, river(133) + 9, 6), undefined);
  assert.equal(r.restoredDeck(133, river(133) + 12, 4.31), undefined);
  assert.equal(r.restoredGround(248, 45, b(248, 45) + 5), undefined);
  assert.equal(r.restoredGround(251, 45, b(251, 45)), h(251, 45));
  assert(phys.canStand(new V(251, h(251, 45), 45)));
  assert.equal(r.restoredGround(296, 66, b(296, 66) + 0.012), h(296, 66));
  assert.equal(r.restoredGround(296, 66, b(296, 66) + 0.55), undefined);
  assert(!phys.canStand(new V(296, b(296, 66) + 0.012, 66)));
  assert(phys.canStand(new V(296, h(296, 66), 66)));
  out.controller = [];
  const [west, east] = r.approaches,
    deck = r.deck.points,
    road = d.ways
      .find((q) => q.id === "cw-west")
      .points.slice()
      .reverse()
      .slice(1, 36);
  const path = [...west, ...deck.slice(1), ...east.slice(1), ...road];
  const p = new V(...west[0].slice(0, 3));
  phys.warp(p);
  let count = 0,
    jumps = 0,
    wall = 0;
  for (const outbound of [true, false]) {
    let dist = 0,
      error = 0,
      peak = 0;
    for (const a of outbound ? path : [...path].reverse()) {
      const [x, y, z] = a;
      let i = 0;
      while (Math.hypot(p.x - x, p.z - z) > 0.15) {
        if (i++ > 60) throw Error(JSON.stringify({ a, p, count }));
        const u = 4.62 / Math.hypot(x - p.x, z - p.z);
        v.set((x - p.x) * u, Math.max(-32, v.y - step * 9.81), (z - p.z) * u);
        const mov = phys.move(p, v, step * count++);
        dist += Math.hypot(mov.x, mov.z);
        if (phys.wall) wall++;
        if (!phys.grounded) jumps++;
        peak = Math.max(peak, Math.abs(mov.y));
        const delta = phys.surface(p.x, p.y, p.z) - p.y;
        error = Math.max(error, Math.abs(delta));
      }
    }
    for (let j = 0; j < 6; j++)
      phys.move(p, v.set(0, -step * 9.81, 0), count++ * step);
    assert(
      !jumps &&
        !wall &&
        dist >= 253 &&
        error <= 0.05 &&
        peak <= 0.05 &&
        phys.canStand(p),
    );
    out.controller.push({
      outbound,
      p: p.toArray(),
      cumulativeSteps: count,
      jumps,
      wall,
      dist,
      error,
      peak,
      stand: phys.canStand(p),
    });
  }
  phys.world.free();
  if (process.argv[3] === "--contacts") {
    const { checkContacts } = await import("./v01-ravine-contact.mjs");
    out.contacts = await checkContacts({
      d,
      wood,
      r,
      h,
      b,
      reserved,
      hillsideClusters,
      server,
      edges,
      Physics,
      step,
    });
  }
  console.log(JSON.stringify(out, null, 2));
} finally {
  await server.close();
}
