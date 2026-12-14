// Called from the actual trial after its walk. The temporary scenes run the
// existing scatter producers with the real seats; they are not a second map.
export async function auditGrowth(page) {
  return page.evaluate(async () => {
    const { meadow, reserveMeadow } = await import("/src/nature.ts");
    const { undergrowth } = await import("/src/eco.ts");
    const { hash, check } = await import("/src/core/protocol.ts");
    const { homesOf, inspectMeadow, unmountRusticLots } =
      await import("/studio/forge/rustic-lots.ts");
    const { porchMask } = await import("/studio/forge/rustic-clearance.ts");
    const { scene, p, world, phys } = debug;
    const rows = [];
    const houses = homesOf(world);
    check(houses?.length === 2, "missing dwellings");
    for (const unit of houses) {
      const { plot, probe, stopM } = unit,
        radius = phys.capsule.radius();
      const { x, z, yaw, anchorY: y, id } = plot;
      const mask = porchMask(unit, radius);
      const base = probe.anchors.collision_boxes.find(
          (b) => b.tag === "foundation_plinth",
        ),
        tread = probe.anchors.collision_boxes.find(
          (b) => b.tag === "entry_step_0",
        );
      const front = probe.entry.z + stopM + radius;
      // Independent transform, including the negative off-centre loft door.
      const a = (yaw * Math.PI) / 180,
        c = Math.cos(a),
        s = Math.sin(a);
      let keptInBox = 0,
        removed = 0;
      function verify(X, Z, Y) {
        const u = (X - x) * c - (Z - z) * s,
          v = (X - x) * s + (Z - z) * c,
          h = Y - y;
        const inside = (b, end) =>
          u >= b.min[0] &&
          u <= b.max[0] &&
          h >= b.min[1] &&
          h <= base.max[1] &&
          v >= b.min[2] &&
          v <= end;
        const expected = inside(base, base.max[2]) || inside(tread, front);
        check(
          mask.contains(X, Z, Y) === expected,
          "root outside actual plinth or porch",
        );
        if (expected) removed++;
        else keptInBox++;
        return expected;
      }
      const local = (u, v, w = 0) =>
        mask.contains(x + c * u + s * v, z - s * u + c * v, y + w);
      check(
        local(0, 0) &&
          local(probe.entry.x, front - 0.005) &&
          !local(probe.entry.x, front + 0.005) &&
          !local(tread.max[0] + 0.005, front - 0.005) &&
          !local(0, 0, base.max[1] + 0.005) &&
          !local(0, 0, base.min[1] - 0.005),
        "portal clearance boundary",
      );
      const view = new scene.constructor(),
        grass = meadow(view),
        eco = undergrowth(view);
      const update = (u = x, v = z) => {
        grass(u, v, 0);
        eco(u, v, 0);
      };
      const digest = async () => {
        const leaves = [];
        for (const mesh of view.children) {
          const g = mesh.geometry;
          const data = [];
          for (const [name, attribute] of Object.entries({
            ...g.attributes,
            idx: g.index,
          })) {
            if (!attribute) continue;
            const b = attribute.array;
            data.push([
              name,
              attribute.itemSize,
              await hash(new Uint8Array(b.buffer, b.byteOffset, b.byteLength)),
            ]);
          }
          leaves.push(await hash(JSON.stringify([g.drawRange, data])));
        }
        return hash(JSON.stringify(leaves.sort()));
      };
      update();
      const before = await digest(),
        old = new Set(view.children);
      const patch = reserveMeadow(view, {
        bounds: mask.bounds,
        contains: verify,
      });
      const first = await digest(),
        tiles = patch.inspect();
      const changed = view.children.filter((m) => !old.has(m)).length;
      check(
        changed > 0 &&
          changed < old.size &&
          first !== before &&
          removed > 0 &&
          keptInBox > 0,
        "no root or overbroad removal",
      );
      // Some undergrowth trials yield no blade at all. inspect() counts
      // actual nonempty clumps whereas the predicate sees every trial.
      const clumps = tiles.reduce((n, t) => n + t.removed, 0);
      check(
        clumps > 0 &&
          clumps <= removed &&
          tiles.every(
            (t) => t.kept + t.removed === t.generated && t.after <= t.before,
          ),
        "masked root accounting",
      );
      const hits = {
        insideDraws: removed,
        removedClumps: clumps,
        outsideDrawsKept: keptInBox,
      };
      update(240, 132);
      check(!patch.inspect().length, "old scene overlap");
      update();
      check((await digest()) === first, "re-stream non-deterministic");
      patch.release();
      patch.release();
      const restored = await digest();
      check(
        before === restored && !patch.inspect().length,
        "lost outside vegetation after teardown",
      );
      for (const m of view.children) {
        m.geometry.dispose();
        m.material.dispose();
      }
      rows.push({
        id,
        bounds: mask.bounds,
        tiles,
        hits,
        changed,
        total: old.size,
        before,
        first,
        restored,
      });
    }
    const before = phys.world.colliders.len(),
      position = p.toArray(),
      water = lots.queryWater();
    unmountRusticLots(world);
    unmountRusticLots(world);
    const after = phys.world.colliders.len();
    check(
      !homesOf(world) &&
        !inspectMeadow(world) &&
        houses.every((m) => !scene.getObjectByName(m.probe.root.name)) &&
        before - after === 76,
      "live unregister mismatch",
    );
    check(
      JSON.stringify(position) === JSON.stringify(p.toArray()) &&
        JSON.stringify(water) === JSON.stringify(lots.queryWater()),
      "world changed after unregister",
    );
    return {
      rows,
      unregistered: before - after,
      preservedPositionAndWater: true,
    };
  });
}
