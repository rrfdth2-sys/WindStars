// Extra lane of the existing private F05 production harness. Do not change the
// world clock, wrap the renderer or inject input into the game. All coordinates
// come from the visible controls; input is issued by the browser touch device.
import assert from "node:assert/strict";

export default async function mapTouch({ page, log, cdp, snap, persist }) {
  const tap = (sel) => page.tap(sel, { timeout: 45000 });
  const box = async (sel) => {
    const b = await page.locator(sel).boundingBox();
    assert(b, sel + " not visible");
    return b;
  };
  const trace = await page.evaluateHandle(() => {
    const events = [];
    for (const name of [
      "pointerdown",
      "pointerup",
      "pointermove",
      "pointercancel",
      "click",
    ])
      document.addEventListener(
        name,
        (e) => {
          const t = e.target.closest("button,canvas,#stick") ?? e.target;
          events.push([
            name,
            t.id || t.dataset?.layer || "",
            e.pointerId,
            e.pointerType,
            Math.round(e.clientX * 100) / 100,
            Math.round(e.clientY * 100) / 100,
            Math.round(e.timeStamp),
            e.isTrusted,
          ]);
        },
        { capture: true, passive: true },
      );
    return events;
  });
  const gesture = async (type, b, ...pts) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: pts.map(([x, y], i) => ({
        x: b.x + x * b.width,
        y: b.y + y * b.height,
        id: i + 1,
      })),
    });
  const pan = async (b, dx = 0.08, dy = 0.07) => {
    await gesture("touchStart", b, [0.45, 0.45]);
    await gesture("touchMove", b, [0.45 + dx, 0.45 + dy]);
    await gesture("touchEnd", b);
  };
  const pinch = async (b) => {
    await gesture("touchStart", b, [0.4, 0.43], [0.6, 0.43]);
    await gesture("touchMove", b, [0.36, 0.46], [0.64, 0.46]);
    await gesture("touchMove", b, [0.32, 0.5], [0.68, 0.5]);
    await gesture("touchEnd", b);
  };
  // Copy to a 1:1 detached canvas. Reading back directly from the map canvas
  // can change subsequent anti-alias decisions on the production WebView path.
  const pixels = async (sel, ink) =>
    page.locator(sel).evaluate(async (el, ink) => {
      const dst = document.createElement("canvas");
      dst.width = el.width;
      dst.height = el.height;
      const c = dst.getContext("2d", { willReadFrequently: true });
      c.drawImage(el, 0, 0);
      const rgba = c.getImageData(0, 0, dst.width, dst.height).data;
      const hash = Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", rgba)),
      )
        .map((x) => x.toString(16).padStart(2, "0"))
        .join("");
      if (!ink) return { hash };
      let x = 0,
        y = 0,
        n = 0;
      for (let i = 0; i < rgba.length; i += 4)
        if (
          rgba[i] === ink[0] &&
          rgba[i + 1] === ink[1] &&
          rgba[i + 2] === ink[2]
        ) {
          x += ((i / 4) % dst.width) + 0.5;
          y += Math.floor(i / 4 / dst.width) + 0.5;
          n++;
        }
      return { hash, n, point: n ? [x / n, y / n] : null };
    }, ink);
  const check = (a, b, tol, reason) => {
    const error = Math.hypot(a[0] - b[0], a[1] - b[1]);
    assert(error <= tol, JSON.stringify({ reason, a, b, error, tol }));
    return error;
  };
  const hasDialog = () => page.locator("dialog").isVisible();
  const chart = () => pixels("#atlas", [255, 130, 110]);
  const radar = () => pixels("#radar", [36, 69, 102]);
  // The live HUD follows Rapier and can move by fractional source pixels as the
  // character settles. Check both the user and terrain instead of accepting a
  // changed map merely because the user arrow happens to be centred.
  const hud = () =>
    page.locator("#radar").evaluateHandle((el) => {
      const dst = document.createElement("canvas");
      dst.width = el.width;
      dst.height = el.height;
      const c = dst.getContext("2d", { willReadFrequently: true });
      c.drawImage(el, 0, 0);
      return c.getImageData(0, 0, dst.width, dst.height).data;
    });
  let before;
  const sameHUD = async (name, probe) => {
    check(probe.point, log.radar.initial.point, 1, name);
    const now = await hud();
    const meanAbsRGB = await now.evaluate(
      (a, b) =>
        a.reduce((t, v, i) => t + Math.abs(v - b[i]), 0) / (280 * 280 * 3),
      before,
    );
    await now.dispose();
    log.radar[name] = meanAbsRGB;
    assert(meanAbsRGB < 0.25, name + " pixels Δ " + meanAbsRGB);
  };
  const hash = async () => (await pixels("#atlas")).hash;
  try {
    const mini = await box("#radar"),
      stick = await box("#stick");
    const initial = await radar();
    log.radar = { mini, initial };
    before = await hud();
    assert(initial.n > 40 && mini.y + mini.height + 22 < stick.y);
    await pan(mini, 0.13, 0.08);
    const dragged = (log.radar.dragged = await radar());
    log.radar.panErrorPx = check(
      dragged.point,
      [initial.point[0] + 280 * 0.13, initial.point[1] + 280 * 0.08],
      4,
      "radar pan",
    );
    assert(!(await hasDialog()));
    const reset = (log.radar.resetButton = await box("#radarCenter"));
    assert(
      Math.min(reset.width, reset.height) >= 44 &&
        reset.y + reset.height < stick.y,
    );
    await snap("radar-browse");
    await tap("#radarCenter");
    assert(await page.locator("#radarCenter").isHidden());
    const home = (log.radar.home = await radar());
    await sameHUD("recenter", home);
    await pinch(mini);
    assert(!(await hasDialog()));
    const zoom = (log.radar.pinch = await radar());
    assert.notEqual(zoom.hash, initial.hash);
    log.radar.anchorErrorPx = check(
      zoom.point,
      [initial.point[0], initial.point[1] + 0.07 * 280 * 1.8],
      5,
      "off-axis mini pinch",
    );
    await tap("#radarCenter");
    await gesture("touchStart", mini, [0.5, 0.5]);
    await gesture("touchCancel", mini);
    assert(!(await hasDialog()));
    await sameHUD("cancel", await radar());
    // Neither the left-thumb stick nor an action button counts as a second
    // finger on the radar. Prove actual pointer ownership at the same instant,
    // with the stationary thumb held, and then release via touchCancel.
    const paired = (log.paired = []);
    for (const control of ["stick", "attack"]) {
      const b = await box("#" + control);
      const thumb = {
        x: b.x + (control === "stick" ? 55 : b.width / 2),
        y: b.y + (control === "stick" ? 55 : b.height / 2),
        id: 1,
      };
      const browse = (dx) => ({
        x: mini.x + mini.width * (0.38 + dx),
        y: mini.y + 0.41 * mini.height,
        id: 2,
      });
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [thumb, browse(0)],
      });
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [thumb, browse(0.17)],
      });
      const capture = await trace.evaluate(
        (events, id) =>
          events
            .filter((e) => e[0] === "pointerdown")
            .slice(-2)
            .map(([_, key, pointer]) => ({
              key,
              active: document
                .getElementById(key === id ? id : "map")
                .hasPointerCapture(pointer),
            })),
        control,
      );
      await gesture("touchCancel", mini);
      const position = (await radar()).point;
      const delta = check(
        position,
        [initial.point[0] + 0.17 * 280, initial.point[1]],
        4,
        control + " concurrent radar pan",
      );
      paired.push({ control, capture, delta });
      assert(
        capture.length === 2 &&
          capture[0].active &&
          capture[0].key === control &&
          capture[1].active,
      );
      assert(!(await hasDialog()));
      await tap("#radarCenter");
    }
    await before.dispose();
    console.log("HUD follow, pan, pinch, reset and cancellation verified");
    await tap("#map");
    assert(await hasDialog());
    const b = (log.atlas = await box("#atlas"));
    assert(b.width >= 285 && b.x + b.width < 844 && b.y + b.height <= 390);
    await tap("#chartFocus");
    const focus = (log.focus = await chart());
    check(focus.point, [510, 510], 1, "player location");
    await pan(b, 0.04, 0.04);
    const p = (log.pan = await chart());
    log.panErrorPx = check(p.point, [550.8, 550.8], 3, "world pan");
    await pinch(b);
    const z = (log.pinch = await chart());
    log.anchorErrorPx = check(
      z.point,
      [510 + (p.point[0] - 510) * 1.8, 510 + (p.point[1] - 0.43 * 1020) * 1.8],
      4,
      "world moving-midpoint pinch",
    );
    assert(await hasDialog());
    await snap("anchored-zoom");
    await gesture("touchStart", b, [0.5, 0.5]);
    await gesture("touchCancel", b);
    assert.equal(await hash(), z.hash);
    const layers = (log.layers = []);
    for (const layer of ["L-1", "L-2", "L+1", "L+2"]) {
      await tap('[data-layer="' + layer + '"]');
      assert(await page.locator("#chartFocus").isDisabled());
      const layerBox = await box("#atlas");
      const base = await hash();
      await pan(layerBox);
      const moved = await hash();
      await pinch(layerBox);
      const zoomed = await hash();
      assert.equal(
        new Set([base, moved, zoomed]).size,
        3,
        layer + " no visible change",
      );
      await tap("#wayFast");
      assert.equal(
        await page
          .locator('[data-layer="' + layer + '"]')
          .getAttribute("aria-pressed"),
        "true",
      );
      await tap("#wayNavigate");
      const restored = await hash();
      layers.push({ layer, base, moved, zoomed, restored });
      assert.equal(restored, zoomed, "viewport changed when switching modes");
    }
    await tap('[data-layer="L0"]');
    assert.equal(
      await hash(),
      z.hash,
      "return to layer must keep its own camera",
    );
    await tap("#chartAll");
    assert(await page.locator("#chartOut").isDisabled());
    await snap("whole");
    await tap("#wayFast");
    await snap("travel");
    await tap("#chartBase");
    // Real registered meadow (0,115) is unlocked by this synthetic v2 save.
    // Drag from the exact pin, retain dialog and position. A subsequent tap
    // on the pin must focus the existing button and must not itself travel.
    const t = await box("#atlas");
    await gesture("touchStart", t, [0.5, 0.5 + 115 / 510]);
    await gesture("touchMove", t, [0.63, 0.5 + 115 / 510]);
    await gesture("touchEnd", t);
    assert(await hasDialog());
    assert.notEqual(
      await page.evaluate(() => document.activeElement?.id),
      "site-0",
    );
    await tap("#chartBase");
    await page.touchscreen.tap(
      t.x + t.width * 0.5,
      t.y + t.height * (0.5 + 115 / 510),
    );
    log.focused = await page.evaluate(() => document.activeElement?.id);
    assert.equal(log.focused, "site-0");
    assert(await hasDialog());
    const locked = page.locator("#destinations button:disabled").first();
    assert(await locked.isDisabled());
    log.locked = await locked.getAttribute("id");
    await tap("#wayNavigate");
    await tap('[data-layer="L-1"]');
    await tap("#chartBase");
    const a = await box("#atlas");
    await gesture("touchStart", a, [0.44, 0.46]);
    await page.setViewportSize({ width: 393, height: 852 });
    await page.waitForFunction(() => innerWidth === 393);
    await gesture("touchEnd", a);
    assert(await hasDialog());
    log.portraitLayer = await page
      .locator('[data-layer][aria-pressed="true"]')
      .getAttribute("data-layer");
    assert.equal(
      log.portraitLayer,
      "L-1",
      "rotation retargeted a cancelled pointer",
    );
    log.portrait = await box("#atlas");
    assert(
      log.portrait.width >= 290 && log.portrait.y + log.portrait.height <= 852,
    );
    await snap("portrait");
    console.log("Atlas 5 layers, pan/pinch and rotation verified");
    // Existing adjacent fork and descent pick targets must stay distinct.
    const v = log.portrait;
    const dx = (-106 + 118) * 3.65 + 48,
      dz = (-113 + 96) * 3.65 + 11;
    const gx = 0.5 + dx / 510,
      gz = 0.5 + dz / 510;
    await gesture("touchStart", v, [gx, gz]);
    await gesture("touchMove", v, [gx + 0.08, gz + 0.04]);
    await gesture("touchEnd", v);
    assert(await hasDialog(), "drag from a guide must not start navigation");
    await tap("#chartBase");
    await page.touchscreen.tap(v.x + gx * v.width, v.y + gz * v.height);
    await page.locator("dialog").waitFor({ state: "hidden", timeout: 6000 });
    await tap("#map");
    await tap('[data-layer="L-1"]');
    log.guide = await page
      .locator('[data-way-goal][aria-pressed="true"]')
      .getAttribute("data-way-goal");
    assert(log.guide.endsWith(".fork"));
    await tap("#wayClear");
    await tap("#close");
    const end = (log.mapEnd = await persist());
    assert.equal(end.region, log.position.region);
    assert.equal(end.layer, log.position.layer);
    log.displacementXZ = Math.hypot(
      end.xyz[0] - log.position.xyz[0],
      end.xyz[2] - log.position.xyz[2],
    );
    assert(log.displacementXZ < 0.05, "inspection moved the player");
  } finally {
    log.input = await trace.jsonValue();
  }
  assert(
    log.input.every((e) => e.at(-1)),
    "untrusted event",
  );
  assert(
    log.input.filter((e) => e[0] === "pointercancel" && e[3] === "touch")
      .length >= 2,
  );
}
