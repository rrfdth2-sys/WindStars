import { manual, withBrowser } from "./browser.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "v03-shots/tail";
mkdirSync(out, { recursive: true });
await withBrowser(
  async (page) => {
    await manual(page);
    await page.goto("/", { timeout: 240000 });
    await page.waitForFunction(() => window.debug && window.tick, null, {
      timeout: 180000,
    });
    const result = await page.evaluate(async (capture) => {
      const T = await import("/node_modules/three/build/three.module.js");
      const { hero, game: g, phys, scene, renderer, camera } = debug;
      const m = hero.actor.getObjectByName("Liora");
      const V = () => g.p.clone().setScalar(0);
      const pos = m.geometry.attributes.position,
        ids = m.geometry.attributes.skinIndex;
      const tail = [];
      for (let i = 0; i < ids.count; i++) {
        if (/^(tail|fin)/.test(m.skeleton.bones[ids.getX(i)].name))
          tail.push(i);
      }
      if (tail.length < 300) throw Error("tail skin missing");
      function box(x, y, z, w, h, d, color) {
        const ob = new T.Mesh(
          new T.BoxGeometry(w, h, d),
          new T.MeshLambertMaterial({ color }),
        );
        ob.position.set(x, y, z);
        scene.add(ob);
        phys.box(x, y, z, w, h, d);
      }
      box(0, 159.5, 0, 40, 1, 86, 0x7692a2);
      box(0, 161, 0.62, 5, 2, 0.28, 0xc47851);
      box(8.67, 161, 0, 0.28, 2, 6, 0x98553b);
      const frames = {},
        stats = { vertices: tail.length };
      let applied = 0,
        casts = 0;
      const cast = phys.world.castShape.bind(phys.world);
      phys.world.castShape = (...args) => {
        casts++;
        return cast(...args);
      };
      function step(stride = 0, n = 1, dt = 1 / 60, side = 0) {
        for (let i = 0; i < n; i++)
          g.tick(V().set(side, 0, -stride), false, false, 0);
        const p = g.p.clone();
        hero.root.position.copy(p);
        hero.root.rotation.y = g.yaw;
        casts = 0;
        hero.update(
          dt,
          g.time,
          g.anim,
          Math.hypot(g.v.x, g.v.z),
          phys,
          !g.air,
          g.traversalAnim,
          g.motion,
          1,
        );
        applied = Math.max(applied, casts);
        if (!p.equals(g.p)) throw Error("tail moved controller");
        hero.root.updateMatrixWorld(true);
        const q = V(),
          tip = V();
        let flankX = -Infinity,
          x = -Infinity,
          z = -Infinity,
          low = Infinity;
        for (const index of tail) {
          m.applyBoneTransform(
            index,
            q.fromBufferAttribute(pos, index),
          ).applyMatrix4(m.matrixWorld);
          if (!Number.isFinite(q.lengthSq())) throw Error("nonfinite skin");
          x = Math.max(x, q.x);
          // The side wall ends at z=3. A tip curled around its open end
          // may cross the infinite plane while still outside the wall.
          if (Math.abs(q.z) <= 3) flankX = Math.max(flankX, q.x);
          z = Math.max(z, q.z);
          low = Math.min(low, q.y - 160);
          if (index === tail.at(-1)) tip.copy(q).sub(g.p);
        }
        return {
          x,
          flankX,
          z,
          low,
          tip: tip.toArray(),
          phase: g.motion.phase,
          state: g.anim,
        };
      }
      function reset(x, z) {
        g.warp(x, 160, z, 0);
        for (let i = 0; i < 28; i++) step();
      }
      function shot(key, x, y, z) {
        if (!capture) return;
        camera.layers.enable(1);
        camera.position.copy(g.p).add(V().set(x, y, z));
        camera.lookAt(g.p.x + 0.2, g.p.y + 0.93, g.p.z + 0.24);
        renderer.render(scene, camera);
        frames[key] = renderer.domElement.toDataURL("image/jpeg", 0.95);
      }
      reset(0, 0);
      stats.rear = step();
      shot("rear", 3.1, 1.43, -0.43);
      reset(8, 0);
      stats.side = step();
      shot("side", -0.7, 1.38, 2.87);
      reset(-7, 23);
      stats.walk = [];
      for (let i = 0; i < 142; i++) {
        const row = step(0.54);
        if (i >= 30) stats.walk.push(row);
        if ([51, 67, 83].includes(i)) shot("walk" + i, -1.42, 1.33, 2.73);
      }
      stats.stop = [];
      for (let i = 0; i < 50; i++) stats.stop.push(step());
      shot("rest", -1.42, 1.33, 2.73);
      reset(-7, 23);
      stats.test = [];
      for (let i = 0; i < 150; i++) {
        if (i === 55) g.press("jump");
        if (i === 105) g.press("slash");
        stats.test.push(step(i < 22 ? 1 : i < 44 ? -1 : 0, 2, 1 / 30));
      }
      reset(0, 0);
      stats.wall = [];
      for (let i = 0; i < 36; i++) stats.wall.push(step(0, 6, 0.1));
      // Query the actually skinned surface at low frame rate, including a turn.
      reset(8, 0);
      stats.turn = [];
      for (let i = 0; i < 52; i++)
        stats.turn.push(step(0, 3, 0.05, i < 12 ? 0.65 : 0));
      reset(0, 0.154);
      stats.close = [];
      for (let i = 0; i < 45; i++) stats.close.push(step());
      // Advance alongside a wall to exercise the whole length at gait speed.
      reset(8, 2.5);
      stats.flank = [];
      for (let i = 0; i < 128; i++) stats.flank.push(step(0.54));
      reset(8, 1.4);
      stats.straight = [];
      for (let i = 0; i < 110; i++) stats.straight.push(step(0.54));
      stats.maxCasts = applied;
      return { stats, frames };
    }, !process.env.NO_IMAGES);
    const s = result.stats;
    for (const [k, v] of Object.entries(result.frames))
      writeFileSync(
        out + "/" + k + ".jpg",
        Buffer.from(v.split(",")[1], "base64"),
      );
    writeFileSync(out + "/samples.json", JSON.stringify(s));
    const worst = (a, k) => Math.max(...a.map((f) => f[k]));
    const rear = worst([...s.wall, ...s.close, s.rear], "z") - 0.48,
      side =
        Math.max(
          worst([...s.turn, ...s.straight, s.side], "x"),
          worst(s.flank, "flankX"),
        ) - 8.53;
    const min = Math.min(...s.test.map((f) => f.low));
    const travel = (a) =>
      Math.max(...a.map((f) => f.tip[0])) - Math.min(...a.map((f) => f.tip[0]));
    console.log(
      JSON.stringify({
        tailVertices: s.vertices,
        rearOverlap: rear,
        sideOverlap: side,
        groundClearance: min,
        walkSway: travel(s.walk),
        restSway: travel(s.stop.slice(-18)),
        casts: s.maxCasts,
      }),
    );
    if (!process.env.BASELINE) {
      assert(rear <= 0 && side <= 0 && min >= 0, "tail surface clearance");
      assert(
        travel(s.walk) > 0.16 && travel(s.walk) > travel(s.stop.slice(-18)) * 2,
        "moving versus idle",
      );
      assert(s.maxCasts > 0 && s.maxCasts <= 18);
    }
  },
  { viewport: { width: 816, height: 464 }, isMobile: true, hasTouch: true },
);
