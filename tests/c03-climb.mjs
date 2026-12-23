// The live GLB, fixed-step Adventure and Rapier in a repeatable, measured lane.
// Optional unretouched frames come from the live skinned geometry.
import { withBrowser } from "./browser.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "v03-shots/climb";
mkdirSync(out, { recursive: true });
const frames = process.env.FRAMES;
await withBrowser(async (page) => {
  await page.goto("/__blank");
  await page.evaluate(
    async ({ height, angle, width, pitch, draw }) => {
      const T = await import("/node_modules/three/build/three.module.js");
      const { Resources } = await import("/src/assets.ts");
      const { Adventure } = await import("/src/game.ts");
      const { Character } = await import("/src/character.ts");
      const { Physics, initPhysics } = await import("/src/physics.ts");
      await initPhysics();
      const phys = new Physics(),
        scene = new T.Scene(),
        sun = new T.DirectionalLight(0xfff2e4, 1.9),
        game = new Adventure(scene, phys, {}, () => {}),
        hero = new Character(
          scene,
          await new Resources().gltf.loadAsync("/liora.glb"),
          sun,
        );
      game.courtSkills = true;
      const floor = 160,
        edge = 0;
      const camera = new T.OrthographicCamera(
        -1.33,
        1.33,
        1.33,
        -1.33,
        0.01,
        100,
      );
      const renderer = draw
        ? new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
        : null;
      if (renderer) {
        renderer.setSize(width, width);
        camera.layers.enable(1);
        scene.background = new T.Color(0xcee1ed);
        sun.position.set(4, 168, 4);
        sun.target.position.y = 160;
        scene.add(
          sun,
          sun.target,
          new T.HemisphereLight(0xfffaff, 0xb7c2dd, 1.85),
        );
        const box = (x, y, z, w, h, d, c) => {
          const m = new T.Mesh(
            new T.BoxGeometry(w, h, d),
            new T.MeshLambertMaterial({ color: c }),
          );
          m.position.set(x, y + floor, z);
          scene.add(m);
        };
        box(0, -0.05, 0, 40, 0.1, 50, 0x8eaeb8);
        box(0, height / 2, edge - 4, 8, height, 8, 0x275269);
        for (let j = 1; j < height / 0.2; j++)
          box(
            0,
            0.2 * j,
            edge,
            8,
            j % 5 ? 0.007 : 0.018,
            0.005,
            j % 5 ? 0x456c80 : 0xedc783,
          );
        box(0, height - 0.07, edge, 8, 0.036, 0.006, 0xffda96);
      }
      phys.box(0, floor - 0.5, 0, 40, 1, 60);
      phys.box(0, floor + height / 2, edge - 4, 8, height, 8);
      game.warp(0, 160, 2.8, 0);
      const v = new T.Vector3(0, 0, -1);
      let n = 0;
      window.stepCliff = (stop, record) => {
        const rows = [];
        for (; n <= stop; n++) {
          if (n === 0) v.setScalar(0);
          if (n === 12) v.set(0, 0, -1);
          if (game.p.z < -1.45) v.setScalar(0);
          game.tick(v, false, false, 0);
          hero.root.position.copy(game.p);
          hero.root.rotation.y = game.yaw;
          const motion = game.motion;
          hero.update(
            1 / 60,
            game.time,
            game.anim,
            motion.speed,
            phys,
            !game.air,
            game.traversalAnim,
            motion,
            1,
          );
          const p = (bone, x = 0, y = 0, z = 0) => {
            const a = hero.bone(bone).localToWorld(new T.Vector3(x, y, z));
            a.y -= floor;
            return a.toArray();
          };
          const limbs = [1, -1].map((s) => ({
            arm: p("arm" + s),
            elbow: p("fore" + s),
            wrist: p("hand" + s),
            palm: p("palm" + s),
            tip: p("middle3_" + (s === 1 ? "R" : "L"), 0, -0.015),
            hip: p("thigh" + s),
            knee: p("calf" + s),
            ankle: p("foot" + s),
            toe: p("foot" + s, 0, -0.125, -0.15),
            flex: hero.bone("calf" + s).rotation.x,
            bend: hero.bone("hand" + s).quaternion.angleTo(new T.Quaternion()),
          }));
          const hit = phys.controller.computedCollision(0);
          rows.push({
            n,
            y: game.p.y - floor,
            z: game.p.z,
            vy: game.v.y,
            state: hero.poseState,
            anim: game.anim,
            phase: motion.climbPhase,
            crest: motion.crest,
            wall: phys.wall,
            energy: game.energy,
            hint: motion.ledge,
            head: p("head"),
            pelvis: p("pelvis"),
            limbs,
            hit: hit && [
              hit.normal1.z,
              hit.normal1.y,
              hit.witness1.z,
              hit.witness1.y - floor,
            ],
          });
        }
        let frame;
        if (record) {
          const y = game.p.y + 0.87,
            z = game.p.z - 0.11;
          camera.position.set(
            12 * Math.sin(angle),
            y + pitch,
            z + 12 * Math.cos(angle),
          );
          camera.lookAt(0, y, z);
          renderer.render(scene, camera);
          frame = renderer.domElement
            .toDataURL("image/jpeg", 0.97)
            .split(",")[1];
        }
        return { rows, frame };
      };
    },
    {
      height: Number(process.env.H || 5),
      angle: Number(process.env.ANGLE || 1.53),
      width: Number(process.env.WIDTH || 536),
      pitch: Number(process.env.PITCH || 0.35),
      draw: !!frames,
    },
  );
  const rows = [];
  const limit = Number(process.env.LIMIT || 425);
  const list =
    frames === "all"
      ? Array.from({ length: Math.floor(limit / 2) + 1 }, (_, i) => i * 2)
      : frames
        ? frames.split(",").map(Number)
        : [];
  for (const n of [...new Set([...list, limit])]) {
    const { rows: data, frame } = await page.evaluate(
      ([i, draw]) => stepCliff(i, draw),
      [n, list.includes(n)],
    );
    rows.push(...data);
    if (frame)
      writeFileSync(
        out + "/" + String(n).padStart(3, "0") + ".jpg",
        Buffer.from(frame, "base64"),
      );
  }
  writeFileSync(out + "/climb.json", JSON.stringify(rows));
  const states = rows.filter((r, i) => r.state !== rows[i - 1]?.state);
  console.log(
    "poses",
    states.map((r) => r.n + " " + r.state + " " + r.y.toFixed(2)).join(", "),
  );
  const walls = rows.filter((r) => r.wall),
    grip = rows.filter((r) => r.anim === "climb");
  console.log(
    "wall",
    walls.length,
    "climb",
    grip.length,
    "hit",
    walls[3]?.hit,
    "last",
    rows.at(-1).y,
    rows.at(-1).z,
  );
  console.log(
    "crest",
    rows.filter((r) => r.crest).length,
    "hands",
    grip[14]?.limbs.map((l) => l.palm),
    "feet",
    grip[14]?.limbs.map((l) => l.toe),
  );
  if (process.env.REFERENCE) return;
  assert.equal(states.filter((r) => r.state === "climb").length, 1);
  assert(states.some((r) => r.state === "mantle"));
  assert(rows.at(-1).z < -1.4);
});
