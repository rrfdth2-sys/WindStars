// Independent scan-line test of the actual triangles loaded by Three.js.
// Only checks exposed wall finishes; does not stand in for the full game walk.
import { withBrowser } from "./browser.mjs";
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
const catalog = JSON.parse(readFileSync("studio/forge/rustic-probe.json"));
const rows = await withBrowser(async (page) => {
  await page.goto("/__blank");
  return page.evaluate(async (catalog) => {
    const { Resources } = await import("/src/assets.ts");
    const { hash, check } = await import("/src/core/protocol.ts");
    const { finishEaves } = await import("/studio/forge/rustic-finish.ts");
    const reports = [];
    for (const item of catalog.rows) {
      const bytes = new Uint8Array(
        await (
          await fetch("/.studio-build/v01b-private/" + item.id + "_lod0.glb")
        ).arrayBuffer(),
      );
      check((await hash(bytes)) === item.lod0Sha, "unexpected bytes");
      const shell = (await new Resources().gltf.parseAsync(bytes.buffer, ""))
        .scene;
      const anchors = shell.userData.windstars_v01b;
      const boxes = anchors.collision_boxes;
      const old = await hash(JSON.stringify(anchors));
      const walls = boxes.filter((b) => b.tag.startsWith("wall_"));
      const caps = [0, 1, 2].map((k) =>
        Math.max(...walls.map((b) => b.max[k])),
      );
      const meshes = [];
      shell.traverse((o) => {
        if (o.isMesh) meshes.push(o);
      });
      const idx = () =>
        meshes.reduce((n, o) => n + o.geometry.index.count / 3, 0);
      const original = idx();
      function scan() {
        const out = [];
        for (const a of [0, 2])
          for (const side of [-1, 1]) {
            const b = 2 - a,
              at = caps[a] * side;
            const bands = [];
            for (const drop of [0.004, 0.079, 0.156, 0.166]) {
              const h = caps[1] - drop;
              const spans = [];
              for (const m of meshes) {
                const geo = m.geometry,
                  pos = geo.getAttribute("position"),
                  indices = geo.index;
                for (let n = 0; n < indices.count; n += 3) {
                  const v = [0, 1, 2].map((i) => indices.getX(n + i));
                  if (
                    !v.every(
                      (i) => Math.abs(pos.getComponent(i, a) - at) < 1e-5,
                    )
                  )
                    continue;
                  const xs = [];
                  for (let i = 0; i < 3; i++) {
                    const from = v[i],
                      to = v[(i + 1) % 3];
                    const y = pos.getY(from),
                      z = pos.getY(to);
                    if (y > h === z > h) continue;
                    const f = (h - y) / (z - y);
                    xs.push(
                      (1 - f) * pos.getComponent(from, b) +
                        f * pos.getComponent(to, b),
                    );
                  }
                  if (xs.length === 2)
                    spans.push([
                      Math.min(...xs),
                      Math.max(...xs),
                      m.material.name,
                    ]);
                }
              }
              spans.sort((p, q) => p[0] - q[0]);
              let edge = -caps[b],
                overlap = 0,
                hole = 0;
              const mats = new Set();
              for (const [lo, hi, mat] of spans) {
                const u = Math.max(-caps[b], lo),
                  v = Math.min(caps[b], hi);
                if (v <= u) continue;
                mats.add(mat);
                overlap += Math.max(0, Math.min(v, edge) - u);
                hole += Math.max(0, u - edge);
                edge = Math.max(edge, v);
              }
              hole += Math.max(0, caps[b] - edge);
              bands.push({
                drop,
                overlap: +overlap.toFixed(6),
                hole: +hole.toFixed(6),
                mats: [...mats].sort(),
              });
            }
            out.push({ a, side, bands });
          }
        return out;
      }
      const before = scan(),
        negative = [];
      const expect = (label, fn, match) => {
        try {
          fn();
        } catch (e) {
          check(match.test(e.message), e.message);
          negative.push(label);
          return;
        }
        throw Error("should reject " + label);
      };
      expect(
        "missing side",
        () =>
          finishEaves(
            shell,
            boxes.filter((b) => b.tag !== "wall_back"),
          ),
        /missing outer faces/,
      );
      const stale = structuredClone(boxes);
      stale.find((b) => b.tag === "wall_front").max[1] += 0.002;
      expect(
        "2 mm top drift",
        () => finishEaves(shell, stale),
        /ambiguous exterior beam/,
      );
      check(
        JSON.stringify(scan()) === JSON.stringify(before) && original === idx(),
        "preflight changed image",
      );
      const finish = finishEaves(shell, boxes),
        after = scan();
      expect(
        "second cut",
        () => finishEaves(shell, boxes),
        /ambiguous exterior beam/,
      );
      check(
        JSON.stringify(scan()) === JSON.stringify(after) &&
          old === (await hash(JSON.stringify(anchors))),
        "changed fit or double-cut",
      );
      reports.push({
        id: item.id,
        anchors: old,
        before,
        after,
        finish,
        negative,
        original,
        remaining: idx(),
      });
    }
    return reports;
  }, catalog);
});
for (const row of rows) {
  assert.equal(row.finish.sides.length, 4);
  assert.equal(row.original - row.remaining, 16);
  assert.equal(row.finish.removedTriangles, 16);
  for (const wall of row.before) {
    assert(
      wall.bands.slice(0, 3).every((b) => b.overlap > 4 && b.mats.length >= 2),
    );
  }
  for (const wall of row.after) {
    assert(
      wall.bands.every(
        (b) => b.overlap < 0.00001 && b.hole < 0.00001 && b.mats.length === 1,
      ),
    );
    assert(wall.bands.slice(0, 3).every((b) => b.mats[0] === "mat_wood_dark"));
    assert(
      ["mat_rammed_earth", "mat_plaster_wall"].includes(wall.bands[3].mats[0]),
    );
  }
}
console.log(
  JSON.stringify(
    {
      schema: "windstars.rustic.eaves/1",
      scope: "Three.js geometry scan, not game proof",
      status: "PASS scoped only",
      rows,
    },
    null,
    2,
  ),
);
