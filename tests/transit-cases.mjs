import assert from "node:assert/strict";
import { withBrowser, manual, ready, steps, snap } from "./browser.mjs";

// Targeted edge-case fixtures deliberately position the actor at a pier.
// The separate sky-network and veins suites always start at the true spawn.
await withBrowser(
  async (page) => {
    await manual(page);
    await page.goto("/");
    await ready(page);
    const fixture = async (id, n, deck = false) => {
      await page.evaluate(
        ([id, n, deck]) => {
          const c = debug.phys.carriers.find((c) => c.line?.id === id);
          const p = c.stops[n][deck ? "deck" : "safe"];
          debug.game.warp(...p.toArray(), 0);
        },
        [id, n, deck],
      );
      return steps(page, 28);
    };
    const road = async (id) =>
      page.evaluate((id) => {
        const { phys, world, p } = debug,
          c = phys.carriers.find((c) => c.line?.id === id);
        return {
          moving: c.moving,
          on: c.aboard(p),
          station: c.station,
          to: c.destination,
          where: c.pos.toArray(),
          prompt: world.interact(p)?.prompt,
          berth: c.berth().toArray(),
          position: p.toArray(),
          layer: world.layer(p),
          saved: world.restore(world.locate(p, 0))?.toArray(),
        };
      }, id);
    const tap = async () => {
      await page.tap("#F");
      await steps(page, 8);
    };
    const near = (a, b) => Math.hypot(...a.map((n, i) => n - b[i])) < 0.17;
    const legs = [
      ["ore-lift", [1, 0]],
      ["ridge-cable", [1, 0]],
      ["azure-lift", [1, 0]],
      ["constellation", [2, 1, 0, 2, 0]],
    ];
    for (const [id, seq] of legs) {
      for (const target of seq) {
        await fixture(id, target);
        const before = await road(id);
        assert.match(before.prompt, /召回/);
        await tap();
        const once = await road(id);
        assert(once.moving);
        await tap();
        await tap();
        const still = await road(id);
        assert(
          still.moving &&
            once.to === still.to &&
            once.station === still.station,
        );
        if (id === "constellation" && target === 2 && before.station === 0)
          assert.equal(still.to, 1, "recall traverses first leg, not shortcut");
        const via = await page.evaluate((id) => {
          const { p, phys, simulate } = debug,
            c = phys.carriers.find((c) => c.line?.id === id);
          const via = [c.station];
          let ticks = 0;
          while (c.moving && ticks++ < 1600) {
            simulate(1 / 60);
            if (c.station !== via.at(-1)) via.push(c.station);
            if (!phys.grounded)
              throw Error("lost ground at pier " + id + " " + p.toArray());
          }
          return via;
        }, id);
        const after = await road(id);
        assert(
          !after.moving &&
            after.station === target &&
            near(after.position, before.position) &&
            near(after.position, after.saved),
          JSON.stringify(after),
        );
        assert(via.every((j, i) => !i || Math.abs(j - via[i - 1]) === 1));
        console.log("recall", id, via.join("→"), after.layer, after.position);
      }
    }
    await fixture("ridge-cable", 0, true);
    await tap();
    await steps(page, 720);
    const mid = await road("ridge-cable");
    assert(
      mid.on &&
        mid.moving &&
        near(mid.saved, mid.berth) &&
        mid.berth[0] === 145,
    );
    await page.tap("#map");
    await page.waitForSelector("#layerNav");
    await page.tap("#close");
    const closed = await road("ridge-cable");
    assert(closed.moving && closed.on && near(mid.position, closed.position));
    await page.evaluate(() => debug.save());
    await page.reload();
    await ready(page);
    await steps(page, 28);
    const again = await road("ridge-cable");
    assert(near(again.position, mid.berth) && !again.on && !again.moving);
    assert.match(again.prompt, /召回/);
    console.log(
      "PASS interrupted cable / map close / page reload onto mountain pier",
      again.position,
    );
    await page.tap("#map");
    await page.tap("#wayFast");
    for (const layer of ["L-2", "L-1", "L0", "L+1", "L+2"]) {
      await page.tap('[data-layer="' + layer + '"]');
      const buttons = await page.locator("#destinations .station").count();
      assert.equal(
        buttons,
        { "L-2": 0, "L-1": 1, L0: 2, "L+1": 2, "L+2": 4 }[layer],
      );
      if (!process.env.FAST) await snap(page, "atlas-" + layer);
    }
    await page.tap('[data-layer="L0"]');
    await page.tap('[id="windstars.base.network.ridge-cable-0"]');
    await steps(page, 34);
    const back = await road("ridge-cable");
    assert(near(back.position, [59, 7.782, 83.55]));
    console.log(
      "PASS layer tabs, station destinations, altitude, discovered-station travel",
      back.position,
    );
  },
  { viewport: { width: 990, height: 490 } },
);
