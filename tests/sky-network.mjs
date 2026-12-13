import assert from "node:assert/strict";
import { withBrowser } from "./browser.mjs";
import { pilot } from "./network-controls.mjs";
await withBrowser(
  async (page) => {
    const { state, go, drive, use, shot } = await pilot(page);
    async function ride(line, next, shotName, jump = false) {
      const get = () =>
        page.evaluate((id) => {
          const { phys, p, world } = debug;
          const c = phys.carriers.find((c) => c.line?.id === id);
          return {
            moving: c.moving,
            on: c.aboard(p),
            support: c.supported(p),
            station: c.station,
            to: c.destination,
            where: c.pos.toArray(),
            player: p.toArray(),
            safe: world.restore(world.locate(p, 0))?.toArray(),
            prompt: world.interact(p)?.prompt,
          };
        }, line);
      const start = await get();
      assert(start.on && !start.moving, JSON.stringify(start));
      await use(7);
      const active = await get();
      assert(active.moving && active.to === next, JSON.stringify(active));
      if (jump) {
        await drive(18, "Space", "KeyD");
        await drive(6);
        const mid = await get();
        assert(mid.support && mid.safe, "jump: " + JSON.stringify(mid));
        await drive(18, "KeyA");
        await drive(34);
      }
      await drive(65);
      const mid = await get();
      assert(mid.on && mid.moving && mid.safe, JSON.stringify(mid));
      if (shotName) await shot(shotName);
      await drive(1, "KeyF");
      await drive(2);
      const trip = await page.evaluate((id) => {
        const c = debug.phys.carriers.find((c) => c.line?.id === id);
        let ticks = 0;
        while (c.moving && ticks++ < 1600) {
          pilot.drive(1);
          if (!c.aboard(debug.p))
            throw Error(
              "support lost: " + id + " " + JSON.stringify(pilot.state()),
            );
        }
        return ticks;
      }, line);
      const end = await get();
      console.log(
        line,
        start.station,
        "->",
        end.station,
        trip,
        "remaining frames",
        "berth",
        mid.safe,
        "arrival",
        end.where,
      );
      assert(
        !end.moving && end.station === next && end.on,
        JSON.stringify(end),
      );
    }
    if (process.env.MINE) {
      await go(-29, 81);
      await go(-81, 29);
      await go(-111, -1);
      await go(-144, -20);
      await use(119);
      await go(-144, -91, "L-1");
      await go(-86, -91);
      await go(-86, -87.55, "L-1");
      await go(-86, -84, "L-1");
      await ride("ore-lift", 1, "mine-lift", true);
      await go(-86, -87.55, "L0");
      await go(-86, -91, "L0");
      await shot("silver-fir");
      await go(-86, -84, "L0");
      await ride("ore-lift", 0);
      await go(-86, -91, "L-1");
      console.log(
        "PASS mine lift walking approach / return / jump / safe berth",
        JSON.stringify(await state()),
      );
      return;
    }
    await go(31, 95);
    await go(49, 91);
    await go(51, 85.55, "L0");
    await shot("quay");
    await go(51, 82);
    await ride("ridge-cable", 1, "cable", true);
    await go(145, -137.55, "L+1");
    await go(145, -140);
    await shot("interchange");
    await go(145, -142.45, "L+1");
    await go(145, -146);
    await ride("azure-lift", 1, "elevator");
    await go(145, -142.45, "L+2");
    await go(145, -132);
    await shot("iris");
    await go(171, -132);
    await go(196, -132);
    await shot("pavilion");
    await go(196, -143.45);
    await go(196, -147);
    await ride("constellation", 1, "boat", true);
    await go(207, -170.55, "L+2");
    await go(207, -180);
    await shot("spire");
    await go(207, -167);
    await ride("constellation", 2);
    await go(171, -199.55);
    await go(171, -208);
    await go(167, -208, "L+2");
    console.log(
      "PASS unpowered ground > mountain > sky > two gardens > two sailing legs > original Zenith",
    );
    await go(171, -208);
    await go(171, -196);
    await ride("constellation", 1);
    await ride("constellation", 0);
    await go(196, -132);
    await go(145, -132);
    await go(145, -146);
    await ride("azure-lift", 0);
    await go(145, -140);
    await go(145, -134);
    await ride("ridge-cable", 0);
    await go(51, 85.55, "L0");
    await go(49, 91);
    assert((await state()).ground);
    console.log(
      "PASS complete two-way trip, no flight / warp",
      JSON.stringify(await state()),
    );
  },
  { viewport: { width: 960, height: 540 } },
);
