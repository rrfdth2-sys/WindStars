// Sample actual S4 draw geometry, Rapier stream, browser client and photo-mode
// controls; no generated imagery, no camera/actor position assignments.
import { manual, ready, withBrowser } from "./browser.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
import fs from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
const hash = (b) => createHash("sha256").update(b).digest("hex");
const read = (path) => JSON.parse(fs.readFileSync(path));
const { compile, assertReady } = await loadForge();
const { height } = await loadForge("/src/land.ts");
const baseline = read(
  process.env.V01_B24 || ".studio-build/production-probe/districts.json",
);
const ext = assertReady(
  compile(
    read(process.env.V01_RECIPE || "studio/examples/creekwind-boundary.json"),
  ),
);
const receipt = {
  label:
    "Parameterised S4 tributary, browser WebGL photo mode. Not a W11, mobile hardware, walking or art approval.",
  B24: "9f32f9c7f71ad661cac8a64403fdf3426cf46636",
  orig: hash(JSON.stringify(baseline)),
  fixture: hash(JSON.stringify(ext)),
  runtime: Object.fromEntries(
    [
      "src/cartography/active.ts",
      "src/world/scenery.ts",
      "src/cartography/water/map.ts",
      "src/cartography/water/field.ts",
      "src/sky.ts",
      "src/water/tributary.ts",
    ].map((p) => [p, hash(fs.readFileSync(p))]),
  ),
  result: "HOLD",
  art: "HOLD",
  W11: "NOT RUN",
  Android: "NOT RUN",
  views: [],
};
assert.equal(
  receipt.orig,
  "928ce5750be753d9886bc13ffe125608511c950004550ea55b5514970ea1b080",
);
const save = () =>
  fs.writeFileSync(
    process.env.V01_VIEW_REPORT || "checks/v01-c/view.json",
    JSON.stringify(receipt, null, 2) + "\n",
  );
const cfg = {
  id: "windstars-underground-review",
  districts: [...baseline, ...ext],
  start: [240, height(240, 132), 132, "L0"],
  weather: 0,
  hour: 10.5,
};
save();
try {
  await withBrowser(
    async (page) => {
      page.setDefaultTimeout(180000);
      await manual(page);
      await page.addInitScript((cfg) => {
        sessionStorage.setItem("windstars.studio.trial.2", JSON.stringify(cfg));
        localStorage.setItem("windstars.save.2", "b24-guard");
      }, cfg);
      await page.goto("/?studio=2");
      await ready(page);
      receipt.rays = await page.evaluate(async () => {
        const T = await import("/node_modules/three/build/three.module.js");
        const { waters: w, scene, p, phys } = debug;
        const mesh = scene.getObjectByName("s4/lake-and-river");
        const rows = {
          geometry: mesh.geometry.userData.s4,
          actualTriangles: mesh.geometry.index.count / 3,
          drawOwner: scene.getObjectsByProperty("name", "s4/lake-and-river")
            .length,
          wetLines: 0,
          bedRays: 0,
          misses: 0,
          stacked: 0,
          dryHits: 0,
          port: [],
          maxY_m: 0,
          maxBed_m: 0,
          maxGridError_m: 0,
          failures: [],
        };
        const r = new T.Raycaster(),
          down = new T.Vector3(0, -1, 0),
          [body] = w.exterior;
        function probe(x, z, port = false) {
          const q = w.surface(x, z);
          if (!q) throw Error("unexpected dry sample " + [x, z]);
          const origin = new T.Vector3(x, q.surfaceY + 2, z);
          r.set(origin, down);
          const hits = r.intersectObject(mesh).map((hit) => hit.point.y);
          const hit = hits[0];
          if (!hits.length) rows.misses++;
          if (hits.some((y) => Math.abs(y - hit) > 0.00001)) rows.stacked++;
          const error = Math.abs((hit ?? 1000) - q.surfaceY);
          rows.maxY_m = Math.max(rows.maxY_m, error);
          rows.wetLines++;
          phys.stream(origin);
          const bed = origin.y - phys.ray(origin, down, 10),
            gap = Math.abs(bed - q.bedY);
          rows.maxBed_m = Math.max(rows.maxBed_m, gap);
          rows.bedRays++;
          if ((gap > 0.01 || error > 0.05) && rows.failures.length < 10)
            rows.failures.push({
              x,
              z,
              y: q.surfaceY,
              hit,
              bed: q.bedY,
              physical: bed,
            });
          if (port)
            rows.port.push({
              x,
              z,
              drawY: hit,
              surfaceY: q.surfaceY,
              physicalBed: bed,
              bed: q.bedY,
              owner: q.body.id,
            });
        }
        for (let i = 1; i < body.points.length; i++) {
          const [x, , z] = body.points[i - 1],
            [a, , b] = body.points[i],
            n = Math.ceil(Math.hypot(a - x, b - z) * 4);
          for (let j = i === 1 ? 0 : 1; j <= n; j++) {
            const t = j / n;
            probe(x + t * (a - x), z + t * (b - z));
          }
        }
        for (const dx of [-0.2, -0.001, 0, 0.001, 0.2])
          for (let i = -19; i <= 19; i++)
            probe(256 + dx, 15.301 + i * 0.25, i === 0);
        for (const [x, z] of [
          [315, 94],
          [345, 50],
          [358, 92],
          [364, 84],
          [332, 80],
        ]) {
          r.set(new T.Vector3(x, 100, z), down);
          if (w.surface(x, z) || r.intersectObject(mesh).length) rows.dryHits++;
        }
        const pos = mesh.geometry.attributes.position,
          col = mesh.geometry.attributes.channel;
        for (let i = 0; i < pos.count; i++)
          if (col.getZ(i) > 0) {
            const [x, y, z] = new T.Vector3()
              .fromBufferAttribute(pos, i)
              .applyMatrix4(mesh.matrixWorld)
              .toArray();
            const c = w.surface(x, z);
            if (!c) throw Error("orphan wet vertex at " + [x, y, z]);
            rows.maxGridError_m = Math.max(
              rows.maxGridError_m,
              Math.abs(c.surfaceY - y),
            );
          }
        phys.stream(p);
        return rows;
      });
      save();
      console.log("rays", JSON.stringify(receipt.rays).slice(0, 950));
      await page.keyboard.press("KeyP");
      await page.keyboard.press("KeyH");
      const views = [
        ["mouth", [246, 11, 14], [263, 0.7, 17]],
        ["reach", [284, 17, 34], [265, 1, 18]],
        ["spring", [337, 28, 58], [353, 15.6, 73]],
      ];
      async function rotate(yaw, pitch) {
        const dx = Math.round(yaw / 0.005),
          dy = Math.round(pitch / 0.004);
        await page.mouse.move(640, 300);
        await page.mouse.down();
        await page.mouse.move(640 + dx, 300 + dy, { steps: 4 });
        await page.mouse.up();
      }
      for (const [name, at, look] of views) {
        await page.evaluate(([x, y, z]) => {
          const { camera, simulate, stats } = debug;
          if (!stats().lens) throw Error("Photo mode was not active");
          const move = (n, key) => {
            window.dispatchEvent(new KeyboardEvent("keydown", { code: key }));
            for (let i = 0; i < n; i++) simulate(1 / 60);
            window.dispatchEvent(new KeyboardEvent("keyup", { code: key }));
          };
          const position = () => {
            tick(performance.now());
            return camera.position.clone();
          };
          const p = position();
          move(Math.round((50 - p.y) * 6), "Space");
          move(
            Math.round((Math.abs(x - p.x) * 60) / 16),
            x > p.x ? "KeyD" : "KeyA",
          );
          move(
            Math.round((Math.abs(z - p.z) * 60) / 16),
            z > p.z ? "KeyS" : "KeyW",
          );
          move(Math.round((50 - y) * 6), "ShiftLeft");
          const v = position();
          if (Math.hypot(x - v.x, y - v.y, z - v.z) > 0.45)
            throw Error("Camera blocked: " + v.toArray());
        }, at);
        const dx = look[0] - at[0],
          dz = look[2] - at[2],
          yaw = Math.atan2(dx, -dz),
          delta = Math.atan2(at[1] - look[1], Math.hypot(dx, dz)) - 0.115;
        await rotate(yaw, delta);
        const meta = await page.evaluate(() => {
          tick(performance.now());
          const { renderer, camera } = debug;
          return {
            position: camera.position.toArray(),
            dir: camera.getWorldDirection(camera.position.clone()).toArray(),
            info: { ...renderer.info.render },
            size: [renderer.domElement.width, renderer.domElement.height],
          };
        });
        const path = "v03-shots/v01-c-" + name + ".png";
        const png = await page.screenshot({ path, timeout: 90000 });
        receipt.views.push({ name, path, ...meta, sha256: hash(png) });
        save();
        await rotate(-yaw, -delta);
      }
      const a = receipt.rays;
      assert.equal(a.drawOwner, 1);
      assert.equal(a.wetLines, 681);
      assert.equal(a.bedRays, a.wetLines);
      assert.equal(a.misses, 0);
      assert.equal(a.stacked, 0);
      assert.equal(a.dryHits, 0);
      assert.ok(
        a.maxY_m <= 0.05 && a.maxBed_m <= 0.01 && a.maxGridError_m < 0.0001,
      );
      assert.ok(
        await page.evaluate(
          () => localStorage.getItem("windstars.save.2") === "b24-guard",
        ),
      );
    },
    { viewport: { width: 1280, height: 660 }, deviceScaleFactor: 1 },
  );
  receipt.result = "PASS";
  save();
} catch (e) {
  receipt.error = String(e).slice(0, 650);
  save();
  throw e;
}
