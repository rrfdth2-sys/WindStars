// Additional opt-in Rapier evidence. With --contacts, probe load paths
// through the actual indexed mesh instead of trusting a centreline trace.
import assert from "node:assert/strict";
import fs from "node:fs";
import { Vector3 as V } from "three";
export async function checkContacts({
  d,
  wood,
  r,
  h,
  b,
  reserved,
  hillsideClusters,
  server,
  edges,
  Physics,
  step,
}) {
  const { plotsClear } = await server.ssrLoadModule("/src/world/strata.ts");
  const { plants } = JSON.parse(fs.readFileSync("src/world/plots.json"));
  const blocked = plants
    .filter(
      ([x, z, s]) =>
        !plotsClear(x, z) && !r.clear(x, z, s * 2.4) && !r.cliff(x, z),
    )
    .map(([x, z, s]) => [x, z, 0.34 * s]);
  const { trees, bushes } = hillsideClusters(r, reserved, blocked);
  assert(
    trees.length >= 10 &&
      trees.length <= 14 &&
      bushes.length >= 18 &&
      bushes.length <= 22,
  );
  const landings = [...trees, ...bushes].map(
    ({ x, z, root }) => h(x, z) - root,
  );
  assert(landings.every((e) => e > 0.05 && e < 0.2));
  assert([...trees, ...bushes].every((o) => !r.cliff(o.x, o.z)));
  r.attachStems(trees);
  for (const tree of trees) {
    const x = tree.x,
      z = tree.z;
    const { sample } = await server.ssrLoadModule("/src/cartography/region.ts");
    const old = sample(
      { bounds: [100, -80, 300, 145], heights: [], tints: {} },
      x,
      z,
      b,
    );
    assert.deepEqual(r.rootSpace(x, z, old + 1), []);
    const ring = r.rootSpace(x, z, old + 0.012);
    assert(ring.length > 0);
    assert(ring.every(([u, , v]) => Math.hypot(x - u, z - v) <= 1.401));
  }
  let stations = 0;
  for (const way of d.ways)
    for (const [x, , z] of way.points) {
      assert.equal(h(x, z), b(x, z));
      stations++;
    }
  const rows = d.ways.length;
  assert(rows > 0 && stations > rows);
  // Mutate one mid-span top face without changing the requested route. A
  // probe must see the hole; a path classified "timber" never counts as support.
  const strip = async (missing) => {
    const phys = new Physics();
    const idx = wood.indices.slice();
    // 4 quads per station, 6 indices per quad. Delete only the top surface.
    if (missing) idx.splice(44 * 24, 6);
    phys.shell(wood.positions, idx, 0, true);
    let maxGap = 0,
      holes = 0,
      count = 0,
      railWorst = 0;
    const signedGaps = [];
    const e = edges(r.deck);
    for (let i = 0; i < r.deck.points.length - 1; i++) {
      const a = r.deck.points[i],
        b = r.deck.points[i + 1];
      for (let k = 0; k < 4; k++) {
        const f = (k + 0.5) / 4;
        const x = a[0] + f * (b[0] - a[0]),
          y = a[1] + f * (b[1] - a[1]),
          z = a[2] + f * (b[2] - a[2]);
        const off = (w, j) =>
          (w * ((1 - f) * (e[i][1][j] - a[j]) + f * (e[i + 1][1][j] - b[j]))) /
          (r.deck.width / 2);
        phys.stream(new V(x, y, z));
        for (const u of [-1.62, -1.02, 0, 1.02, 1.62]) {
          // Physical top surface at lateral station. Use a downward ray from
          // above the handrail. The slope is oblique only on straight chord pieces.
          const rail = Math.abs(u) > 1.5;
          const base = y + (rail ? 1.1 : 0);
          const q = phys.ray(
            new V(x + off(u, 0), base + 0.48, z + off(u, 2)),
            new V(0, -1, 0),
            1.4,
          );
          const gap = Math.abs(0.48 - q);
          if (rail) railWorst = Math.max(railWorst, gap);
          else maxGap = Math.max(maxGap, gap);
          if (gap > 0.05) {
            if (signedGaps.length < 6)
              signedGaps.push([i, k, u, +gap.toFixed(3)]);
            holes++;
          }
          count++;
        }
      }
    }
    phys.world.free();
    return { maxGap, holes, count, railWorst, signedGaps };
  };
  const solid = await strip(false),
    missing = await strip(true);

  assert(
    !solid.holes &&
      solid.count === 20 * (r.deck.points.length - 1) &&
      missing.holes === 12 &&
      missing.signedGaps.every(([i]) => i === 44),
  );

  // Walk into the real physical railing from both sides. Deck-only controls
  // must cross the edge; a painted rail or a controller clamp is not support.
  const push = (full, ix, side, unsupported = false) => {
    const phys = new Physics();
    phys.shell(
      wood.positions,
      full ? wood.indices : wood.indices.slice(0, wood.deckIndices),
      0,
      true,
    );
    const vv = (p) => new V(...p.slice(0, 3));
    const o = vv(r.deck.points[ix]),
      p = o.clone(),
      e = edges(r.deck);
    const sideV = vv(e[ix][side]).sub(o).normalize();
    let off = 0,
      free = 0,
      rise = 0;
    const vel = new V();
    let firstBank = null,
      touches = 0;
    phys.warp(p);
    // Preserve the old unsupported-drop negative as an additional isolated
    // fixture. Remove ONLY its terrain; all tests above and below retain it.
    if (unsupported) {
      for (const cells of phys.chunks.values())
        for (const c of cells) phys.world.removeCollider(c, false);
      phys.world.updateSceneQueries();
    }
    for (let j = 0; j < 72; j++) {
      vel.set(sideV.x * 4.62, vel.y - 9.81 * step, sideV.z * 4.62);
      phys.move(p, vel, j * step);
      if (!phys.grounded) free++;
      off = Math.max(off, p.clone().sub(o).dot(sideV));
      rise = Math.max(rise, p.y - o.y);
      for (let k = 0; k < phys.controller.numComputedCollisions(); k++) {
        const hit = phys.controller.computedCollision(k);
        if (
          hit?.collider &&
          [...phys.chunks.values()].some(
            (slot) => slot[0]?.handle === hit.collider.handle,
          )
        ) {
          if (firstBank === null) firstBank = off;
          touches++;
        }
      }
    }
    phys.world.free();
    return { ix, side, off, free, rise, firstBank, touches };
  };
  const held = [],
    control = [];
  for (const ix of [20, 44, 64, 78, 100, 112, 124, 139])
    for (const side of [0, 1]) {
      held.push(push(true, ix, side));
      control.push(push(false, ix, side));
    }

  assert(
    held.every((q) => !q.free && q.off > 1.1 && q.off < 1.34 && q.rise < 0.05),
  );
  assert(held.every((q) => !q.touches));
  // With no rail on the landward side the capsule first falls clear, then
  // contacts the real rock. Requiring 30 falling ticks there would reward
  // removing the cliff. Keep that check on every exposed and isolated test.
  assert(control.every((q) => q.off > r.deck.width / 2 && q.free > 0));
  assert(
    control
      .filter((q) => q.side === 0)
      .every((q) => q.free > 30 && q.touches === 0),
  );
  assert(
    control
      .filter((q) => q.side === 1)
      .every((q) => q.firstBank > r.deck.width / 2 && q.touches > 0),
  );
  const unsupported = control
    .filter((q) => q.side === 1)
    .map((q) => push(false, q.ix, q.side, true));
  assert(
    unsupported.every(
      (q) => q.free > 30 && q.off > r.deck.width / 2 && q.touches === 0,
    ),
  );
  return {
    unchanged: { wayCount: rows, stations },
    coppices: {
      trees: trees.length,
      bushes: bushes.length,
      rootEmbedMetres: [Math.min(...landings), Math.max(...landings)],
    },
    solid,
    deletedFace: missing,
    sidePush: {
      steps: 72,
      step,
      metresPerSecond: 4.62,
      held,
      railsRemoved: control,
      isolatedNoRailOrBank: unsupported,
    },
  };
}
