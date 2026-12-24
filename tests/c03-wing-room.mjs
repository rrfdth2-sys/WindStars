// Exercise the game capsule against actual Rapier floors, walls and soffits.
// Distances below are measured on posed GLB vertices, not bind-pose bounds.
import { withBrowser } from "./browser.mjs";
import assert from "node:assert/strict";
await withBrowser(async (page) => {
  await page.goto("/__blank");
  const cases = await page.evaluate(async () => {
    const T = await import("/node_modules/three/build/three.module.js");
    const { Resources } = await import("/src/assets.ts");
    const { Adventure } = await import("/src/game.ts");
    const { Character } = await import("/src/character.ts");
    const { Physics, initPhysics } = await import("/src/physics.ts");
    await initPhysics();
    const phys = new Physics(),
      scene = new T.Scene(),
      g = new Adventure(scene, phys, {}, () => {});
    const hero = new Character(
      scene,
      await new Resources().gltf.loadAsync("/liora.glb"),
      new T.DirectionalLight(),
    );
    g.courtSkills = true;
    const floor = 76;
    phys.box(0, floor - 0.5, 0, 500, 1, 500);
    const crown = [],
      wing = [],
      boot = [],
      sheath = [],
      mesh = hero.actor.getObjectByName("Liora");
    const idx = mesh.geometry.attributes.skinIndex;
    for (let i = 0; i < idx.count; i++) {
      const name = mesh.skeleton.bones[idx.getX(i)].name;
      if (name === "head") crown.push(i);
      if (name.startsWith("wing")) wing.push(i);
      if (name.startsWith("foot")) boot.push(i);
      if (name === "blade" || name === "scabbard") sheath.push(i);
    }
    const v = new T.Vector3(),
      dir = new T.Vector3();
    const box = new T.Box3();
    function limits(list) {
      box.makeEmpty();
      for (const i of list)
        box.expandByPoint(
          mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld),
        );
      return box;
    }
    function run(name, x, steps, skip) {
      g.warp(x, floor, 0, 0);
      g.cd.R = 0;
      const side =
        name === "right" || name === "corner" ? 1 : name === "left" ? -1 : 0;
      const passage = name === "tunnel" || name === "bank";
      const roof = name === "roof" || name === "corner" || passage;
      const report = {
        name,
        skip,
        minGround: 999,
        minBoot: 999,
        touchdown: 999,
        minSword: 999,
        crown: 999,
        ceiling: 999,
        wall: 999,
        farSide: 0,
        wallFrame: -1,
        ceilingFrame: -1,
        groundFrame: -1,
        approach: false,
        contact: false,
        steep: 0,
        landAngle: 0,
      };
      for (let n = -12; n < steps; n++) {
        if (n === 0) g.press("R");
        if (name === "glide" && n === 106) g.press("R");
        const fall = n >= 108;
        const moving = name === "glide" || name === "diagonal" || passage;
        dir.set(0, 0, moving && n >= 35 ? -1 : 0);
        if (name === "bank" && n >= 57 && n < 85) dir.set(0.96, 0, -0.28);
        g.tick(dir, fall, n >= 0 && n < 92 && (!side || roof), 0);
        if ((n + 1) % skip) continue;
        hero.root.position.copy(g.p);
        hero.root.rotation.y = g.yaw;
        hero.update(
          skip / 60,
          g.time,
          g.anim,
          Math.hypot(g.v.x, g.v.z),
          phys,
          !g.air,
          g.traversalAnim,
          g.motion,
          1,
        );
        if (n < 0) continue;
        hero.root.updateMatrixWorld(true);
        if (hero.poseState === "approach") report.approach = true;
        if (fall && hero.actor.rotation.x < report.steep)
          report.steep = hero.actor.rotation.x;
        if (fall && phys.grounded && !report.contact) {
          report.contact = true;
          report.landAngle = hero.actor.rotation.x;
          report.contactAt = n;
          report.action = g.anim;
        }
        const bounds = limits(wing);
        if (bounds.min.y - floor < report.minGround) {
          report.groundFrame = n;
          report.minGround = bounds.min.y - floor;
        }
        if (side) {
          const gap = 1.12 - (side > 0 ? bounds.max.x - x : x - bounds.min.x);
          if (gap < report.wall) {
            report.wall = gap;
            report.wallFrame = n;
            report.wallDist = 1.12 - side * (g.p.x - x);
          }
          report.farSide = Math.max(
            report.farSide,
            side > 0 ? g.p.x - bounds.min.x : bounds.max.x - g.p.x,
          );
        }
        if (roof) {
          const room = floor + 7 - bounds.max.y;
          const headroom = floor + 7 - limits(crown).max.y;
          if (headroom < report.crown) {
            report.crown = headroom;
            report.crownFrame = n;
          }
          if (room < report.ceiling) {
            report.ceiling = room;
            report.ceilingFrame = n;
          }
        }
        if (n >= 0 && (g.p.y < floor + 2 || phys.grounded)) {
          const heel = limits(boot).min.y - floor;
          if (g.anim === "hard" || g.anim === "land")
            report.touchdown = Math.min(report.touchdown, heel);
          if (heel < report.minBoot) {
            report.minBoot = heel;
            report.bootFrame = n;
            report.bootAngle = hero.actor.rotation.x;
            report.bootAction = g.anim;
          }
          report.minSword = Math.min(
            report.minSword,
            limits(sheath).min.y - floor,
          );
        }
      }
      report.end = Math.round((g.p.y - floor) * 100) / 100;
      report.last = g.anim;
      return report;
    }
    for (const s of [-1, 1])
      phys.box(40 * s + s * 1.62, floor + 8, 0, 1, 16, 30);
    phys.box(80, floor + 7.5, 0, 24, 1, 24);
    phys.box(161.62, floor + 8, 0, 1, 16, 30);
    phys.box(160, floor + 7.5, 0, 24, 1, 24);
    // A runway long enough to stay under the roof through two opposing
    // banks. Sample both the rigid horn tips and the deforming flight feathers.
    phys.box(-160, floor + 7.5, 0, 72, 1, 84);
    const results = [];
    for (const skip of [1, 4, 6]) {
      results.push(
        run("vertical", 0, 232, skip),
        run("diagonal", -80, 232, skip),
        run("glide", 120, 440, skip),
      );
    }
    for (const [name, x] of [
      ["left", -40],
      ["right", 40],
      ["roof", 80],
      ["corner", 160],
      ["tunnel", -160],
      ["bank", -160],
    ])
      for (const skip of [1, 4, 6]) results.push(run(name, x, 108, skip));
    return results;
  });
  for (const row of cases)
    console.log(
      JSON.stringify(row, (k, v) =>
        v === 999 || (k.endsWith("Frame") && v === -1)
          ? undefined
          : typeof v === "number"
            ? +v.toFixed(4)
            : v,
      ),
    );
  for (const row of cases) {
    assert(row.minGround > 0 && row.minBoot > -0.0005 && row.minSword > 0);
    if (row.name === "glide")
      assert(row.touchdown >= 0 && row.touchdown < 0.005, JSON.stringify(row));
    if (row.ceilingFrame >= 0)
      assert(row.ceiling > 0 && row.crown > 0, JSON.stringify(row));
    if (row.wallFrame >= 0) assert(row.wall > 0 && row.farSide > 1.82);
    if (row.wallFrame < 0 && row.ceilingFrame < 0)
      assert(row.contact && row.approach && Math.abs(row.landAngle) < 0.36);
  }
  console.log("PASS measured wing-room cases", cases.length);
});
