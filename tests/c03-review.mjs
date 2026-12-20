import { manual, withBrowser } from "./browser.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "v03-shots/c03-review";
mkdirSync(out, { recursive: true });
const final = !!process.env.FINAL,
  face = !!process.env.FACE,
  tailor = !!process.env.TAILOR,
  gait = !!process.env.GAIT,
  model = gait || tailor || face || !!process.env.MODEL;
await withBrowser(
  async (page, ctx) => {
    await manual(page);
    await page.addInitScript(() => {
      let seed = 409;
      Math.random = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    });
    await page.goto("/", { timeout: 240000 });
    await page.waitForFunction(() => window.tick && window.debug, null, {
      timeout: 180000,
    });
    const client = await ctx.newCDPSession(page);
    const box = await page.locator("#stick").boundingBox();
    const pt = (dx, dy, id = 1) => ({
      x: box.x + box.width / 2 + dx,
      y: box.y + box.height / 2 + dy,
      id,
    });
    const touch = (type, ...touchPoints) =>
      client.send("Input.dispatchTouchEvent", { type, touchPoints });
    const start = (y = -39, x = 0) => touch("touchStart", pt(x, y)),
      release = () => touch("touchEnd");
    await page.evaluate(async (model) => {
      const { hero, scene, renderer, camera, game: g, phys } = debug;
      document.querySelector("#adaptive").checked = document.querySelector(
        "#flow",
      ).checked = false;
      const { lane } = await import("/tests/c03-lane.ts");
      lane(scene, phys);
      const render = renderer.render.bind(renderer);
      renderer.render = (s, c) => {
        if (window.skipDraw) return;
        if (s === scene && c === camera && window.view) {
          const [dx, dy, dz, focus] = window.view;
          const { x, y, z } = hero.root.position;
          c.position.set(x + dx, y + dy, z + dz);
          c.lookAt(x, y + focus, z);
          if (window.view[4]) {
            const h = hero
              .bone("hand1")
              .getWorldPosition(hero.root.position.clone());
            c.position.copy(h);
            c.position.x += dx;
            c.position.y += dy;
            c.position.z += dz;
            c.lookAt(h);
          }
          c.layers.enable(1);
        }
        render(s, c);
      };
      window.now = 1e7;
      tick(window.now);
      window.stepQA = (n) => {
        // Tick the real animation mixer and effects between model captures.
        window.skipDraw = true;
        for (let i = 0; i < n; i++) {
          if (model) tick((window.now += 1000 / 60));
          else debug.simulate(1 / 60);
        }
        window.skipDraw = false;
        return {
          p: g.p.toArray(),
          v: g.v.toArray(),
          speed: Math.hypot(g.v.x, g.v.z),
          state: g.anim,
          yaw: g.yaw,
        };
      };
    }, model);
    const run = (n) => page.evaluate((n) => stepQA(n), n);
    const reset = (x = 0, y = 160, z = 12) =>
      page.evaluate(
        ([x, y, z]) => {
          debug.game.warp(x, y, z, 0);
          return stepQA(28);
        },
        [x, y, z],
      );
    const data = {};
    const shot = async (
      name,
      v = [2.74, 1.52, -2.25, 1.05],
      repeat = false,
    ) => {
      const [pic, info] = await page.evaluate(
        ({ view, repeat }) => {
          window.view = view;
          if (repeat) debug.renderer.render(debug.scene, debug.camera);
          else tick((window.now += 1000 / 60));
          const { renderer, hero, game } = debug;
          return [
            renderer.domElement.toDataURL("image/jpeg", 0.955),
            {
              ...stepQA(0),
              pose: hero.poseState,
              eyeOpening: hero.eyeOpening,
              mood: hero.expression.mood.toArray(),
              gaze: hero.expression.gaze.toArray(),
              calls: renderer.info.render.calls,
              triangles: renderer.info.render.triangles,
              hold: game.hold,
              legs: [-1, 1].map((side) =>
                ["thigh", "calf", "foot"].map((part) => {
                  const bone = hero.bone(part + side);
                  return {
                    p: bone
                      .getWorldPosition(hero.root.position.clone())
                      .toArray(),
                    angle: bone.rotation.x,
                  };
                }),
              ),
            },
          ];
        },
        { view: v, repeat },
      );
      assert(pic.length > 5000);
      writeFileSync(
        out + "/" + name + ".jpg",
        Buffer.from(pic.split(",")[1], "base64"),
      );
      data[name] = info;
      console.log(
        name,
        info.state,
        info.speed.toFixed(3),
        info.p.map((x) => x.toFixed(2)).join("/"),
      );
    };
    const spawn = () => reset(0, 18.3, 115);
    if (gait) {
      await spawn();
      await page.keyboard.down("w");
      await run(32);
      await shot("stride", [-1.68, 0.82, -0.69, 0.75]);
      await shot("side", [-2.86, 1.08, -0.24, 0.99], true);
      await shot("back", [-1.02, 1.32, 2.97, 0.96], true);
      assert.deepEqual(data.stride.legs, data.back.legs);
      await page.keyboard.down("Shift");
      await run(25);
      await shot("sprint", [-2.86, 1.1, -0.28, 0.99]);
      await page.keyboard.up("Shift");
      await page.keyboard.press("Space");
      await run(24);
      await shot("jump", [-2.9, 1.14, -0.5, 1.04]);
      await page.keyboard.up("w");
      const grounded = await page.evaluate(() => {
        for (let frame = 1; frame <= 175; frame++) {
          stepQA(1);
          if (debug.phys.grounded && !debug.game.air) return true;
        }
        return false;
      });
      assert(grounded);
      await run(4);
      await shot("land", [-2.8, 1.21, -0.6, 0.9]);
      writeFileSync(out + "/samples.json", JSON.stringify(data, null, 2));
      assert.equal(data.stride.state, "run");
      assert.equal(data.sprint.state, "sprint");
      assert(["jump", "air", "fall"].includes(data.jump.state));
      assert(["land", "hard"].includes(data.land.state));
      console.log(
        "PASS slope run, sprint, jump and collision-confirmed landing",
      );
      return;
    }
    if (tailor) {
      await spawn();
      await shot("neck", [-0.69, 1.39, -0.09, 1.54]);
      await shot("chin", [0, 1.246, -0.54, 1.566]);
      await shot("body", [0, 1.06, -2.65, 1.0]);
      await shot("waist", [0, 1.08, -1.01, 1.04]);
      await shot("legs", [0.12, 0.54, -1.36, 0.53]);
      await shot("rear", [-0.5, 0.85, 1.96, 0.78]);
      await page.keyboard.down("w");
      await run(32);
      await shot("stride", [-1.68, 0.82, -0.69, 0.75]);
      await shot("reverse", [1.58, 0.62, -0.34, 0.64], true);
      await shot("knees", [-0.12, 0.55, -1.57, 0.61], true);
      assert.deepEqual(data.stride.legs, data.reverse.legs);
      // Save a local-space pose for inspecting this exact stride in the viewer.
      const samplePose = () =>
        page.evaluate(() => {
          const bones = debug.hero.root.getObjectByName("Liora").skeleton.bones;
          return Object.fromEntries(
            bones
              .filter((b) =>
                /^(pelvis|chest|head|arm|fore|hand|thigh|calf|foot|tail|hem|mane|tips|ribbon|fin)/.test(
                  b.name,
                ),
              )
              .map((b) => [
                b.name,
                [...b.position.toArray(), ...b.quaternion.toArray()].map(
                  (n) => +n.toFixed(7),
                ),
              ]),
          );
        });
      writeFileSync(
        out + "/stride.json",
        JSON.stringify(await samplePose(), null, 2) + "\n",
      );
      assert.deepEqual(data.stride.legs, data.knees.legs);
      await run(6);
      await shot("pass", [-1.7, 0.67, -0.5, 0.69]);
      writeFileSync(
        out + "/flexion.json",
        JSON.stringify(await samplePose(), null, 2) + "\n",
      );
      await shot("flexion", [-1.1, 0.74, 0, 0.74], true);
      assert.deepEqual(data.pass.legs, data.flexion.legs);
      await run(8);
      await shot("push", [-1.7, 0.67, -0.5, 0.69]);
      await page.keyboard.up("w");
      await spawn();
      await page.keyboard.press("Space");
      await run(19);
      await shot("jump", [1.52, 0.75, -1.07, 0.76]);
      // Jump time depends on the traversal state and actual floor.
      // Wait for collision instead of naming a fixed airborne tick "ground".
      data.contact = await page.evaluate(() => {
        for (let frame = 1; frame <= 180; frame++) {
          const observed = stepQA(1);
          if (debug.phys.grounded && !debug.game.air)
            return { frame, ...observed };
        }
        throw Error("Jump did not reach the floor in 3 seconds");
      });
      await shot("ground", [0.57, 0.64, -1.92, 0.69]);
      writeFileSync(out + "/samples.json", JSON.stringify(data, null, 2));
      assert(data.stride.speed > 1 && data.jump.p[1] > data.waist.p[1] + 0.1);
      assert(Math.abs(data.ground.p[1] - data.waist.p[1]) < 0.06);
      console.log(
        "PASS waist, boots, rear view, stride, jump and return to floor",
      );
      return;
    }
    if (face) {
      await spawn();
      const front = [0, 1.68, -0.68, 1.68];
      await shot("portrait", front);
      await shot("turn", [-0.425, 1.68, -0.51, 1.68]);
      await shot("side", [-0.615, 1.68, 0, 1.68]);
      await shot("opposite", [0.615, 1.68, 0, 1.68]);
      await run(57);
      await shot("glance", front);
      // Observe a real blink without setting the joint or the game clock.
      await page.evaluate(() => {
        for (let i = 0; i < 340; i++) {
          stepQA(1);
          if (debug.hero.eyeOpening === 0) return;
        }
        throw Error("No blink within 5.6 seconds");
      });
      await shot("blink", front);
      await run(16);
      await shot("open", front);
      assert(data.blink.eyeOpening === 0 && data.open.eyeOpening > 0.99);
      await run(33);
      await shot("smile", front);
      await page.keyboard.down("z");
      await run(36);
      await shot("focus", [0.15, 1.66, -0.98, 1.61]);
      await page.keyboard.up("z");
      console.log(
        "Face states",
        data.glance.gaze,
        data.smile.mood,
        data.focus.state,
        data.focus.mood,
      );
      assert(
        data.glance.gaze[0] > 0.5 &&
          data.smile.mood[0] > 0.4 &&
          data.focus.mood[2] > 0.65,
      );
      writeFileSync(out + "/samples.json", JSON.stringify(data, null, 2));
      console.log(
        "PASS idle face views and blink",
        data.blink.eyeOpening,
        data.open.eyeOpening,
      );
      return;
    }
    if (!model) {
      await reset();
      await start(-3);
      data.jitter = await run(60);
      await release();
      await reset();
      await start(-12);
      await run(27);
      await shot("micro");
      await release();
      await reset();
      await start();
      await run(5);
      await shot("start");
      const stop = await run(42);
      await release();
      await run(6);
      await shot("stop");
      data.coast = stop.p[2] - (await run(36)).p[2];
      await reset();
      await start();
      await run(36);
      await touch("touchMove", pt(0, 39));
      await run(5);
      await shot("turn");
      await release();
      await reset(-7, 160, 12);
      await start(-14);
      await run(70);
      await shot("bridge", [1.28, 2.1, 3.55, 0.96]);
      await release();
      await reset(7, 160.12, 13.3);
      await start();
      await run(39);
      await shot("slope");
      await release();
      await reset(14, 160, 12);
      await start();
      await run(33);
      await shot("steps");
      await release();
      await reset();
      await page.tap("#jump");
      await run(27);
      await shot("jump");
      await run(60);
      await shot("land");
      console.log(
        "MEASURE",
        JSON.stringify({ jitter: data.jitter, coast: data.coast }),
      );
      if (final) {
        assert(
          data.jitter.speed < 0.001 &&
            data.coast < 0.17 &&
            data.micro.speed > 0.15 &&
            data.micro.speed < 0.9 &&
            data.turn.v[2] > 0,
        );
      }
    }
    for (const [name, view] of Object.entries({
      front: [0.05, 1.36, -2.72, 1.03],
      side: [2.8, 1.36, -0.03, 1.03],
      back: [0, 1.44, 2.85, 1.03],
      face: [0.27, 1.68, -0.94, 1.59],
    })) {
      await spawn();
      await shot(name, view);
    }
    if (model) {
      await spawn();
      await shot("play", [0.5, 2.18, 4.4, 1.1]);
      data.profile = await page.evaluate(() => {
        const { renderer, hero } = debug,
          gl = renderer.getContext();
        const pixels = new Uint8Array(4),
          time = [];
        const meshes = [];
        hero.root.traverse((m) => {
          if (m.isSkinnedMesh)
            meshes.push([m.geometry.index.count / 3, m.material.type]);
        });
        for (let i = 0; i < 6; i++) {
          const start = performance.now();
          tick((window.now += 1000 / 60));
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
          time.push(performance.now() - start);
        }
        return {
          meshes,
          time,
          canvas: [gl.drawingBufferWidth, gl.drawingBufferHeight],
          engine: navigator.userAgent,
        };
      });
      console.log("PROFILE", data.profile);
    }
    await spawn();
    await page.keyboard.down("w");
    await run(30);
    await shot("run");
    await page.keyboard.up("w");
    await spawn();
    await page.keyboard.press("Space");
    await run(20);
    await shot("air");
    await run(30);
    await page.tap("#attack");
    await run(9);
    await shot("plunge", [3.42, 1.21, -0.82, 0.91]);
    await run(7);
    await shot("impact");
    await spawn();
    for (let i = 1; i <= 4; i++) {
      await page.tap("#attack");
      await run(i === 4 ? 23 : 13);
      await shot("cut" + i, [1.5, 1.33, -3.73, 1.25]);
      await run([0, 11, 13, 15, 21][i]);
    }
    await spawn();
    await page.keyboard.down("z");
    await run(38);
    await shot("charge", [0.4, 1.58, -3.8, 1.18]);
    if (model) await shot("grip", [0.37, 0.17, -0.35, 0, true]);
    await page.keyboard.up("z");
    await run(23);
    await shot("heavy", [2.3, 1.55, -3.2, 1.12]);
    writeFileSync(out + "/samples.json", JSON.stringify(data, null, 2));
    if (final || model) {
      for (let i = 1; i <= 4; i++)
        assert.equal(data["cut" + i].state, "slash" + i);
      assert.equal(data.heavy.state, "heavy");
      assert.equal(data.charge.state, "charge");
      assert.match(data.plunge.state, /plunge/);
    }
  },
  {
    viewport: tailor
      ? { width: 756, height: 784 }
      : face
        ? { width: 1050, height: 900 }
        : { width: 816, height: 464 },
    isMobile: true,
    hasTouch: true,
  },
);
