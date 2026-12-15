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
  const main = d.ways.find((w) => w.id === "cw-main");
  const [west, east] = pass.approaches,
    deck = pass.deck.points;
  const planar = (q) => [q[0], q[2]];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const legs = [
    ["west", west, 5],
    ["planks", deck.slice(0, 27), 2],
    ["old-end", deck.slice(26, 64), 2],
    ["landing", deck.slice(63), 2],
    ["creekwind", east.concat(main.points.slice(1, 9)), 6],
  ];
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
              if (i === last) break;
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
            const k = (39.8 * Math.min(1, d / (i === last ? 1.65 : 1.25))) / d;
            // The camera remains at +pi/2 throughout.
            await touch("touchMove", {
              x: sx + k * (q[1] - p[1]),
              y: sy - k * (q[0] - p[0]),
            });
            s = await observe(s.n + (d > 2.6 ? 3 : 1));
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
        log.trace.metres > 495 &&
          log.trace.maxStep < 1.1 &&
          log.trace.events === 20 &&
          !log.trace.lostControl &&
          !log.trace.wetOrAir,
      );
    },
  );
  assert.equal(entry.final.region, legacy);
}
