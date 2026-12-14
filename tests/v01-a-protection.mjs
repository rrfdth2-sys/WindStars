import { withBrowser } from "./browser.mjs";
import { pilot } from "./network-controls.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
import fs from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
const read = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const digest = (o) =>
  createHash("sha256").update(JSON.stringify(o)).digest("hex");
const baseline = read(
  process.env.V01_B24 || ".studio-build/production-probe/districts.json",
);
assert.equal(
  digest(baseline),
  "928ce5750be753d9886bc13ffe125608511c950004550ea55b5514970ea1b080",
);
const { compile, assertReady } = await loadForge();
const ext = assertReady(
  compile(
    read(process.env.V01_RECIPE || "studio/examples/creekwind-boundary.json"),
  ),
);
const { height } = await loadForge("/src/land.ts");
const start = [240, height(240, 132), 132, "L0"];
const data = {
  stage:
    "B24 isolated trial, same user entry, baseline only vs exterior opt-in",
  b24: digest(baseline),
  exterior: digest(ext),
  android: "NOT RUN",
  status: "HOLD",
};
const receipt =
  process.env.V01_PROTECTION || ".studio-build/v01-a-protection.json";
const save = () =>
  fs.writeFileSync(receipt, JSON.stringify(data, null, 2) + "\n");
try {
  await withBrowser(async (page, context) => {
    for (const key of ["before", "after"]) {
      const tab = key === "before" ? page : await context.newPage();
      const cfg = {
        id: "windstars-underground-review",
        districts: key === "before" ? baseline : [...baseline, ...ext],
        start,
        weather: 0,
        hour: 10.5,
      };
      tab.setDefaultTimeout(180000);
      await tab.addInitScript(
        (cfg) =>
          sessionStorage.setItem(
            "windstars.studio.trial.2",
            JSON.stringify(cfg),
          ),
        cfg,
      );
      const { drive } = await pilot(tab, {
        url: "/?studio=2",
        start: [240, 132],
      });
      await drive(45);
      data[key] = await tab.evaluate(async () => {
        const { scene, world, p } = debug,
          { height } = await import("/src/land.ts"),
          active = await import("/src/cartography/active.ts");
        const sha = async (array) =>
          Array.from(
            new Uint8Array(await crypto.subtle.digest("SHA-256", array)),
          )
            .map((v) => v.toString(16).padStart(2, "0"))
            .join("");
        const all = new Float64Array(497 * 497),
          areas = new Uint8Array(all.length);
        let k = 0;
        for (let z = -248; z <= 248; z++)
          for (let x = -248; x <= 248; x++) {
            all[k] = height(x, z);
            areas[k++] = active.districts.indexOf(active.districtAt(x, z)) + 1;
          }
        const pos = [],
          norm = [],
          tint = [],
          inner = [],
          faces = [],
          far = [],
          seam = [],
          chunks = [];
        let old = 0,
          patches = 0;
        scene.traverse((o) => {
          if (o.name.startsWith("forge-exterior:")) {
            patches++;
            chunks.push(o);
          }
          if (!o.isLOD || o.levels[0]?.object.material?.name !== "valley-floor")
            return;
          const g = o.levels[0].object.geometry,
            f = o.levels[1].object.geometry,
            a = g.attributes,
            v = a.position;
          old++;
          for (let j = 0; j < v.count; j++) {
            const x = v.getX(j),
              y = v.getY(j),
              z = v.getZ(j);
            if (x === 260) seam.push([z, y]);
            if (Math.max(Math.abs(x), Math.abs(z)) > 248) continue;
            pos.push(x, y, z);
            norm.push(a.normal.getX(j), a.normal.getY(j), a.normal.getZ(j));
            tint.push(a.color.getX(j), a.color.getY(j), a.color.getZ(j));
            if (x <= 246)
              inner.push(
                a.normal.getX(j),
                a.normal.getY(j),
                a.normal.getZ(j),
                a.color.getX(j),
                a.color.getY(j),
                a.color.getZ(j),
              );
          }
          for (const i of g.index.array) faces.push(i);
          for (const i of f.index.array) far.push(i);
        });
        const join = new Map(seam);
        const x260 = new Set();
        let delta = 0;
        for (const chunk of chunks) {
          const { position: q } = chunk.geometry.attributes;
          for (let i = 0; i < q.count; i++) {
            if (q.getX(i) !== 260) continue;
            const z = q.getZ(i);
            x260.add(z);
            delta = Math.max(delta, Math.abs(join.get(z) - q.getY(i)));
          }
        }
        const position = world.locate(p, 0);
        const legacyOutside = {
          ...position,
          xyz: [315, 19.1, 94],
          region: "windstars.base.network.creekwind",
        };
        return {
          heightPosts: k,
          heights: await sha(all),
          surfaceOwnership: await sha(areas),
          oldLods: old,
          oldVertices: pos.length / 3,
          oldPosition: await sha(new Float32Array(pos)),
          nearIndices: await sha(new Uint32Array(faces)),
          farIndices: await sha(new Uint32Array(far)),
          oldNormal: await sha(new Float32Array(norm)),
          oldColor: await sha(new Float32Array(tint)),
          interiorShading: await sha(new Float32Array(inner)),
          patches,
          renderSeamPosts: x260.size,
          renderSeamMaxHeightDelta: delta,
          atStart: position.region,
          canRestoreOuter: !!world.restore(legacyOutside),
        };
      });
      data[key].heldEast = await drive(230, "KeyD");
      await drive(20);
      save();
      await tab.close();
    }
  });
  const { before: b, after: a } = data;
  const equal = [
    "heightPosts",
    "heights",
    "surfaceOwnership",
    "oldLods",
    "oldVertices",
    "oldPosition",
    "nearIndices",
    "farIndices",
    "oldNormal",
    "oldColor",
    "interiorShading",
    "atStart",
  ];
  data.differ = equal.filter((k) => a[k] !== b[k]);
  save();
  assert(
    b.heightPosts === 247009 && b.oldLods === 100 && b.oldVertices > 240000,
  );
  assert(
    !b.patches &&
      a.patches &&
      a.renderSeamPosts > 140 &&
      a.renderSeamMaxHeightDelta === 0,
  );
  assert(!b.canRestoreOuter && a.canRestoreOuter);
  assert(b.heldEast.xyz[0] <= 248.001 && a.heldEast.xyz[0] > 254);
  assert.deepEqual(data.differ, []);
  data.status = "PASS";
} finally {
  save();
  console.log(
    data.status,
    data.differ,
    data.before?.heldEast?.xyz,
    data.after?.heldEast?.xyz,
  );
}
