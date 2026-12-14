// DEV only. Read physical contacts; *never* act as a source of move grants.
// An indicator reports its own mechanism, not the position of the track points.
import { createM2SeatInterlock } from "./m01m2-seat-interlock.mjs";

function intact(x) {
  return x && typeof x.isValid === "function" && x.isValid();
}

export function readHinge(world, hinge) {
  const { arm, axis, target, probes = [], limits, pivot, joint } = hinge ?? {};
  if (
    ![arm, target, joint, ...probes].every(intact) ||
    target.parent()?.handle !== arm.handle ||
    probes.length !== 2 ||
    probes[0].handle === probes[1].handle ||
    probes.some((p) => !p.isSensor() || p.parent())
  ) {
    return { end: null, error: "INVALID_PROBE_OR_HINGE" };
  }
  const q = arm.rotation(),
    v = arm.angvel(),
    p = arm.translation();
  const angle = 2 * Math.atan2(q[axis], q.w),
    omega = v[axis];
  const normalized = (angle - limits[0]) / (limits[1] - limits[0]);
  const drift = Math.hypot(p.x - pivot.x, p.y - pivot.y, p.z - pivot.z);
  const switches = probes.map((c) => world.intersectionPair(target, c));
  const error =
    !Number.isFinite(normalized + omega + drift) ||
    normalized < -0.002 ||
    normalized > 1.002 ||
    drift > 0.002
      ? "OUT_OF_TRAVEL"
      : switches.every(Boolean)
        ? "AMBIGUOUS_CONTACTS"
        : null;
  const index = switches.indexOf(true);
  const seated =
    !error &&
    index >= 0 &&
    Math.abs(index - normalized) <= 0.002 &&
    Math.abs(omega) <= 0.03;
  return {
    end: seated ? index : null,
    error,
    angle,
    omega,
    drift,
    normalized,
    switches,
  };
}

export function sampleBlock(world, zone, tick) {
  if (!intact(zone) || !zone.isSensor())
    return { tick, clear: false, error: "NO_BLOCK_PROBE" };
  let count = 0;
  world.intersectionPairsWith(zone, (other) => {
    if (!other.isSensor()) count++;
  });
  return { tick, clear: count === 0, count };
}

export function impact(world, stop) {
  if (!intact(stop) || stop.isSensor())
    return { error: "MISSING_STOP_COLLIDER", impulseNs: null };
  let impulseNs = 0;
  world.contactPairsWith(stop, (other) => {
    world.contactPair(stop, other, (m) => {
      for (let i = 0; i < m.numContacts(); i++)
        impulseNs += Math.max(0, m.contactImpulse(i));
    });
  });
  return {
    impulseNs,
    error: Number.isFinite(impulseNs) ? null : "BAD_IMPULSE",
  };
}

// Route-specific protected block. A different physical approach must bind its
// own occupancy volume, not pick the route identity from the latest request.
export function createStationObserver({
  world,
  hinges,
  zone,
  stop,
  config,
  watchedRoute,
}) {
  const m2 = createM2SeatInterlock(config);
  if (!Object.values(config.routeIds).includes(watchedRoute))
    throw Error("UNBOUND_ROUTE");
  const sensorId = config.sensorIds.occupancy;
  const read = ({
    tick,
    s,
    velocityMps,
    gear,
    blade,
    frog,
    lock,
    grant,
    emergency,
  }) => {
    const arms = Object.values(hinges).map((h) => h.arm.handle);
    const probes = Object.values(hinges).flatMap((h) =>
      h.probes.map((c) => c?.handle),
    );
    const aliased =
      new Set(arms).size !== 4 ||
      new Set([...probes, zone?.handle, stop?.handle]).size !== 10;
    const physical = Object.fromEntries(
      Object.entries(hinges).map(([name, h]) => [name, readHinge(world, h)]),
    );
    const block = sampleBlock(world, zone, tick),
      buffer = impact(world, stop);
    const lever = physical.lever;
    const obstruction =
      aliased ||
      !!buffer.error ||
      buffer.impulseNs > 0 ||
      !!block.error ||
      Object.values(physical).some((o) => !!o.error);
    // Gear, blade, frog and bolt are read-only host channels. Absent in a
    // detached commissioning rack: M2 must reject even a plausible grant.
    const decision = m2.step({
      tick,
      s,
      velocityMps,
      grant,
      emergency,
      obstruction,
      actual: {
        gearPosition: gear?.position,
        gearDetent: gear?.detent,
        turnoutPosition: Math.min(1, Math.max(0, lever.normalized)),
        turnoutDetent: lever.end !== null && !aliased,
      },
      m2: {
        blade,
        frog,
        lock,
        occupancy: { ...block, sensorId, routeId: watchedRoute },
      },
    });
    const route = decision.observedM2Route;
    const direction =
      route === config.routeIds.main
        ? 0
        : route === config.routeIds.branch
          ? 1
          : null;
    const targetClear =
      !obstruction &&
      block.clear &&
      decision.permit &&
      decision.brake === "none" &&
      route === watchedRoute &&
      direction !== null &&
      physical.position.end === direction &&
      lever.end === direction &&
      physical.flag.end === 1;
    return {
      tick,
      physical,
      block,
      buffer,
      aliased,
      // Read-only telemetry: never export a move grant or M2 handshake.
      decision: {
        permit: decision.permit,
        m2Reason: decision.m2Reason,
        brake: decision.brake,
      },
      command: {
        signal: targetClear ? 1 : 0,
        flag: block.clear && !block.error ? 1 : 0,
        position: direction,
      },
      observedClear: targetClear && physical.signal.end === 1,
    };
  };
  return { read };
}
