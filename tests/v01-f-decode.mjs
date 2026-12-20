// F04f. Compare original vs shared-decoding GLB assembly on the same actual
// scene. The screenshot routine is not needed: hash every RGBA backbuffer byte.
// This is a stationary A/B fixture; walking and collision use F04's route test.
import fs from "node:fs";
import { strict as assert } from "node:assert";
import { cfg, d, read, sha, save } from "./v01-f-bridge.mjs";
import { pilot } from "./network-controls.mjs";
import { withBrowser } from "./browser.mjs";

const prev = read("checks/v01-f/lots/settlement.json");
const area = read("checks/v01-f/lots/garden-layout.json");
const dir = ".studio-build/f04-private/";
const batch = read(dir + area.sha256 + ".json");
const gate = batch.instances.find(
  (i) => batch.models[i.modelId].local.asset_type === "fence_gate",
);
const files = {};
const add = (name, suffix) => {
  files[name] = fs.readFileSync(dir + name + "." + suffix).toString("base64");
};
for (const m of Object.values(batch.models))
  for (const key of ["lod0", "col", "lod1"]) {
    if (key === "lod1" && !m.local.asset_type.startsWith("crop_")) continue;
    const l = m.lods[key];
    if (!l.sha256) continue;
    add(l.sha256, "glb");
    for (const name of l.textures) add(name, "png");
  }
assert.equal(Object.keys(files).length, 33);
const start = [...prev.stops.find((t) => t.tag === "garden outside").xyz, "L0"];
const record = {
  schema: "windstars.settlement.decode.1",
  status: "HOLD",
  admission: "HOLD",
  android: "NOT RUN",
  district: sha([d]),
  upstream: "9e0ed04620af508d512d1d34a3e49ecba8ade348",
  batch: area.sha256,
  scope:
    "Stationary F03 + B07 + G6b, controlled WebGL readback; no FPS/device/memory or public release claim.",
};
assert.equal(record.district, prev.pair);
try {
  await withBrowser(async (page, context, _, browser) => {
    record.browser = browser.version();
    await page.addInitScript(
      (cfg) => {
        sessionStorage.setItem("windstars.studio.trial.2", JSON.stringify(cfg));
        localStorage.setItem("windstars.save.2", "original unchanged");
      },
      { ...cfg, start },
    );
    const p = await pilot(page, {
      url: "/?studio=2&creekTrial=1",
      start: [start[0], start[2]],
    });
    await p.drive(35);
    await page.evaluate(() => tick(performance.now()));
    const r = await page.evaluate(
      async ({ batch, files, gate, sockets }) => {
        const buf = Object.fromEntries(
          Object.entries(files).map(([k, v]) => [
            k,
            Uint8Array.from(atob(v), (c) => c.charCodeAt(0)),
          ]),
        );
        const { height } = await import("/src/land.ts");
        const { hash } = await import("/src/core/protocol.ts");
        const { mountSettlement, settlementOf } =
          await import("/studio/forge/settlement-trial.ts");
        const { homesOf } = await import("/studio/forge/rustic-lots.ts");
        const { mountGarden } =
          await import("/studio/forge/rural-cultivation.ts");
        const { auditFieldTextures } = await import("/tests/v01g-textures.mjs");
        const { scene, renderer, camera, phys, world, p } = debug,
          gl = renderer.getContext();
        const origin = p.clone().set(...gate.position),
          up = p.clone().set(0, 1, 0);
        const at = (x, y, z) =>
          p
            .clone()
            .set(x, y, z)
            .applyAxisAngle(up, (gate.yawDeg * Math.PI) / 180)
            .add(origin);
        const tally = () => [
          scene.children.length,
          phys.world.colliders.len(),
          phys.chunks.size,
        ];
        const measure = async (label, f, live) => {
          const garden = f.garden,
            groups = [
              ...garden.groups,
              ...Array.from(garden.rigs.values(), (x) => x.visual),
            ];
          const cottages = new Set();
          for (const { probe } of homesOf(world))
            probe.root.traverse((n) => {
              if (n.isMesh)
                for (const m of [n.material].flat())
                  if (m.map?.image) cottages.add(m.map.image);
            });
          const fromHome = live?.filter((x) => cottages.has(x));
          const field = live?.filter((x) => !cottages.has(x));
          const doors = homesOf(world)
            .flatMap((h) => h.probe.colliders)
            .filter((c) => c.isValid());
          let calls = 0,
            triangles = 0;
          const patched = [];
          for (const g of groups)
            g.traverse((n) => {
              if (n.isMesh) {
                const fn = n.onAfterRender;
                patched.push(() => (n.onAfterRender = fn));
                n.onAfterRender = function (...args) {
                  const geo = args[3],
                    group = args[5];
                  calls++;
                  triangles += (group ? group.count : geo.index.count) / 3;
                  return fn.apply(this, args);
                };
              }
            });
          const render = async (far) => {
            calls = 0;
            triangles = 0;
            const c = camera.clone();
            c.position.copy(far ? at(-4.7, 6.4, 8.9) : at(-0.2, 3.45, 1.2));
            c.lookAt(at(0, 0.27, -1.42));
            renderer.info.reset();
            renderer.render(scene, c);
            const w = gl.drawingBufferWidth,
              h = gl.drawingBufferHeight;
            const rgba = new Uint8Array(w * h * 4);
            gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
            if (
              !w ||
              !h ||
              gl.isContextLost() ||
              gl.getError() !== gl.NO_ERROR ||
              !calls ||
              new Set(rgba).size < 32
            )
              throw Error("bad renderer control");
            return {
              w,
              h,
              bytes: rgba.length,
              fingerprint: await hash(rgba),
              calls,
              triangles,
              lod: garden.groups.map((o) => o.getCurrentLevel()),
              total: [
                renderer.info.render.calls,
                renderer.info.render.triangles,
              ],
            };
          };
          let views;
          try {
            await render(false);
            views = [
              await render(false),
              await render(true),
              await render(false),
            ];
          } finally {
            patched.forEach((fn) => fn());
          }
          const state = {
            label,
            contacts: doors.length,
            scene: tally(),
            atlas: garden.info.atlas,
            views,
            ground: await hash(
              JSON.stringify([garden.info.roots, garden.info.survey]),
            ),
            status: garden.gate.state().phase,
            activeBeforeRetire:
              field?.filter((x) => x.width > 0).length ?? null,
            otherPng: fromHome?.length ?? null,
            homeSources: cottages.size,
            totalPNG: live?.length ?? null,
          };
          f.release();
          return {
            ...state,
            retired: tally(),
            remaining: doors.filter((c) => c.isValid()).length,
            openAfterRetire: field?.filter((x) => x.width > 0).length ?? null,
            homeOpenAfterRetire:
              fromHome?.filter((x) => x.width > 0).length ?? null,
          };
        };
        const xyz = p.toArray(),
          host = settlementOf(world);
        const first = await measure("entry", host);
        const remount = async (label, shared) => {
          const images = [],
            native = globalThis.createImageBitmap;
          globalThis.createImageBitmap = async (...args) => {
            const img = await native.apply(globalThis, args);
            if (args[0]?.type === "image/png") images.push(img);
            return img;
          };
          try {
            await mountSettlement(scene, phys, world, shared);
          } finally {
            globalThis.createImageBitmap = native;
          }
          const r = await measure(label, settlementOf(world), images);
          // Legacy mode has no pooled owner; retire only our captured control.
          for (const b of images) if (b.width > 0) b.close();
          return { r, images };
        };
        const old = await remount("control", false);
        const a = await remount("shared", true),
          b = await remount("new mount", true);
        const overlap = a.images.filter((x) => b.images.includes(x)).length;
        const baseline = tally();
        const { garden, retired, proof } = await auditFieldTextures({
          scene,
          phys,
          batch,
          sockets,
          buf,
          height,
          mountGarden,
        });
        const open = retired();
        garden.remove();
        return {
          first,
          old: old.r,
          a: a.r,
          b: b.r,
          overlap,
          baseline,
          proof,
          open,
          retired: retired(),
          after: tally(),
          same: JSON.stringify(xyz) === JSON.stringify(p.toArray()),
          saved:
            localStorage.getItem("windstars.save.2") === "original unchanged",
        };
      },
      { batch, gate, files, sockets: area.anchors },
    );
    record.result = r;
    // Corruption stays inside a single loopback request after all warm cases.
    // Never mutate the staged cache. No hit may bypass revalidation.
    const texture = Object.entries(files).find(([_, b]) =>
      b.startsWith("iVBORw0K"),
    )[0];
    const bad = Buffer.from(files[texture], "base64");
    bad[0] ^= 1;
    const path = "**/.studio-build/f04-private/" + texture + ".png";
    let touched = 0;
    await page.route(
      path,
      async (route) => {
        touched++;
        await route.fulfill({
          status: 200,
          contentType: "image/png",
          body: bad,
        });
      },
      { times: 1 },
    );
    const rejection = await page.evaluate(async () => {
      const { scene, phys, world } = debug;
      const { mountSettlement, settlementOf } =
        await import("/studio/forge/settlement-trial.ts");
      const size = () => [
        scene.children.length,
        phys.world.colliders.len(),
        !!settlementOf(world),
      ];
      const before = size();
      try {
        await mountSettlement(scene, phys, world);
      } catch (e) {
        return { why: e.message, before, after: size() };
      }
      throw Error("corrupt warmed image accepted");
    });
    record.invalidated = { ...rejection, touched };
    assert.equal(touched, 1);
    assert.deepEqual(rejection.after, rejection.before);
    assert.equal(rejection.why, "changed G trial resource");
    const { before, after, broken, alias } = r.proof;
    assert.deepEqual(r.baseline, r.after);
    assert.equal(r.open, 0);
    assert.equal(r.retired, 5);
    assert(r.same && r.saved && !r.overlap);
    assert.deepEqual(broken, [
      "asset or texture hash",
      "cache texture closure",
    ]);
    assert(alias.sameImage && alias.independentSampler);
    assert.equal(before.refs, 27);
    assert.equal(after.refs, before.refs);
    assert.equal(before.closure, after.closure);
    assert.equal(before.observedPng, 21);
    assert.equal(after.observedPng, 5);
    assert.equal(before.rgbaBytes - after.rgbaBytes, 1048576);
    for (const q of [r.first, r.old, r.a, r.b]) {
      assert.deepEqual(q.views, r.old.views);
      assert.equal(q.ground, r.old.ground);
      assert.deepEqual(q.retired, r.baseline);
      assert.deepEqual(q.scene, r.first.scene);
      assert.equal(q.contacts, 76);
      assert.equal(q.remaining, 0);
      assert.equal(q.status, 0);
      assert.deepEqual(q.atlas, q === r.old ? before.atlas : after.atlas);
      if (q !== r.first) {
        assert.equal(q.homeSources, 11);
        assert.equal(q.otherPng, 11);
        assert.equal(q.totalPNG, q === r.old ? 32 : 16);
        assert.equal(q.activeBeforeRetire, q === r.old ? 21 : 5);
        if (q !== r.old) assert.equal(q.openAfterRetire, 0);
      }
    }
    assert(new Set(r.old.views.map((v) => v.fingerprint)).size === 2);
    assert(new Set(r.old.views.map((v) => v.triangles)).size === 2);
  });
  record.status = "PASS isolated comparison only";
} catch (e) {
  record.reason = e.message.split("\n")[0];
  throw e;
} finally {
  save("decode", record);
  console.log(
    record.status,
    record.reason,
    record.result?.proof,
    record.result?.a.views.map((v) => [v.w, v.h, v.calls, v.triangles]),
  );
}
