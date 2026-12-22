// Capture the real dash and follow-up in the existing sword and charge lane.
import { withBrowser } from "./browser.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
const dir = process.env.OUT || "v03-shots/charge";
const angle = Number(process.env.ANGLE ?? 1.28);
mkdirSync(dir, { recursive: true });
await withBrowser(async (page) => {
  await page.goto("/__blank");
  await page.evaluate(
    async ([angle, zoom, combo, drive]) => {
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
      renderer.setSize(540, 432);
      const scene = new T.Scene(),
        sun = new T.DirectionalLight(0xfff2df, 2);
      scene.background = new T.Color(0x83b6cf);
      const camera = new T.OrthographicCamera(
        -2.025,
        2.025,
        2.16,
        -2.16,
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
      game.warp(0, 160, 0, 0);
      if (drive) {
        const target = game.foes[0];
        target.practice = true;
        target.hp = 1000;
        target.home.set(0, 161, -6.65);
        target.root.position.copy(target.home);
        for (const other of game.foes.slice(1)) other.root.visible = false;
      }
      floor.material.color.setHex(0x435c71);
      camera.top = 1.52;
      camera.bottom = -1.52;
      camera.left = -1.9;
      camera.right = 1.9;
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
      const zero = new T.Vector3();
      const pos = (b, h = 0) =>
        hero.bone(b).localToWorld(new T.Vector3(0, h, 0));
      const resolve = game.impact.bind(game);
      let hits = 0;
      game.impact = (...params) => {
        hits++;
        resolve(...params);
      };
      window.shot = (i, draw) => {
        const rows = [];
        for (let n = i; n < i + 2; n++) {
          if (drive) {
            if (n === 6 || n === 26) game.press("Q");
          } else if (combo) {
            if ([6, 34, 62, 90].includes(n)) {
              game.press("down");
              game.press("up");
            }
          } else {
            if (n === 6) game.press("down");
            if (n === 120) game.press("up");
          }
          game.tick(zero, false, false, 0);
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
            game.motion.spiral,
            hero.root.position,
            game.motion.power,
          );
          game.fx.draw(1 / 60, game.p, false);
          const local = (b, v) => hero.bone(b).worldToLocal(v);
          const hilt = pos("blade"),
            tip = pos("blade", 1.085);
          const offHand = hero
            .bone("hand-1")
            .localToWorld(new T.Vector3(-0.002, -0.046, -0.017));
          const sheath = hero.actor.getObjectByName("scabbard");
          const axial = (v) =>
            sheath
              ? local("scabbard", v.clone()).applyAxisAngle(
                  new T.Vector3(1, 0, 0),
                  -1.83,
                )
              : new T.Vector3();
          const a = axial(hilt),
            b = axial(tip);
          rows.push({
            n,
            anim: game.anim,
            draw: game.motion.draw,
            level: game.chargeStage,
            power: game.motion.power,
            hits,
            ...(drive
              ? {
                  z: game.p.z,
                  hp: game.foes[0].hp,
                  locked: !!game.assist.target,
                  age: game.motion.age,
                }
              : {}),
            grip: offHand.distanceTo(pos("blade", -0.088)),
            under: b.y - 0.24,
            radial: Math.max(Math.hypot(a.x, a.z), Math.hypot(b.x, b.z)),
            wrist: Math.max(
              ...[-1, 1].map((s) =>
                hero.bone("hand" + s).quaternion.angleTo(new T.Quaternion()),
              ),
            ),
            tip: tip.sub(game.p).toArray(),
            hilt: hilt.sub(game.p).toArray(),
          });
        }
        if (!draw) return { rows };
        const p = drive ? game.p.clone().setZ(game.p.z * 0.8 - 0.96) : game.p;
        camera.position.set(
          p.x + 10 * Math.sin(angle),
          p.y + 3.4,
          p.z - 10 * Math.cos(angle),
        );
        camera.lookAt(p.x, p.y + 1.17, p.z - 0.1);
        renderer.render(scene, camera);
        return { rows, data: renderer.domElement.toDataURL() };
      };
    },
    [
      angle,
      Number(process.env.ZOOM || 1),
      !!process.env.COMBO,
      !!process.env.DRIVE,
    ],
  );
  const rows = [];
  for (let n = 0; n < (process.env.DRIVE ? 84 : 264); n += 2) {
    const result = await page.evaluate(
      ([i, draw]) => shot(i, draw),
      [
        n,
        !process.env.SAMPLE &&
          (!process.env.FRAMES ||
            process.env.FRAMES.split(",").includes(String(n))) &&
          n >= Number(process.env.FIRST || 0) &&
          n <= Number(process.env.LAST || 264),
      ],
    );
    rows.push(...result.rows);
    if (result.data)
      writeFileSync(
        dir + "/sword" + String(n / 2).padStart(3, "0") + ".png",
        Buffer.from(result.data.split(",")[1], "base64"),
      );
  }
  writeFileSync(dir + "/sword.json", JSON.stringify(rows));
  if (process.env.DRIVE) {
    const hits = rows.filter((r, i) => i && r.hits !== rows[i - 1].hits);
    if (
      hits.length !== 2 ||
      hits[0].hp !== 968 ||
      hits[1].hp !== 922 ||
      hits.some(
        (r) =>
          !r.locked ||
          r.draw < 0.99 ||
          r.grip > 0.004 ||
          r.wrist > 0.86 ||
          r.tip[2] - r.hilt[2] > -1,
      )
    )
      throw Error("bad drive contact " + JSON.stringify(hits));
    console.log(
      "PASS straight blade and both hands at each contact",
      hits.map((r) => [r.n, r.hp, r.grip, r.wrist]),
    );
  }
  console.log(
    rows
      .filter(
        (r, i) =>
          !i || r.anim !== rows[i - 1].anim || r.level !== rows[i - 1].level,
      )
      .map((r) => [r.n, r.anim, r.level, r.hits]),
  );
});
