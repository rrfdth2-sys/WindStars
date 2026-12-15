// One continuous trip in a real unsigned offline-origin build. Inputs use
// Chromium touch events. Sample only the HUD's public canvas transform;
// do not modify the clock, controller, save position or simulation loop.
import assert from "node:assert/strict";
import path from "node:path";
import fs from "node:fs";
import { loadForge } from "../tools/forge-loader.mjs";

export async function walkRavine({
  runAt,
  root,
  proof,
  save,
  unchanged,
  district,
  frames,
  sha,
  short = false,
}) {
  const data = JSON.parse(fs.readFileSync(path.join(root, "districts.json")));
  const d = data.find((q) => q.id === "creekwind");
  const { ravineTransition } = await loadForge(
    "/src/cartography/valley-pass.ts",
  );
  const { river, priorSurvey } = await loadForge("/src/land.ts");
  const pass = ravineTransition(d, river, priorSurvey);
  const legacy = "windstars.base.site.jade";
  unchanged.unlocked.push(legacy);
  const yaw = Math.PI / 2;
  const origin = [107, 4.1, river(107) + 18];
  const seed = {
    region: legacy,
    layer: "L0",
    xyz: [0, 0, 34.8 - origin[2]],
    yaw,
  };
  const main = d.ways.find((w) => w.id === "cw-west");
  const [west, east] = pass.approaches,
    deck = pass.deck.points;
  const planar = (q) => [q[0], q[2]];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  assert.deepEqual(east.at(-1), main.points.at(-1));
  assert(Math.abs(deck[63][0] - 203.11) < 1e-4);
  const legs = [
    ["west", west, 5],
    ["planks", deck.slice(0, 27), 2],
    ["old-end", deck.slice(26, 64), 2],
    ["landing", deck.slice(63), 2],
    [
      "creekwind",
      east.concat(
        main.points
          .slice()
          .reverse()
          .slice(1, short ? 7 : 36),
      ),
      4,
    ],
  ];
  const expectedMetres =
    2 *
    legs.reduce(
      (m, [, points]) =>
        m +
        points
          .slice(1)
          .reduce((s, p, i) => s + dist(planar(p), planar(points[i])), 0),
      0,
    );
  const entry = await runAt(
    "across",
    seed,
    async ({ page, log, snap, touch, measure, persist }) => {
      log.start = await persist();
      assert.equal(log.start.region, legacy);
      assert(
        Math.hypot(...log.start.xyz.map((v, i) => v - seed.xyz[i])) < 0.05,
      );
      await page.evaluate(() => {
        const c = document.getElementById("radar").getContext("2d"),
          scale = c.scale,
          translate = c.translate;
        const observations = [],
          events = [];
        let stage = 0;
        c.scale = function (x, y) {
          if (stage === 1 && x === y && (x === 1.75 || x === 4)) stage = 2;
          return scale.apply(this, arguments);
        };
        c.translate = function (x, y) {
          if (stage === 2)
            observations.push([
              -x,
              -y,
              performance.now(),
              document.querySelector("#name").textContent,
              document.querySelector("#en").textContent,
              document.querySelector("#run").textContent,
            ]);
          stage = x === 140 && y === 140 ? 1 : 0;
          return translate.apply(this, arguments);
        };
        for (const k of ["pointerdown", "pointerup", "pointercancel"])
          document.addEventListener(
            k,
            (e) => {
              if (e.target.closest("#stick"))
                events.push([e.type, e.isTrusted, performance.now()]);
            },
            true,
          );
        window.__ravineRead = { observations, events };
      });
      const stick = await page.locator("#stick").boundingBox();
      assert(Math.abs(stick.width - 110) <= 1);
      const sx = stick.x + 55,
        sy = stick.y + 55;
      const observe = async (n = 1) => {
        const handle = await page.waitForFunction(
          (n) => {
            const a = window.__ravineRead.observations;
            return a.length >= n
              ? { n: a.length, p: a.at(-1).slice(0, 2) }
              : false;
          },
          n,
          { timeout: 90000 },
        );
        try {
          return await handle.jsonValue();
        } finally {
          await handle.dispose();
        }
      };
      let s = await observe();
      log.legs = [];
      const go = async (tag, way, every, back = false) => {
        const sub = way
          .filter((_, i) => i % every === 0 || i === way.length - 1)
          .map(planar);
        if (back) sub.reverse();
        const a = log.legs.length;
        const leg = {
          name: (back ? "back-" : "") + tag,
          from: s.n,
          points: sub.length,
        };
        log.legs.push(leg);
        save();
        let i = 1,
          best = Infinity,
          stall = 0;
        const last = sub.length - 1;
        await touch("touchStart", { x: sx, y: sy });
        try {
          while (true) {
            const p = s.p,
              q = sub[i],
              d = dist(p, q);
            if (d < (i === last ? 0.22 : 0.83)) {
              if (i === last) {
                // Settle the stick before measuring: slow software-rendered
                // frames may deliver a release two frames after the request.
                await touch("touchMove", { x: sx, y: sy });
                s = await observe(s.n + 6);
                if (dist(s.p, q) < 0.22) break;
                leg.corrections = (leg.corrections || 0) + 1;
                assert(
                  leg.corrections <= 4 && dist(s.p, q) < 1.1,
                  JSON.stringify(leg),
                );
                best = Infinity;
                stall = 0;
                continue;
              }
              i++;
              best = Infinity;
              stall = 0;
              continue;
            }
            if (d < best - 0.015) {
              best = d;
              stall = 0;
            } else stall++;
            if (stall > 33 || s.n - leg.from > 2600)
              throw Error(JSON.stringify({ tag: leg.name, i, q, p, d, stall }));
            const k =
              (39.8 *
                Math.min(
                  1,
                  d / (i === last ? 2.85 : 1.25),
                  dist(p, sub[last]) / 3.8,
                )) /
              d;
            // The camera remains at +pi/2 throughout.
            await touch("touchMove", {
              x: sx + k * (q[1] - p[1]),
              y: sy - k * (q[0] - p[0]),
            });
            s = await observe(
              s.n + (d > 2.6 && dist(p, sub[last]) > 4 ? 3 : 1),
            );
            if ((s.n - leg.from) % 12 <= 1) {
              leg.progress = [i, ...s.p];
              save();
            }
          }
        } finally {
          await touch("touchEnd");
        }
        s = await observe(s.n + 4);
        leg.error = dist(s.p, sub.at(-1));
        leg.to = s.n;
        leg.end = s.p;
        assert(leg.error < 0.47, JSON.stringify(leg));
        await measure(leg.name);
        if (!back || a === 6) await snap(leg.name);
        if ((tag === "creekwind" && !back) || (tag === "west" && back)) {
          leg.saved = await persist();
          assert.equal(leg.saved.layer, "L0");
          assert.equal(leg.saved.region, back ? legacy : district);
          assert(
            dist(
              back
                ? [leg.saved.xyz[0] + origin[0], leg.saved.xyz[2] + origin[2]]
                : planar(leg.saved.xyz),
              sub.at(-1),
            ) < 0.47,
          );
        }
        save();
      };
      try {
        for (const leg of legs) await go(...leg);
        for (const leg of [...legs].reverse()) await go(...leg, true);
      } catch (e) {
        await snap("blocked");
        throw e;
      } finally {
        const trace = await page.evaluate(() => window.__ravineRead);
        const raw = JSON.stringify(trace);
        fs.writeFileSync(path.join(proof, "trace.json"), raw);
        const rows = trace.observations;
        log.trace = {
          sha256: sha(raw),
          expectedMetres,
          samples: rows.length,
          events: trace.events.length,
          metres: 0,
          maxStep: 0,
          lostControl: trace.events.filter(
            (e) => !e[1] || e[0] === "pointercancel",
          ).length,
          wetOrAir: rows.filter(
            (q) => q[5] !== "奔跑" || !q[4].startsWith("L0"),
          ).length,
        };
        for (let i = 1; i < rows.length; i++) {
          const step = dist(rows[i], rows[i - 1]);
          log.trace.metres += step;
          log.trace.maxStep = Math.max(log.trace.maxStep, step);
        }
        save();
      }
      assert(
        log.trace.metres > (short ? expectedMetres * 0.98 : 495) &&
          log.trace.metres < expectedMetres * 1.04 &&
          log.trace.maxStep < 1.1 &&
          log.trace.events === 20 &&
          !log.trace.lostControl &&
          !log.trace.wetOrAir,
      );
    },
  );
  assert.equal(entry.final.region, legacy);
}
// Old plaque selection reported on the surface. Keep the target in storage
// while hiding the irrelevant subterranean warning only in this corridor.
export async function oldRavineSaves({
  runAt,
  unchanged,
  district,
  control = false,
  view = false,
}) {
  const jade = "windstars.base.site.jade";
  unchanged.unlocked.push(jade);
  const origin = [107, 4.1, 34.973662306992555];
  // Uncut opposite lip. Identical x/z, original height, sun and bearing.
  // Read this alongside the traversals: a screenshot cannot prove support.
  const samples = view ? [
    ["profile", [144, 15.648021708771552 + 0.012, -8], jade, "L0", 2.2363237705203995, -8, 15.648021708771552],
  ] : [
    // Original B25 slab j=51 at its eastern downstream edge; after adding a
    // physical handrail the original capsule would overlap the post.
    [
      "edge",
      [195.14, 16.195, 8.020005692140769],
      jade,
      "L0",
      2.06,
      6.739674302523755,
      16.07,
    ],
    // A genuine dry, walkable lip on the opposite side is the camera
    // only. It must not be an input to the +u bank socket calculation.
    [
      "lip",
      [196, 23.285912634830673 + 0.012, -23],
      jade,
      "L0",
      2.78,
      -23,
      23.513574016276266,
    ],
    [
      "east",
      [251, 56.769 + 0.012, 45],
      district,
      "L0",
      -1.03,
      45,
      56.15625269398553,
    ],
    [
      "trunk",
      [145.43, 12.84719907301688 + 0.012, 29.95],
      jade,
      "L0",
      1.17,
      29.95,
      12.4821502222239,
    ],
    ["toe", [296, 19.996 + 0.012, 66], district, "L0", -0.52, 66, 20.22315],
    [
      "bend",
      [264.984, 21.687 + 0.012, 28.619],
      district,
      "L0",
      2.31,
      28.619,
      21.687,
    ],
  ];
  for (const [key, old, region, layer, yaw, expectZ, expectY] of samples) {
    if (control && !view && key !== "toe") continue; // Prior controls: 1038899, a5e1af6. New deck did not exist on B25.
    const local = region === jade ? origin : [0, 0, 0];
    const seed = { region, layer, yaw, xyz: old.map((v, i) => v - local[i]) };
    await runAt(
      key,
      seed,
      async ({ log, persist, page, snap }) => {
        const restored = await persist();
        log.restored = restored;
        const [x, y, z] = restored.xyz.map((v, i) => v + local[i]);
        const guide = await page.evaluate(() => ({
          hidden: document.getElementById("way-hud").hidden,
          target: JSON.parse(localStorage.getItem("windstars.wayfinding.1"))
            .target,
        }));
        log.fixture = [x, y, z];
        log.guide = guide;
        await snap("cold");
        if (view) {
          assert(Math.hypot(x-old[0], y-old[1], z-old[2]) < 0.05);
          assert.equal(restored.yaw, yaw);
        }
        if (control) {
          log.expectedReproduction =
            "A selected cave target showing an irrelevant HUD warning on the surface, before repair";
          log.preexistingDelta = [x - old[0], y - old[1], z - old[2]];
          assert(guide.target === "windstars.base.network.fern-mouth");
          assert.equal(restored.region, region);
          assert.equal(restored.layer, layer);
          assert(!guide.hidden);
          return;
        }
        assert.equal(restored.region, region);
        assert.equal(restored.layer, "L0");
        assert(
          Math.abs(x - (key === "lip" ? 196.78 : old[0])) < 0.05 &&
            Math.abs(z - expectZ) < 0.05 &&
            Math.abs(y - expectY) < 0.16,
          JSON.stringify({ x, y, z, expectZ, expectY }),
        );
        assert(
          guide.hidden && guide.target === "windstars.base.network.fern-mouth",
        );
        if (key !== "edge") return;
        // Check both cartographic views use the same timber colour as the mesh
        // route; copy to a separate canvas so live raster state cannot be changed.
        const trace = async (selector) =>
          page.evaluate((sel) => {
            const el = document.getElementById(sel),
              tmp = document.createElement("canvas");
            tmp.width = el.width;
            tmp.height = el.height;
            const c = tmp.getContext("2d");
            c.drawImage(el, 0, 0);
            const a = c.getImageData(0, 0, tmp.width, tmp.height).data;
            let n = 0;
            for (let j = 0; j < a.length; j += 4)
              if (a[j] === 187 && a[j + 1] === 102 && a[j + 2] === 55) n++;
            return n;
          }, selector);
        log.radarTimber = await trace("radar");
        await page.tap("#map");
        await page.locator("#atlas").waitFor({ state: "visible" });
        await page.tap("#chartAll");
        log.atlasTimber = await trace("atlas");
        await snap("atlas");
        await page.tap("#close");
        assert(log.radarTimber > 200 && log.atlasTimber > 300);
      },
      { mineGoal: true },
    );
  }
}

// Three independent start points on untouched ground or the same deck.
// Browser input is delivered through the real camera controls, not a DEV jump.
export async function habitatViews({runAt, unchanged, district, frames, subset, rock=false}) {
  const jade = "windstars.base.site.jade";
  unchanged.unlocked.push(jade);
  const origin = [107, 4.1, 34.973662306992555];
  const tests = [
    ["opposite", [144, 15.660021708771552, -8], jade, 2.2363237705203995, 0],
    ["upward", [161.29, 9.671, 10.428371151722928], jade, 1.78, -180],
    ["crest", [251, 56.16825269398553, 45], district, -1.03, 0],
    ["grassclose", [163.03700600169793, 21.89069443396159, -22.288740822568005], jade, 1.929203673205104, 37],
  ];
  for (const [key, xyz, region, yaw, dy] of tests) {
    if (subset?.length ? !subset.includes(key) : key==="grassclose") continue;
    const offset = region === jade ? origin : [0,0,0];
    await runAt(key, { region, layer: "L0", xyz: xyz.map((v,i)=>v-offset[i]), yaw },
      async ({page, log, persist, touch, snap, measure}) => {
        const p = await persist();
        assert.equal(p.region, region);
        assert.equal(p.layer, "L0");
        assert.equal(p.yaw, yaw);
        log.world = p.xyz.map((v,i)=>v+offset[i]);
        assert(Math.hypot(...log.world.map((v,i)=>v-xyz[i])) < 0.075);
        if (dy) {
          await page.evaluate(() => {
            const moves = [];
            document.getElementById("world").addEventListener("pointermove", e => {
              if (e.isTrusted && e.pointerType === "touch") moves.push(e.clientY);
            }, true);
            window.__habitatSwipe = moves;
          });
          const b=await page.locator("#world").boundingBox();
          assert(b);
          const x=Math.round(b.x+b.width*.60), y=Math.round(b.y+b.height*.80);
          await touch("touchStart",{x,y});
          try { await touch("touchMove",{x,y:y+dy}); } finally { await touch("touchEnd"); }
          await frames(page,6);
          log.swipe={start:[x,y],end:[x,y+dy],read:await page.evaluate(()=>window.__habitatSwipe)};
          assert(log.swipe.read.includes(y+dy), JSON.stringify(log.swipe));
        }
        await snap("habitat");
        await measure("habitat");
        if (rock && key==="upward") {
          const lowReference=await persist(); // sample after the camera swipe, not before it
          await page.tap("#settings");
          await page.locator("#quality").selectOption({index:1});
          await page.tap("#close");
          await frames(page,9);
          const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem("windstars.save.2")));
          assert.deepEqual(stored.prefs,{...unchanged.prefs,quality:1});
          const q=stored.position;
          assert.equal(q.region,p.region);
          assert.equal(q.layer,p.layer);
          assert.equal(q.yaw,p.yaw);
          // Same regional identity and level above; preserve the existing
          // 50 mm old anchor restore criterion, report the actual delta.
          log.mediumFootingDelta=q.xyz.map((v,i)=>v-lowReference.xyz[i]);
          log.mediumFootingDrift=Math.hypot(...log.mediumFootingDelta);
          assert(log.mediumFootingDrift < .05);
          await snap("medium");
          await measure("medium");
          await page.tap("#settings");
          await page.locator("#quality").selectOption({index:0});
          await page.tap("#close");
          await frames(page,5);
          const low=await persist();
          assert.equal(low.region,p.region);
          assert.equal(low.yaw,p.yaw);
          log.returnFootingDrift=Math.hypot(...low.xyz.map((v,i)=>v-lowReference.xyz[i]));
          assert(log.returnFootingDrift < .05);
          await measure("low-restored");
        }
      }, {mineGoal:true});
  }
}
