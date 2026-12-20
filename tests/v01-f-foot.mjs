// Independent support observer for *both* buildings. Never use world.inside
// to select samples: a dropped foot could cause the sample itself to vanish.
import R from "@dimforge/rapier3d-compat";
export function attachFloorEvidence({ game, phys, p, world }, homes) {
  const measurements = homes.map(({ probe, plot }) => {
    const g = probe.anchors.walkable_zones.find((z) => z.level === "ground");
    const index = probe.anchors.collision_boxes.findIndex(
      (b) => b.tag === "foundation_plinth",
    );
    if (!g || index === -1 || !probe.colliders[index])
      throw Error("Missing ground or plinth");
    const support = probe.colliders[index];
    const summary = {
      id: plot.id,
      points: 0,
      minMm: null,
      maxMm: null,
      maxSurfaceMm: 0,
      contacts: 0,
      minNormalY: null,
      incorrect: 0,
      examples: [],
    };
    const ring = [];
    const snap = (i) => {
      const l = probe.toLocal(p);
      if (
        l.x < g.min_xyz[0] ||
        l.x > g.max_xyz[0] ||
        l.z < g.min_xyz[2] ||
        l.z > g.max_xyz[2]
      )
        return;
      const dy = l.y - g.floor_y;
      const ray = new R.Ray(
        { x: p.x, y: p.y + 0.62, z: p.z },
        { x: 0, y: -1, z: 0 },
      );
      const hit = phys.world.castRay(
        ray,
        1.3,
        true,
        undefined,
        undefined,
        phys.capsule,
      );
      const real =
        hit &&
        hit.collider.handle === support.handle &&
        support.isEnabled() &&
        !support.isSensor();
      const top = hit ? p.y + 0.62 - hit.timeOfImpact : null;
      const plane = probe.toWorld(l.clone().setY(g.floor_y)).y;
      const err = top === null ? null : Math.abs(top - plane);
      const own = probe.inside(p),
        inside = world.inside(p);
      const k = phys.controller;
      let up = null;
      for (let n = 0; n < k.numComputedCollisions(); n++) {
        const h = k.computedCollision(n);
        if (h?.collider?.handle === support.handle) {
          summary.contacts++;
          up = Math.min(up ?? 1, h.normal1.y);
        }
      }
      summary.points++;
      summary.minMm = Math.min(summary.minMm ?? Infinity, 1000 * dy);
      summary.maxMm = Math.max(summary.maxMm ?? -Infinity, 1000 * dy);
      if (up !== null)
        summary.minNormalY = Math.min(summary.minNormalY ?? 1, up);
      if (err !== null)
        summary.maxSurfaceMm = Math.max(summary.maxSurfaceMm, 1000 * err);
      const row = {
        i,
        xyz: p.toArray(),
        dy,
        own,
        inside,
        grounded: phys.grounded,
        real,
        top,
        plane,
        up,
      };
      if (
        !real ||
        !own ||
        !inside ||
        !phys.grounded ||
        !Number.isFinite(dy) ||
        Math.abs(dy) > 0.04 ||
        err === null ||
        err > 0.0001
      ) {
        if (!summary.incorrect) summary.examples = [...ring, row];
        summary.incorrect++;
      }
      ring.push(row);
      if (ring.length > 6) ring.shift();
    };
    return { snap, summary };
  });
  let step = 0;
  const read = () => {
    for (const m of measurements) m.snap(step);
  };
  read();
  const tick = game.tick.bind(game);
  game.tick = (...args) => {
    const value = tick(...args);
    step++;
    read();
    return value;
  };
  return measurements.map(({ summary }) => summary);
}
