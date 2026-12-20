import assert from "node:assert/strict";
import { withBrowser, manual, ready, steps, snap } from "./browser.mjs";
import {
  walk,
  state,
  menu,
  row,
  install,
  confirmReload,
  nearPosition,
  sameProgress,
} from "./f01-ui.mjs";
const pack = "windstars.moon-spire",
  base = "windstars.base.strata.";
const sky = pack + ".sky.entry";
await withBrowser(async (page) => {
  await manual(page);
  page.setDefaultNavigationTimeout(180000);
  await page.goto("/__blank");
  // Save schema and IDs are frozen at the seven-site baseline.
  await page.evaluate(async () => {
    const { migrate, SLOT, SITE_IDS } = await import("/src/core/save.ts");
    const previous = migrate({ open: [0, 1, 3], found: [1, 8, 20] });
    previous.visits = ["windstars.base.trail.quay", "windstars.base.moon.open"];
    previous.position = {
      region: SITE_IDS[0],
      layer: "L0",
      xyz: [0, 0.012, 0],
      yaw: 0,
    };
    localStorage.setItem(SLOT, JSON.stringify(previous));
  });
  await page.goto("/");
  await ready(page);
  const warp = async (x, y, z) => {
    await page.evaluate(
      ([x, y, z]) => debug.game.warp(x, y ?? debug.ground(x, z), z, 0),
      [x, y, z],
    );
    await steps(page, 42);
    const s = await state(page);
    console.log(s.site, s.layer, s.region, ...s.position);
    return s;
  };
  const reload = async () => {
    await page.evaluate(() => debug.save());
    const before = await state(page);
    await page.reload();
    await ready(page);
    await steps(page, 20);
    const after = await state(page);
    nearPosition(after.position, before.position, before.site);
    sameProgress(before.saved, after.saved, "reload");
    assert.equal(after.region, before.region);
    console.log("reload", after.layer, after.site, ...after.position);
    return after;
  };
  const tapLayer = async (l) => page.tap('[data-layer="' + l + '"]');
  const map = async (layer) => {
    await page.tap("#map");
    await page.tap("#wayFast");
    assert.equal(
      await page
        .locator('#layerNav [aria-pressed="true"]')
        .getAttribute("data-layer"),
      layer,
    );
    assert.match(await page.innerText("#title"), / m/);
  };
  const go = async (layer, id) => {
    await tapLayer(layer);
    await page.tap('[id="' + id + '"]');
    assert(!(await page.locator("dialog").isVisible()));
    await steps(page, 45);
    const s = await state(page);
    assert.equal(s.layer, layer);
    console.log("atlas", layer, id, ...s.position);
    return s;
  };
  const previous = await state(page);
  assert(
    previous.saved.visits.includes("windstars.base.trail.quay") &&
      previous.saved.stars.length === 3,
  );
  assert(await page.evaluate(() => debug.game.valley.opened));
  console.log("PASS inherited seven-site schema 2 + gate + stars");
  const bad = await page.evaluate(() =>
    debug.world.markers
      .map((m) => {
        const { world } = debug,
          slot = world.locate(m.at, 0);
        return [
          m.title,
          slot.layer,
          world.restore(slot)?.toArray(),
          !!world.restore({ ...slot, layer: m.layer === "L0" ? "L-1" : "L0" }),
        ];
      })
      .filter(([, , p, wrong]) => !p || wrong),
  );
  assert.deepEqual(bad, []);
  console.log(
    "PASS all landmark floors clear and all wrong-layer records rejected",
  );
  await warp(61, null, 120);
  await snap(page, "strata-lane");
  await map("L0");
  await snap(page, "strata-surface-map");
  await page.tap("#close");
  await warp(61, 6.36, 116);
  await snap(page, "strata-house");
  await walk(page, "w", "z", 114);
  await page.tap("#F");
  await steps(page, 43);
  await walk(page, "w", "z", 110.4);
  await walk(page, "d", "x", 64.68);
  await walk(page, "w", "z", 102.61);
  await walk(page, "a", "x", 59.1);
  await page.tap("#F");
  await steps(page, 48);
  const loft = await reload();
  assert.equal(loft.site, "听风楼 · 二层");
  assert(loft.saved.quests.includes("windstars.base.hearth.beacon"));
  await snap(page, "strata-loft");
  await warp(-144, null, -90);
  const pine = await state(page);
  assert.equal(pine.layer, "L0");
  assert(
    pine.saved.visits.includes(base + "pine") &&
      !pine.saved.visits.includes(base + "crystal"),
  );
  await warp(-144, -26, -198);
  await map("L-2");
  await snap(page, "strata-deep-map");
  await page.tap("#close");
  await warp(-144, -9.7, -90);
  const mine = await state(page);
  assert.equal(mine.layer, "L-1");
  await map("L-1");
  for (const id of ["L-2", "L-1", "L0", "L+1", "L+2"]) {
    await tapLayer(id);
    assert.equal(
      await page.locator('[id="' + base + 'crystal"]').count(),
      +(id === "L-1"),
    );
  }
  await page.tap("#locate");
  assert(await page.locator('[id="' + base + 'crystal"]').isVisible());
  await snap(page, "strata-mine-map");
  await page.tap("#close");
  await install(page, "updates/" + pack + "-0.3.1.wind.json");
  await steps(page, 40);
  const active = await state(page);
  assert(active.packs.includes(pack + "@0.3.1"));
  sameProgress(active.saved, mine.saved, "install");
  nearPosition(active.position, mine.position, "mine after install");
  console.log(
    "PASS install from file while underground, persisted progress",
    active.points,
  );
  await map("L-1");
  await tapLayer("L+2");
  await snap(page, "strata-sky-map");
  const spire = await go("L+2", sky);
  nearPosition(spire.position, [-144, 109, -90], "spire");
  await snap(page, "strata-spire");
  await reload();
  await map("L+2");
  const surface = await go("L0", base + "pine");
  nearPosition(surface.position, pine.position, "pine");
  await map("L0");
  const below = await go("L-1", base + "crystal");
  nearPosition(below.position, mine.position, "gallery");
  await map("L-1");
  await go("L-2", base + "vault");
  await reload();
  await menu(page);
  await row(page, pack).locator('[data-action="remove"]').tap();
  await confirmReload(page);
  await steps(page, 40);
  const reverted = await state(page);
  assert.equal(reverted.packs.length, 0);
  assert(!reverted.points.includes(sky) && reverted.saved.visits.includes(sky));
  assert.equal(reverted.site, "星泉密殿");
  sameProgress(reverted.saved, mine.saved, "remove");
  console.log(
    "PASS uninstall, hidden vault reload, preserved pack visits and permanent progress",
  );
  await warp(-144, -27.65, -161);
  await steps(page, 130);
  const lake = await reload();
  assert.equal(lake.site, "潜星水道");
  assert(await page.evaluate(() => debug.game.swim));
  console.log("PASS deep lake buoyancy after reloading underwater");
});
