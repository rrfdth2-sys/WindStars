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
    async ({
      height,
      angle,
      width,
      pitch,
      draw,
      every,
      skin,
      fast,
      release,
      alpha,
      kick,
      jump,
      lateral,
    }) => {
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
      const mesh = hero.actor.getObjectByName("Liora");
      const groups = new Map();
      const vertex = new T.Vector3();
      if (skin) {
        const { skinIndex, skinWeight } = mesh.geometry.attributes;
        for (let i = 0; i < skinIndex.count; i++) {
          let j = 0;
          for (let c = 1; c < 4; c++)
            if (skinWeight.getComponent(i, c) > skinWeight.getComponent(i, j))
              j = c;
          const name = mesh.skeleton.bones[skinIndex.getComponent(i, j)].name;
          const group = /^(hand|palm|thumb|index|middle|ring|little)/.test(name)
            ? "hands"
            : /^foot/.test(name)
              ? "boots"
              : /^(thigh|calf|flex)/.test(name)
                ? "legs"
                : /^(fore|arm)/.test(name)
                  ? "arms"
                  : /^(head|chest)/.test(name)
                    ? "body"
                    : /^(tail|fin)/.test(name)
                      ? "tail"
                      : /^(blade|scabbard)/.test(name)
                        ? "blade"
                        : "";
          if (!group) continue;
          if (!groups.has(group)) groups.set(group, []);
          groups.get(group).push(i);
        }
      }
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
          if (lateral && n === 74) v.set(0.6, 0, -0.8);
          if (lateral && n === 165) v.set(0, 0, -1);
          if (jump && n === jump) game.press("jump");
          if (kick && n === kick) {
            game.press("jump");
            v.setScalar(0);
          }
          if (release && n === release) v.setScalar(0);
          game.tick(v, fast, false, 0);
          if (n % every !== 0) continue;
          hero.root.position.lerpVectors(game.prev, game.p, alpha);
          hero.root.rotation.y = game.yaw;
          const motion = game.motion;
          hero.update(
            every / 60,
            game.time,
            game.anim,
            motion.speed,
            phys,
            !game.air,
            game.traversalAnim,
            motion,
            alpha,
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
          const gaps = {};
          if (
            skin &&
            game.p.z < 1.25 &&
            (game.p.z > -0.14 || motion.climbWeight > 0)
          ) {
            hero.root.updateMatrixWorld(true);
            for (const [name, list] of groups) {
              let low = Infinity;
              for (const i of list) {
                mesh
                  .getVertexPosition(i, vertex)
                  .applyMatrix4(mesh.matrixWorld);
                const d = Math.max(vertex.z, vertex.y - floor - height);
                low = Math.min(low, d);
              }
              gaps[name] = +low.toFixed(5);
            }
          }
          rows.push({
            n,
            y: game.p.y - floor,
            z: game.p.z,
            vy: game.v.y,
            state: hero.poseState,
            anim: game.anim,
            phase: motion.climbPhase,
            load: motion.climbWeight,
            crest: motion.crest,
            wall: phys.wall,
            energy: game.energy,
            hint: motion.ledge,
            head: p("head"),
            pelvis: p("pelvis"),
            limbs,
            gaps,
            tail: p("tailTip"),
            shaft: p("blade", 0, 1.085),
            scabbard: p(
              "scabbard",
              0,
              1.085 * Math.cos(1.83),
              1.085 * Math.sin(1.83),
            ),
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
            game.p.x + 12 * Math.sin(angle),
            y + pitch,
            z + 12 * Math.cos(angle),
          );
          camera.lookAt(game.p.x, y, z);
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
      every: Number(process.env.EVERY || 1),
      alpha: Number(process.env.ALPHA || 1),
      skin: !!process.env.SKIN,
      fast: !!process.env.FAST,
      release: Number(process.env.RELEASE || 0),
      kick: Number(process.env.KICK || 0),
      jump: Number(process.env.JUMP || 0),
      lateral: !!process.env.LATERAL,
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
  if (process.env.SKIN) {
    const tested = rows.filter((r) => r.gaps.hands != null);
    for (const name of Object.keys(tested[0].gaps)) {
      const worst = tested.reduce((a, b) =>
        a.gaps[name] < b.gaps[name] ? a : b,
      );
      console.log(
        "surface",
        name,
        worst.gaps[name],
        "tick",
        worst.n,
        "state",
        worst.state,
      );
      if (!process.env.REFERENCE)
        assert(
          worst.gaps[name] >= -0.006,
          name + " inside wall on frame " + worst.n,
        );
    }
  }
  if (process.env.REFERENCE) return;
  const height = Number(process.env.H || 5);
  // Count planted contacts only after the catch blend has finished. A
  // running jump reaches its first handhold well above the ground.
  const steady = grip.filter((r) => r.load === 1 && r.y < height - 1.96);
  const dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  const range = (a) => Math.max(...a) - Math.min(...a);
  assert.equal(
    rows.filter((r, i) => r.anim === "climb" && rows[i - 1]?.anim !== "climb")
      .length,
    1,
  );
  const shift = Math.max(...grip.map((r) => dist(r.shaft, r.scabbard)));
  assert(shift < 0.0001, "blade separated from scabbard " + shift);
  if (steady.length > 12) {
    const joints = steady.flatMap((r) => r.limbs);
    for (const [a, b] of [
      ["arm", "elbow"],
      ["elbow", "wrist"],
      ["hip", "knee"],
      ["knee", "ankle"],
    ]) {
      assert(
        range(joints.map((l) => dist(l[a], l[b]))) < 0.0001,
        "stretched " + a,
      );
    }
    const flex = joints.map((l) => l.flex);
    assert(Math.min(...flex) > -2.5 && Math.max(...flex) < -0.1);
    assert(Math.max(...joints.map((l) => l.bend)) <= 1.461);
    const swing = range(steady.map((r) => r.tail[0]));
    assert(swing > 0.09);
    // Each plant should stay at the same *world* height while the
    // capsule climbs. Do not count the handover at either end.
    for (const key of ["wrist", "ankle"]) {
      const drift = [];
      for (const side of [0, 1]) {
        const phase = (r) =>
          (r.phase + side * 0.5 + (key === "ankle" ? 0.553 : 0)) % 1;
        let samples = 0;
        for (let i = 1; i < steady.length; i++) {
          const a = steady[i - 1],
            b = steady[i];
          if (phase(a) >= 0.08 && phase(b) > phase(a) && phase(b) < 0.48) {
            samples++;
            drift.push(Math.abs(a.limbs[side][key][1] - b.limbs[side][key][1]));
          }
        }
        assert(samples > 0, "missing plant " + key + " " + side);
      }
      console.log(
        "vertical drift",
        key,
        drift.length,
        "pairs, max metres",
        Math.max(...drift),
      );
      assert(Math.max(...drift) < 0.001);
    }
    console.log(
      "hinge",
      Math.min(...flex),
      Math.max(...flex),
      "tail span",
      swing,
      "sheath error",
      shift,
    );
  }
  if (process.env.RELEASE || process.env.KICK) {
    assert(!states.some((r) => r.state === "mantle"));
    assert(
      states.some((r) => r.state === "fall") &&
        rows.at(-1).y < 0.03 &&
        rows.at(-1).z > 0.35,
    );
    if (process.env.KICK)
      assert(states.some((r) => r.anim === "jump" && r.vy > 5));
  } else {
    assert(states.some((r) => r.state === "mantle"));
    assert(rows.at(-1).z < -1.4 && Math.abs(rows.at(-1).y - height) < 0.03);
  }
  console.log("PASS contact, grip, hinge, stowed blade and exit");
});
