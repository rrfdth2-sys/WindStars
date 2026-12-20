// Integration-only. Run with the Studio V2 checkout as cwd, NOT in the base S2-X game.
// Use the standard isolated trial. Never insert extra meshes, colliders or player saves.
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { manual, ready, steps, withBrowser } from "./browser.mjs";
import { adaptPlacement } from "../tools/e09-pack.mjs";
import { requireApproved } from "../src/resources/registry.ts";

if (!existsSync("src/cartography/active.ts"))
  throw Error("运行目录需为含区域试走的 Studio V2 工程");
const districts = JSON.parse(
  readFileSync(process.argv[2] || ".studio-build/districts.json", "utf8"),
);
const digest = createHash("sha256")
  .update(JSON.stringify(districts))
  .digest("hex");
const expected = districts.flatMap((d) =>
  d.features
    .filter((f) => f.kind === "model")
    .map((f) => {
      const asset = requireApproved(f.model);
      const variants = [asset.name, ...(asset.lod ? [asset.lod] : [])].map(
        (name) => ({ name, materials: requireApproved(name).materials }),
      );
      const plan = adaptPlacement(f.model, {
        at: f.points[0],
        scale: f.scale,
        yaw: f.yaw,
        tint: f.tint,
        solid: f.solid ?? false,
      });
      return { id: f.id, variants, plan };
    }),
);
assert.ok(expected.length > 0);
const { id, start } = process.argv[3]
  ? districts.find((d) => d.id === process.argv[3])
  : districts[0];
assert(
  districts.every((d) => !d.caveStudy || d.id === id),
  "请选中试样，否则隔离门禁将隐藏其物件",
);
await withBrowser(
  async (page) => {
    await manual(page);
    await page.addInitScript(
      (snapshot) =>
        sessionStorage.setItem(
          "windstars.studio.trial.2",
          JSON.stringify(snapshot),
        ),
      { id, start, districts, hour: 10.5, weather: 0 },
    );
    await page.goto("/?studio=2");
    await ready(page);
    await steps(page, 55);
    const result = await page.evaluate((expected) => {
      const { scene, phys, world, p } = debug;
      const errors = [],
        groups = new Map(),
        bodies = [];
      const eq = (a, b) => Math.abs(a - b) < 0.00008;
      scene.traverse((part) => {
        if (!part.isInstancedMesh || !part.name.startsWith("cc0/")) return;
        const [, variant, model] = part.name.split("/");
        const key = model + "/" + variant;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(part);
      });
      phys.world.forEachCollider((c) => {
        if (!c.isSensor()) bodies.push({ c, center: c.translation() });
      });
      let live = 0,
        far = 0,
        primitives = 0,
        trunks = 0,
        boxes = 0,
        decor = 0;
      const batches = new Set();
      for (const row of expected) {
        const {
          id,
          variants,
          plan: { transform, model, collider },
        } = row;
        for (const { name, materials } of variants) {
          const matches = [];
          for (const part of groups.get(model + "/" + name) ?? []) {
            const matrix = part.instanceMatrix.array;
            for (let i = 0; i < part.count; i++) {
              if (
                !eq(matrix[i * 16 + 12], transform[12]) ||
                !eq(matrix[i * 16 + 14], transform[14])
              )
                continue;
              if (!transform.every((v, j) => eq(matrix[i * 16 + j], v)))
                continue;
              matches.push(part.material.name);
              batches.add(part.name);
            }
          }
          if (matches.sort().join("|") !== materials.join("|")) {
            errors.push({
              id,
              variant: name,
              expected: materials,
              actual: matches,
            });
          } else {
            primitives += matches.length;
            if (model === name) live++;
            else far++;
          }
        }
        if (collider.type === "none") {
          decor++;
          continue;
        }
        const [x, y, z] = collider.center;
        const hits = bodies.filter(
          ({ center: q }) => eq(q.x, x) && eq(q.y, y) && eq(q.z, z),
        );
        const exact = hits.filter(({ c }) => {
          const shape = c.shape;
          if (collider.type === "trunk")
            return (
              eq(shape.radius, collider.radius) &&
              eq(shape.halfHeight, collider.halfHeight)
            );
          const half = shape.halfExtents,
            r = c.rotation(),
            q = collider.rotation;
          return (
            !!half &&
            [half.x, half.y, half.z].every((v, i) =>
              eq(v * 2, collider.size[i]),
            ) &&
            eq(Math.abs(r.x * q[0] + r.y * q[1] + r.z * q[2] + r.w * q[3]), 1)
          );
        });
        if (exact.length !== 1)
          errors.push({
            id,
            collider: collider.type,
            hits: hits.length,
            correct: exact.length,
          });
        else if (collider.type === "trunk") trunks++;
        else boxes++;
      }
      return {
        live,
        far,
        primitives,
        batches: batches.size,
        trunks,
        boxes,
        decor,
        errors,
        region: world.locate(p, 0).region,
        grounded: phys.grounded,
      };
    }, expected);
    console.log("Trial SHA-256", digest);
    console.log(JSON.stringify(result));
    assert.deepEqual(result.errors, []);
    assert.equal(result.live, expected.length);
    assert.equal(result.far, expected.filter((x) => x.plan.lod).length);
    assert.equal(result.trunks + result.boxes + result.decor, expected.length);
    assert.ok(result.grounded);
    console.log(
      "PASS live Three.js material slots and instance matrices (including LOD), actual solid Rapier shape/size/pose. Non-solid count is by data policy, not a clearance claim.",
    );
  },
  { isMobile: false, hasTouch: false, viewport: { width: 1024, height: 640 } },
);
