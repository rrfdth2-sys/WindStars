// Exercise the entire selector, not just its spawn coordinates. Each trial
// uses the same visible controls as a player. No position or ability writes.
import assert from "node:assert/strict";
import { sight, tightViews } from "./c03-field-sight.mjs";

export async function liftoff({
  page,
  choose,
  go,
  tap,
  move,
  release,
  state,
  shot,
}) {
  const starts = await page
    .locator("#field-list button")
    .evaluateAll((buttons) =>
      buttons.map((b) => ({
        key: b.dataset.spawn,
        title: b.querySelector("strong").textContent,
        layer: b.querySelector("b").textContent,
      })),
    );
  assert.equal(new Set(starts.map((s) => s.key)).size, 16);
  assert.equal(new Set(starts.map((s) => s.layer)).size, 5);
  assert.equal(
    await page.locator("#field-refill").getAttribute("aria-pressed"),
    "false",
  );
  const failures = [],
    blocked = [];
  let readings = 0;
  const framing = !!process.env.FRAMING;
  for (const { key, title, layer } of starts) {
    if (framing && !tightViews.has(key)) continue;
    if (key === "spar") {
      // The ordinary prop simulation rolls a timber barrel over the first
      // approach after the meadow glide. Do not reposition it in this test.
      const blocked = await page.evaluate(() => {
        const { p, phys } = debug;
        const q = p.clone().set(-10, phys.surface(-10, 11.17, 98), 98);
        const barrel = phys.props.find(
          ({ kind, body }) =>
            kind === 1 && q.distanceTo(body.translation()) < 1,
        );
        return {
          at: q.toArray(),
          free: phys.canStand(q),
          barrel: barrel?.body.translation(),
        };
      });
      console.log("approach", JSON.stringify(blocked));
      assert(
        !blocked.free && blocked.barrel,
        "barrel occupies the first approach",
      );
    }
    await choose(key);
    const start = await state();
    assert(start.ground && !start.wet && start.layer === layer, key);
    if (key === "spar") {
      assert(
        Math.abs(start.at[0] + 8.75) < 0.05,
        "land on the verified alternate approach",
      );
      if (process.env.BARREL) {
        await go(10);
        const target = await shot("approach");
        await tap("#Q");
        await go(12);
        const slash = await shot("lunge");
        await tap("#Q");
        await go(27);
        const thrust = await shot("thrust");
        await go(62);
        const result = await shot("recovery");
        assert(target.locked && slash.locked && slash.action === "lunge");
        assert(thrust.action === "thrust" && thrust.foes[0] < target.foes[0]);
        assert(result.foes[0] < thrust.foes[0] && result.ground);
        console.log(
          "PASS blocked approach, second landing, target lock, lunge and thrust",
        );
        return;
      }
    }
    const check = async (phase) => {
      if (process.env.BARREL) return;
      readings++;
      if (!(await sight(page, key, phase))) blocked.push([key, phase]);
    };
    if (framing && !process.env.FAST) await shot("walk-" + key);
    await check("ground");
    const cd = () => page.evaluate(() => debug.game.cd.R);
    assert.equal(await cd(), 0);
    await page.evaluate(() => {
      const { game: g, hero, p } = debug;
      const initial = p.clone(),
        last = p.clone();
      const trace = (window.liftTrace = {
        minWing: 1,
        peak: 0,
        maxStep: 0,
        modes: [],
        ticks: 0,
      });
      window.recordFlightSample = () => {
        trace.ticks++;
        trace.peak = Math.max(trace.peak, p.y - initial.y);
        trace.maxStep = Math.max(trace.maxStep, p.distanceTo(last));
        trace.minWing = Math.min(trace.minWing, g.wing);
        const mode = hero.wingMode;
        if (mode !== trace.modes.at(-1)) trace.modes.push(mode);
        last.copy(p);
      };
    });
    await tap("#R");
    await go(12);
    await check("launch");
    await move(0, 0, "jump");
    await go(22);
    await release();
    const up = await state();
    await check("rise");
    if (!process.env.FAST) await shot("lift-" + key);
    await tap("#R");
    await go(7);
    const glide = await state();
    await check("glide");
    if (glide.glide) await tap("#jump");
    await go(139);
    const end = await state();
    const remaining = await cd();
    const trace = await page.evaluate(() => {
      delete window.recordFlightSample;
      return window.liftTrace;
    });
    const result = {
      ...trace,
      up: up.fly,
      glide: glide.glide,
      land:
        end.ground &&
        !end.fly &&
        !end.glide &&
        !end.wet &&
        end.mode === "folded",
      dxz: Math.hypot(start.at[0] - end.at[0], start.at[2] - end.at[2]),
      dy: end.at[1] - start.at[1],
      layer: end.layer,
      remaining,
    };
    console.log(
      "trial",
      key,
      title,
      JSON.stringify(result, (_, v) =>
        typeof v === "number" ? +v.toFixed(4) : v,
      ),
    );
    if (
      !result.up ||
      !result.glide ||
      !result.land ||
      result.layer !== layer ||
      trace.ticks !== 180 ||
      !(trace.peak > 1 && trace.maxStep < 0.55) ||
      !(trace.minWing > 0.9 && trace.minWing < 0.99) ||
      !(remaining > 1 && remaining < 2) ||
      Math.abs(result.dy) > 1 ||
      result.dxz > 3
    ) {
      failures.push(key);
    }
  }
  assert.deepEqual(failures, []);
  assert.deepEqual(blocked, []);
  assert.equal(readings, (framing ? tightViews.size : starts.length) * 4);
  console.log(
    "PASS line of sight from lens to eyes, chest and pelvis",
    readings,
    "views",
    3 * readings,
    "rays",
  );
  if (framing) return;
  console.log(
    "PASS 16 touch launches, glides, dry landings and cooldowns on five layers",
  );
}
