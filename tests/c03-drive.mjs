// Fixed-step court inputs. No camera values or poses substituted for movement.
import { withBrowser } from "./browser.mjs";
await withBrowser(async (page) => {
  await page.goto("/__blank");
  await page.exposeFunction("passed", (s, v) =>
    console.log("PASS", s, v === undefined ? "" : JSON.stringify(v)),
  );
  await page.evaluate(async () => {
    const { Adventure } = await import("/src/game.ts");
    const { Physics, initPhysics } = await import("/src/physics.ts");
    const { Vector3: V, Scene } =
      await import("/node_modules/three/build/three.module.js");
    await initPhysics();
    const phys = new Physics(),
      g = new Adventure(new Scene(), phys, {}, () => {}),
      zero = new V();
    g.courtSkills = true;
    phys.box(0, 159.5, 0, 50, 1, 50);
    const run = (n, stick = zero) => {
      for (let i = 0; i < n; i++)
        g.tick(stick, false, false, Math.PI * Math.cos(g.time * 9));
    };
    const target = (i, x, z, y = 1) => {
      const f = g.foes[i];
      f.practice = true;
      f.hp = 1000;
      f.home.set(x, 160 + y, z);
      f.root.position.copy(f.home);
      f.carry = f.vertical = 0;
      f.push.setScalar(0);
      return f;
    };
    const reset = (z = 0) => {
      g.warp(0, 160, z, 0);
      g.foes.forEach((_, i) => target(i, 20, 16 + i));
      run(9);
    };
    const check = async (ok, name, data) => {
      if (!ok) throw Error(name + JSON.stringify(data));
      await passed(name, data);
    };
    const q = () => g.press("Q");
    reset();
    const f = target(0, 3, -5.2);
    run(7);
    await check(
      g.assist.target === f.root && !g.yaw,
      "idle acquisition without orbit turn",
      g.yaw,
    );
    q();
    run(22);
    const gap = f.root.position.clone().sub(g.p).setY(0).length();
    await check(
      f.hp === 968 &&
        Math.abs(gap - 1.32) < 0.075 &&
        Math.abs(g.yaw - Math.atan2(-3, 5.2)) < 0.003,
      "off-axis approach, stops in front",
      [gap, g.yaw, f.hp],
    );
    for (let i = 0; i < 15; i++) q();
    run(49);
    await check(
      f.hp === 922 && !g.queue.length && g.cd.Q === 0,
      "buffered two-hit chain, no skipped contact",
      f.hp,
    );
    reset();
    target(0, 0, -7.1);
    target(1, 0, 2);
    target(2, 0.3, -4, 4);
    target(3, -4, -0.1);
    run(6);
    await check(
      !g.assist.target,
      "reject behind, side, distant and upper level",
    );
    reset();
    target(0, 0, -4);
    const other = target(1, 3, -4);
    run(5);
    q();
    run(1, new V(0.6, 0, -0.8));
    run(24);
    await check(other.hp === 968 && f.hp === 1000, "stick changes target", [
      other.hp,
      f.hp,
    ]);
    reset();
    target(0, 0, -4);
    target(1, 1.1, -4);
    q();
    run(26);

    await check(
      f.hp === 968 && other.hp === 1000,
      "narrow point, no side hit",
      [f.hp, other.hp],
    );
    reset();
    target(0, 0, -4);
    q();
    run(1, new V(1, 0, 0));
    run(32);
    await check(
      g.p.x > 5.3 && g.p.x < 5.5 && f.hp === 1000,
      "manual free dash away from target",
      g.p.toArray(),
    );
    reset();
    target(0, 0, -1);
    q();
    run(35);
    await check(
      Math.abs(g.p.z) < 0.04 && f.hp === 968,
      "close target cannot be crossed",
      g.p.z,
    );
    reset();
    target(0, 0, -6);
    q();
    run(10);
    g.warp(0, 160, 0, 0);
    run(48);
    await check(
      !g.canThrust && f.hp === 1000 && Math.abs(g.p.z) < 0.01,
      "warp clears pending contact and follow-up",
    );
    for (let m = 0; m < 40; m++) {
      const a = ((m % 9) - 4) * 0.19,
        len = 1.25 + m * 0.145;
      reset();
      target(0, len * Math.sin(a), -len * Math.cos(a));
      q();
      run(27);
      const gap = f.root.position.clone().sub(g.p).setY(0).length();
      if (f.hp !== 968 || gap < 0.93 || g.air)
        throw Error(
          "lane " +
            JSON.stringify({ a, len, hp: f.hp, gap, p: g.p, action: g.action }),
        );
    }
    await passed("40 angles and ranges without overshoot");
    for (const wait of [20, 32, 48]) {
      reset();
      target(0, 0, -2.6);
      q();
      run(22);
      q();
      run(wait);
      g.press("E");
      run(28);
      q();
      run(13);
      await check(
        g.air && g.action === "chase" && f.hp === 834,
        "double thrust, launch and pursuit after " + wait + " ticks",
        [g.action, f.hp],
      );
    }
    reset(-23);
    q();
    run(50);
    await check(
      !g.air && g.p.z > -25 && g.p.z < -24,
      "brake at edge",
      g.p.toArray(),
    );
    reset();
    target(0, 0, -4);
    phys.box(0, 161, -2, 6, 3, 0.22);
    phys.world.updateSceneQueries();
    run(8);
    q();
    run(31);
    await check(
      !g.assist.target && f.hp === 1000 && g.p.z > -1.91,
      "wall blocks lock, dash and strike",
      [f.hp, g.p.z],
    );
    reset(12);
    target(0, 0, 6);
    q();
    run(22);
    g.press("E");
    run(25);
    q();
    run(20);
    await check(
      g.air && g.action === "chase" && f.hp === 880,
      "dash links into launch and aerial pursuit",
      [g.action, f.hp],
    );
  });
});
