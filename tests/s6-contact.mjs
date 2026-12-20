import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { withBrowser, manual, ready, steps } from "./browser.mjs";
import { modelTrial, signatures } from "./s6-geometry.mjs";
import { digest } from "../tools/forge.mjs";
const districts = JSON.parse(readFileSync(process.argv[2]));
const d = districts.find((d) => d.caveStudy);
const expected = modelTrial(d),
  keys = signatures(expected);
console.log("Study", d.id, digest(districts));
await withBrowser(async (page) => {
  await manual(page);
  await page.addInitScript(
    ({ id, districts, start }) => {
      sessionStorage.setItem(
        "windstars.studio.trial.2",
        JSON.stringify({ id, start, districts, hour: 10.5, weather: 0 }),
      );
      localStorage.setItem("windstars.save.2", "guard-original");
    },
    { id: d.id, start: d.start, districts },
  );
  await page.goto("/?studio=2");
  await ready(page);
  await steps(page, 72);
  const audit = await page.evaluate(
    async ({ d }) => {
      const { scene, phys, p, world } = debug;
      const { cells, cellAt } = await import("/src/cartography/cells.ts");
      const { layout } = await import("/src/cartography/layout.ts");
      const { studies } = await import("/src/cartography/active.ts");
      const survey = scene.getObjectByName("network/geology");
      const geo = survey.geometry;
      const asHash = async (arr) =>
        [...new Uint8Array(await crypto.subtle.digest("SHA-256", arr))]
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");
      const rpos = geo.attributes.position.array,
        rix = geo.index.array;
      const hashes = {
        positions: await asHash(rpos),
        indices: await asHash(new Uint32Array(rix)),
        colors: await asHash(geo.attributes.color.array),
        strata: await asHash(geo.attributes.stratum.array),
      };
      const hits = [];
      phys.world.forEachCollider((c) => {
        if (c.shape?.indices?.length === rix.length) hits.push(c);
      });
      if (hits.length !== 1)
        throw Error("expected exactly one shared shell " + hits.length);
      const shell = hits[0],
        raw = shell.vertices(),
        rawIx = shell.indices();
      if (!raw || !rawIx) throw Error("WASM collider inaccessible");
      // FIX_INTERNAL_EDGES may weld identical positions. Compare a multiset
      // of actual float32 coordinate triples, not vertex counts or AABBs.
      const v = new Map(),
        tri = new Map();
      function consume(pos, ix, dir) {
        const keys = [];
        for (let i = 0; i < pos.length; i += 3) {
          const xyz = pos[i] + ":" + pos[i + 1] + ":" + pos[i + 2];
          if (!v.has(xyz)) v.set(xyz, v.size);
          keys.push(v.get(xyz));
        }
        for (let i = 0; i < ix.length; i += 3) {
          const k = [keys[ix[i]], keys[ix[i + 1]], keys[ix[i + 2]]]
            .sort((a, b) => a - b)
            .join();
          const n = (tri.get(k) ?? 0) + dir;
          if (!n) tri.delete(k);
          else tri.set(k, n);
        }
      }
      consume(rpos, rix, 1);
      consume(raw, rawIx, -1);
      const target = new Set(d.caveStudy.beds.map((b) => b.target));
      const make = (x, y, z) => p.clone().set(x, y, z);
      const ray = (x, y, z, dx, dy, dz, max = 20) =>
        shell.castRay(
          { origin: make(x, y, z), dir: make(dx, dy, dz) },
          max,
          true,
        );
      const counters = {
        floor: 0,
        embedded: 0,
        floorTriangles: 0,
        miss: [],
        standable: 0,
        all: 0,
        safeRestore: 0,
        blocked: [],
        invalid: [],
        worst: 0,
        route: 0,
        routeInvalid: [],
        minRoof: Infinity,
        maxRoof: -Infinity,
        profileWidth: [],
      };
      // Count the physical floor triangles per surveyed cell independently
      // of rock footings. The complete WASM multiset check above proves the
      // same faces are present after Rapier's internal vertex welding.
      const floors = new Map(),
        tags = geo.attributes.stratum.array;
      for (let i = 0; i < rix.length; i += 3) {
        const ids = [rix[i], rix[i + 1], rix[i + 2]];
        if (ids.some((j) => tags[j * 2] !== 0)) continue;
        const center = [0, 1, 2].map(
          (k) => ids.reduce((t, j) => t + rpos[j * 3 + k], 0) / 3,
        );
        const c = cellAt(center[0], center[2]);
        if (!c || !target.has(c.id)) continue;
        if (
          ids.some(
            (j) =>
              Math.abs(
                c.floor(rpos[j * 3], rpos[j * 3 + 2]) - rpos[j * 3 + 1],
              ) > 0.000005,
          )
        )
          throw Error("shifted floor " + c.id);
        floors.set(c, (floors.get(c) ?? 0) + 1);
        counters.floorTriangles++;
      }
      for (const c of cells.values()) {
        if (!target.has(c.id)) continue;
        const x = c.x + 0.5,
          z = c.z + 0.5,
          h = c.floor(x, z);
        const q = make(x, h, z),
          loc = world.locate(q, 0.31);
        counters.all++;
        if (
          loc.region !== "windstars.base.network." + c.id ||
          loc.layer !== "L-1"
        )
          counters.invalid.push([x, z, loc]);
        // A ray from 20 cm below may hit an embedded rock root first.
        // Preserve that count, reject absent/delayed hits, and independently
        // verify every floor with an additional 0.2mm offset query.
        const deep = ray(x, h - 0.2, z, 0, 1, 0, 0.36);
        if (deep >= 0 && deep < 0.19995) counters.embedded++;
        const dist = ray(x, h - 0.0002, z, 0, 1, 0, 0.00045);
        if (
          floors.get(c) !== 2 ||
          deep < 0 ||
          deep > 0.20005 ||
          Math.abs(dist - 0.0002) > 0.000005
        )
          counters.miss.push([x, z, deep, dist, floors.get(c)]);
        else {
          counters.floor++;
          counters.worst = Math.max(counters.worst, Math.abs(dist - 0.0002));
        }
        if (phys.canStand(q)) {
          counters.standable++;
          const r = world.restore(loc);
          if (r && r.distanceTo(q) < 0.16) counters.safeRestore++;
        } else counters.blocked.push([x, z]);
      }
      for (const feature of layout.features.filter((x) => target.has(x.id))) {
        for (let j = 1; j < feature.points.length; j++) {
          const [x, h, z] = feature.points[j - 1],
            [u, , v] = feature.points[j],
            m = Math.hypot(u - x, v - z);
          for (let i = 0.125; i < m; i += 0.5)
            for (const offset of [-0.68, 0, 0.68]) {
              const a = x + ((u - x) * i) / m + ((v - z) * offset) / m,
                b = z + ((v - z) * i) / m - ((u - x) * offset) / m;
              const c = cellAt(a, b);
              if (!c || !target.has(c.id)) continue;
              counters.route++;
              const q = make(a, h, b);
              const roof = ray(a, h + 0.71, b, 0, 1, 0) + 0.71;
              counters.minRoof = Math.min(counters.minRoof, roof);
              counters.maxRoof = Math.max(counters.maxRoof, roof);
              const r = world.restore(world.locate(q, 0.18));
              if (!r || r.distanceTo(q) > 0.05 || roof < 2.36)
                counters.routeInvalid.push([a, b, roof, !!r]);
            }
        }
      }
      for (let i = 0; i < 24; i++) {
        const x = -118.33 + i,
          z = -113;
        const width = [0.91, 2.38, 2.8].map((h) => {
          const left = ray(x, -9.7 + h, z, 0, 0, -1, 4),
            right = ray(x, -9.7 + h, z, 0, 0, 1, 4);
          return left > 0 && right > 0
            ? Math.round((left + right) * 1000) / 1000
            : null;
        });
        counters.profileWidth.push(width);
      }
      const beads = scene.getObjectByName("network/seep");
      const trails = scene.getObjectByName("network/droplets");
      const vtx = beads.geometry.attributes.position;
      let wet = 0,
        peak = 0,
        motion = 0;
      for (let i = 0; i < 601; i++) {
        const b = vtx.getY(0);
        const level = world.drip(i / 60, p);
        if (b !== vtx.getY(0)) motion++;
        if (level > 0) wet++;
        peak = Math.max(peak, level);
      }
      const enabled =
        beads.visible && trails.visible && vtx.array.every(Number.isFinite);
      const outside = world.drip(10.03, make(0, 18.3, 115));
      const disabled = !beads.visible && !trails.visible;
      // Count audio graph events rather than claim speaker quality.
      const { start, sound } = await import("/src/audio.ts");
      const orig = AudioParam.prototype.exponentialRampToValueAtTime;
      let harmonics = 0;
      AudioParam.prototype.exponentialRampToValueAtTime = function (value, t) {
        if (Math.abs(value - 1140 * 0.89) < 0.001) harmonics++;
        return orig.apply(this, arguments);
      };
      let muted, burst;
      try {
        start();
        const frame = {
          position: p,
          indoor: true,
          hour: 10,
          weather: { rain: 0, wind: 0 },
          speed: 0,
          grounded: true,
          surface: null,
          suppressSteps: true,
          dt: 1 / 60,
          drip: peak,
        };
        sound(frame, 0);
        muted = harmonics;
        sound(frame, 0.43);
        sound(frame, 0.43);
        burst = harmonics;
      } finally {
        AudioParam.prototype.exponentialRampToValueAtTime = orig;
      }
      return {
        stats: survey.userData.survey,
        selected: studies.length,
        renderVertices: rpos.length / 3,
        physicalVertices: raw.length / 3,
        renderFaces: rix.length / 3,
        physicalFaces: rawIx.length / 3,
        nonmatchingFaces: tri.size,
        hashes,
        counters,
        effects: {
          wet,
          peak,
          motion,
          enabled,
          disabled,
          outside,
          muted,
          burst,
        },
        guard: localStorage.getItem("windstars.save.2"),
      };
    },
    { d },
  );
  const c = audit.counters,
    e = audit.effects;
  const sample = {
    ...audit,
    counters: {
      ...c,
      blocked: c.blocked.length,
      firstBlocked: c.blocked.slice(0, 6),
      miss: c.miss.slice(0, 6),
    },
  };
  console.log(JSON.stringify(sample));
  for (const [k, v] of Object.entries(audit.hashes))
    assert.equal(v, keys[k], k);
  assert.equal(audit.selected, 1);
  assert.equal(audit.nonmatchingFaces, 0);
  assert.equal(audit.renderFaces, expected.stats.facets);
  assert.equal(audit.physicalFaces, audit.renderFaces);
  assert.equal(audit.guard, "guard-original");
  assert(
    c.all === expected.stats.cells &&
      c.floor === c.all &&
      c.floorTriangles === 2 * c.all &&
      c.miss.length === 0 &&
      c.invalid.length === 0,
  );
  assert(c.standable > c.all * 0.6 && c.standable === c.safeRestore);
  assert(c.route > 540);
  assert.deepEqual(c.routeInvalid, []);
  assert(new Set(c.profileWidth.flat().filter(Boolean)).size > 12);
  assert(
    e.enabled &&
      e.disabled &&
      e.wet > 0 &&
      e.peak <= 1 &&
      e.motion > 3 &&
      e.outside === 0 &&
      e.muted === 0 &&
      e.burst === 1,
  );
  console.log(
    "PASS actual WASM indexed triangle multiset = Three.js positions; all surveyed floors, center ±68cm/stable save IDs, bounded local drip & audio cooldown.",
  );
});
