// M02-B preview installation. Uses the existing mounted device, steel section,
// CAD-to-Three/Rapier adapter and registered fixed-run geometry. Does not
// author a transit edge or drive a carriage. Local Y=0 is the low rail datum.
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import type { RelayAssembly } from "../../studio/forge/m02-z-lift";
import { mountM02LoadedLiftDevice } from "./m02-loaded-lift-device";
import { compileFixedRailLane, type RailLine, type RailVec } from "./rail-line";
import { mountRailTrack, type RailPart } from "./rail-fixed-track";
import { railHeadTopM } from "./rail-volume";

const down = new T.Vector3(0, -1, 0),
  unit = new T.Quaternion();
export function mountRelayStructure(group: T.Group, world: R.World, plan: RelayAssembly) {
  const { stages, landings, portPairs, halfM: h, spec } = plan;
  const units = stages.map((s) => mountM02LoadedLiftDevice(group, world, s.config, s.geometry));
  const batches = new Map<number, RailPart[]>(),
    box = new T.BoxGeometry();
  const witnesses: { id: string; c: R.Collider; at: T.Vector3; size: RailVec }[] = [];
  const paint = (p: RailPart) => {
    const batch = batches.get(p.color) ?? [];
    batch.push(p);
    batches.set(p.color, batch);
  };
  function solid(id: string, point: T.Vector3, size: RailVec, color: number) {
    const c = world.createCollider(
      R.ColliderDesc.cuboid(size[0] / 2, size[1] / 2, size[2] / 2).setTranslation(point.x, point.y, point.z),
    );
    paint({ id, position: point, size, rotation: unit, kind: "support", color });
    witnesses.push({ id, c, at: point, size });
    return c;
  }
  const pads = new Set<number>();
  const cap = stages[0].config.deckWidthM / 2 + 0.36;
  const left = Math.min(...landings.map((l) => l.left), -plan.pitch - h),
    right = Math.max(...landings.map((l) => l.right), h);
  const ground = solid(
    "commissioning.slab",
    new T.Vector3((left + right) / 2, -0.77, 0),
    [right - left + 2, 0.46, 2 * cap + 2],
    0x495455,
  );
  pads.add(ground.handle);
  // The bottom feet bear on the slab. Each elevated frame bears at four
  // plinths, on the slab or on the preceding same-column top crossbeams.
  for (const [i, s] of stages.entries()) {
    if (i === 0) continue;
    const [x, y] = s.geometry.center;
    const lower = i > 1 ? stages[i - 2].geometry.high.position[1] + 3.3 : -0.54,
      upper = y - 0.54;
    if (upper - lower < 0.5) throw Error("Z: upper tower would collide with lower hoist");
    for (const dx of [h - 0.37, 0.37 - h])
      for (const z of [-cap, cap]) {
        const p = solid(
          s.config.id + ".post",
          new T.Vector3(x + dx, (upper + lower) / 2, z),
          [0.34, upper - lower, 0.34],
          0x4a625f,
        );
        pads.add(p.handle);
      }
  }
  // Track shoulder columns stay outside the moving envelope on the lower
  // span. They start on the preceding bridge top, not through its deck.
  const tracks = landings.map((l, i) => {
    const cx = (l.left + l.right) / 2;
    // Recess the structural beam 50 mm at each port. Rail heads reach the
    // registered cut; the broad lower sill must clear the ascending cage.
    const deck = solid(l.id + ".deck", new T.Vector3(cx, l.y - 0.19, 0), [l.width - 0.1, 0.38, 3.58], 0x815c43);
    const under = landings
      .slice(0, i)
      .reverse()
      .find((p) => Math.abs(cx - (p.left + p.right) / 2) < 0.01);
    const upper = l.y - 0.38,
      lower = under?.y ?? -0.54;
    const piers: R.Collider[] = [];
    for (const x of [l.left + 0.65, l.right - 0.65])
      for (const z of [-1.49, 1.49]) {
        piers.push(
          solid(l.id + ".pier", new T.Vector3(x, (lower + upper) / 2, z), [0.39, upper - lower, 0.33], 0x53686a),
        );
      }
    const lane = compileFixedRailLane("main", spec.runs[i].edges, 0.16, 6, 0);
    const line: RailLine = {
      schema: "windstars.rail.gameplay.v1",
      id: l.id,
      gaugeM: spec.runs[i].gaugeM,
      maxGrade: 0.16,
      homeM: 0,
      routes: { main: lane, siding: lane },
      switchM: lane.lengthM,
    };
    const heads = new Set<number>();
    let fitTie = true;
    mountRailTrack(
      line,
      [],
      () => false,
      true,
      null,
      (p) => {
        if (p.kind === "tie") {
          // Do not leave the last sleeper projecting into a moving shaft.
          if (p.size[2] === 1.72)
            fitTie = p.position.x - 0.12 >= l.left + 0.05 && p.position.x + 0.12 <= l.right - 0.05;
          if (fitTie) paint(p);
        } else if (p.kind === "steel") {
          // Fixed-track pieces overlap 3 mm. Mitre the two external ends exactly
          // at the registered port for the 10.5 mm moving-rail clearance.
          const a = Math.max(l.left, p.position.x - p.size[0] / 2),
            b = Math.min(l.right, p.position.x + p.size[0] / 2);
          const at = p.position.clone().setX((a + b) / 2),
            size: RailVec = [b - a, p.size[1], p.size[2]];
          if (Math.abs(p.size[1] - 0.032) < 0.001) heads.add(solid(l.id + ".head", at, size, p.color).handle);
          else paint({ ...p, position: at, size });
        }
      },
      group,
    );
    return { deck, piers, heads, lane };
  });
  for (const [color, batch] of batches) {
    const m = new T.InstancedMesh(box, new T.MeshLambertMaterial({ color }), batch.length),
      mat = new T.Matrix4();
    batch.forEach((p, i) => m.setMatrixAt(i, mat.compose(p.position, p.rotation, new T.Vector3(...p.size))));
    m.computeBoundingSphere();
    group.add(m);
  }
  world.updateSceneQueries();
  const sweeps = units.map((u) => u.auditExternalStroke());
  if (sweeps.some((q) => q.hits.length)) throw Error("Z: obstructed mechanical sweep " + JSON.stringify(sweeps));
  const cast = (x: number, y: number, z: number, length: number, filter: (c: R.Collider) => boolean) =>
    world.castRay(
      new R.Ray(new T.Vector3(x, y, z), down),
      length,
      true,
      undefined,
      undefined,
      undefined,
      undefined,
      filter,
    );
  const frames = stages.map(({ geometry }, i) => {
    const [x, y] = geometry.center;
    const tests = [h - 0.37, 0.37 - h].flatMap((dx) =>
      [-cap, cap].map((z) => {
        const hit = cast(x + dx, y - 0.532, z, 0.03, (c) => pads.has(c.handle));
        if (!hit || Math.abs(hit.timeOfImpact - 0.008) > 0.002) throw Error("Z: unsupported tower " + i);
        return hit.collider.handle;
      }),
    );
    return tests.length;
  });
  // Fail closed on a missing, resized, displaced or disabled fixed support.
  // Uses the actual indexed collider, not the presence of a drawing or flag.
  function supported() {
    return witnesses.every(({ c, at, size }) => {
      if (!c.isValid() || !c.isEnabled() || c.isSensor()) return false;
      const p = c.translation(),
        r = c.rotation(),
        s = c.halfExtents();
      return (
        Math.abs(r.w) > 0.999999 &&
        Math.hypot(p.x - at.x, p.y - at.y, p.z - at.z) < 0.002 &&
        Math.hypot(2 * s.x - size[0], 2 * s.y - size[1], 2 * s.z - size[2]) < 0.001
      );
    });
  }
  function scan(i: number) {
    const u = units[i],
      state = u.view(),
      m = u.fixtures(),
      dock = state.phase === "dock" ? state.side : state.phase === "landing" ? state.goal : null;
    const gaps: number[] = [];
    const valid = portPairs[i].map(({ position: [x, y, z], end, gaugeM }, k) => {
      const track = tracks[i + k],
        inward = end === "start" ? 1 : -1;
      const align = (k === 0 ? "low" : "high") === dock;
      const ends = u.railEnds(k === 0 ? "low" : "high");
      return [-gaugeM / 2, gaugeM / 2].every((offset) => {
        const hit = cast(x + inward * 0.08, y + 0.32, z + offset, 0.16, (c) => track.heads.has(c.handle));
        const floor = cast(x + inward * 0.08, y + 0.14, z + offset, 0.16, (c) => c.handle === track.deck.handle);
        if (
          !hit ||
          !floor ||
          Math.abs(floor.timeOfImpact - 0.14) > 0.002 ||
          Math.abs(0.32 - hit.timeOfImpact - railHeadTopM) > 0.002
        )
          return false;
        const pos = hit.collider.translation(),
          size = hit.collider.halfExtents(),
          contactX = pos.x - inward * size.x;
        if (Math.abs(contactX - x) > 0.002 || Math.abs(pos.z - z - offset) > 0.002) return false;
        if (!align) return true;
        const actual = ends.find((p) => Math.abs(p[2] - pos.z) < 0.002);
        if (!m.aligned[k] || !actual) return false;
        const gap = (contactX - actual[0]) * inward;
        gaps.push(gap);
        return gap >= 0.009 && gap <= 0.012 && Math.abs(actual[1] - y - 0.32 + hit.timeOfImpact) < 0.009;
      });
    }) as [boolean, boolean];
    return { valid, gaps };
  }
  return { units, tracks, supported, scan, frames, sweeps, solids: witnesses.length };
}
export type RelayStructure = ReturnType<typeof mountRelayStructure>;
