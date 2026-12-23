// Held-stick and press timing sweeps in the shipped combat loop, with Rapier.
import { withBrowser } from "./browser.mjs";
import assert from "node:assert/strict";
await withBrowser(async (page) => {
  await page.goto("/__blank");
  const result = await page.evaluate(async () => {
    const { Adventure } = await import("/src/game.ts");
    const { Physics, initPhysics } = await import("/src/physics.ts");
    const { Scene, Vector3: V } =
      await import("/node_modules/three/build/three.module.js");
    await initPhysics();
    const phys = new Physics(),
      g = new Adventure(new Scene(), phys, {}, () => {}),
      f = g.foes[0],
      zero = new V();
    g.courtSkills = true;
    phys.box(0, 159.5, 0, 60, 1, 60);
    const dir = (deg) =>
      new V(
        Math.sin((deg * Math.PI) / 180),
        0,
        -Math.cos((deg * Math.PI) / 180),
      );
    const run = (n, v = zero) => {
      for (let i = 0; i < n; i++)
        g.tick(v, false, false, Math.sin(g.time * 3.61) * Math.PI);
    };
    const place = (deg = 0, gap = 2.6) => {
      g.warp(0, 160, 0, 0);
      g.foes.forEach((t, i) => {
        t.practice = true;
        t.hp = 1000;
        t.carry = t.vertical = 0;
        t.push.setScalar(0);
        if (i === 0) t.home.copy(dir(deg)).multiplyScalar(gap).setY(161);
        else t.home.set(18, 161, 17 + i);
        t.root.position.copy(t.home);
      });
      run(8);
    };
    const simulate = (
      gap,
      taps,
      stick,
      angle = 0,
      sequence = "QQEQQQ",
      heading,
    ) => {
      place(angle, gap);
      let last = "",
        hits = [],
        phases = [],
        locks = 0,
        air = 0,
        received = 0,
        maxtilt = 0;
      for (let i = 0; i < taps.at(-1) + 96; i++) {
        const tap = taps.indexOf(i);
        if (tap >= 0) g.press(sequence[tap]);
        const hp = f.hp;
        if (heading) g.tick(stick(i), false, false, heading(i));
        else run(1, stick(i));
        if (g.left > 0 && g.action !== last) {
          last = g.action;
          phases.push([i, last]);
        }
        if (hp !== f.hp) {
          if (g.action === "plungeLand" && (g.air || !phys.grounded))
            throw Error("impact before ground");
          hits.push([i, g.action, hp - f.hp]);
          received += hp - f.hp;
        }
        if (g.air && g.action === "chase") {
          air++;
          if (g.assist.target === f.root) locks++;
          maxtilt = Math.max(
            maxtilt,
            Math.abs(
              Math.atan2(
                Math.sin(g.yaw + (angle * Math.PI) / 180),
                Math.cos(g.yaw + (angle * Math.PI) / 180),
              ),
            ),
          );
        }
      }
      return {
        received,
        hits,
        phases,
        air,
        locks,
        maxtilt,
        yaw: g.yaw,
        landed: !g.air && !g.airIndex && !g.queue.length,
      };
    };
    const timing = [],
      dirs = [],
      distances = [],
      details = [];
    for (const cadence of [
      16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32,
    ]) {
      const a = simulate(
        2.6,
        Array.from({ length: 6 }, (_, i) => i * cadence),
        () => zero,
      );
      timing.push([cadence, a.received, a.landed]);
      details.push([cadence, a]);
    }
    const taps = [0, 22, 42, 64, 82, 100];
    for (const aim of [-25, -20, -15, -10, -5, 0, 5, 10, 15, 20, 25]) {
      const a = simulate(6.4, taps, () => dir(aim + 22), 22);
      dirs.push([
        aim,
        a.received,
        a.locks,
        a.air,
        +((a.maxtilt * 180) / Math.PI).toFixed(2),
      ]);
    }
    for (const d of [0.35, 0.6, 1, 1.35, 2.6, 4, 5.45, 6.9, 7]) {
      const a = simulate(d, taps, () => zero);
      distances.push([d, a.received, a.landed]);
    }
    const redirect = simulate(5.5, taps.slice(0, 4), (i) =>
      i >= 63 && i < 80 ? dir(-105) : zero,
    );
    const orbit = simulate(5.5, taps, (i) =>
      i < 52 ? dir(0) : dir(Math.min(19, (i - 52) * 0.7)),
    );
    const spin = (i) => Math.max(0, Math.min((i - 6) * 5, 176));
    const heldOrbit = simulate(
      5.5,
      taps,
      (i) => dir(spin(i)),
      0,
      "QQEQQQ",
      (i) => (spin(i) * Math.PI) / 180,
    );
    const broken = simulate(
      5.5,
      taps.slice(0, 4),
      (i) => (i < 60 ? dir(0) : dir(-110)),
      0,
      "QQEQ",
      () => 0,
    );
    place();
    for (const key of "EQQQ") {
      g.press(key);
      run(19);
    }
    for (let i = 0; i < 80 && g.action !== "plungeLand"; i++) run(1);
    const landed = g.action === "plungeLand" && phys.grounded;
    g.press("Q");
    run(25);
    const early = g.action;
    g.press("Q");
    run(9);
    const recovery = [landed, early, g.action, g.queue.length];
    const invalid = [];
    for (const fault of [
      "knockout",
      "range",
      "floor",
      "warp",
      "miss",
      "jump",
      "occlusion",
    ]) {
      place(0, fault === "miss" ? 6 : 2.6);
      g.press(fault === "jump" ? "jump" : "E");
      run(22);
      const tracked = g.assist.target === f.root;
      if (fault === "knockout") f.hp = 0;
      if (fault === "range") f.root.position.z -= 8;
      if (fault === "floor") f.root.position.y += 4;
      if (fault === "warp") g.warp(0, 160, 0, Math.PI);
      if (fault === "occlusion") {
        phys.box(0, 164, (g.p.z + f.root.position.z) / 2, 4, 9, 0.16);
        phys.world.updateSceneQueries();
      }
      run(6);
      const retained = !!g.assist.target;
      const hp = f.hp;
      if (fault === "occlusion") {
        g.press("Q");
        run(15);
      }
      invalid.push([fault, tracked, retained, hp - f.hp]);
    }
    return {
      timing,
      dirs,
      distances,
      details,
      redirect,
      orbit,
      heldOrbit,
      broken,
      invalid,
      recovery,
    };
  });
  for (const [k, v] of Object.entries(result)) {
    if (
      k === "details" ||
      k === "redirect" ||
      k === "orbit" ||
      k === "heldOrbit" ||
      k === "broken"
    )
      continue;
    console.log(k, JSON.stringify(v));
  }
  for (const k of ["redirect", "orbit", "heldOrbit", "broken"])
    console.log(k, JSON.stringify(result[k].hits));
  if (process.env.REFERENCE) return;
  for (const [n, d, landed] of result.timing) {
    assert.equal(d, n <= 29 ? 319 : 265, "tick spacing " + n);
    assert(landed);
  }
  for (const [n, take] of result.details) {
    assert.deepEqual(
      take.hits.map((h) => h[1]),
      [
        "lunge",
        "thrust",
        "riser",
        "chase",
        "returnCut",
        ...(n <= 29 ? ["wheelCut"] : []),
        "plungeLand",
      ],
    );
  }
  console.log(
    "PASS early links, full spins, short finish and single real impact",
  );
  assert(
    result.dirs.every(
      ([, d, lock, air]) => d === 319 && lock > 0 && lock === air,
    ),
  );
  assert(result.distances.every(([, d, landed]) => d === 319 && landed));
  assert.equal(result.orbit.received, 319);
  assert.equal(result.heldOrbit.received, 319);
  for (const a of [result.redirect, result.broken]) {
    assert.equal(a.received, 112);
    assert.equal(a.locks, 0);
    assert(a.landed);
  }
  console.log(
    "PASS retained target, 176 degree camera orbit with stick held, intentional stick override",
  );
  assert.deepEqual(result.recovery, [true, "plungeLand", "lunge", 0]);
  console.log(
    "PASS ignore early Q on landing, accept a fresh late recovery press",
  );
  for (const [fault, tracked, retained, extra] of result.invalid) {
    assert.equal(tracked, !["miss", "jump"].includes(fault), fault);
    assert.equal(retained, false, fault);
    assert.equal(extra, 0, fault);
  }
  console.log(
    "PASS launch-only retention and release on lost target, wall, warp or floor change",
  );
});
