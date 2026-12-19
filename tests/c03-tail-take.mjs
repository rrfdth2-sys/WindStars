// Same input timeline and live skinned mesh, isolated camera layers for slow CI.
import { manual, withBrowser } from "./browser.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
const out = process.env.OUT || "v03-shots/tail-take";
mkdirSync(out, { recursive: true });
await withBrowser(
  async (page) => {
    await manual(page);
    await page.goto("/", { timeout: 240000 });
    await page.waitForFunction(() => window.debug && window.tick, null, {
      timeout: 180000,
    });
    await page.evaluate(async () => {
      const T = await import("/node_modules/three/build/three.module.js");
      const { hero, scene, camera, renderer, game: g, phys } = debug;
      camera.layers.set(1);
      scene.traverse((o) => {
        if (o.isLight) o.layers.enable(1);
      });
      const box = (x, y, z, w, h, d, col, solid = true) => {
        const m = new T.Mesh(
          new T.BoxGeometry(w, h, d),
          new T.MeshLambertMaterial({ color: col }),
        );
        m.position.set(x, y, z);
        m.layers.set(1);
        scene.add(m);
        if (solid) phys.box(x, y, z, w, h, d);
      };
      box(0, 159.5, 0, 30, 1, 60, 0x627c89);
      for (let z = -15; z <= 15; z++)
        box(0, 160, z, 20, 0.002, 0.02, 0x9ec1c4, false);
      box(0.67, 161, 0, 0.28, 2, 8, 0xb46647);
      for (let z = -4; z <= 4; z++)
        box(0.523, 161, z, 0.016, 2, 0.02, 0xe9bc88, false);
      const step = (speed, side = 0) => {
        g.tick(g.p.clone().set(side, 0, -speed), false, false, 0);
        hero.root.position.copy(g.p);
        hero.root.rotation.y = g.yaw;
        hero.update(
          1 / 60,
          g.time,
          g.anim,
          Math.hypot(g.v.x, g.v.z),
          phys,
          !g.air,
          g.traversalAnim,
          g.motion,
          1,
        );
      };
      g.warp(0, 160, 8, 0);
      for (let n = 0; n < 28; n++) step(0);
      window.take = (i) => {
        for (let j = 0; j < 3; j++)
          step(i < 7 ? 0 : i < 80 ? 0.54 : i < 101 ? 1 : 0);
        const p = g.p;
        camera.position.copy(p).add(p.clone().set(-1.48, 1.46, 2.7));
        camera.lookAt(p.x + 0.2, p.y + 0.97, p.z + 0.23);
        renderer.render(scene, camera);
        return [renderer.domElement.toDataURL("image/jpeg", 0.94), g.anim, p.z];
      };
    });
    for (let i = 0; i < 120; i++) {
      const [url, state, z] = await page.evaluate((n) => take(n), i);
      writeFileSync(
        out + "/" + String(i).padStart(3, "0") + ".jpg",
        Buffer.from(url.split(",")[1], "base64"),
      );
      console.log(i, state, z);
    }
  },
  { viewport: { width: 720, height: 448 }, isMobile: true, hasTouch: true },
);
