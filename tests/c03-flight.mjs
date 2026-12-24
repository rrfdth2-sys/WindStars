// Repeatable C02 trajectory. Sample the actual skinned player and fixed-step
// Adventure. FRAMES=1 writes unmodified WebGL views, including the underside.
import { withBrowser } from "./browser.mjs";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "v03-shots/wing";
const draw = Boolean(process.env.FRAMES);
const every = Number(process.env.EVERY || 1);
const before = Boolean(process.env.BASELINE);
mkdirSync(out, { recursive: true });
const stills = {
  8: "launch",
  31: "lift",
  87: "rise",
  172: "hover",
  208: "push",
  261: "cruise",
  289: "right",
  330: "left",
  383: "dive",
  415: "pull",
  473: "brake",
  550: "glide",
  605: "bank",
  646: "close",
  698: "fall",
};
if (process.env.STILLS) {
  for (const k in stills) delete stills[k];
  for (const n of process.env.STILLS.split(",")) stills[n] = "n" + n;
}
const angles = (process.env.VIEWS || "rear,side,front").split(",");
await withBrowser(async (page) => {
  await page.goto("/__blank");
  const stats = await page.evaluate(
    async ({ draw, width, every }) => {
      const T = await import("/node_modules/three/build/three.module.js");
      const { Resources } = await import("/src/assets.ts");
      const { Adventure } = await import("/src/game.ts");
      const { Character } = await import("/src/character.ts");
      const { Physics, initPhysics } = await import("/src/physics.ts");
      await initPhysics();
      const phys = new Physics(),
        scene = new T.Scene(),
        sun = new T.DirectionalLight(0xfff2e4, 1.96),
        g = new Adventure(scene, phys, {}, () => {}),
        hero = new Character(
          scene,
          await new Resources().gltf.loadAsync("/liora.glb"),
          sun,
        );
      g.courtSkills = true;
      const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
      const mesh = hero.actor.getObjectByName("Liora"),
        { position, skinIndex, skinWeight } = mesh.geometry.attributes;
      const wings = [];
      let blended = 0;
      for (let i = 0; i < position.count; i++) {
        const name = mesh.skeleton.bones[skinIndex.getX(i)].name;
        if (!name.startsWith("wing")) continue;
        wings.push(i);
        if (skinWeight.getY(i) > 0.001 && skinWeight.getX(i) > 0.001) blended++;
      }
      const renderer = draw
        ? new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
        : null;
      const camera = new T.OrthographicCamera(
        -2.48,
        2.48,
        1.55,
        -1.55,
        0.01,
        100,
      );
      if (renderer) {
        renderer.setSize(width, (width * 5) / 8);
        camera.layers.enable(1);
        scene.background = new T.Color(0x9dbfdc);
        scene.add(
          sun,
          sun.target,
          new T.HemisphereLight(0xfffaff, 0xb7c2dd, 1.78),
        );
      }
      const floor = 76;
      phys.box(0, floor - 0.5, 100, 300, 1, 420);
      g.warp(0, floor, 170, 0);
      const pos = (name, x = 0, y = 0, z = 0) =>
        hero.root.worldToLocal(hero.bone(name).localToWorld(v(x, y, z)));
      const input = v();
      let frame = -30;
      const p = v(),
        velocity = v(),
        local = new T.Matrix4(),
        vertex = v(),
        bounds = new T.Box3();
      const rows = [],
        route = [];
      window.stepTo = (stop) => {
        while (frame <= stop) {
          const n = frame++;
          if (n === 0 || n === 512) g.press("R");
          if (n === 640) g.press("jump");
          input.set(0, 0, 0);
          if ((n >= 192 && n < 456) || (n >= 486 && n < 640)) input.z = -1;
          if (n >= 271 && n < 311) input.set(0.91, 0, -0.41);
          if (n >= 311 && n < 341) input.set(-0.88, 0, -0.48);
          if (n >= 561 && n < 640) input.set(-1, 0, 0);
          g.tick(
            input,
            n >= 341 && n < 391,
            (n >= 0 && n < 110) || (n >= 391 && n < 456),
            0,
          );
          route.push([...g.p.toArray(), ...g.v.toArray(), g.yaw, g.anim]);
          if ((n + 1) % every) continue;
          hero.root.position.copy(g.p);
          hero.root.rotation.y = g.yaw;
          p.copy(g.p);
          velocity.copy(g.v);
          hero.update(
            every / 60,
            g.time,
            g.anim,
            Math.hypot(g.v.x, g.v.z),
            phys,
            !g.air,
            g.traversalAnim,
            g.motion,
            1,
          );
          if (!g.p.equals(p) || !g.v.equals(velocity))
            throw Error("visual pose moved physics");
          if (n < 0) continue;
          hero.root.updateMatrixWorld(true);
          const state = hero.poseState,
            mode = hero.wingMode;
          const row = {
            n,
            state,
            mode,
            y: p.y - floor,
            vy: g.v.y,
            speed: g.motion.speed,
            turn: g.motion.turn,
            pitch: hero.actor.rotation.x,
            bank: hero.actor.rotation.z,
            spread: hero.spread,
            grounded: phys.grounded,
            head: pos("head", 0, 0.115, -0.08).toArray(),
            hip: pos("pelvis").toArray(),
            tail: pos("tailTip").toArray(),
            hands: [-1, 1].map((s) => pos("hand" + s).toArray()),
            boots: [-1, 1].map((s) => pos("foot" + s).toArray()),
            knees: [-1, 1].map((s) => hero.bone("calf" + s).rotation.x),
            wings: [-1, 1].map((s) =>
              ["wing", "wingElbow", "wingWrist", "wingTip"].map(
                (name) => hero.actor.getObjectByName(name + s)?.rotation.z ?? 0,
              ),
            ),
          };
          if (n % 6 === 5 || n === 0 || n === 640) {
            bounds.makeEmpty();
            local
              .copy(hero.root.matrixWorld)
              .invert()
              .multiply(mesh.matrixWorld);
            for (const i of wings) {
              mesh.getVertexPosition(i, vertex).applyMatrix4(local);
              bounds.expandByPoint(vertex);
            }
            row.span = bounds.max.x - bounds.min.x;
            row.low = bounds.min.y;
            row.high = bounds.max.y;
            row.aft = bounds.max.z;
            row.front = bounds.min.z;
          }
          rows.push(row);
        }
      };
      window.results = () => ({ rows, route });
      window.still = (view) => {
        const [a, b, zoom = 1] = {
          rear: [0, 0.11],
          front: [Math.PI, 0.04],
          side: [Math.PI / 2, 0.04, 1.21],
          top: [0, 1.35],
          bank: [0.72, 0.48],
          low: [2.62, -0.39],
          right: [-Math.PI / 2, 0.05, 1.21],
          detail: [-0.22, 0.27, 1.76],
          tip: [0.07, 0.16, 2.32],
        }[view];
        const target = hero.root.localToWorld(
          v(view === "tip" ? 1.1 : 0, 1.12, 0),
        );
        sun.target.position.copy(target);
        sun.position.copy(hero.root.localToWorld(v(-4, 9, 6)));
        camera.position
          .copy(target)
          .add(
            v(
              6 * Math.sin(g.yaw + a) * Math.cos(b),
              6 * Math.sin(b),
              6 * Math.cos(g.yaw + a) * Math.cos(b),
            ),
          );
        camera.zoom = zoom;
        camera.lookAt(target);
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL("image/png").split(",")[1];
      };
      return {
        vertices: position.count,
        wingVertices: wings.length,
        blended,
        triangles: mesh.geometry.index.count / 3,
        bones: mesh.skeleton.bones.length,
        materials: Array.isArray(mesh.material) ? mesh.material.length : 1,
      };
    },
    { draw, width: Number(process.env.WIDTH || 960), every },
  );
  console.log(JSON.stringify(stats));
  if (draw) {
    for (const [n, name] of Object.entries(stills)) {
      await page.evaluate((n) => stepTo(n), Number(n));
      for (const view of angles) {
        const png = await page.evaluate((v) => still(v), view);
        writeFileSync(
          out + "/" + name + "-" + view + ".png",
          Buffer.from(png, "base64"),
        );
      }
    }
  }
  const { rows, route } = await page.evaluate(() => {
    stepTo(795);
    return results();
  });
  writeFileSync(out + "/route.json", JSON.stringify(route));
  writeFileSync(out + "/frames-" + every + ".json", JSON.stringify(rows));
  if (process.env.ROUTE)
    assert.deepEqual(
      route,
      JSON.parse(readFileSync(process.env.ROUTE, "utf8")),
    );
  console.log("trajectory", [...new Set(rows.map((r) => r.state))].join(" / "));
  for (const [n, name] of Object.entries(stills)) {
    const r = rows.find((r) => r.n >= Number(n) && r.span !== undefined);
    if (!r) continue;
    console.log(
      name,
      r.state,
      r.mode,
      ...[r.y, r.vy, r.speed, r.pitch, r.bank, r.span, r.low, r.high].map((x) =>
        x.toFixed(2),
      ),
    );
  }
  assert(rows.every((r) => r.knees.every((k) => k < 0.18 && k > -2.4)));
  assert(rows.some((r) => r.state === "dive" && r.vy < -11));
  assert(rows.some((r) => r.mode === "glide"));
  assert(rows.at(-1).grounded && rows.at(-1).spread < 0.001);
  if (!before) {
    const range = (a, b) => rows.filter((r) => r.n >= a && r.n < b);
    const width = (a, b) =>
      range(a, b)
        .filter((r) => r.span != null)
        .map((r) => r.span);
    const delta = (a) => Math.max(...a) - Math.min(...a);
    const dive = range(378, 391);
    assert(
      dive.length &&
        dive.every(
          (r) => r.head[1] + 0.4 < Math.min(...r.boots.map((p) => p[1])),
        ),
    );
    const tuck = width(375, 391),
      cruise = width(228, 265),
      glide = width(535, 559);
    assert(tuck.length && cruise.length && glide.length);
    assert(Math.max(...tuck) < 0.69 * Math.max(...cruise));
    assert(Math.min(...glide) > 4 && delta(glide) < 0.2);
    assert(range(282, 310).some((r) => r.bank < -0.28));
    assert(range(321, 341).some((r) => r.bank > 0.39));
    const spread = delta(range(218, 280).map((r) => r.tail[0]));
    assert(spread > 0.28 && spread < 1.35);
    const folding = range(628, 669);
    const peak = (key) =>
      Math.max(
        ...folding
          .slice(1)
          .flatMap((r, n) =>
            r[key].map((p, i) =>
              Math.hypot(...p.map((v, k) => v - folding[n][key][i][k])),
            ),
          ),
      );
    const hand = peak("hands"),
      boot = peak("boots");
    assert(hand < 0.12 * every && boot < 0.15 * every);
    console.log("PASS dive / span / glide / both banks / tail / fold", {
      ticks: route.length,
      tailExcursion: spread,
      maxHandStep: hand,
      maxBootStep: boot,
    });
  }
  console.log(
    "PASS real C02 trajectory at",
    60 / every,
    "Hz",
    before ? "R22.1" : "R23",
  );
});
