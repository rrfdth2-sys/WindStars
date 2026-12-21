// The R14 and R15 captures use the same GLB, input frames and lane.
import { withBrowser } from "./browser.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
const dir = process.env.OUT || "v03-shots/air";
mkdirSync(dir, { recursive: true });
await withBrowser(async (page) => {
  await page.goto("/__blank");
  await page.evaluate(async () => {
    const T = await import("/node_modules/three/build/three.module.js");
    const { Resources } = await import("/src/assets.ts");
    const { Adventure } = await import("/src/game.ts");
    const { Character } = await import("/src/character.ts");
    const { Physics, initPhysics } = await import("/src/physics.ts");
    await initPhysics();
    const renderer = new T.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
    });
    renderer.setSize(624, 432);
    const scene = new T.Scene(),
      sun = new T.DirectionalLight(0xfff2df, 2);
    scene.background = new T.Color(0xd3e4f4);
    const camera = new T.OrthographicCamera(
      -4.26,
      4.26,
      2.95,
      -2.95,
      0.02,
      100,
    );
    camera.layers.enable(1);
    sun.position.set(5, 169, -3);
    sun.target.position.y = 160;
    const grid = new T.GridHelper(50, 50, 0x4f96ac, 0x96b7c7);
    grid.position.y = 160.002;
    const floor = new T.Mesh(
      new T.PlaneGeometry(50, 50),
      new T.MeshBasicMaterial({ color: 0xfafbf6 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 160;
    scene.add(
      sun,
      sun.target,
      new T.HemisphereLight(0xfffaff, 0xafc1df, 1.95),
      floor,
      grid,
    );
    const phys = new Physics(),
      game = new Adventure(scene, phys, {}, () => {}),
      v = new T.Vector3();
    const hero = new Character(
      scene,
      await new Resources().gltf.loadAsync("/liora.glb"),
      sun,
    );
    phys.box(0, 159.5, 0, 50, 1, 50);
    game.courtSkills = true;
    const target = game.foes[0];
    target.practice = true;
    const step = () => {
      game.tick(v, false, false, 1.57);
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
      game.fx.traceBlade(
        hero.bone("blade"),
        game.anim,
        game.motion.age,
        1 / 60,
      );
      game.fx.draw(1 / 60, game.p, false);
    };
    window.sample = (mode, i, draw) => {
      if (i === 0) {
        game.warp(0, 160, 0, 0);
        game.cd.E = game.cd.Q = 0;
        target.home.set(-1.31, 161, mode === "jump" ? -10 : -2.14);
        target.root.position.copy(target.home);
        target.push.setScalar(0);
        target.vertical = target.carry = 0;
        target.hp = 1000;
        for (let j = 0; j < 95; j++) step();
      }
      const rows = [];
      for (let n = i; n < i + 3; n++) {
        if (mode === "jump") {
          if (n === 0) game.press("jump");
          if (n === 48) {
            game.press("down");
            game.press("up");
          }
        } else {
          if (n === 6) game.press("E");
          if ([28, 47, 66].includes(n)) game.press("Q");
        }
        step();
        const tip = hero.bone("blade").localToWorld(new T.Vector3(0, 1.06, 0));
        rows.push([
          n,
          game.anim,
          -game.p.z,
          game.p.y - 160,
          target.hp,
          tip.y - 160,
          hero.bone("pelvis").position.y,
          hero.bone("chest").rotation.x,
        ]);
      }
      if (!draw) return { rows };
      const z = mode === "jump" ? 0 : game.p.z - 0.56;
      camera.zoom = mode === "jump" ? 1.14 : 1;
      camera.updateProjectionMatrix();
      camera.position.set(9, 164.4, z - 3);
      camera.lookAt(0, mode === "jump" ? 162.25 : 162.8, z);
      renderer.render(scene, camera);
      return { rows, data: renderer.domElement.toDataURL() };
    };
  });
  for (const mode of ["jump", "chain"]) {
    const rows = [];
    for (let i = 0; i < (mode === "jump" ? 111 : 156); i += 3) {
      const result = await page.evaluate(
        ([m, i, draw]) => sample(m, i, draw),
        [mode, i, !process.env.SAMPLE],
      );
      rows.push(...result.rows);
      if (result.data)
        writeFileSync(
          dir + "/" + mode + String(i / 3).padStart(2, "0") + ".png",
          Buffer.from(result.data.split(",")[1], "base64"),
        );
    }
    writeFileSync(dir + "/" + mode + ".json", JSON.stringify(rows));
    console.log(
      mode,
      rows
        .filter(
          (r, i) => !i || r[1] !== rows[i - 1][1] || r[4] !== rows[i - 1][4],
        )
        .map((r) => r.slice(0, 5)),
    );
  }
});
