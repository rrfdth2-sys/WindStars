// DEV over the existing combined bench, not an alternative train controller.
// All distances m, speed m/s, angles rad. X along increasing station s.
// The 60 kg load box is the fixed ballast + seat proxy, NOT a second passenger mass.
import { R, T, step as dt } from "./m01p-host-deps.ts";
import { MotionSample } from "../src/animation/motion";
const V = T.Vector3;
const unitQ = new T.Quaternion();
const speed = (v) => Math.hypot(v.x, v.y, v.z);
export const design = Object.freeze({
  schema: "windstars.m01c.boarding.v1",
  seatId: "p-proxy-cart/seat-rim-front",
  seatX: 0.89,
  seatTop: 0.663,
  hipRise: 0.1292,
  platformId: "p-service-walkway",
  walkZ: -1.24,
  walkHalfWidth: 0.59,
  reach: 0.46,
  walkSpeed: 2.35,
  brakeSeatTicks: 3,
  walkStand: 0.86,
  // Chassis-local metres. Padded bounds of the sampled Liora skinned poses,
  // including ears, hands, feet and tail; lockfile and rig pinned on replay.
  riderVolume: Object.freeze({
    schema: "windstars.m01c.rider-sweep.v1",
    min: Object.freeze([-0.27, 0.23, -0.605]),
    max: Object.freeze([1.61, 2.13, 1.105]),
    reactionSec: 0.1,
    reserveM: 0.1,
  }),
});
export function startRider(rig, cfg) {
  const {
    a,
    advance,
    readShafts,
    geometry: { X, Y, Z, length },
  } = rig;
  const { physics: p, w, body: chassis } = a;
  const { stationSafety: gate, chassisRestReferenceY: reference } =
    cfg.evidence;
  const [home, far] = cfg.a.network.stations;
  if (
    length !== 28 ||
    Math.abs(chassis.mass() - 280) > 0.001 ||
    dt !== cfg.evidence.fixedStepSeconds ||
    home.s !== 2.55 ||
    far.s !== 7.5 ||
    gate.requiredConsecutiveTicks !== 12 ||
    gate.windowM !== 0.05 ||
    gate.maxHorizontalMps !== 0.001
  )
    throw Error("unexpected P ride contract");
  const walkwayZ = Z + design.walkZ;
  const top = reference + design.seatTop;
  const { seatX, seatTop, hipRise, walkHalfWidth: half } = design;
  const standY = top + design.walkStand + 0.012;
  const physicalBox = (x, y, z, sx, sy, sz, color) => {
    const m = new T.Mesh(
      new T.BoxGeometry(sx, sy, sz),
      new T.MeshLambertMaterial({ color }),
    );
    m.position.set(x, y, z);
    a.group.add(m);
    return p.box(x, y, z, sx, sy, sz);
  };
  // Visible continuous evacuation walkway outside the chassis/platform gauge.
  // Beams bear on the existing foundation, never on either running rail.
  const platform = physicalBox(
    X + 5,
    top - 0.065,
    walkwayZ,
    10,
    0.13,
    2 * half,
    0x936640,
  );
  for (let i = 0; i < 2; i++) {
    const z = walkwayZ + (i ? 1 : -1) * 0.39;
    physicalBox(X + 5, top - 0.22, z, 10, 0.18, 0.16, 0x644737);
    const h = top - 0.31 - Y;
    for (let j = 0; j < 6; j++)
      physicalBox(X + 0.25 + j * 1.9, Y + h / 2, z, 0.19, h, 0.19, 0x524439);
  }
  for (const x of [X + 0.06, X + 9.94])
    physicalBox(x, top + 0.46, walkwayZ, 0.12, 0.92, half * 2, 0x735341);
  for (const station of [home, far]) {
    const x = X + station.s + seatX;
    physicalBox(
      x,
      top + 0.43,
      walkwayZ - half + 0.035,
      0.1,
      0.86,
      0.07,
      0x715534,
    );
    physicalBox(
      x,
      top + 0.91,
      walkwayZ - half + 0.035,
      0.35,
      0.1,
      0.1,
      0xefd482,
    );
  }
  const spawn = new V(X + 0.68, standY, walkwayZ);
  p.body.setTranslation(spawn, true);
  p.body.setNextKinematicTranslation(spawn);
  w.propagateModifiedBodyPositionsToColliders();
  w.updateSceneQueries();
  let role = "walk",
    occupant = null,
    service = true,
    power = false,
    reverse = false,
    automatic = false,
    emergency = false;
  let rest = 0,
    brakeTicks = 0,
    restStation = null,
    last = null,
    request = null,
    reason = null;
  let walkingYaw = -Math.PI / 2,
    action = "idle";
  const walkPosition = () =>
    new V()
      .copy(p.body.translation())
      .addScaledVector(T.Object3D.DEFAULT_UP, -design.walkStand);
  const motion = new MotionSample(walkingYaw);
  const observe = () => {
    const center = chassis.translation(),
      q = new T.Quaternion().copy(chassis.rotation());
    const pos = new V().copy(center),
      s = pos.x - X;
    const station =
      [home, far].find((t) => Math.abs(t.s - s) <= gate.windowM)?.id ?? null;
    const seat = new V(seatX, seatTop + hipRise, 0).applyQuaternion(q).add(pos);
    const stand = new V(seat.x, standY, walkwayZ);
    const support = a.support(),
      v = speed(chassis.linvel()),
      omega = speed(chassis.angvel());
    return {
      pos,
      q,
      s,
      seat,
      stand,
      station,
      support,
      v,
      omega,
      walk: walkPosition(),
    };
  };
  let now = observe(),
    prev = now;
  const stationary = (t) =>
    t.support === 4 &&
    treadImpulses().every((f) => f > 0) &&
    t.v <= gate.maxHorizontalMps &&
    t.omega <= 0.001;
  const stable = (t) =>
    stationary(t) &&
    rest >= gate.requiredConsecutiveTicks &&
    restStation === t.station;
  const parked = (t) =>
    stable(t) &&
    t.station !== null &&
    brakeTicks >= design.brakeSeatTicks &&
    service &&
    !power &&
    !automatic &&
    last?.phase !== "transition" &&
    !last?.gFault &&
    !last?.unintended;
  const capsule = new R.Capsule(0.56, 0.3),
    up = new V(0, 1, 0);
  const flags = R.QueryFilterFlags.EXCLUDE_SENSORS;
  const vol = design.riderVolume;
  const min = new V(...vol.min),
    max = new V(...vol.max);
  const volumeCenter = min.clone().lerp(max, 0.5);
  const extents = max.clone().sub(min).multiplyScalar(0.5);
  const sweepBox = new R.Cuboid(...extents.toArray());
  const probe = (t) => volumeCenter.clone().applyQuaternion(t.q).add(t.pos);
  const occupiedBody = (t) =>
    w.intersectionWithShape(
      probe(t),
      t.q,
      sweepBox,
      flags,
      undefined,
      p.capsule,
      chassis,
    );
  const spec = cfg.a.carts[0];
  // This branch requests the original safety bypass, never adds a new force.
  // Use the LOWER existing service capability for a conservative static sweep.
  const decel = Math.min(spec.serviceBrake, spec.emergencyBrake);
  if (!(decel > 0 && Number.isFinite(decel)))
    throw Error("missing straight brake contract");
  let obstruction = null;
  function checkRoute(t) {
    if (!occupant || emergency) return;
    const vx = chassis.linvel().x,
      v = Math.abs(vx);
    const moving = v > gate.maxHorizontalMps;
    const direction = moving
      ? Math.sign(vx)
      : last?.phase === "returning"
        ? -1
        : 1;
    const horizon =
      moving || power
        ? vol.reserveM + v * vol.reactionSec + (v * v) / (2 * decel)
        : 0;
    const inside = occupiedBody(t);
    // Velocity = unit signed X. Rapier returns seconds at 1 m/s, i.e. metres.
    const hit =
      !inside && horizon > 0
        ? w.castShape(
            probe(t),
            t.q,
            new V(direction, 0, 0),
            sweepBox,
            0,
            horizon,
            true,
            flags,
            undefined,
            p.capsule,
            chassis,
          )
        : null;
    if (inside || hit) {
      obstruction = {
        kind: inside ? "OCCUPIED" : "AHEAD",
        direction,
        atM: t.s,
        atMps: v,
        tick: (last?.tick ?? -1) + 1,
        hitM: inside ? 0 : hit.time_of_impact,
        horizonM: horizon,
      };
      hold();
      emergency = true;
      reason = "RIDER_OBSTRUCTION";
    }
  }
  function deckBelow(at) {
    for (const [dx, dz] of [
      [0, 0],
      [0.23, 0],
      [-0.23, 0],
      [0, 0.23],
      [0, -0.23],
    ]) {
      const origin = at.clone().add(new V(dx, 0, dz));
      const hit = w.castRay(
        new R.Ray(origin, new V(0, -1, 0)),
        1,
        true,
        flags,
        undefined,
        p.capsule,
        chassis,
      );
      if (
        hit?.collider.handle !== platform.handle ||
        Math.abs(hit.timeOfImpact - (standY - top)) > 0.003
      )
        return false;
    }
    return true;
  }
  function accessible(t, boarding) {
    const from = boarding ? new V().copy(p.body.translation()) : t.stand;
    if (!deckBelow(from) || !deckBelow(t.stand)) return false;
    const end = t.seat.clone().addScaledVector(up, standY - top - hipRise);
    const occupied = (at) =>
      w.intersectionWithShape(
        at,
        unitQ,
        capsule,
        flags,
        undefined,
        p.capsule,
        chassis,
      );
    return (
      !occupied(from) &&
      !occupied(t.stand) &&
      !occupied(end) &&
      !w.castShape(
        from,
        unitQ,
        end.clone().sub(from),
        capsule,
        0,
        1,
        true,
        flags,
        undefined,
        p.capsule,
        chassis,
      )
    );
  }
  let sensorError = 0,
    inertiaM = 0,
    lastV = 0;
  function treadImpulses() {
    return a.treads.map((t) => {
      let n = 0;
      for (const rail of a.rails) {
        w.contactPair(t, rail, (m) => {
          for (let i = 0; i < m.numContacts(); i++)
            n += Math.max(0, m.contactImpulse(i));
        });
      }
      return n;
    });
  }
  function mount() {
    // The existing KCC relinquishes contact ownership. A massless query shape on
    // the live chassis occupies the rider's volume (no extra impulse or mass).
    p.body.setEnabled(false);
    occupant = w.createCollider(
      R.ColliderDesc.cuboid(...extents.toArray())
        .setTranslation(...volumeCenter.toArray())
        .setMass(0)
        .setSensor(true),
      chassis,
    );
    role = "seated";
  }
  function unmount(t) {
    w.removeCollider(occupant, false);
    occupant = null;
    p.body.setTranslation(t.stand, true);
    p.body.setNextKinematicTranslation(t.stand);
    p.body.setEnabled(true);
    w.propagateModifiedBodyPositionsToColliders();
    w.updateSceneQueries();
    role = "walk";
    walkingYaw = Math.PI / 2;
  }
  function hold() {
    automatic = false;
    service = true;
    power = false;
  }
  function command(id) {
    const t = observe();
    if (id === "board") {
      if (role !== "walk") return "OCCUPIED";
      if (emergency || !parked(t)) return "NOT_PARKED";
      if (
        !p.grounded ||
        new V().copy(p.body.translation()).distanceTo(t.stand) > design.reach
      )
        return "OUT_OF_REACH";
      if (!accessible(t, true) || occupiedBody(t)) return "BLOCKED_BOARD";
      mount();
      return null;
    }
    if (role === "walk") return "NO_RIDER";
    if (id === "emergency") {
      emergency = true;
      hold();
      return null;
    }
    if (id === "exit") {
      // An independent latched emergency stop can evacuate onto this same
      // continuous walkway after rest even if a brake shaft is jammed.
      const evacuation =
        emergency &&
        last?.emergency &&
        last.mode === "bypass-emergency" &&
        stable(t);
      if ((!parked(t) || (reverse && last.phase === "outbound")) && !evacuation)
        return "UNSAFE_EXIT";
      if (!accessible(t, false)) return "BLOCKED_EXIT";
      unmount(t);
      hold();
      return null;
    }
    if (emergency || last?.gFault || last?.unintended) return "STOP_LATCHED";
    if (id === "service") {
      if (automatic) {
        role = "driving";
        if (last.phase === "outbound" && last.farDwell < 12) reverse = false;
      }
      hold();
      return null;
    }
    if (last?.phase === "returned") return "PROGRAM_ENDED";
    if (id === "drive" || id === "auto") {
      if (!parked(t)) return "NOT_PARKED";
      role = id === "drive" ? "driving" : "seated";
      automatic = id === "auto";
      power = automatic;
      service = !automatic;
      if (automatic) reverse = true;
      return null;
    }
    if (role !== "driving" || automatic) return "NOT_DRIVER";
    if (id === "reverse") {
      if (
        !parked(t) ||
        t.station !== far.id ||
        last.phase !== "outbound" ||
        reverse
      )
        return "UNSAFE_REVERSE";
      reverse = true;
      return null;
    }
    if (id === "power") {
      if (reverse && last?.phase !== "returning") return "WAIT_REVERSE";
      power = true;
      service = false;
      return null;
    }
    if (id === "neutral") {
      service = false;
      power = false;
      return null;
    }
    return "UNKNOWN_COMMAND";
  }
  const inputs = [];
  function enqueue(id) {
    if (id === "emergency") inputs.length = 0;
    if (inputs.length < 8) inputs.push(id);
  }
  function tick(axis) {
    for (const name of inputs) {
      request = name;
      reason = command(name);
    }
    inputs.length = 0;
    prev = observe();
    checkRoute(prev);
    if (role === "walk") {
      const dx = Number.isFinite(axis) ? T.MathUtils.clamp(axis, -1, 1) : 0;
      const k = p.controller;
      // Only request movement here. advance() owns the sole w.step().
      k.computeColliderMovement(
        p.capsule,
        new V(dx * design.walkSpeed * dt, -0.04, 0),
      );
      p.grounded = k.computedGrounded();
      p.body.setNextKinematicTranslation(
        new V().copy(p.body.translation()).add(k.computedMovement()),
      );
      if (dx) walkingYaw = (-Math.sign(dx) * Math.PI) / 2;
    }
    last = advance({
      source: automatic ? "auto" : "manual",
      power,
      service,
      reverse,
      emergency,
    });
    now = observe();
    // A bounded inertial camera response derived from measured chassis acceleration only.
    const v = chassis.linvel().x;
    inertiaM = T.MathUtils.damp(
      inertiaM,
      occupant
        ? T.MathUtils.clamp(((lastV - v) * 0.005) / dt, -0.016, 0.016)
        : 0,
      11,
      dt,
    );
    lastV = v;
    const shafts = readShafts();
    brakeTicks =
      shafts.power.seat[0] &&
      shafts.brake.seat[1] &&
      shafts.gear.seat.some(Boolean)
        ? Math.min(design.brakeSeatTicks, brakeTicks + 1)
        : 0;
    rest = stationary(now)
      ? Math.min(
          gate.requiredConsecutiveTicks,
          now.station === restStation ? rest + 1 : 1,
        )
      : 0;
    restStation = now.station;
    if (last.phase === "returned") hold();
    if (!automatic && now.station === far.id && stable(now) && !reverse) hold();
    if (parked(now) && reason === "UNSAFE_EXIT") reason = null;
    if (last.unintended || last.gFault || now.support !== 4) {
      hold();
      emergency = true;
    }
    if (occupant) {
      sensorError = new V().copy(occupant.translation()).distanceTo(probe(now));
      if (!Number.isFinite(sensorError) || sensorError > 0.0001) {
        hold();
        emergency = true;
      }
    }
    const travel = role === "walk" ? now.walk.clone().sub(prev.walk) : new V();
    action = travel.lengthSq() > 1e-6 ? "walk" : "idle";
    motion.observe(dt, travel, walkingYaw, action, role === "walk", 0, 0);
  }
  function view(alpha) {
    const q = prev.q.clone().slerp(now.q, alpha);
    const cart = prev.pos.clone().lerp(now.pos, alpha);
    const point =
      role === "walk"
        ? prev.walk.clone().lerp(now.walk, alpha)
        : new V(seatX, seatTop + hipRise, 0).applyQuaternion(q).add(cart);
    return {
      q,
      cart,
      point,
      inertiaM,
      yaw: role === "walk" ? walkingYaw : -Math.PI / 2,
      action,
      role,
    };
  }
  function status() {
    const shafts = readShafts();
    return {
      role,
      request,
      reason,
      power,
      service,
      automatic,
      reverse,
      emergency,
      rest,
      brakeTicks,
      inertiaM,
      parked: parked(now),
      near:
        now.walk
          .clone()
          .addScaledVector(up, design.walkStand)
          .distanceTo(now.stand) <= design.reach,
      station: now.station,
      s: now.s,
      speed: now.v,
      omega: now.omega,
      support: now.support,
      walk: now.walk.toArray(),
      seat: now.seat.toArray(),
      stand: now.stand.toArray(),
      totalMass: chassis.mass(),
      kcc: p.body.isEnabled() && p.capsule.isEnabled(),
      sensor: !!occupant?.isSensor(),
      impulses: treadImpulses(),
      sensorError,
      obstruction,
      riderVolume: vol,
      ground: p.grounded,
      detents: Object.fromEntries(
        Object.entries(shafts).map(([name, s]) => [name, s.seat]),
      ),
      row: last,
    };
  }
  return { tick, enqueue, status, view, motion };
}
