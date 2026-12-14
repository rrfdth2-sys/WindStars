import { assembleCompliant } from "./m01d-compliant-buffer.mjs";
import { sameHead } from "./m01d-head-contact.mjs";
// Stop-only, unpowered impact. No drive controller, brake, seat, joint,
// pose correction or inferred route grant. Adapt existing M01-P dimensions
// from longitudinal X to +Z. Reuse three visible rail/sleeper spans of the
// candidate B3 generator in a separate stream of the same host Physics.
import { R, T, Physics, step } from "./m01p-host-deps.ts";
const V = (...a) => new T.Vector3(...a);
const C = R.ColliderDesc;
const close = (a, b) => Math.abs(a - b) < 2e-6;
const round = (n) => +n.toFixed(6);

function witness(w, r, start, view) {
  const body = w.createRigidBody(
    R.RigidBodyDesc.dynamic()
      .setTranslation(...start.toArray())
      .setCcdEnabled(true)
      .setCanSleep(false),
  );
  const treads = [],
    flanges = [];
  function add(geometry, color, desc, mass, x, y, z, q = null) {
    const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ color }));
    mesh.position.set(x, y, z);
    if (q) {
      mesh.quaternion.copy(q);
      desc.setRotation(q);
    }
    view.add(mesh);
    return w.createCollider(
      desc
        .setMass(mass)
        .setTranslation(x, y, z)
        .setFriction(0)
        .setRestitution(0),
      body,
    );
  }
  function box(x, y, z, mass, offset, color) {
    return add(
      new T.BoxGeometry(x, y, z),
      color,
      C.cuboid(x / 2, y / 2, z / 2),
      mass,
      0,
      offset,
      0,
    );
  }
  const hull = box(r.cart_width_m, 0.68, r.cart_length_m, 220, -0.16, 0x835444);
  const cargo = box(1.03, 0.5, 2.04, 60, 0.413, 0xd69556);
  const q = new T.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2);
  const half = r.gauge_m / 2,
    rad = r.wheel_diameter_m / 2;
  const flange =
    half -
    r.rail_head_width_m / 2 -
    r.min_flangeway_m +
    r.flange_thickness_m / 2;
  function wheel(y, z, radius, width, color) {
    return add(
      new T.CylinderGeometry(radius, radius, width, 24),
      color,
      C.cylinder(width / 2, radius),
      0,
      y,
      -0.46,
      z,
      q,
    );
  }
  for (const sign of [1, -1])
    for (const side of [-1, 1]) {
      const z = (sign * r.axle_base_m) / 2;
      treads.push(wheel(side * half, z, rad, r.wheel_tread_width_m, 0x344458));
      flanges.push(
        wheel(
          side * flange,
          z,
          rad + r.flange_height_m,
          r.flange_thickness_m,
          0xadb9c2,
        ),
      );
    }
  return { body, treads, flanges, hull, cargo };
}

// Only remove coincident end faces within ONE straight, fixed assembly.
// Never bridge a missing, offset, shorter, tilted, movable or unrelated rail.
// Input is the actual decoded COL, not the generator's nominal length field.
function straightHeads(span) {
  const parts = [...span].sort((a, b) => a.center[2] - b.center[2]);
  if (parts.length !== 4) throw Error("RAIL_NUMBER");
  const first = parts[0],
    [x, y, front] = first.center;
  const lo = front - first.half[2],
    [hw, hh] = first.half;
  let hi = lo;
  for (const b of parts) {
    if (
      !b.axes.every((a, i) =>
        a.every((v, j) => close(Math.abs(v), Number(i === j))),
      ) ||
      !close(b.center[0], x) ||
      !close(b.center[1], y) ||
      !close(b.half[0], hw) ||
      !close(b.half[1], hh) ||
      !close(b.center[2] - b.half[2], hi) ||
      !(b.half[2] > 0)
    )
      throw Error("RAIL_MISALIGNED");
    hi = b.center[2] + b.half[2];
  }
  return {
    center: [x, y, (lo + hi) / 2],
    half: [hw, hh, (hi - lo) / 2],
    axes: first.axes,
  };
}

function track(
  w,
  source,
  visual,
  iron,
  shape,
  group,
  origin,
  defaultFriction,
  continuous,
  solid,
  swap,
  compliant,
) {
  const headsBySide = [[], []];
  const faultGate = [];
  const proofs = [];
  let mechanism = null;
  const backing = [];
  const r = source.meta.rail_spec;
  const rails = [],
    sleepers = [],
    beams = [],
    heads = [],
    fronts = [];
  const captured = new Set();
  for (const k of [0, -1, -2, -3]) {
    const at = origin.clone().add(V(0, 0, k * 1.2));
    const base = w.createRigidBody(
      R.RigidBodyDesc.fixed().setTranslation(...at.toArray()),
    );
    for (const box of source.parts.fixed) {
      const [x, y, z] = box.center,
        [hx, hy, hz] = box.half;
      let bucket;
      if (
        close(y, 0.15) &&
        close(Math.abs(x), r.gauge_m / 2) &&
        close(hx, 0.03) &&
        close(hy, 0.03) &&
        close(hz, 0.6) &&
        close(z, 0.6)
      )
        bucket = rails;
      else if (close(y, 0.06) && close(hy, 0.06) && close(hz, 0.08))
        bucket = sleepers;
      else if (close(y, 0.3464) && z > 0.85) bucket = beams;
      else throw Error("unrecognized buffer collision box");
      if (k && bucket === beams) continue;
      if (bucket === beams && compliant) {
        backing.push(box);
        continue;
      }
      if (bucket === rails && continuous) {
        headsBySide[x > 0 ? 1 : 0].push({
          ...box,
          center: [x, y, z + k * 1.2],
        });
        continue;
      }
      const desc = shape(box, V(), V(), new T.Quaternion());
      // M01-P uses zero Coulomb friction on fixed rail and tread: the rigid
      // sweep witness does not model powered rolling, bearings or axle spin.
      if (bucket === rails && !defaultFriction)
        desc.setFriction(0).setRestitution(0);
      bucket.push(w.createCollider(desc, base));
    }
    if (k || compliant) {
      const clone = visual.clone();
      clone.position.copy(at);
      clone.traverse((part) => {
        if (!part.isMesh) return;
        part.visible = ["mat_rail_steel", "mat_creosote_timber"].includes(
          part.material.name,
        );
        if (part.visible) captured.add(part.material.name);
      });
      group.add(clone);
    }
    if (!k) {
      // Independent left/right buffer face impulses; every triangle of the
      // actual mesh is assigned exactly once, including the struts.
      const [positions, indices] = iron,
        sets = [[], [], []];
      for (let i = 0; i < indices.length; i += 3) {
        const tri = indices.subarray(i, i + 3);
        const side = [-1, 1].findIndex((s) =>
          tri.every(
            (v) => Math.abs(positions[v * 3] - s * 0.35 * r.gauge_m) < 0.095,
          ),
        );
        sets[side < 0 ? 2 : side].push(...tri);
      }
      if (compliant) {
        mechanism = assembleCompliant({
          w,
          fixed: base,
          group,
          origin,
          positions,
          sets,
          swap,
          source,
          parts: backing,
          sleepers,
          shape,
        });
        heads.push(...mechanism.faces);
        beams.push(...mechanism.beams);
        fronts.push(...mechanism.fixtures);
      } else
        for (const i of swap ? [1, 0, 2] : [0, 1, 2]) {
          const idx = sets[i];
          if (!idx.length) throw Error("missing independent iron component");
          if (i < 2 && solid) {
            const { desc, evidence } = sameHead(positions, idx);
            proofs[i] = evidence;
            heads[i] = w.createCollider(desc, base);
          } else {
            const col = w.createCollider(
              C.trimesh(positions, new Uint32Array(idx)),
              base,
            );
            if (i < 2) heads[i] = col;
            else fronts.push(col);
          }
        }
    }
  }
  if (continuous) {
    const base = w.createRigidBody(
      R.RigidBodyDesc.fixed().setTranslation(...origin.toArray()),
    );
    for (const side of headsBySide) {
      const rail = straightHeads(side);
      const desc = shape(rail, V(), V(), new T.Quaternion())
        .setFriction(0)
        .setRestitution(0);
      rails.push(w.createCollider(desc, base));
      for (const broken of [
        side.slice(1),
        side.map((b, i) =>
          i === 2
            ? { ...b, center: [b.center[0], b.center[1], b.center[2] + 0.001] }
            : b,
        ),
      ]) {
        try {
          straightHeads(broken);
          faultGate.push("FALSE_PASS");
        } catch (e) {
          faultGate.push(e.message);
        }
      }
    }
  }
  if (
    rails.length !== (continuous ? 2 : 8) ||
    sleepers.length !== 12 ||
    beams.length !== 2 ||
    captured.size !== 2
  )
    throw Error("incomplete fixed assembly");
  return {
    rails,
    sleepers,
    beams,
    heads,
    fronts,
    faultGate,
    proofs,
    mechanism,
  };
}

function impulse(w, a, b) {
  let ns = 0;
  w.contactPair(a, b, (m) => {
    for (let i = 0; i < m.numContacts(); i++)
      ns += Math.max(0, m.contactImpulse(i));
  });
  return ns;
}

export function coastToStop({
  source,
  visual,
  iron,
  shape,
  origin,
  scene,
  capture = () => {},
  extra = 0,
  defaultFriction = false,
  continuous = false,
  solid = false,
  swap = false,
  pgs = null,
  compliant = false,
}) {
  const r = source.meta.rail_spec;
  const host = new Physics(),
    w = host.world;
  const group = new T.Group(),
    view = new T.Group();
  group.add(view);
  scene.add(group);
  try {
    // Isolated copy only. Compare contact convergence without moving the
    // body, modifying its forces, changing dt or tuning the running game.
    if (pgs != null) {
      if (![2, 4, 8].includes(pgs)) throw Error("unexpected PGS probe");
      w.numInternalPgsIterations = pgs;
      if (w.numInternalPgsIterations !== pgs) throw Error("PGS unavailable");
    }
    host.stream(origin);
    if (Math.abs(w.timestep - step) > 1e-6) throw Error("wrong dt");
    const {
      rails,
      sleepers,
      beams,
      heads,
      fronts,
      faultGate,
      proofs,
      mechanism,
    } = track(
      w,
      source,
      visual,
      iron,
      shape,
      group,
      origin,
      defaultFriction,
      continuous,
      solid,
      swap,
      compliant,
    );
    if (compliant && (!continuous || !solid || pgs != null || extra))
      throw Error("COMPLIANCE_INPUT_CONTROL");
    const start = origin.clone().add(V(0, 0.805, -2));
    const { body, treads, flanges, hull, cargo } = witness(w, r, start, view);
    if (extra) body.setAdditionalSolverIterations(extra);
    const all = [hull, cargo, ...treads, ...flanges];
    const known = new Set(
      [...rails, ...sleepers, ...beams, ...fronts, ...heads].map(
        (c) => c.handle,
      ),
    );
    const zone = w.createCollider(
      C.cuboid(0.75, 0.52, 0.75)
        .setSensor(true)
        .setTranslation(origin.x, origin.y + 0.8, origin.z - 0.85),
    );
    const sync = () => {
      view.position.copy(body.translation());
      view.quaternion.copy(body.rotation());
    };
    for (let i = 0; i < 80; i++) {
      mechanism?.before();
      w.step();
    }
    if (!close(body.mass(), 280)) throw Error("wrong B2 rig mass");
    sync();
    capture("coastStart");
    const initial = body.translation();
    const ref = body.mass() * 0.3;
    const speed0 = body.linvel().z;
    body.applyImpulse(V(0, 0, ref), true);
    const launch = body.linvel().z;
    mechanism?.launched(body);
    let minY = Infinity,
      maxY = -Infinity,
      peakAngle = 0,
      maxLateral = 0;
    const lostBefore = [0, 0, 0, 0],
      lostAfter = [0, 0, 0, 0],
      impulses = [0, 0];
    const lossSamples = [];
    const flangeImpulse = [0, 0, 0, 0],
      axlePeakMm = [0, 0, 0, 0];
    let preImpactLateral = 0,
      preImpactFlange = 0,
      peakBefore = 0,
      unknownNs = 0,
      preImpactSpeed = launch;
    const support = [0, 0, 0, 0],
      timing = [];
    let contact = null,
      occupiedTicks = 0,
      badSupportNs = 0,
      strutNs = 0,
      beamNs = 0,
      railFlangeNs = 0;
    const touched = (parts) =>
      all.reduce(
        (n, m) => n + parts.reduce((a, s) => a + impulse(w, m, s), 0),
        0,
      );
    for (let i = 0; i < 480; i++) {
      mechanism?.before();
      const t = performance.now();
      w.step();
      timing.push(performance.now() - t);
      sync();
      const p = body.translation(),
        q = body.rotation();
      if (w.intersectionPair(zone, hull)) occupiedTicks++;
      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y);
      peakAngle = Math.max(
        peakAngle,
        2 * Math.atan2(Math.hypot(q.x, q.y, q.z), Math.abs(q.w)),
      );
      maxLateral = Math.max(maxLateral, Math.abs(p.x - initial.x));
      const headNs = heads.map((h) => impulse(w, hull, h));
      mechanism?.after(i + 1, headNs, body, impulse);
      headNs.forEach((n, j) => (impulses[j] += n));
      if (!contact && headNs.some((n) => n > 1e-6)) {
        const tip = V(0, -0.16, r.cart_length_m / 2)
          .applyQuaternion(q)
          .add(p)
          .sub(origin);
        contact = {
          step: i + 1,
          hullNoseM: round(tip.z),
          zTravelM: round(p.z - initial.z),
          speedBeforeMps: round(preImpactSpeed),
          speedAfterMps: round(body.linvel().z),
          maxBeforeLateralMm: round(preImpactLateral * 1e3),
          maxBeforeAngleRad: round(peakBefore),
          flangeBeforeNs: round(preImpactFlange),
        };
        capture("coastContact");
      }
      for (let j = 0; j < treads.length; j++) {
        const ns = rails.reduce(
          (n, rail) => n + impulse(w, treads[j], rail),
          0,
        );
        support[j] += ns;
        if (ns <= 1e-6) {
          (contact ? lostAfter : lostBefore)[j]++;
          if (lossSamples.length < 16) {
            const tread = treads[j].translation();
            const z = tread.z - origin.z;
            lossSamples.push({
              tick: i + 1,
              wheel: j,
              z: round(z),
              nearestSeamMm: round(1000 * (z - Math.round(z / 1.2) * 1.2)),
              centreY: round(tread.y - origin.y),
            });
          }
        }
        const f = rails.reduce(
          (n, rail) => n + impulse(w, flanges[j], rail),
          0,
        );
        flangeImpulse[j] += f;
        railFlangeNs += f;
        const offset =
          treads[j].translation().x -
          origin.x -
          ((j % 2 ? 1 : -1) * r.gauge_m) / 2;
        axlePeakMm[j] = Math.max(axlePeakMm[j], Math.abs(offset) * 1e3);
      }
      if (!contact) {
        preImpactLateral = maxLateral;
        preImpactFlange = railFlangeNs;
        peakBefore = peakAngle;
        preImpactSpeed = body.linvel().z;
      }
      for (const c of all)
        w.contactPairsWith(c, (other) => {
          if (!known.has(other.handle)) unknownNs += impulse(w, c, other);
        });
      badSupportNs += touched(sleepers);
      strutNs += touched(fronts);
      beamNs += touched(beams);
    }
    timing.sort((a, b) => a - b);
    const end = body.translation(),
      v = body.linvel();
    return {
      kind: "unpowered free-axis bench, no driver or motor",
      massKg: round(body.mass()),
      extraSolverIterations: extra,
      pgs: w.numInternalPgsIterations,
      outer: w.numSolverIterations,
      muRail: rails[0].friction(),
      rails: rails.length,
      faultGate,
      solid,
      swap,
      proofs,
      ...(mechanism ? { compliance: mechanism.receipt() } : {}),
      lossSamples,
      dt: step,
      settleSteps: 80,
      coastSteps: 480,
      impulseNs: round(ref),
      speed0Mps: round(speed0),
      launchMps: round(launch),
      contact,
      headNs: impulses.map(round),
      supportNs: support.map(round),
      lostBefore,
      lostAfter,
      sleeperNs: round(badSupportNs),
      strutNs: round(strutNs),
      beamNs: round(beamNs),
      railFlangeNs: round(railFlangeNs),
      flangeImpulseNs: flangeImpulse.map(round),
      peakTreadOffsetMm: axlePeakMm.map(round),
      unknownContactNs: round(unknownNs),
      peakAngleRad: round(peakAngle),
      runoutM: round(maxLateral),
      verticalRangeM: round(maxY - minY),
      occupiedTicks,
      finalZTravelM: round(end.z - initial.z),
      finalVelMps: [v.x, v.y, v.z].map(round),
      worldStepMs: { median: round(timing[240]), p95: round(timing[456]) },
    };
  } finally {
    group.removeFromParent();
    w.free();
  }
}
