// Real collider tests with no renderer, artificial root motion or position
// corrections. Compare cardinal/oblique walls, a ceiling, and interruptions.
import { withBrowser } from "./browser.mjs";
import assert from "node:assert/strict";
await withBrowser(async (page) => {
  await page.goto("/__blank");
  const data = await page.evaluate(async () => {
    const { Adventure } = await import("/src/game.ts");
    const { Physics, initPhysics } = await import("/src/physics.ts");
    const { Vector3: V, Scene } =
      await import("/node_modules/three/build/three.module.js");
    await initPhysics();
    const phys = new Physics(),
      g = new Adventure(new Scene(), phys, {}, () => {});
    g.courtSkills = true;
    const floor = 160;
    phys.box(0, floor - 0.5, 0, 60, 1, 60);
    let wall;
    const zero = new V(),
      normal = new V(),
      inward = new V(),
      across = new V();
    function set(h = 5, yaw = 0, start = 2.8, width = 10) {
      if (wall) phys.world.removeCollider(wall, false);
      normal.set(Math.sin(yaw), 0, Math.cos(yaw));
      inward.copy(normal).negate();
      across.set(normal.z, 0, -normal.x);
      wall = phys.box(
        -4 * normal.x,
        floor + h / 2,
        -4 * normal.z,
        width,
        h,
        8,
        yaw,
      );
      g.warp(start * normal.x, floor, start * normal.z, yaw);
      for (let i = 0; i < 12; i++) g.tick(zero, false, false, 0);
    }
    function step(n, dir = inward, fast = false) {
      while (n-- > 0) g.tick(dir, fast, false, 0);
    }
    const angles = [0, 0.52, -1.39, Math.PI * 0.5, Math.PI, -2.2];
    const matrix = [];
    for (const height of [
      0.49, 0.62, 0.79, 0.99, 1.04, 1.63, 2.4, 3.52, 5, 6.22,
    ]) {
      for (const angle of angles) {
        for (const fast of [false, true]) {
          set(height, angle);
          let started = 0,
            hit = 0,
            caught = 0,
            over = 0,
            prior = false,
            min = 100,
            max = 0,
            diff = 0,
            ener = 1,
            stalled = 0;
          for (let i = 0; i < 496; i++) {
            const last = g.p.y;
            step(1, inward, fast);
            if (g.climb) {
              if (!prior) started++;
              hit++;
              if (!g.motion.crest && g.p.y < floor + height - 1.4) {
                min = Math.min(min, g.p.dot(normal));
                diff = Math.max(diff, Math.abs(g.p.dot(across)));
              }
              if (g.p.y - last < 0.0001) stalled++;
            }
            if (g.motion.crest > 0) over++;
            max = Math.max(max, g.p.y - floor);
            ener = Math.min(ener, g.energy);
            prior = g.climb;
            if (
              phys.grounded &&
              g.p.dot(normal) < -0.42 &&
              Math.abs(g.p.y - height - floor) < 0.1
            ) {
              caught = i + 1;
              break;
            }
          }
          matrix.push({
            height,
            angle,
            fast,
            started,
            hit,
            caught,
            over,
            min,
            max,
            diff,
            ener,
            stalled,
          });
        }
      }
    }
    function listen() {
      const observe = g.motion.observeWall.bind(g.motion);
      const contacts = [];
      g.motion.observeWall = (...args) => {
        const cue = observe(...args);
        if (cue) contacts.push([cue, +(g.p.y - floor).toFixed(3)]);
        return cue;
      };
      return contacts;
    }
    const cues = [];
    for (const fast of [false, true]) {
      set();
      const events = listen();
      step(fast ? 177 : 246, inward, fast);
      cues.push(events);
    }
    set();
    step(115);
    const start = g.p.clone(),
      phase = g.motion.climbPhase;
    const hold = inward
      .clone()
      .multiplyScalar(0.69)
      .addScaledVector(across, 0.65);
    step(40, hold);
    const lateral = {
      rise: g.p.y - start.y,
      x: g.p.x - start.x,
      z: g.p.z,
      held: g.climb,
      yaw: g.yaw,
      phase: Math.abs(g.motion.climbPhase - phase),
    };
    const letgo = g.p.y;
    step(11, zero);
    const drop = {
      dy: g.p.y - letgo,
      grip: g.motion.climbWeight,
      climb: g.climb,
      action: g.anim,
      crest: g.motion.crest,
    };
    step(68, zero);
    drop.ground = phys.grounded;
    set();
    step(97);
    step(15, across);
    const sideways = { active: g.climb, dy: g.v.y, crest: g.motion.crest };
    set();
    step(108);
    g.press("jump");
    step(9, zero);
    const kick = {
      state: g.anim,
      vy: g.v.y,
      z: g.p.z,
      grip: g.motion.climbWeight,
    };
    set();
    step(105);
    g.warp(10, floor, 3, 0);
    step(1, inward);
    const reset = {
      wall: phys.wall,
      active: g.climb,
      v: g.v.y,
      grip: g.motion.climbWeight,
    };
    set();
    phys.nonClimbableDoors.add(wall);
    step(86);
    const door = {
      dy: g.p.y - floor,
      wall: phys.wall,
      active: g.climb,
      z: g.p.z,
    };
    set();
    const roof = phys.box(0, floor + 3.38, 0.85, 4, 0.28, 2);
    const blockedAudio = listen();
    step(168);
    const ceiling = {
      high: g.p.y - floor,
      y: g.p.y,
      phase: g.motion.climbPhase,
    };
    blockedAudio.length = 0;
    step(32);
    ceiling.extraContacts = blockedAudio.length;
    ceiling.drift = g.p.y - ceiling.y;
    ceiling.march = Math.abs(ceiling.phase - g.motion.climbPhase);
    ceiling.crest = g.motion.crest;
    step(30, zero);
    ceiling.dropped = g.p.y < ceiling.y - 0.5;
    phys.world.removeCollider(roof, false);
    set();
    step(88);
    g.energy = 0.031;
    step(15);
    const spent = { climb: g.climb, vy: g.v.y };
    // Use the full stamina bar on an uninterrupted high face. In the old
    // loop regeneration caught the climber again after ~26 falling ticks.
    function highWall(height, fast, angle) {
      set(height, angle, 3.35);
      let peak = 0,
        detach = -1,
        grounded = -1,
        regrabs = 0;
      let warnings = 0;
      const toast = g.toast;
      g.toast = (message) => {
        if (message.includes("体力耗尽")) warnings++;
      };
      for (let i = 0; i < 1020; i++) {
        const held = g.climb;
        step(1, inward, fast);
        peak = Math.max(peak, g.p.y - floor);
        if (held && !g.climb && detach < 0) detach = i;
        if (detach >= 0 && g.climb && !held) regrabs++;
        if (detach >= 0 && phys.grounded && grounded < 0) grounded = i;
        if (grounded >= 0 && i - grounded >= 45) break;
      }
      const landedAt = g.p.y - floor;
      const stable = phys.grounded && !g.climb;
      step(54, zero);
      step(20);
      const restart = g.climb;
      g.toast = toast;
      return {
        height,
        fast,
        angle,
        peak,
        detach,
        grounded,
        regrabs,
        warnings,
        landedAt,
        stable,
        restart,
      };
    }
    const endurance = [];
    for (const fast of [false, true]) {
      // Two reachable tops, then two that require more stamina than
      // this approach leaves. Cover the same six normals as the short lane.
      for (const height of fast ? [19, 20, 21, 24] : [11.5, 13.5, 20, 24])
        for (const angle of angles)
          endurance.push(highWall(height, fast, angle));
    }
    set();
    step(98);
    for (const code of ["down", "up", "Q", "E"]) g.press(code);
    step(12);
    const block = {
      climb: g.climb,
      hold: g.hold,
      q: g.queue.length,
      draw: g.motion.draw,
      action: g.anim,
    };
    set(5, 0, 0.72);
    g.press("down");
    g.press("up");
    let armed = false,
      stowed = false,
      conflict = false;
    for (let i = 0; i < 171; i++) {
      step(1);
      armed ||= g.motion.draw > 0.98;
      if (g.climb) {
        stowed = true;
        if (g.motion.draw) conflict = true;
      }
    }
    set(5, 0, 2.8, 1.35);
    step(90);
    step(118, hold);
    const pastEdge = {
      x: g.p.x,
      climb: g.climb,
      y: g.p.y - floor,
      crest: g.motion.crest,
    };
    // Reproduce the walk past the mill on the original sloping approach
    // to the underground river. A glance must neither grab nor pin a runner.
    const { height } = await import("/src/land.ts");
    const base = height(-24, 85) - 1;
    const radius = 3.2 * 1.24;
    phys.disc(-24, base + (14 * 1.24 - 3) / 2, 85, radius, (14 * 1.24 + 3) / 2);
    const glance = [];
    const nw = new V(-Math.SQRT1_2, 0, -Math.SQRT1_2);
    for (const offset of [-0.12, -0.04, 0, 0.04, 0.12]) {
      const x = -23.17 + offset,
        z = 91.64;
      g.warp(x, height(x, z), z, Math.PI / 4);
      step(12, zero);
      let min = Infinity,
        starts = 0,
        contacts = 0;
      for (let i = 0; i < 126; i++) {
        step(1, nw);
        min = Math.min(min, Math.hypot(g.p.x + 24, g.p.z - 85) - radius);
        if (g.climb) starts++;
        if (phys.wall) contacts++;
      }
      glance.push({ offset, min, starts, contacts, x: g.p.x, z: g.p.z });
    }
    phys.world.free();
    return {
      endurance,
      cues,
      glance,
      matrix,
      lateral,
      drop,
      sideways,
      kick,
      reset,
      door,
      ceiling,
      spent,
      block,
      stow: { armed, stowed, conflict },
      pastEdge,
    };
  });
  const { matrix, ...cases } = data;
  const bad = matrix.filter(
    (r) =>
      !r.caught ||
      r.started !== 1 ||
      r.over === 0 ||
      r.min < 0.292 ||
      r.max > r.height + 0.19 ||
      r.stalled > 2 ||
      r.diff > 0.045,
  );
  console.log(
    "matrix",
    matrix.length,
    "reached",
    matrix.filter((r) => r.caught).length,
    "exceptions",
    bad.length,
  );
  console.log(
    "heights",
    JSON.stringify(
      matrix
        .filter((r) => !r.angle)
        .map((r) => [
          r.height,
          r.fast ? "sprint" : "normal",
          r.hit,
          r.caught,
          +r.max.toFixed(3),
        ]),
    ),
  );
  for (const r of bad.slice(0, 18)) console.log("exception", JSON.stringify(r));
  for (const [k, v] of Object.entries(cases)) {
    if (k === "endurance") {
      for (const r of v) console.log(k, JSON.stringify(r));
    } else console.log(k, JSON.stringify(v));
  }
  if (process.env.REFERENCE) return;
  assert.equal(bad.length, 0);
  assert.equal(cases.endurance.length, 48);
  for (const r of cases.endurance) {
    assert(r.stable && r.regrabs === 0 && r.detach > 0);
    if (r.height <= (r.fast ? 20 : 13.5)) {
      // On the 20 m sprint line the last foothold is on the rounded
      // lip when the reserve is reached. Finish without a false warning.
      assert(Math.abs(r.landedAt - r.height) < 0.03 && r.warnings === 0);
      continue;
    }
    assert(r.peak > (r.fast ? 19 : 12) && r.peak < r.height);
    assert(r.grounded > r.detach && r.grounded - r.detach < 130);
    assert(Math.abs(r.landedAt) < 0.03 && r.warnings === 1 && r.restart);
  }
  console.log(
    "PASS 48 high walls, 24 summits and 24 clean releases with restart",
  );
  for (const seq of cases.cues) {
    assert.equal(seq.filter(([cue]) => cue === "grip").length, 8);
    assert.equal(seq.filter(([cue]) => cue === "boot").length, 1);
    assert(seq.at(-1)[1] >= 4.8);
  }
  assert(cases.glance.some((r) => r.contacts > 0));
  for (const r of cases.glance)
    assert(!r.starts && r.min > 0.295 && r.x < -28.5 && r.z < 86);
  const {
    lateral,
    drop,
    sideways,
    kick,
    reset,
    door,
    ceiling,
    spent,
    block,
    stow,
    pastEdge,
  } = cases;
  assert(
    lateral.held &&
      lateral.rise > 0.6 &&
      lateral.x > 0.24 &&
      Math.abs(lateral.yaw) < 0.05 &&
      lateral.phase > 0.01,
  );
  assert(
    !drop.climb &&
      drop.dy < -0.1 &&
      drop.grip === 0 &&
      drop.crest === 0 &&
      drop.ground,
  );
  assert(!sideways.active && sideways.dy < 0 && sideways.crest === 0);
  assert(
    kick.state === "jump" && kick.vy > 4 && kick.z > 0.45 && kick.grip === 0,
  );
  assert(!reset.wall && !reset.active && reset.grip === 0 && reset.v <= 0);
  assert(door.dy < 0.04 && !door.wall && !door.active && door.z > 0.3);
  assert(
    ceiling.high < 1.53 &&
      ceiling.high > 1.42 &&
      Math.abs(ceiling.drift) < 0.01 &&
      ceiling.march < 0.012 &&
      ceiling.crest === 0 &&
      ceiling.extraContacts === 0 &&
      ceiling.dropped,
  );
  assert(!spent.climb && spent.vy < 0);
  assert(
    block.climb &&
      block.hold === -1 &&
      block.q === 0 &&
      block.draw === 0 &&
      block.action === "climb",
  );
  assert(stow.armed && stow.stowed && !stow.conflict);
  assert(!pastEdge.climb && pastEdge.x > 0.72 && !pastEdge.crest);
  console.log(
    "PASS wall matrix, diagonal movement, release, ceiling, door, interruption, kick, handoff and side exit",
  );
});
