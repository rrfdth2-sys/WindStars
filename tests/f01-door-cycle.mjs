import assert from "node:assert/strict";
import { withBrowser } from "./browser.mjs";

async function originalDoorCycle() {
await withBrowser(async (page) => {
  await page.goto("/__blank");
  const result = await page.evaluate(async () => {
    const { Physics, initPhysics } = await import("/src/physics.ts");
    const { timberHouse } = await import("/src/world/timber.ts");
    const { group, V } = await import("/src/art.ts");
    await initPhysics();

    // Same fixture and coordinate system as tests/timber.mjs.
    const scene = group({ add() {} }, 0, 0, 0);
    const origin = new V(17, 5.3, 90);
    const p = origin.clone().add(new V(0, 0, 9));
    const phys = new Physics();
    const house = timberHouse(scene, phys, origin, "jade", "云岭驿站");
    const dt = 1 / 60;
    let frame = 0;
    phys.warp(p);

    function advance(zSpeed, frames) {
      for (let i = 0; i < frames; i++) {
        house.tick(p, dt);
        phys.move(p, new V(0, -0.21, zSpeed), frame++ * dt);
      }
      return p.clone().sub(origin).toArray();
    }
    function toggleAt(position) {
      const accepted = house.toggleDoor(position);
      return { accepted, opened: house.opened };
    }

    advance(0, 60);
    const closedFromOutside = advance(-3, 100);
    const open = toggleAt(p);
    advance(0, 30);

    // Direct guard probe, not a claim of simulated character motion.
    const doorway = origin.clone().add(new V(0, 0, 5.42));
    const blockedClose = toggleAt(doorway);
    const entered = advance(-3, 56);
    const closeInside = toggleAt(p);
    advance(0, 30);
    const closedFromInside = advance(3, 100);
    const reopen = toggleAt(p);
    advance(0, 30);
    const exited = advance(3, 56);

    // Reset position only; retain the same house and door colliders.
    p.copy(origin).add(new V(0, 0, 9));
    phys.warp(p);
    advance(0, 60);
    const closeAgain = toggleAt(p);
    advance(0, 30);
    const reclosedFromOutside = advance(-3, 100);
    return {
      closedFromOutside, open, blockedClose, entered, closeInside,
      closedFromInside, reopen, exited, closeAgain, reclosedFromOutside,
    };
  });

  console.log(JSON.stringify(result, null, 2));
  const near = (a, b, tolerance) => Math.abs(a - b) <= tolerance;
  for (const value of [result.closedFromOutside, result.entered,
    result.closedFromInside, result.exited, result.reclosedFromOutside]) {
    assert(value.every(Number.isFinite), "player position must be finite");
  }
  assert(result.closedFromOutside[2] > 5.6, "closed door blocks entry");
  assert.deepEqual(result.open, { accepted: true, opened: true });
  assert.deepEqual(result.blockedClose, { accepted: false, opened: true });
  assert(result.entered[2] < 3.5, "open doorway allows entry");
  assert.deepEqual(result.closeInside, { accepted: true, opened: false });
  assert(result.closedFromInside[2] < 5.42, "closed door blocks exit");
  assert.deepEqual(result.reopen, { accepted: true, opened: true });
  assert(result.exited[2] > 6.11, "reopened doorway allows exit");
  assert.deepEqual(result.closeAgain, { accepted: true, opened: false });
  assert(result.reclosedFromOutside[2] > 5.6, "reclosed door blocks entry");
  assert(near(result.closedFromOutside[2], result.reclosedFromOutside[2], 0.15),
    "repeated closure restores the original blocking position");
});
console.log("PASS F01-01 original door cycle and doorway guard");
}

// New independent fixtures: no production changes and no direct collider mutations.
async function edgeCases() {
  await withBrowser(async (page) => {
    await page.goto("/__blank");
    const data = await page.evaluate(async () => {
      const { Physics, initPhysics } = await import("/src/physics.ts");
      const { timberHouse } = await import("/src/world/timber.ts");
      const { group, V } = await import("/src/art.ts");
      await initPhysics();
      const dt = 1 / 60;
      const origin = new V(17, 5.3, 90);
      const fixture = () => {
        const phys = new Physics();
        const house = timberHouse(group({ add() {} }, 0, 0, 0), phys,
          origin, "jade", "云岭驿站");
        const p = origin.clone();
        let frame = 0;
        const pos = () => p.clone().sub(origin).toArray();
        const advance = (speed, count, sample = false) => {
          const trace = [];
          for (let i = 0; i < count; i++) {
            const before = p.clone();
            house.tick(p, dt);
            phys.move(p, new V(0, -0.21, speed), frame++ * dt);
            if (sample) trace.push({ position: pos(),
              displacement: p.distanceTo(before), canStand: phys.canStand(p) });
          }
          return sample ? trace : pos();
        };
        const reset = (z) => {
          p.copy(origin).add(new V(0, 0, z));
          phys.warp(p);
          return advance(0, 60);
        };
        const toggle = () => ({ accepted: house.toggleDoor(p), opened: house.opened });
        reset(9);
        return { phys, house, p, reset, toggle, advance, pos };
      };

      // Close from outside, then physically enter the doorway before the leaves finish.
      const control = fixture();
      control.toggle(); control.advance(0, 30); control.reset(6.23);
      const openControl = [...control.advance(-3, 13, true), ...control.advance(0, 32, true)];
      const a = fixture();
      const open = a.toggle(); a.advance(0, 30);
      const start = a.reset(6.23); // outside the existing 0.69 m guard
      const close = a.toggle();
      const entering = a.advance(-3, 13, true);
      const holding = a.advance(0, 32, true);
      const end = a.pos();
      // Escape toward the side on which the character ends up; no warp or reopening.
      const escapeDirection = end[2] >= 5.42 ? 3 : -3;
      const escaped = a.advance(escapeDirection, 56);

      // Alternate target state before the ~24-frame animation can finish.
      const b = fixture();
      const baseline = b.advance(-3, 100);
      b.reset(9);
      const toggles = [];
      for (let i = 0; i < 7; i++) {
        toggles.push(b.toggle()); b.advance(0, 5);
      }
      b.advance(0, 30);
      const openAfterRapid = b.advance(-3, 135);
      b.reset(9);
      for (let i = 0; i < 3; i++) {
        toggles.push(b.toggle()); b.advance(0, 5);
      }
      b.advance(0, 30);
      const closedAfterRapid = b.advance(-3, 100);

      // 20 complete opening/closing cycles, 40 commands, using the same building.
      const c = fixture();
      const closedReference = c.advance(-3, 100);
      const colliderReference = c.phys.world.colliders.len();
      const cycles = [];
      for (let i = 0; i < 20; i++) {
        c.reset(9);
        const open = c.toggle(); c.advance(0, 30);
        const through = c.advance(-3, 135);
        c.reset(9);
        const close = c.toggle(); c.advance(0, 30);
        const blocked = c.advance(-3, 100);
        cycles.push({ cycle: i + 1, open, close, through, blocked,
          colliders: c.phys.world.colliders.len() });
      }
      return { dynamic: { openControl, open, start, close, entering, holding, end, escaped, escapeDirection },
        rapid: { baseline, toggles, openAfterRapid, closedAfterRapid },
        endurance: { closedReference, colliderReference, cycles } };
    });
    console.log(JSON.stringify(data, null, 2));
    const failures = [];
    const run = (id, fn) => {
      try { fn(); console.log(`PASS ${id}`); }
      catch (e) { failures.push(e); console.error(`FAIL ${id}: ${e.message}`); }
    };
    run("TC09 moving into closing doorway", () => {
      const d = data.dynamic;
      assert.deepEqual(d.open, { accepted: true, opened: true });
      assert(d.openControl.every(s => s.canStand && s.position.every(Number.isFinite)),
        "open-door control must be standable; otherwise dynamic fixture needs investigation");
      assert(d.start[2] > 6.11, "fixture starts outside close guard");
      assert.deepEqual(d.close, { accepted: true, opened: false });
      assert(d.entering.some(s => Math.abs(s.position[2] - 5.42) < 0.5),
        "fixture must physically enter doorway during close");
      for (const [i, s] of [...d.entering, ...d.holding].entries()) {
        assert(s.position.every(Number.isFinite), `frame ${i}: invalid position`);
        assert(s.displacement <= 0.18, `frame ${i}: abrupt displacement ${s.displacement}`);
        assert(s.canStand, `frame ${i}: closing door overlaps character standing volume`);
      }
      assert(d.escaped.every(Number.isFinite));
      assert(d.escapeDirection * (d.escaped[2] - 5.42) > 0.8,
        "character must be able to leave doorway without teleport or reopen");
    });
    run("TC10 rapid toggles before animation ends", () => {
      const r = data.rapid;
      assert.equal(r.toggles.length, 10);
      r.toggles.forEach((t, i) => assert.deepEqual(t,
        { accepted: true, opened: i % 2 === 0 }, `toggle ${i + 1}`));
      assert(r.openAfterRapid.every(Number.isFinite));
      assert(r.closedAfterRapid.every(Number.isFinite));
      assert(r.openAfterRapid[2] < 3.5, "final open state is physically passable");
      assert(r.closedAfterRapid[2] > 5.6, "final closed state physically blocks");
      assert(Math.abs(r.closedAfterRapid[2] - r.baseline[2]) <= 0.15,
        "rapid toggles do not shift the blocking position");
    });
    run("TC11 twenty complete open-close cycles", () => {
      const r = data.endurance;
      assert(r.closedReference[2] > 5.6);
      assert.equal(r.cycles.length, 20);
      for (const c of r.cycles) {
        assert.deepEqual(c.open, { accepted: true, opened: true }, `cycle ${c.cycle}`);
        assert.deepEqual(c.close, { accepted: true, opened: false }, `cycle ${c.cycle}`);
        assert(c.through.every(Number.isFinite) && c.blocked.every(Number.isFinite));
        assert(c.through[2] < 3.5, `cycle ${c.cycle}: open blocked`);
        assert(c.blocked[2] > 5.6, `cycle ${c.cycle}: closed passable`);
        assert(Math.abs(c.blocked[2] - r.closedReference[2]) <= 0.15,
          `cycle ${c.cycle}: blocking position drifted`);
        assert.equal(c.colliders, r.colliderReference, `cycle ${c.cycle}: collider count changed`);
      }
    });
    if (failures.length) throw new AggregateError(failures, "F01-01 edge assertions failed");
  });
}

const failures = [];
for (const [name, execute] of [["original", originalDoorCycle], ["edge cases", edgeCases]]) {
  try { await execute(); }
  catch (e) { failures.push(e); console.error(`FAIL F01-01 ${name}`, e); }
}
if (failures.length) throw new AggregateError(failures, "F01-01 failed");
console.log("PASS F01-01 all door regressions");
