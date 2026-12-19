import { withBrowser } from "./browser.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
const out = process.env.OUT || "v03-shots/liyue";
mkdirSync(out, { recursive: true });
await withBrowser(async (page) => {
  await page.goto("/__blank");
  await page.evaluate(async (baseline) => {
    const T = await import("/node_modules/three/build/three.module.js");
    const { Resources } = await import("/src/assets.ts");
    const { initPhysics, Physics } = await import("/src/physics.ts");
    const { Character } = await import("/src/character.ts");
    const { Adventure } = await import("/src/game.ts");
    await initPhysics();
    const r = new T.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
    });
    const file = await new Resources().gltf.loadAsync("/liora.glb");
    const scene = new T.Scene(),
      sun = new T.DirectionalLight(0xfff1df, 2.03),
      sky = new T.HemisphereLight(0xfffaff, 0xa6b3e2, 2.05);
    scene.background = new T.Color(0xe5ebf6);
    scene.add(sun, sky, sun.target);
    const phys = new Physics(),
      game = new Adventure(scene, phys, {}, () => {}),
      hero = new Character(scene, file, sun);
    phys.box(0, 159.5, 0, 60, 1, 90);
    game.warp(0, 160, 0, 0);
    const v = new T.Vector3();
    window.advance = (n, x = 0) => {
      for (let i = 0; i < n; i++) {
        game.tick(v.set(0, 0, -x), false, false, 0);
        hero.root.position.copy(game.p);
        hero.root.rotation.y = game.yaw;
        hero.update(
          1 / 60,
          game.time,
          game.anim,
          game.motion.speed,
          phys,
          !game.air,
          game.traversalAnim,
          game.motion,
          1,
        );
      }
    };
    window.advance(45);
    const mesh = file.scene.getObjectByName("Liora");
    const { geometry: g, skeleton } = mesh;
    const blade = hero.bone("blade");
    const finger = () =>
      hero.bone("curl3").quaternion.angleTo(new T.Quaternion());
    if (!baseline) {
      if (
        !mesh.material.map ||
        g.attributes.uv.count !== g.attributes.position.count
      )
        throw Error("Missing eye atlas");
      if (finger() < 0.7) throw Error("Hand did not relax after holstering");
      if (skeleton.bones.length !== 33 || file.animations.length !== 28)
        throw Error("Unexpected rig");
    }
    // The blade is part of the live mesh. Limit drawing to its triangles
    // for the three weapon details, after the complete character views.
    window.weaponView = () => {
      if (
        !baseline &&
        (game.anim !== "charge" ||
          finger() > 0.001 ||
          blade.parent !== hero.bone("hand1"))
      )
        throw Error("Grip failed to close at the charge socket");
      const ids = g.attributes.skinIndex,
        idx = skeleton.bones.indexOf(blade);
      let first = -1,
        last = 0;
      for (let i = 0; i < g.index.count; i++) {
        if (ids.getX(g.index.getX(i)) !== idx) continue;
        if (first === -1) first = i;
        last = i;
      }
      if (first < 0 || first % 3 || (last + 1) % 3)
        throw Error("Missing blade skin");
      g.setDrawRange(first, last + 1 - first);
      console.log("blade", first, last);
    };
    window.restoreHand = () => {
      game.press("attackCancel");
      game.press("up");
      advance(135);
      if (!baseline && finger() < 0.7)
        throw Error("Glove stayed clenched after cancellation");
    };

    window.draw = (angle, h, fov, width, height, weapon = false) => {
      r.setSize(width, height);
      const w = (fov * width) / height;
      const cam = new T.OrthographicCamera(
        -w / 2,
        w / 2,
        fov / 2,
        -fov / 2,
        0.01,
        40,
      );
      cam.layers.enable(1);
      const focus = game.p.clone();
      focus.y += h;
      if (angle === Math.PI / 2) focus.z += 0.29;
      cam.position
        .copy(focus)
        .add(v.set(9 * Math.sin(angle), 0, -9 * Math.cos(angle)));
      cam.lookAt(focus);
      sun.position.set(
        Math.sin(angle + 0.65) * 6,
        168,
        -Math.cos(angle + 0.65) * 6,
      );
      sun.target.position.copy(game.p);
      if (weapon) {
        const center = blade.localToWorld(new T.Vector3(0, 0.46, 0)),
          q = blade.getWorldQuaternion(new T.Quaternion());
        cam.up.set(0, -1, 0).applyQuaternion(q);
        cam.position
          .set(9 * Math.sin(angle), 0, -9 * Math.cos(angle))
          .applyQuaternion(q)
          .add(center);
        cam.lookAt(center);
        sun.position
          .set(6 * Math.sin(angle + 0.7), -4, -6 * Math.cos(angle + 0.7))
          .applyQuaternion(q)
          .add(center);
        sun.target.position.copy(center);
      }
      r.render(scene, cam);
      return r.domElement.toDataURL("image/png");
    };
    window.game = game;
  }, !!process.env.BASELINE);
  async function snap(name, ...args) {
    const data = await page.evaluate((args) => draw(...args), args);
    writeFileSync(
      out + "/" + name + ".png",
      Buffer.from(data.split(",")[1], "base64"),
    );
  }
  const a = Math.PI;
  for (const [name, angle] of [
    ["front", 0],
    ["side", a / 2],
    ["back", a],
    ["angle", 0.58],
  ])
    await snap(name, angle, 1, 2.09, 724, 1100);
  await snap("wide", 0, 1.11, 2.36, 1340, 1100);
  await snap("face", 0.29, 1.61, 0.78, 900, 900);
  await snap("braid", a, 1.55, 0.94, 900, 900);
  await page.evaluate(() => {
    game.press("down");
    advance(38);
  });
  await snap("sword", -0.45, 1.15, 2.6, 1160, 980);
  await page.evaluate(() => weaponView());
  for (const [name, angle] of [
    ["blade", 0],
    ["edge", a / 2],
    ["reverse", a],
  ])
    await snap(name, angle, 0, 1.36, 374, 1152, true);
  await page.evaluate(() => restoreHand());
  console.log(
    "PASS eleven views with Character.update and current game skin",
    process.env.BASELINE
      ? "baseline"
      : "eye atlas, 33 joints, open / close / cancel grip",
  );
});
