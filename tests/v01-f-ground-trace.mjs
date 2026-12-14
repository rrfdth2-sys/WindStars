// F04: isolated renderer-contract tests. Real Rapier cuboids; no building,
// no travel and no user-visible approval claimed by this geometry probe.
import * as T from "three";
import R from "@dimforge/rapier3d-compat/rapier.es.js";
import assert from "node:assert/strict";
import { loadForge } from "../tools/forge-loader.mjs";
import { d, read, save, sha } from "./v01-f-bridge.mjs";
const { bindGroundTrace, drawGroundTraces } = await loadForge(
  "/src/cartography/ground-trace.ts",
);
await R.init();
const physics = new R.World({ x: 0, y: -9.81, z: 0 });
const scene = new T.Scene();
const plot = read("checks/v01-f/e/layout.json").plots[0];
const root = new T.Group();
root.position.set(plot.x, plot.anchorY, plot.z);
root.rotation.y = T.MathUtils.degToRad(plot.yaw);
scene.add(root);
const world = {}; // opaque per-world identity
const proxy = (role, size, center) => {
  const p = new T.Vector3(...center),
    s = new T.Vector3(...size);
  const visual = new T.Mesh(
    new T.BoxGeometry(...size),
    new T.MeshBasicMaterial(),
  );
  visual.position.copy(p);
  root.add(visual);
  const q = root.localToWorld(p.clone());
  const bounds = {
    min: p.clone().addScaledVector(s, -0.5).toArray(),
    max: p.clone().addScaledVector(s, 0.5).toArray(),
  };
  const collider = physics.createCollider(
    R.ColliderDesc.cuboid(...s.multiplyScalar(0.5).toArray())
      .setTranslation(q.x, q.y, q.z)
      .setRotation(root.quaternion),
  );
  return { role, bounds, collider };
};
const foundation = proxy("foundation", [4, 1, 3], [0, 0.2, 0]);
const step = proxy("threshold", [1, 0.8, 0.6], [0.4, 0.1, 1.8]);
const cfg = {
  version: 1,
  id: plot.id + "/shape-test",
  root,
  parts: [foundation, step],
};
const bind = (v = {}, region = d) =>
  bindGroundTrace(world, scene, physics, region, { ...cfg, ...v });
function readLines(model = world, region = d) {
  const lines = [];
  let next = [];
  drawGroundTraces(
    {
      beginPath() {
        next = [];
      },
      closePath() {},
      fill() {
        lines.push(next);
      },
      lineTo(...p) {
        next.push(p);
      },
    },
    model,
    region,
  );
  return lines;
}
const rejected = [];
const fail = (reason, fn, msg) => {
  assert.throws(fn, msg);
  rejected.push(reason);
};
assert.deepEqual(readLines(), []);
fail("unknown version", () => bind({ version: 2 }), /bad ground trace/);
fail("no foundation", () => bind({ parts: [step] }), /bad ground trace/);
fail(
  "missing box",
  () => bind({ parts: [{ ...foundation, collider: undefined }] }),
  /missing static proxy/,
);
fail(
  "duplicate proxy",
  () =>
    bind({ parts: [foundation, { ...step, collider: foundation.collider }] }),
  /duplicate ground trace/,
);
fail(
  "wrong basis",
  () => bind({ parts: [{ ...foundation, bounds: step.bounds }] }),
  /static proxy mismatch/,
);
fail(
  "invalid box",
  () =>
    bind({
      parts: [{ ...foundation, bounds: { min: [0, 0, 0], max: [2, NaN, 3] } }],
    }),
  /bad trace box/,
);
fail(
  "unrelated extension",
  () =>
    bind(
      {},
      {
        ...d,
        exterior: {
          ring: [
            [400, 0],
            [450, 23],
            [400, 42],
          ],
        },
      },
    ),
  /outside extension/,
);
root.scale.x = 1.1;
fail("wrong scale", () => bind(), /rescaled/);
root.scale.x = 1;
scene.remove(root);
fail("unmounted", () => bind(), /unmounted/);
scene.add(root);
foundation.collider.setSensor(true);
fail("sensor only", () => bind(), /missing static proxy/);
foundation.collider.setSensor(false);
root.position.x += 0.01;
fail("1cm moved", () => bind(), /mismatch/);
root.position.x = plot.x;
const stop = bind(),
  faces = readLines();
assert.equal(faces.length, 2);
assert(faces.every((f) => f.length === 4));
function area(points) {
  return (
    Math.abs(
      points.reduce((a, [x, z], i) => {
        const [u, v] = points[(i + 1) % points.length];
        return a + x * v - z * u;
      }, 0),
    ) * 0.5
  );
}
assert(
  Math.abs(area(faces[0]) - 12) < 1e-7 && Math.abs(area(faces[1]) - 0.6) < 1e-7,
);
assert.deepEqual(readLines({}), []);
assert.deepEqual(readLines(world, { ...d }), []);
fail("duplicate stable ID", () => bind(), /duplicate ground trace/);
const requireEmpty = (label) => {
  assert.deepEqual(readLines(), []);
  rejected.push(label);
};
root.visible = false;
requireEmpty("hidden after mount");
root.visible = true;
root.position.x = plot.x + 0.01;
requireEmpty("moved after mount");
root.position.x = plot.x;
step.collider.setEnabled(false);
requireEmpty("disabled after mount");
step.collider.setEnabled(true);
assert.deepEqual(readLines(), faces);
stop();
requireEmpty("released");
const stop2 = bind();
stop();
assert.deepEqual(readLines(), faces);
physics.removeCollider(foundation.collider, true);
requireEmpty("no collider after mount");
stop2();
physics.free();
const result = {
  status: "PASS isolated Three/Rapier shape test only",
  district: sha([d]),
  yaw: plot.yaw,
  areas: faces.map(area),
  rejected,
  realHouse: "NOT RUN",
  release: "HOLD",
};
save("ground-trace", result);
console.log(result);
