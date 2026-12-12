import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { withBrowser, manual, ready, steps, snap } from "./browser.mjs";
const inn = "updates/windstars.cloudridge-inn-0.3.1.wind.json";
await withBrowser(async (page) => {
  await manual(page);
  await page.addInitScript(() => {
    if (!localStorage.getItem("wind-stars-v1"))
      localStorage.setItem(
        "wind-stars-v1",
        JSON.stringify({ open: [0, 1, 3], found: [2, 22] }),
      );
  });
  const read = () =>
    page.evaluate(() => ({
      packs: debug.packs.live,
      site: debug.world.label(debug.p),
      progress: debug.stats().found,
      open: debug.stats().open,
      letters: debug.book.data.quests,
      position: debug.p.toArray(),
      colliders: debug.phys.world.colliders.len(),
    }));
  const start = async () => {
    await ready(page);
    const state = await read();
    console.log("loaded", JSON.stringify(state));
    assert.deepEqual(state.progress, [2, 22]);
    assert.deepEqual(state.open, [0, 1, 3]);
    return state;
  };
  const menu = async () => {
    await page.tap("#settings");
    if (!(await page.locator("#content").evaluate((el) => el.open)))
      await page.tap("#content summary");
  };
  const reload = async (fn) => {
    await Promise.all([page.waitForEvent("load", { timeout: 120000 }), fn()]);
    return start();
  };
  const install = async (path) => {
    await page.setInputFiles("#packFile", path);
    await page.waitForSelector("[data-action=confirm]");
    return reload(() => page.tap("[data-action=confirm]"));
  };
  const walk = async (key, axis, target) => {
    const sign = key === "w" || key === "a" ? -1 : 1;
    await page.keyboard.down(key);
    const before = await page.evaluate(
      ([axis, target, sign]) => {
        let n = 0;
        while (n++ < 220 && sign * (target - debug.p[axis]) > 0.34)
          debug.simulate(1 / 60);
        return n;
      },
      [axis, target, sign],
    );
    await page.keyboard.up(key);
    const p = await steps(page, 48);
    console.log(
      key,
      before,
      p.x.toFixed(2),
      p.y.toFixed(2),
      p.z.toFixed(2),
      p.anim,
    );
    assert(Math.abs(p[axis] - target) < 0.45);
    return p;
  };
  await page.goto("/");
  const base = await start();
  assert(!base.packs.length);
  await page.evaluate(() => {
    if (
      debug.world.places.some(
        (p) => p.point.region.packId === "windstars.cloudridge-inn",
      )
    )
      throw Error("inn unexpectedly in base");
  });
  console.log("PASS baseline loaded and v1 preserved");
  await menu();
  const bad = JSON.parse(readFileSync(inn));
  bad["regions/west.json"] = bad["regions/west.json"].replace("银", "金");
  await page.setInputFiles("#packFile", {
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(bad)),
  });
  await page.waitForFunction(() =>
    document.querySelector("#packStatus").textContent.includes("校验失败"),
  );
  assert.equal((await read()).packs.length, 0);
  console.log("PASS rejected corrupt user file");
  const enabled = await install(inn);
  assert.deepEqual(enabled.packs, ["windstars.cloudridge-inn@0.3.1"]);
  console.log("PASS standalone inn enabled");
  await menu();
  await page.tap("[data-action=travel]");
  await steps(page, 45);
  await snap(page, "inn-arrival");
  await walk("w", "z", 97);
  await page.tap("#F");
  await steps(page, 43);
  assert(await page.evaluate(() => debug.world.places[0].house.opened));
  const lower = await walk("w", "z", 93.4);
  await snap(page, "inn-room");
  await walk("d", "x", 20.68);
  const upper = await walk("w", "z", 85.61);
  assert(Math.abs(upper.y - lower.y - 3.6) < 0.13);
  console.log("PASS in-game entry and stair without debug teleport");
  await walk("a", "x", 15.1);
  await page.tap("#F");
  await steps(page, 10);
  const onLoft = await read();
  assert(onLoft.letters.includes("windstars.cloudridge-inn.west.beacon"));
  await snap(page, "inn-loft");
  console.log("PASS letter picked up");
  const reloaded = await reload(() => page.reload());
  assert(reloaded.site.includes("二层") && reloaded.letters.length === 1);
  console.log("PASS level and quest restored");
  await menu();
  const download = page.waitForEvent("download");
  await page.tap("#exportSave");
  const d = await download;
  const exported = JSON.parse(readFileSync(await d.path(), "utf8"));
  assert.equal(
    JSON.parse(exported.payload).position.region,
    "windstars.cloudridge-inn.west",
  );
  console.log("PASS exported user backup");
  await page.tap("[data-action=remove]");
  const safe = await reload(() => page.tap("[data-action=confirm]"));
  assert(
    safe.letters.length === 1 &&
      !safe.packs.length &&
      Math.abs(safe.position[2] - 115) < 1 &&
      safe.colliders === base.colliders,
  );
  console.log("PASS missing location returns to base and removes colliders");
  await menu();
  assert((await install(inn)).letters.length === 1);
  console.log("PASS reinstall has no duplicate rewards");
});
