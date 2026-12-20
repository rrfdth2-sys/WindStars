// Short readback diagnostic only, not an FPS estimate or an Android benchmark.
import { withBrowser, manual, ready } from "./browser.mjs";
import assert from "node:assert/strict";
await withBrowser(
  async (page, context) => {
    await manual(page);
    await page.goto("/");
    await ready(page);
    const debugSession = await context.newCDPSession(page);
    const gpu = await page.evaluate(() => {
      const gl = debug.renderer.getContext(),
        e = gl.getExtension("WEBGL_debug_renderer_info");
      return e
        ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL)
        : gl.getParameter(gl.RENDERER);
    });
    console.log(
      JSON.stringify({
        gpu,
        viewport: [640, 360],
        touchEmulation: true,
        notes:
          "3 samples per pose and quality; 1 warmup. Shared CPU worker incl. concurrent capture, JS heap only. 6 physics substeps + WebGL full frame + 1px readPixels barrier per sample. NOT Android/FPS/GPU-memory.",
      }),
    );
    let id = 0;
    for (const quality of [0, 1, 2]) {
      for (const [name, actor] of [
        ["impact", [28, -0.63, 15]],
        ["vault", [22, -8.88, 24.5]],
      ]) {
        await page.evaluate(
          ({ actor, quality }) => {
            const el = (k) => document.getElementById(k);
            el("adaptive").checked = false;
            el("flow").checked = false;
            el("sun").value = 9.1;
            el("sun").dispatchEvent(new Event("input"));
            el("quality").selectedIndex = quality;
            for (const id of ["adaptive", "quality"])
              el(id).dispatchEvent(new Event("change"));
            debug.game.warp(...actor, 0);
          },
          { actor, quality },
        );
        const frames = [];
        for (let n = 0; n < 4; n++) {
          const row = await page.evaluate((i) => {
            const { renderer: r, cascades, school, optics, camera } = debug;
            const gl = r.getContext(),
              pixel = new Uint8Array(4),
              now = performance.now();
            tick(1e7 + i * 100);
            gl.readPixels(1, 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
            const ms = performance.now() - now;
            if (
              gl.isContextLost() ||
              !r.info.render.calls ||
              !Number.isFinite(ms)
            )
              throw Error("render failed");
            return {
              ms: +ms.toFixed(2),
              width: gl.drawingBufferWidth,
              height: gl.drawingBufferHeight,
              calls: r.info.render.calls,
              triangles: r.info.render.triangles,
              points: r.info.render.points,
              geometry: r.info.memory.geometries,
              textures: r.info.memory.textures,
              eye: camera.position.toArray().map((v) => +v.toFixed(2)),
              spray: cascades.stats.particles,
              silt: optics.stats.particles,
              body: optics.stats.body,
              fish: school.stats.fish,
              rays: school.stats.rays,
              plants: school.stats.plants,
            };
          }, id++);
          if (n) frames.push(row);
        }
        const heap = await debugSession.send("Runtime.getHeapUsage");
        console.log(
          JSON.stringify({
            name,
            quality,
            jsHeapUsed: heap.usedSize,
            jsHeapTotal: heap.totalSize,
            medianReadbackMs: frames.map((f) => f.ms).sort((a, b) => a - b)[1],
            frames,
          }),
        );
        assert(
          frames.every(
            (f) =>
              f.ms > 0 &&
              f.calls > 2 &&
              (name === "impact" ? f.spray > 0 : f.silt > 0),
          ),
        );
      }
    }
    console.log(
      "PASS three quality levels, two test poses; mobile device not tested",
    );
  },
  {
    viewport: { width: 640, height: 360 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  },
);
