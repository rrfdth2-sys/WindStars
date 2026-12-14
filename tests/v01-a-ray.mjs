import { withBrowser, ready, snap } from "./browser.mjs";
import { pilot } from "./network-controls.mjs";
import fs from "node:fs";
const read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const base = read(".studio-build/production-probe/districts.json"),
  ext = read(".studio-build/creekwind-r2/districts.json"),
  start = [315, 19.1, 94, "L0"];
const cfg = {
  id: "windstars-underground-review",
  districts: [...base, ...ext],
  start,
  weather: 0,
  hour: 10.5,
};
await withBrowser(async (page) => {
  await page.addInitScript((cfg) => {
    sessionStorage.setItem("windstars.studio.trial.2", JSON.stringify(cfg));
  }, cfg);
  const { drive } = await pilot(page, { url: "/?studio=2", start: [315, 94] });
  await drive(30);
  await snap(page, "v01-a-ray");
  const data = await page.evaluate(async () => {
    const { scene, p, camera, phys } = debug;
    const T = await import("/node_modules/three/build/three.module.js");
    const survey = (await import("/src/world/plots.json")).default;
    const { skylineScale } = await import("/src/world/scenery.ts");
    const { exteriors } = await import("/src/cartography/active.ts");
    const { insideRing, edgeDistance } =
      await import("/src/cartography/exterior.ts");
    const live = scene.getObjectByName("forge-skyline");
    const old = live.clone(),
      model = new T.Object3D();
    let relocated = 0,
      originalUnsafe = 0,
      minClearance = Infinity,
      controlsUntouched = 0;
    const clearance = (x, z, w, h) =>
      Math.min(
        ...exteriors.map(
          ({ ring }) =>
            (insideRing(ring, x, z) ? -1 : 1) * edgeDistance(ring, x, z) -
            Math.max(w, h, 54),
        ),
      );
    survey.skyline.forEach(([x, z, w, h, rot], i) => {
      const factor = skylineScale(x, z, w, h, []);
      model.position.set(x * factor, -20, z * factor);
      model.scale.set(w, h, 54);
      model.rotation.set(0, rot, 0.13, "YXZ");
      model.updateMatrix();
      old.setMatrixAt(i, model.matrix);
      const current = new T.Matrix4();
      live.getMatrixAt(i, current);
      if (clearance(x * factor, z * factor, w, h) < 8) originalUnsafe++;
      const u = current.elements[12],
        v = current.elements[14];
      if (u !== Math.fround(x * factor) || v !== Math.fround(z * factor))
        relocated++;
      else controlsUntouched++;
      minClearance = Math.min(minClearance, clearance(u, v, w, h));
    });
    old.computeBoundingSphere();
    const ray = new T.Raycaster();
    const rows = [];
    for (let v of [0.3, 0, -0.3, -0.5])
      for (let u of [-0.35, -0.12, 0.24, 0.45, 0.75]) {
        ray.setFromCamera(new T.Vector2(u, v), camera);
        const dist = (o) =>
          ray.intersectObject(o, false)[0]?.distance ?? Infinity;
        const off = dist(old),
          active = dist(live);
        rows.push([u, v, +off.toFixed(3), +active.toFixed(3)]);
      }
    return {
      eye: camera.position.toArray(),
      actor: p.toArray(),
      rows,
      originalUnsafe,
      controlsUntouched,
      relocated,
      minClearance,
      oldHits: rows.filter((r) => r[2] < 50).length,
      newHits: rows.filter((r) => r[3] < 50).length,
    };
  });
  console.log(JSON.stringify(data));
  if (
    data.oldHits === 0 ||
    data.newHits !== 0 ||
    data.minClearance < 7.99 ||
    data.relocated !== data.originalUnsafe ||
    data.controlsUntouched === 0
  )
    throw Error("skyline probe failed");
  fs.writeFileSync(
    ".studio-build/v01-a-skyline.json",
    JSON.stringify(data, null, 2) + "\n",
  );
});
