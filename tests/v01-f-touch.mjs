// Scaled touch screen, native Chromium trusted input. No DOM dispatch/click fallbacks.
// Real F03 project, no private models needed to exercise this input path.
import { strict as assert } from "node:assert";
import { cfg, d, save, sha } from "./v01-f-bridge.mjs";
import { withBrowser } from "./browser.mjs";
import { pilot } from "./network-controls.mjs";
const r = {
  schema: "windstars.v01.chart.touch.1",
  district: sha([d]),
  mode: "Chromium CDP touch, real chart paint in controlled WebGL host; no Android claim",
  status: "HOLD",
  admission: "HOLD",
  android: "NOT RUN",
  gestures: [],
  controls: [],
};
try {
  await withBrowser(async (page, context, _, browser) => {
    r.browser = browser.version();
    await page.addInitScript((cfg) => {
      sessionStorage.setItem("windstars.studio.trial.2", JSON.stringify(cfg));
      localStorage.setItem("windstars.save.2", "no-host-write");
    }, cfg);
    const p = await pilot(page, {
      url: "/?studio=2",
      start: [cfg.start[0], cfg.start[2]],
    });
    await p.drive(35);
    const at = await p.state();
    await page.tap("#map");
    const box = async (id) => {
      const b = await page.locator("#" + id).boundingBox();
      assert(b);
      return b;
    };
    const cdp = await context.newCDPSession(page),
      atlas = await box("atlas"),
      zoom = await box("chartIn");
    r.viewport = page.viewportSize();
    const event = async (type, b, x = 0.5, y = 0.5) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: b
          ? [{ x: b.x + b.width * x, y: b.y + b.height * y, id: 7 }]
          : [],
      });
    await page.locator("#atlas").evaluate((el) => {
      const ctx = el.getContext("2d"),
        paint = ctx.drawImage,
        draws = [],
        log = [];
      const record = (e) => {
        if (
          ["atlas", "chartIn", "chartAll", "chartOut", "chartBase"].includes(
            e.target.id,
          )
        )
          log.push({
            t: Math.round(e.timeStamp),
            k: e.type,
            where: e.target.id,
            kind: e.pointerType ?? null,
            id: e.pointerId ?? null,
            trusted: e.isTrusted,
          });
      };
      const events = [
        "pointerdown",
        "pointerup",
        "pointercancel",
        "click",
        "lostpointercapture",
      ];
      for (const e of events) document.addEventListener(e, record, true);
      ctx.drawImage = function (source, ...args) {
        if (source.width === 510 && source.height === 510) {
          const { a, e, f } = ctx.getTransform();
          draws.push([a, e, f]);
        }
        return paint.call(this, source, ...args);
      };
      window.gateview = {
        draws,
        log,
        release() {
          ctx.drawImage = paint;
          for (const e of events) document.removeEventListener(e, record, true);
        },
      };
    });
    const state = () =>
      page.evaluate(() => ({
        n: gateview.draws.length,
        m: gateview.draws.at(-1),
        events: gateview.log.length,
      }));
    const reset = async () => {
      await page.locator("#chartAll").click();
      const u = await state();
      assert(Math.abs(u.m[0] - (2 * 466) / 628) < 0.001);
      return u;
    };
    const waitFrames = () =>
      page.evaluate(
        () =>
          new Promise((res) =>
            requestAnimationFrame(() => requestAnimationFrame(() => res(0))),
          ),
      );
    const swipe = async () => {
      await event("touchStart", atlas, 0.8, 0.63);
      await event("touchMove", atlas, 0.62, 0.55);
      await event("touchMove", atlas, 0.44, 0.48);
      await event("touchEnd");
    };
    for (const delay of [
      0, 0, 60, 90, 125, 130, 140, 185, 240, 310, 420, 670,
    ]) {
      const base = await reset();
      await swipe();
      const pan = await state();
      assert(Math.abs(base.m[1] - pan.m[1]) > 20, "no atlas pan");
      if (delay)
        await page.waitForFunction(
          (ms) => performance.now() - gateview.log.at(-1).t >= ms,
          delay,
          { polling: 8, timeout: 4000 },
        );
      await event("touchStart", zoom);
      await event("touchEnd");
      await waitFrames();
      const end = await state();
      const logs = await page.evaluate(
        (n) => gateview.log.slice(n),
        base.events,
      );
      assert(logs.length && logs.every((e) => e.trusted));
      const flag = (where, k) =>
        logs.filter((e) => e.where === where && e.k === k);
      const downs = flag("chartIn", "pointerdown"),
        ups = flag("chartIn", "pointerup"),
        slide = flag("atlas", "pointerup");
      assert.equal(downs.length * ups.length * slide.length, 1);
      assert.equal(downs[0].id, ups[0].id);
      assert.equal(downs[0].kind, "touch");
      const dt = downs[0].t - slide[0].t;
      const scale = end.m[0] / pan.m[0];
      r.gestures.push({
        requestedMs: delay,
        dt,
        clicks: flag("chartIn", "click").length,
        draws: end.n - pan.n,
        scale,
        ok: end.n - pan.n === 1 && Math.abs(scale - 1.5) < 0.001,
      });
    }
    // Native cancels, travel off the button and back, keyboard and mouse must all remain correct.
    const input = async (name, delta, action) => {
      const a = await reset();
      await action();
      await waitFrames();
      const b = await state();
      const seq = await page.evaluate((n) => gateview.log.slice(n), a.events);
      assert(seq.length && seq.every((e) => e.trusted));
      const scale = b.m[0] / a.m[0];
      r.controls.push({
        name,
        draws: b.n - a.n,
        scale,
        events: seq.map((e) => e.k),
        ok: b.n - a.n === delta && Math.abs(scale - (delta ? 1.5 : 1)) < 0.001,
      });
    };
    const tap = async () => {
      await event("touchStart", zoom);
      await event("touchEnd");
    };
    await input("plain touch", 1, tap);
    await input("cancel", 0, async () => {
      await event("touchStart", zoom);
      await event("touchCancel");
    });
    await input("release outside", 0, async () => {
      await event("touchStart", zoom);
      await event("touchMove", zoom, -0.55);
      await event("touchEnd");
    });
    await input("travel then return", 0, async () => {
      await event("touchStart", zoom);
      await event("touchMove", zoom, -0.55);
      await event("touchMove", zoom, 0.5);
      await event("touchEnd");
    });
    await input("mouse", 1, () => page.locator("#chartIn").click());
    for (const key of ["Enter", "Space"])
      await input(key, 1, () => page.locator("#chartIn").press(key));
    // Inspect the actual atlas transform and disabled state after each tap.
    // Use raw touch on the disabled max button as well: no Playwright auto-wait.
    const base = await reset();
    const actions = [
      ["chartBase", 2],
      ["chartIn", 3],
      ["chartIn", 4.5],
      ["chartIn", 6.75],
      ["chartIn", 10.125],
      ["chartIn", 12],
      ["chartIn", 12, 0],
      ["chartOut", 8.04],
      ["chartAll", base.m[0]],
      ["chartOut", base.m[0], 0],
    ];
    r.sequence = [];
    for (const [id, expected, count = 1] of actions) {
      const b = await box(id);
      const before = await state();
      await event("touchStart", b);
      assert.equal((await state()).n, before.n, "must not activate on press");
      await event("touchEnd");
      await waitFrames();
      const after = await state();
      r.sequence.push([id, after.m[0], after.n - before.n]);
      assert(Math.abs(after.m[0] - expected) < 0.001, id + " scale");
      assert.equal(after.n - before.n, count, id + " replays");
    }
    await reset();
    await page.evaluate(() => gateview.release());
    await cdp.detach();
    await page.tap("#close");
    assert.deepEqual((await p.state()).xyz, at.xyz);
    assert(
      await page.evaluate(
        () => localStorage.getItem("windstars.save.2") === "no-host-write",
      ),
    );
    r.stationary = true;
    r.misses = r.gestures.filter((g) => !g.ok).length;
    r.negativeFailures = r.controls.filter((g) => !g.ok).map((g) => g.name);
    r.under160ms = r.gestures.filter((g) => g.dt >= 0 && g.dt <= 160).length;
    assert(r.under160ms >= 3);
    assert.equal(r.misses, 0);
    assert.deepEqual(r.negativeFailures, []);
  });
  r.status = "PASS isolated host touch only";
} catch (e) {
  r.failure = e.message.split("\n")[0];
  throw e;
} finally {
  save("gestures", r);
  console.log(
    r.status,
    r.misses,
    r.negativeFailures,
    r.gestures.map((g) => [g.dt, g.clicks, g.draws]),
  );
}
