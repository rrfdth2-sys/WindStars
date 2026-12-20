// A fresh browser, one uninterrupted simulation. No location fixtures,
// editing of resources/velocity, load or flight between the two circuits.
import { withBrowser } from "./browser.mjs";
import { pilot } from "./network-controls.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadForge } from "../tools/forge-loader.mjs";
const selected = process.env.WS_WET_STUDY;
const marker = "original-water-save-must-be-untouched";
const overlay = selected ? JSON.parse(readFileSync(selected)) : null;
const { ground } = overlay ? await loadForge("/src/land.ts") : {};
const cave=overlay?.find(d=>d.caveStudy);
await withBrowser(
  async (page) => {
    if (overlay) {
      page.setDefaultTimeout(180000);
      await page.addInitScript(({ id, districts, y, marker }) => {
        sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({ districts, id, start:[0,y,115,"L0"],hour:10.5,weather:0 }));
        localStorage.setItem("windstars.save.2", marker);
      }, {id: cave.id, districts: overlay, y: ground(0,115), marker});
    }
    const media = process.env.WS_WET_SHOTS;
    if(media)assert(/^[a-z0-9-]{1,40}$/.test(media));
    const { go, drive, use, state, shot } = await pilot(page, {
      ...(overlay ? {url:"/?studio=2"} : {}),
      ...(media ? {prefix:media+"-"} : {}),
    });
    if (overlay) {
      const name=cave.caveStudy.regional?"network/rock":cave.caveStudy.west?.length?"network/west-study":"network/geology";
      assert.equal(await page.evaluate(({name,regional})=>{
        const mesh=debug.scene.getObjectByName(name);
        return !!mesh && (!regional || !!mesh.userData.regionalShell?.cells);
      },{name,regional:!!cave.caveStudy.regional}),true);
    }
    const locations = await page.evaluate(() => {
      const { p, world, game: g, phys, waters } = debug;
      window.swimTo = (x, y, z) => {
        const { drive, state } = pilot;
        const length = Math.hypot(p.x - x, p.z - z, p.y - y);
        let n = Math.ceil(62 * length + 330);
        while (n > 0) {
          const dx = x - p.x - g.v.x * 0.25,
            dz = z - p.z - g.v.z * 0.25;
          const dy = p.y + g.v.y * 0.16 - y;
          const keys = [];
          if (Math.abs(dx) > 0.114) keys.push(dx > 0 ? "KeyD" : "KeyA");
          if (Math.abs(dz) > 0.114) keys.push(dz > 0 ? "KeyS" : "KeyW");
          if (dy > 0.024 && g.swim) keys.push("ShiftLeft");
          drive(3, keys);
          n -= 3;
          if (
            g.swim &&
            Math.hypot(p.x - x, p.z - z) < 0.34 &&
            Math.abs(p.y - y) < 0.32 &&
            Math.hypot(g.v.x, g.v.z) < 1.72
          ) {
            const col = waters.sample(p);
            if (!col || p.y < col.bedY - 0.17 || !phys.canStand(p, true))
              throw Error("encroachment " + JSON.stringify(state()));
            const loc = world.locate(p, 0);
            if (!world.restore(loc) || world.restore(loc).distanceTo(p) > 0.17)
              throw Error("invalid save " + JSON.stringify(loc));
            return {
              ...state(),
              water: col.body.id,
              clearance: p.y - col.bedY,
            };
          }
        }
        throw Error(
          "cannot swim to " + [x, y, z] + " from " + JSON.stringify(state()),
        );
      };
      return world.markers
        .filter((m) => m.id.startsWith("windstars.base.water."))
        .map((m) => {
          const loc = world.locate(m.at, 0);
          return {
            id: m.id,
            ok: !!world.restore(loc),
            wrong: !!world.restore({
              ...loc,
              layer: m.layer === "L0" ? "L-2" : "L0",
            }),
          };
        });
    });
    console.log("destinations", JSON.stringify(locations));
    assert(locations.length === 7 && locations.every((m) => m.ok && !m.wrong));
    async function swim(x, y, z) {
      const s = await page.evaluate((v) => swimTo(...v), [x, y, z]);
      console.log("swim", s.water, s.name, s.xyz, "frame", s.frames);
      return s;
    }
    await go(0, 102, "L0");
    await go(11, 86, "L0");
    await go(16, 65, "L0");
    if(media)await shot("surface");
    await swim(16, -0.79, 53);
    await swim(18, -3.4, 47);
    await swim(20, -7, 42);
    await swim(20, -7.84, 38);
    await swim(20.5, -8.6, 32);
    if(media)await shot("lake-dive");
    // Test the roof, not just the waypoints. Unpowered release should stop at
    // the arch instead of teleporting through it to the waterline.
    await swim(21.4, -8.8, 26);
    const roof = await drive(180);
    console.log("arch contact", roof.xyz);
    assert(roof.swimming && roof.xyz[1] < -5);
    await swim(22, -8.8, 24.5);
    await swim(24, -8.2, 20);
    await swim(24.8, -7.8, 16);
    await swim(25, -4.2, 12);
    await swim(26.8, -1.1, 8.7);
    const surface = await drive(162);
    assert(surface.swimming && surface.xyz[1] > -1);
    await swim(30, -0.7, 21);
    await swim(31, -0.66, 33);
    await swim(23, -0.66, 48);
    await go(16, 66, "L0");
    assert((await state()).ground);
    await go(11, 86);
    await go(0, 102);
    await go(0, 115, "L0");
    console.log(
      "PASS continuous shore > dive > sundial > flooded vault > roof rejection > waterfall > surface > spawn",
      JSON.stringify(await state()),
    );
    if (!process.env.LAKE_ONLY) {
      await go(-29, 81);
      await go(-81, 29);
      await go(-111, -1);
      await go(-144, -20, "L0");
      await use(119);
      await go(-144, -36, "L0");
      await go(-144, -91, "L-1");
      await go(-122, -91);
      await go(-122, -113);
      await go(-106, -113);
      await go(-106, -160, "L-2");
      await go(-84, -160, "L-2");
      if(media)await shot("dry-lookout");
      await swim(-84, -29, -174.9);
      await swim(-77, -29.35, -175);
      await swim(-68, -29.67, -175);
      if(media)await shot("east-wet");
      await swim(-64, -29.55, -178);
      await swim(-68, -29.85, -183);
      await swim(-76, -29.6, -183);
      await swim(-84, -29.7, -183);
      await go(-84, -160, "L-2", [-185, -171]);
      await go(-106, -160);
      await go(-106, -113);
      await go(-122, -113);
      await go(-122, -91);
      await go(-144, -91);
      await go(-144, -34, "L0");
      const visited = await page.evaluate(() =>
        debug.book.data.visits.filter((s) =>
          s.startsWith("windstars.base.water."),
        ),
      );
      console.log("discovered", JSON.stringify(visited));
      assert.equal(visited.length, 7);
      console.log(
        "PASS continuous second circuit: surface > adit > flooded east bypass > echo garden > north exit > adit",
        JSON.stringify(await state()),
      );
    }
    if (overlay) {
      assert.equal(await page.evaluate(()=>localStorage.getItem("windstars.save.2")),marker);
      console.log("PASS selected cave overlay during both existing S4 water circuits; original save marker unchanged.");
    }
  },
  { viewport: { width: 850, height: 426 } },
);
