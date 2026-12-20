import { createServer } from "vite";
import fs from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const districts = JSON.parse(
  fs.readFileSync(
    process.argv[2] || ".studio-build/production-probe/districts.json",
    "utf8",
  ),
);
const digest = createHash("sha256")
  .update(JSON.stringify(districts))
  .digest("hex");
assert.equal(
  digest,
  "928ce5750be753d9886bc13ffe125608511c950004550ea55b5514970ea1b080",
);
const server = await createServer({
  appType: "custom",
  logLevel: "error",
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
  plugins: [
    {
      name: "b24-surface-receipt",
      enforce: "pre",
      load(id) {
        if (id.endsWith("/cartography/districts.json"))
          return JSON.stringify(districts);
      },
    },
  ],
});
try {
  const { height: h, path, river } = await server.ssrLoadModule("/src/land.ts");
  const { districts: loaded } = await server.ssrLoadModule(
    "/src/cartography/active.ts",
  );
  assert.equal(loaded[0]?.id, "jade-valley");
  const round = (v) => +v.toFixed(4),
    range = (arr) => [round(Math.min(...arr)), round(Math.max(...arr))];
  const roads = loaded
    .flatMap((d) => d.ways)
    .flatMap((w) => w.points.map(([x, , z]) => ({ id: w.id, x, z })));
  const report = {
    source: "B24 9f32f9c7f71ad661cac8a64403fdf3426cf46636",
    digest,
    units: "m; slope values are m/m",
    axis: "+X east, +Z south, Y up",
    baseline:
      "old movement/restore ±248; surveyed apron through rendered ±260, never extrapolate old world outside apron",
    sampling:
      "497 integer edge posts per side. Dry candidate: 8m inward x 4m width (5 traces), W/E u=Z, N/S u=X; apron stats separately. Scenic trails via legacy path(x,z)<1.5 are paint, not colliders. NOT a walk test.",
    sides: {},
  };
  for (const [side, toXZ] of Object.entries({
    east: (r, u) => [r, u],
    south: (r, u) => [u, r],
    west: (r, u) => [-r, u],
    north: (r, u) => [u, -r],
  })) {
    const y = (r, u) => h(...toXZ(r, u));
    const edge = [],
      c = [];
    for (let u = -248; u <= 248; u++) {
      const [x, z] = toXZ(248, u);
      edge.push({ u, y: h(x, z), legacyPaint: path(x, z) < 1.5 });
      if (Math.abs(u) > 246) continue;
      const box = (a, b) => {
        let min = Infinity,
          along = 0,
          cross = 0;
        for (let r = a; r <= b; r++)
          for (let j = u - 2; j <= u + 2; j++) {
            const p = y(r, j);
            min = Math.min(min, p);
            if (r < b) along = Math.max(along, Math.abs(p - y(r + 1, j)));
            if (j < u + 2) cross = Math.max(cross, Math.abs(p - y(r, j + 1)));
          }
        return { min: round(min), along: round(along), cross: round(cross) };
      };
      const approach = box(240, 248),
        apron = box(248, 260);
      const nearest = roads.reduce(
        (best, { id, x: px, z: pz }) =>
          Math.hypot(px - x, pz - z) < best.dist
            ? { id, px, pz, dist: Math.hypot(px - x, pz - z) }
            : best,
        { dist: Infinity },
      );
      c.push({
        u,
        x,
        z,
        y: round(h(x, z)),
        approach,
        apron,
        nearest: { ...nearest, dist: round(nearest.dist) },
        paint: path(x, z) < 1.5,
      });
    }
    const dry = c.filter((o) => o.approach.min > 0.4);
    const score = ({ approach: a, apron: p }) =>
      a.along + a.cross + p.along * 0.1 + p.cross * 0.1;
    const choices = dry.sort((a, b) => score(a) - score(b));
    const unique = [];
    for (const pt of choices)
      if (unique.length < 4 && unique.every((p) => Math.abs(p.u - pt.u) > 20))
        unique.push(pt);
    report.sides[side] = {
      edgeY: range(edge.map((p) => p.y)),
      edgePosts: edge.length,
      belowSeaLevel: edge.filter((o) => o.y < 0).length,
      paintPosts: edge.filter((o) => o.legacyPaint).map((o) => o.u),
      dryChoices: dry.length,
      lowGradeApproaches: dry.filter(
        (o) => o.approach.along <= 0.22 && o.approach.cross <= 0.2,
      ).length,
      bestLowGrade: unique,
      nearestForge: dry.sort((a, b) => a.nearest.dist - b.nearest.dist)[0],
    };
    if (side === "east") {
      report.sides.east.drySouthOfRavine = choices
        .filter((o) => o.u >= 75 && o.u <= 140)
        .sort((a, b) => score(a) - score(b))
        .slice(0, 5);
      report.sides.east.stream = [240, 248, 256, 260].map((x) => ({
        x,
        z: round(river(x)),
        bedY: round(h(x, river(x))),
      }));
      if (process.env.PROFILES)
        for (let u = 85; u <= 154; u += 2)
          console.error(
            u,
            [220, 230, 236, 240, 244, 246, 247, 248, 249, 250, 252, 256, 260]
              .map((r) => y(r, u).toFixed(1))
              .join(" "),
          );
    }
  }
  console.log(JSON.stringify(report, null, 2));
} finally {
  await server.close();
}
