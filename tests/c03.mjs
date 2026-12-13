import { manual, withBrowser } from "./browser.mjs";
await withBrowser(async (page) => {
  await manual(page);
  await page.goto("/");
  await page.waitForFunction(() => window.debug && window.tick, null, {
    timeout: 120000,
  });
  const report = await page.evaluate(() => {
    const { hero, game: g, phys, p } = debug;
    const report = [];
    const check = (ok, name, data = "") => {
      if (!ok) throw Error(name + " " + JSON.stringify(data));
      report.push("PASS " + name + " " + JSON.stringify(data));
    };
    const vec = (x = 0, y = 0, z = 0) => p.clone().set(x, y, z);
    const run = (
      n,
      forward = 0,
      sprint = false,
      up = false,
      side = 0,
      skip = 1,
    ) => {
      const states = new Set();
      for (let i = 0; i < n; i++) {
        g.tick(vec(side, 0, -forward), sprint, up, 0);
        if ((i + 1) % skip) continue;
        const snapshot = p.clone();
        hero.root.position.copy(p);
        hero.root.rotation.y = g.yaw;
        hero.update(
          skip / 60,
          g.time,
          g.anim,
          Math.hypot(g.v.x, g.v.z),
          phys,
          !g.air,
          g.traversalAnim,
          g.motion,
          1,
        );
        states.add(hero.poseState);
        if (!p.equals(snapshot)) throw Error("animation moved physics");
        const total = Array.from(hero.clips.values()).reduce(
          (a, c) => a + (c.isScheduled() ? c.weight : 0),
          0,
        );
        if (Math.abs(1 - total) > 0.01) throw Error("clip weight " + total);
        for (const s of [-1, 1]) {
          const knee = hero.bone("calf" + s).rotation.x;
          if (!(knee >= -2.35 && knee <= 0.16))
            throw Error("invalid knee " + knee);
        }
      }
      return [...states];
    };
    // Isolated lane above the map. Same Adventure, capsule and loaded GLB.
    phys.box(0, 159.5, 0, 60, 1, 100);
    const reset = () => {
      g.warp(0, 160, 30, 0);
      run(40);
    };
    for (const [speed, fast] of [
      [0.56, false],
      [1, false],
      [1, true],
    ]) {
      reset();
      run(36, speed, fast);
      let last,
        slips = [],
        wraps = 0,
        phase = g.motion.phase;
      for (let i = 0; i < 120; i++) {
        run(1, speed, fast);
        const foot = hero.bone("foot1").getWorldPosition(vec());
        const contact = g.motion.phase < g.motion.contact;
        if (g.motion.phase < phase) wraps++;
        if (last && contact)
          slips.push(Math.hypot(foot.x - last.x, foot.z - last.z));
        last = contact ? foot : null;
        phase = g.motion.phase;
      }
      const mean = slips.reduce((a, b) => a + b, 0) / slips.length;
      check(
        wraps >= 1 && slips.length > 10 && mean < 0.026,
        "foot stance " + g.anim,
        {
          speed: g.motion.speed,
          cycles: wraps,
          samples: slips.length,
          meanSlipPerTick: mean,
        },
      );
    }
    const stop = run(40);
    check(stop.includes("brake") && g.anim === "idle", "stop", stop);
    run(30, 1);
    run(10, 0, false, false, 1);
    check(Math.abs(g.motion.turn) > 1, "bank in turn", g.motion.turn);
    run(28, 0, false, false, -1);
    reset();
    g.press("jump");
    const jump = run(124);
    check(
      jump.includes("jump") && jump.includes("land") && phys.grounded,
      "jump",
      jump,
    );
    g.warp(0, 169, 0, 0);
    const drop = run(146);
    check(
      drop.includes("hard") && g.motion.impact > 10,
      "hard landing",
      g.motion.impact,
    );
    reset();
    run(120, 1, false, false, 0, 6);
    check(
      hero.state === "run" && Number.isFinite(hero.bone("foot1").rotation.x),
      "10 Hz pose sampling",
    );
    g.warp(0, -0.69, 50, 0);
    const tread = run(140);
    check(
      tread.includes("tread") && tread.includes("float"),
      "tread to float",
      tread,
    );
    const swim = run(130, 1);
    const atSpeed = g.motion.speed;
    check(
      swim.includes("crawl") && hero.actor.rotation.x < -1.15 && atSpeed > 3,
      "surface crawl",
      {
        atSpeed,
        hip: hero.bone("pelvis").getWorldPosition(vec()).y,
        head: hero.bone("eyes").getWorldPosition(vec()).y,
      },
    );
    const coast = run(12);
    check(
      coast.includes("coast") && g.motion.speed > 0 && g.motion.speed < atSpeed,
      "stroke coast",
      g.motion.speed,
    );
    const dive = run(94, 1, true);
    check(
      dive.includes("dive-entry") && dive.includes("descend") && p.y < -3,
      "pitch into dive",
      dive,
    );
    const level = run(23, 1);
    check(
      level.includes("submerged") && hero.actor.rotation.x < -1.25,
      "level underwater",
      level,
    );
    const turn = run(20, 0, true, false, 1);
    check(turn.includes("under-turn"), "turn in deep water", turn);
    g.press("jump");
    const up = run(150, 0, false, true);
    check(
      !up.includes("air") &&
        !up.includes("jump") &&
        up.includes("ascend") &&
        up.includes("resurface") &&
        Math.abs(p.y + 0.636) < 0.2,
      "swim up and resurface",
      up,
    );
    g.warp(0, -0.69, 50, 0);
    run(90, 0, true);
    const hover = run(22);
    check(hover.includes("hover"), "neutral buoyancy", hover);
    g.warp(0, -0.69, 60, Math.PI);
    const shore = run(320, -1);
    check(
      !g.swim && phys.grounded && shore.includes("shore"),
      "exit lake",
      shore,
    );
    return report;
  });
  console.log(report.join("\n"));
});
