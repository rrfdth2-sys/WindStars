import assert from "node:assert/strict";
import { withBrowser } from "./browser.mjs";
import { pilot } from "./network-controls.mjs";
await withBrowser(
  async (page) => {
    const { go, drive, use, shot } = await pilot(page);
    const sample = () =>
      page.evaluate(() => {
        const { phys, p, world, scene } = debug;
        const c = phys.carriers.find((c) => c.line?.id === "ridge-cable");
        c.draw(1);
        const terminal = scene.getObjectByName("cable-terminal-古镇索道");
        return {
          ...c.cableStatus,
          station: c.station,
          destination: c.destination,
          on: c.aboard(p),
          held: c.supported(p),
          position: c.pos.toArray(),
          actor: p.toArray(),
          prompt: world.interact(p)?.prompt,
          door: scene.getObjectByName("cable-door-" + c.cableStatus.side + "-1")
            .position.x,
          wheel: scene.getObjectByName("cable-roller-1")?.rotation.x,
          drive: terminal.getObjectByName("cable-drive-1")?.rotation.x,
        };
      });
    // These are genuine keyboard approaches, including the emergency reopening.
    await go(31, 95);
    await go(48, 92);
    await go(58, 92);
    await go(59, 83.55, "L0");
    const idle = await sample();
    assert.equal(idle.doors, "open");
    assert(idle.door > 1.7);
    assert.match(idle.prompt, /上车/);
    await shot("cable-waiting");
    await go(59, 80, "L0");
    await drive(58, "KeyW");
    const far = await sample();
    assert(
      far.actor[2] > 78.3 && far.on,
      "non-boarding door must have a real solid panel",
    );
    await go(59, 80);
    await use(1);
    const start = await sample();
    assert.equal(start.doors, "closing");
    assert.match(start.prompt, /关门/);
    let opened;
    for (let i = 0; i < 42; i++) {
      await drive(1, "KeyS");
      const step = await sample();
      if (step.doors === "reopening") {
        opened = step;
        break;
      }
    }
    assert(
      opened && opened.opening > 0.1 && opened.opening < 0.95,
      JSON.stringify(opened),
    );
    assert.deepEqual(opened.position, idle.position);
    assert.equal(opened.distance, 0);
    assert.match(opened.prompt, /重新开门/);
    await shot("cable-reopen");
    await drive(25, "KeyS");
    await go(59, 83.55, "L0");
    assert.equal((await sample()).doors, "open");
    console.log(
      "PASS door panel is solid; threshold reopens before motion; able to step back onto the real lower pier",
      JSON.stringify(opened),
    );
    await go(59, 80, "L0");
    async function leg(dir) {
      await use(1);
      const a = await sample();
      assert.equal(a.doors, "closing");
      await drive(22);
      const z = await sample();
      assert(z.door < idle.door && z.door > 0.65);
      assert.deepEqual(z.position, a.position);
      if (dir > 0) await shot("cable-closing");
      const result = await page.evaluate((dir) => {
        const { p, phys, scene, world } = debug,
          c = phys.carriers.find((c) => c.line?.id === "ridge-cable");
        const first = c.pos.toArray(),
          phases = new Set(),
          speeds = [];
        let prev = c.cableStatus.distance,
          lastMove = 0,
          approach = null;
        for (let n = 0; n < 2600; n++) {
          // Test normal interaction spam and an attempted jump as the doors lock.
          pilot.drive(1, n === 25 ? ["KeyF"] : n === 93 ? ["Space"] : []);
          const s = c.cableStatus;
          if (Math.abs(s.distance - prev) > 1e-7) {
            if (s.doors === "locked" && s.opening !== 0)
              throw Error("motion with doors open");
            if (s.doors === "opening" && s.opening !== 0)
              throw Error("opens before settled");
            if (!c.aboard(p) && !c.supported(p))
              throw Error("support lost " + p.toArray());
            if (dir * s.velocity <= 0) throw Error("wrong drive direction");
            lastMove = n;
          }
          if (s.doors === "opening") {
            if (lastMove < n && Math.abs(s.velocity) > 1e-7)
              throw Error("opening is not stationary");
            if (!approach) approach = c.pos.toArray();
          }
          phases.add(s.doors + ":" + s.motor);
          if (s.motor !== "idle") speeds.push(s.velocity * dir);
          prev = s.distance;
          if (!c.moving) break;
        }
        c.draw(1);
        const wheel = scene.getObjectByName("cable-roller-1").rotation.x;
        const rotor = scene
          .getObjectByName("cable-terminal-古镇索道")
          .getObjectByName("cable-drive-1").rotation.x;
        return {
          first,
          approach,
          phases: [...phases],
          min: speeds[0],
          max: Math.max(...speeds),
          last: speeds.at(-1),
          wheel,
          rotor,
          distance: c.cableStatus.distance,
          actor: p.toArray(),
          saved: world.restore(world.locate(p, 0))?.toArray(),
        };
      }, dir);
      const end = await sample();
      assert.equal(end.station, dir > 0 ? 1 : 0);
      assert.equal(end.doors, "open");
      assert.deepEqual(result.phases, [
        "closing:idle",
        "locked:idle",
        "locked:accelerating",
        "locked:cruise",
        "locked:braking",
        "opening:idle",
        "open:idle",
      ]);
      assert(
        result.min < 0.04 &&
          result.last < 0.04 &&
          result.max > 13 &&
          result.max < 13.25,
      );
      assert(Math.abs(result.wheel - result.distance / 0.44) < 1e-7);
      assert(Math.abs(result.rotor - result.distance / 0.78) < 1e-7);
      assert.deepEqual(result.approach, end.position);
      assert(result.saved);
      console.log(
        "PASS",
        dir > 0 ? "uphill" : "reverse",
        "closed stationary departure, locked motion, deceleration and open-on-stop",
        JSON.stringify(result),
      );
    }
    await leg(1);
    await shot("cable-upper-arrival");
    await go(145, -137.55, "L+1");
    await go(145, -140, "L+1");
    await go(145, -134);
    await leg(-1);
    const returned = await sample();
    assert(
      Math.abs(returned.distance) < 1e-7 && Math.abs(returned.drive) < 1e-7,
    );
    await go(59, 83.55, "L0");
    console.log(
      "PASS directional gear and roller travel returns to original angular phase; player walked back off the car",
    );
  },
  { viewport: { width: 1152, height: 648 } },
);
