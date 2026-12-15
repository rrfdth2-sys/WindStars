// F05 production browser branch only. The page receives trusted touch and
// mobile text input, not game commands. Inspect DOM/UI/slot effects only.
import assert from "node:assert/strict";
export default async function index({ page, log, snap, touch, persist }) {
  const tap = (selector) => page.locator(selector).tap({ timeout: 45000 });
  const ver = async (selector) => page.locator(selector).innerText();
  const box = async (selector) => {
    const b = await page.locator(selector).boundingBox();
    assert(b, selector);
    return b;
  };
  const text = async (selector, query) => {
    await tap(selector);
    await page.keyboard.press("Control+A");
    await page.keyboard.press("Backspace");
    if (query) await page.keyboard.insertText(query);
  };
  const entries = () =>
    page
      .locator("[data-poi]")
      .evaluateAll((items) => items.map((n) => n.getAttribute("data-poi")));
  const trace = await page.evaluateHandle(() => {
    const events = [];
    for (const type of ["pointerdown", "pointerup", "input"])
      document.addEventListener(
        type,
        (e) => {
          const t = e.target.closest("button,input,canvas") || e.target;
          events.push([
            type,
            t.id || t.dataset.layer || t.dataset.poi || "",
            e.pointerType,
            Math.round(e.timeStamp),
            e.isTrusted,
          ]);
        },
        { capture: true, passive: true },
      );
    return events;
  });
  try {
    await tap("#map");
    await snap("default");
    await tap("#chartIndex");
    await snap("directory");
    const groups = (log.groups = {});
    for (const layer of ["L0", "L-1", "L-2", "L+1", "L+2"]) {
      await tap('[data-layer="' + layer + '"]');
      groups[layer] = await entries();
      assert(groups[layer].length > 0);
    }
    const all = Object.values(groups).flat();
    // F05c's production-only tributary registration defect is the negative
    // control. Never draw or count an unbound S4 body as an active waterway.
    const dryControl = process.env.WS_ATLAS_DRY_CONTROL === "1";
    log.water = {
      mode: dryControl
        ? "F05c dry negative: water admission HOLD"
        : "live tributary required",
      total: all.length,
      ids: all.filter((id) => id.startsWith("atlas/water/")),
    };
    assert.equal(new Set(all).size, all.length);
    assert.equal(
      log.water.ids.includes("atlas/water/creekwind-brook"),
      !dryControl,
      "actual S4 binding differs from requested test scope",
    );
    assert.equal(log.water.ids.length, dryControl ? 10 : 11);
    assert.equal(all.length, dryControl ? 69 : 70);
    await tap('[data-layer="L0"]');
    assert.equal(
      groups.L0.filter((s) => s.startsWith("atlas/creekwind/foundation/"))
        .length,
      2,
    );
    await text("#poiSearch", "溪风木桥");
    const bridges = (log.bridges = await entries());
    assert.equal(bridges.length, 1);
    await tap('[data-poi="' + bridges[0] + '"]');
    assert.match(await ver("#poiCard"), /溪风木桥/);
    assert.equal(
      await page.locator("#poiTravel").count(),
      0,
      "a bridge is NOT a teleport",
    );
    await snap("bridge");
    await text("#poiSearch", "风语草原");
    await tap('[data-poi="windstars.base.site.meadow"]');
    await tap("#poiTravel");
    assert.equal(
      (log.inspected = await page.evaluate(() => document.activeElement?.id)),
      "site-0",
    );
    assert(await page.locator("dialog").isVisible());
    await tap("#chartIndex");
    await tap('[data-layer="L-1"]');
    await tap('[data-poi="windstars.base.network.ore-lift-0"]');
    assert(await page.locator("#poiTravel").isDisabled());
    await tap('[data-layer="L0"]');
    await tap("#chartBase");
    await tap("#poiNew");
    const a = await box("#atlas");
    const at = (u, v) => ({ x: a.x + a.width * u, y: a.y + a.height * v });
    const pin = async (u, v) => {
      const p = at(u, v);
      await page.touchscreen.tap(p.x, p.y);
    };
    await pin(0.009, 0.3);
    assert.match((log.outside = await ver("#poiCard")), /边界外/);
    await touch("touchStart", at(0.5, 0.5));
    await touch("touchMove", at(0.62, 0.59));
    await touch("touchEnd");
    assert(!(await page.locator("#poiName").count()));
    await tap("#chartFocus");
    await pin(0.59, 0.55);
    assert(await page.locator("#poiName").isVisible());
    log.form = await ver("#poiCard");
    await text("#poiName", "<b>星</b>");
    await tap("#poiSave");
    assert.equal(await page.locator("#poiCard b").count(), 0);
    assert((await ver("#poiCard")).includes("<b>星</b>"));
    await tap("#poiEdit");
    await text("#poiName", "溪湾营地");
    await tap("#poiSave");
    assert.equal(
      (await entries()).filter((id) => id.startsWith("local/")).length,
      1,
    );
    const before = (log.detail = await ver("#poiCard"));
    assert.match(before, /溪湾营地/);
    await snap("pin");
    await tap("#poiTrack");
    await page.waitForFunction(
      () => document.querySelector("#route")?.textContent.includes("溪湾营地"),
      undefined,
      { timeout: 35000 },
    );
    log.hud = await ver("#route");
    assert.match(log.hud, /直线/);
    await snap("tracking");
    await tap("#map");
    await tap("#chartIndex");
    await tap('[data-layer="L-2"]');
    assert(!(await entries()).some((id) => id.startsWith("local/")));
    await tap('[data-layer="L0"]');
    assert.equal(await ver("#poiTrack"), "取消追踪");
    await tap("#poiTrack");
    await tap("#poiRemove");
    assert.deepEqual(await entries(), groups.L0);
    await tap("#wayNavigate");
    log.layouts = [];
    for (const [width, height] of [
      [667, 375],
      [568, 320],
      [393, 852],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction(
        ([w, h]) => window.innerWidth === w && window.innerHeight === h,
        [width, height],
      );
      const layout = await page.evaluate(() => {
        const rect = (q) =>
          document.querySelector(q).getBoundingClientRect().toJSON();
        const map = rect("#atlas"),
          toolbar = rect("#wayControls"),
          all = [
            ...document.querySelectorAll(
              "#wayControls button, #layerNav button, #close",
            ),
          ].map((n) => n.getBoundingClientRect());
        return {
          width: innerWidth,
          height: innerHeight,
          map,
          toolbar,
          hidden: all.filter(
            (b) =>
              b.left < 0 ||
              b.right > innerWidth ||
              b.bottom > innerHeight ||
              b.top < 0 ||
              b.width < 43.9 ||
              b.height < 43.9,
          ).length,
          overlap: all.filter(
            (b) =>
              b.left < map.right &&
              b.right > map.left &&
              b.top < map.bottom &&
              b.bottom > map.top,
          ).length,
        };
      });
      log.layouts.push(layout);
      if (width === 568) await snap("compact");
      assert.equal(layout.hidden, 0, JSON.stringify(layout));
      assert.equal(layout.overlap, 0, JSON.stringify(layout));
      assert(layout.map.bottom < height && layout.map.width >= 220);
      await tap("#chartIn");
      await tap("#chartBase");
    }
    await tap("#close");
    const end = (log.end = await persist());
    assert.equal(end.region, log.position.region);
    assert.equal(end.layer, log.position.layer);
    assert(!/溪湾营地/.test(await ver("#route")));
    log.displacement = Math.hypot(
      ...end.xyz.map((n, i) => n - log.position.xyz[i]),
    );
    assert(log.displacement < 0.05);
  } finally {
    log.input = await trace.jsonValue();
  }
  assert(log.input.length > 10 && log.input.every((e) => e.at(-1)));
}
