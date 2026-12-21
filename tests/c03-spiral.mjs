// The R15 and R16 captures use the same GLB, input frames and lane.
import { withBrowser } from "./browser.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
const dir = process.env.OUT || "v03-shots/spiral";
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
    renderer.setSize(540, 576);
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
    // Stationary distance markers help judge the velocity in a tracking shot.
    const lines = [];
    for (let y = 160; y < 210; y++) {
      lines.push(-4, y, -12, -4, y, 12);
      if (y % 5 === 0) lines.push(-4, y + 0.035, -12, -4, y + 0.035, 12);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(lines, 3));
    scene.add(
      new T.LineSegments(geo, new T.LineBasicMaterial({ color: 0xa5cce0 })),
    );
    game.warp(0, 193, 0, 0);
    const zero = new T.Vector3();
    const pos = (b, h = 0) => hero.bone(b).localToWorld(new T.Vector3(0, h, 0));
    window.shot = (i, draw) => {
      const rows = [];
      for (let n = i; n < i + 2; n++) {
        if (n === 2) game.press("jump");
        if (n === 36) {
          if (!game.glide) throw Error("missing glide");
          game.press("down");
          game.press("up");
        }
        game.tick(n < 36 ? v.set(0, 0, -1) : zero, false, false, 0);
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
        );
        game.fx.draw(1 / 60, game.p, false);
        const height = (name, y) => pos(name, y).y - game.p.y;
        const tip = pos("blade", 1.085);
        rows.push([
          n,
          game.anim,
          game.p.y - 160,
          game.v.y,
          game.motion.spiral?.invert ?? 0,
          game.motion.spiral?.turns ?? 0,
          height("blade", 1.085),
          height("blade"),
          height("head"),
          height("foot1"),
          tip.z - game.p.z,
          tip.x - game.p.x,
        ]);
      }
      if (!draw) return { rows };
      const p = game.p;
      camera.position.set(p.x + 9, p.y + 1.33, p.z - 3.75);
      camera.lookAt(p.x, p.y + 0.55, p.z);
      renderer.render(scene, camera);
      return { rows, data: renderer.domElement.toDataURL() };
    };
  });
  const rows = [];
  for (let n = 0; n < 170; n += 2) {
    const result = await page.evaluate(
      ([i, draw]) => shot(i, draw),
      [n, !process.env.SAMPLE],
    );
    rows.push(...result.rows);
    if (result.data)
      writeFileSync(
        dir + "/drop" + String(n / 2).padStart(3, "0") + ".png",
        Buffer.from(result.data.split(",")[1], "base64"),
      );
  }
  writeFileSync(dir + "/drop.json", JSON.stringify(rows));
  console.log(
    "states",
    rows
      .filter((r, i) => !i || r[1] !== rows[i - 1][1])
      .map((r) => r.slice(0, 3)),
  );
});
