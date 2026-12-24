import assert from "node:assert/strict";
import { withBrowser } from "./browser.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
const out = process.env.OUT || "v03-shots/liyue";
mkdirSync(out, { recursive: true });
await withBrowser(async (page) => {
  if (process.env.KNEES && process.env.BASELINE && process.env.R8_GLB)
    await page.route("**/liora.glb", (route) =>
      route.fulfill({
        path: process.env.R8_GLB,
        contentType: "model/gltf-binary",
      }),
    );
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
      hero
        .bone("middle2_R")
        .quaternion.angleTo(
          new T.Quaternion().fromArray(
            hero.bone("middle2_R").userData.gripRotation,
          ),
        );
    if (!baseline) {
      if (
        !mesh.material.map ||
        g.attributes.uv.count !== g.attributes.position.count
      )
        throw Error("Missing eye atlas");
      if (finger() < 0.7) throw Error("Hand did not relax after holstering");
      if (skeleton.bones.length !== 71 || file.animations.length !== 28)
        throw Error("Unexpected rig");
    }
    // The blade is part of the live mesh. Limit drawing to its triangles
    // for the three weapon details, after the complete character views.
    window.checkHand = () => {
      const hand = hero.bone("hand1"),
        palm = hero.bone("palm1"),
        q = new T.Quaternion();
      const incoming = hand.position.clone().normalize();
      let maxBend = 0,
        maxPalm = 0,
        held = 0;
      const segments = skeleton.bones.filter((b) =>
        /^(index|middle|ring|little|thumb)[23]_R$/.test(b.name),
      );
      if (segments.length !== 10) throw Error("Missing finger chains");
      const lengths = segments.map((b) => b.position.length());
      const states = new Set();
      for (let i = 0; i < 166; i++) {
        if ([0, 23, 48, 75].includes(i)) {
          game.press("down");
          game.press("up");
        }
        advance(1);
        for (const [j, b] of segments.entries()) {
          if (
            Math.abs(b.position.length() - lengths[j]) > 1e-6 ||
            b.quaternion.angleTo(q) > 1.72
          )
            throw Error("Folded or stretched phalanx: " + b.name);
        }
        if (game.motion.draw < 0.99) continue;
        held++;
        states.add(game.anim);
        maxBend = Math.max(maxBend, hand.quaternion.angleTo(q));
        const out = palm.position.clone().applyQuaternion(hand.quaternion);
        maxPalm = Math.max(maxPalm, incoming.angleTo(out));
        if (finger() > 0.001) throw Error("Released a finger before the blade");
      }
      if (
        !held ||
        !["slash1", "slash2", "slash3", "slash4"].every((name) =>
          states.has(name),
        ) ||
        maxBend > 0.75 ||
        maxPalm > 0.91
      )
        throw Error(
          "Missing strike or excessive wrist angle: " +
            JSON.stringify({ held, maxBend, maxPalm }),
        );
      return { held, maxBend, maxPalm, states: [...states] };
    };
    window.measure = () => {
      scene.updateMatrixWorld(true);
      const point = new T.Vector3(),
        inv = blade.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
      const mins = {};
      const attr = g.attributes;
      for (let i = 0; i < attr.position.count; i++) {
        const name = skeleton.bones[attr.skinIndex.getX(i)].name;
        const match = /^(index|middle|ring|little|thumb)\d_R$/.exec(name);
        if (!match) continue;
        mesh
          .applyBoneTransform(i, point.fromBufferAttribute(attr.position, i))
          .applyMatrix4(inv);
        const key = match[1];
        mins[key] = Math.min(mins[key] ?? 1, Math.hypot(point.x, point.z));
      }
      return mins;
    };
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
      if (lane) cam.position.y += 1.24;
      cam.lookAt(focus);
      sun.position.set(
        Math.sin(angle + 0.65) * 6,
        168,
        -Math.cos(angle + 0.65) * 6,
      );
      sun.target.position.copy(game.p);
      if (weapon === "grip") {
        const center = blade.getWorldPosition(new T.Vector3()),
          q = hero.bone("hand1").getWorldQuaternion(new T.Quaternion());
        cam.up.set(0, 1, 0).applyQuaternion(q);
        cam.position
          .set(0.154 * Math.sin(angle), -0.028, -0.154 * Math.cos(angle))
          .applyQuaternion(q)
          .add(center);
        cam.lookAt(center);
        sun.position
          .set(6 * Math.sin(angle + 0.65), 5, -6 * Math.cos(angle + 0.65))
          .applyQuaternion(q)
          .add(center);
        sun.target.position.copy(center);
      } else if (weapon) {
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
    let lane = false;
    window.prepareLane = () => {
      lane = true;
      const floor = new T.Mesh(
        new T.PlaneGeometry(20, 80),
        new T.MeshBasicMaterial({ color: 0xcad9eb }),
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = 159.997;
      const lines = new T.GridHelper(54, 54, 0x98b4ce, 0xb7c9df);
      lines.position.y = 160;
      scene.add(lines, floor);
    };
    window.measureGait = () => {
      const point = (name) =>
        hero.bone(name).getWorldPosition(new T.Vector3()).sub(game.p).toArray();
      const xyz = (name) => hero.bone(name).rotation.toArray().slice(0, 3);
      return {
        action: game.anim,
        p: game.p.toArray(),
        phase: game.motion.phase,
        vy: game.v.y,
        pelvis: point("pelvis"),
        shoulders: [-1, 1].map((s) => point("arm" + s)),
        knees: [-1, 1].map((s) => point("calf" + s)),
        toes: [-1, 1].map((s) =>
          hero
            .bone("foot" + s)
            .localToWorld(new T.Vector3(0, -0.164, -0.158))
            .sub(game.p)
            .toArray(),
        ),
        hip: xyz("pelvis"),
        chest: xyz("chest"),
        tip: point("tailTip"),
        chain: ["tail", "tailMid", "fin", "tailBend", "tailFan", "tailTip"].map(
          point,
        ),
        root: point("tail"),
        arms: [-1, 1].map((s) => xyz("arm" + s)),
        legs: kneeSample(),
        feet: [-1, 1].map((s) => point("foot" + s)),
      };
    };
    window.measureCombo = () => {
      const world = (node, y = 0) =>
        node
          .localToWorld(new T.Vector3(0, y, 0))
          .sub(game.p)
          .toArray();
      return {
        ...measureGait(),
        age: game.motion.age,
        strike: game.strike,
        hand: world(hero.bone("hand1")),
        blade: world(blade, 1.085),
        wrist: hero.bone("hand1").quaternion.angleTo(new T.Quaternion()),
      };
    };
    window.jointCount = skeleton.bones.length;
    window.kneeSample = () =>
      [-1, 1].flatMap((s) =>
        ["thigh", "calf", "foot"].map((name) => hero.bone(name + s).rotation.x),
      );

    // Inspect both rendered eye regions independently in the fixed
    // 624 x 448 close-up. A pose flag alone cannot detect iris leakage.
    window.eyeInfo = () => ({
      regions: [198, 360].map((left) => {
        const gl = r.getContext(),
          pixels = new Uint8Array(66 * 86 * 4);
        gl.readPixels(
          left,
          448 - 303,
          66,
          86,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          pixels,
        );
        let blue = 0,
          ink = 0;
        for (let n = 0; n < pixels.length; n += 4) {
          const [red, green, blueChannel] = [
            pixels[n],
            pixels[n + 1],
            pixels[n + 2],
          ];
          if (blueChannel > 100 && blueChannel - red > 46 && green - red > 30)
            blue++;
          if (red < 85 && green < 65 && blueChannel < 78) ink++;
        }
        return { blue, ink };
      }),
      time: game.time,
      opening: hero.eyeOpening,
      scale: hero.bone("eyes").scale.y,
    });
  }, !!process.env.BASELINE);
  if (!process.env.BASELINE) {
    const relaxed = await page.evaluate(() => measure());
    console.log("Resting fingers by stowed handle", relaxed);
    if (Object.values(relaxed).some((r) => r < 0.019))
      throw Error("Relaxed hand inside stowed grip");
  }
  async function snap(name, ...args) {
    const data = await page.evaluate((args) => draw(...args), args);
    writeFileSync(
      out + "/" + name + ".png",
      Buffer.from(data.split(",")[1], "base64"),
    );
  }
  if (process.env.COMBO) {
    await page.evaluate(() => prepareLane());
    const rows = [];
    const sample = process.env.COMBO === "sample";
    const interval = process.env.COMBO === "smooth" ? 2 : 3;
    for (let frame = 0; frame < 156 / interval; frame++) {
      const ticks = await page.evaluate(
        ({ frame, interval }) => {
          return Array.from({ length: interval }, (_, i) => {
            if ([6, 29, 54, 81].includes(frame * interval + i)) {
              game.press("down");
              game.press("up");
            }
            advance(1);
            return measureCombo();
          });
        },
        { frame, interval },
      );
      rows.push(...ticks);
      if (!sample)
        await snap(
          "combo" + String(frame).padStart(2, "0"),
          1.12,
          1.365,
          3.1,
          640,
          432,
        );
    }
    writeFileSync(out + "/combo.json", JSON.stringify(rows));
    const states = [...new Set(rows.map((r) => r.action))];
    assert.deepEqual(
      states.filter((a) => a.startsWith("slash")),
      ["slash1", "slash2", "slash3", "slash4"],
    );
    console.log("PASS 156 combat ticks", states);
    return;
  }
  if (process.env.GAIT) {
    await page.evaluate(() => prepareLane());
    const rows = [],
      ticks = [];
    for (let frame = 0; frame < 84; frame++) {
      const sample = await page.evaluate((frame) => {
        if (frame === 48) game.press("jump");
        return Array.from({ length: 3 }, () => {
          advance(1, frame < 26 ? 0.56 : frame < 72 ? 1 : 0);
          return measureGait();
        });
      }, frame);
      ticks.push(...sample);
      const pose = sample[2];
      rows.push(pose);
      // Leave vertical travel visible on takeoff while keeping the landing in frame.
      const height = 1.08 - Math.min(0.28, (pose.p[1] - 160) * 0.29);
      if (["rear", "follow"].includes(process.env.GAIT) && frame < 44)
        await snap(
          "gait" + String(frame).padStart(2, "0"),
          Math.PI,
          1.04,
          2.36,
          512,
          512,
        );
      else if (process.env.GAIT === "rear") continue;
      else if (process.env.GAIT === "side") {
        if (
          [12, 32, 34, 35, 36, 37, 38, 39, 40, 50, 60, 70, 77].includes(frame)
        )
          await snap("side" + frame, -1.5, height, 2.55, 528, 508);
      } else if (
        process.env.GAIT !== "sample" &&
        (process.env.GAIT !== "apex" || (frame >= 48 && frame < 75))
      )
        await snap(
          "gait" + String(frame).padStart(2, "0"),
          -1.06,
          height,
          2.6,
          512,
          512,
        );
    }
    writeFileSync(out + "/ticks.json", JSON.stringify(ticks));
    writeFileSync(out + "/gait.json", JSON.stringify(rows));
    const states = new Set(rows.map((r) => r.action));
    for (const name of ["walk", "run", "jump", "air", "fall", "land", "idle"])
      assert(states.has(name), name);
    console.log("PASS 84 locomotion samples", [...states]);
    return;
  }
  if (process.env.KNEES) {
    // One renderer and the normal 60 Hz Character.update. Compare identical
    // mid-run frames on the flat lane, independent of vegetation or camera bob.
    const count = await page.evaluate(() => {
      advance(28, 1);
      return window.jointCount;
    });
    assert.equal(count, process.env.BASELINE ? 62 : 71);
    const poses = [];
    for (let i = 0; i < 36; i++) {
      poses.push(
        await page.evaluate(() => {
          advance(2, 1);
          return window.kneeSample();
        }),
      );
      await snap(
        "run" + String(i).padStart(2, "0"),
        -1.44,
        0.575,
        1.24,
        552,
        540,
      );
    }
    writeFileSync(out + "/poses.json", JSON.stringify(poses));
    console.log("PASS 36 running poses", count, "joints");
    return;
  }
  if (process.env.EXPRESSIONS) {
    // Sample the unmodified idle timeline at 20 fps on the normal 60 Hz tick.
    for (let i = 0; i < 80; i++) {
      await snap("idle" + String(i).padStart(2, "0"), 0, 1.65, 0.362, 640, 512);
      await page.evaluate(() => advance(3));
      if (i % 10 === 0) console.log("idle", i);
    }
    console.log("PASS 80 frames of idle gaze, blink, smile and release");
    return;
  }
  if (process.env.BLINK) {
    await page.evaluate(() => advance(77));
    const samples = [];
    for (let i = 0; i <= 22; i++) {
      await snap(
        "frame" + String(i).padStart(2, "0"),
        0,
        1.638,
        0.258,
        624,
        448,
      );
      const row = await page.evaluate(() => eyeInfo());
      samples.push(row);
      console.log(
        i,
        row.time.toFixed(3),
        row.opening.toFixed(3),
        row.scale.toFixed(3),
      );
      await page.evaluate(() => advance(1));
    }
    writeFileSync(out + "/blink.json", JSON.stringify(samples, null, 2));
    const shut = samples.filter((row) => row.opening === 0);
    assert(shut.length >= 3, "missed full closure");
    assert(
      samples.every((row) => row.scale === 1),
      "blink scaled the eye patch",
    );
    for (const row of [samples[0], samples.at(-1)]) {
      assert.equal(row.opening, 1);
      for (const region of row.regions)
        assert(region.blue > 300, "iris missing");
    }
    for (const row of shut)
      for (const region of row.regions) {
        assert.equal(region.blue, 0, "iris visible through closed lid");
        assert(region.ink > 80, "missing lash line");
      }
    console.log(
      "PASS 23 game poses, fixed eye scale, no cyan leakage at closure",
      shut[0].regions,
    );
    return;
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
  if (!process.env.BASELINE) {
    const mins = await page.evaluate(() => measure());
    console.log("Nearest skinned finger radii from blade axis", mins);
    if (
      Object.keys(mins).length !== 5 ||
      Object.values(mins).some((r) => r < 0.0164 || r > 0.022)
    )
      throw Error("Grip surface check failed");
    await snap("wrist", -0.86, 0, 0.45, 820, 820, "grip");
    await snap("thumb", -1.47, 0, 0.212, 820, 820, "grip");
    await snap("curl", 1.88, 0, 0.212, 820, 820, "grip");
    await snap("fingers", -2.82, 0, 0.212, 820, 820, "grip");
  }
  await page.evaluate(() => weaponView());
  for (const [name, angle] of [
    ["blade", 0],
    ["edge", a / 2],
    ["reverse", a],
  ])
    await snap(name, angle, 0, 1.36, 374, 1152, true);
  await page.evaluate(() => restoreHand());
  if (!process.env.BASELINE)
    console.log("Wrist radians", await page.evaluate(() => checkHand()));
  console.log(
    "PASS model views with Character.update and current game skin",
    process.env.BASELINE
      ? "baseline"
      : "eye atlas, 65 original joints + 6 wing joints, open / close / cancel grip",
  );
});
