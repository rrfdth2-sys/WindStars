// Coordinates existing RailCart + LoadedRailLift. The rail metre is signed
// X with one fixed offset for the entire Z. Reversals at the same-sided
// landing do not construct a second cart, change its s, or flip its pose.
import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import type { RelayAssembly } from "../../studio/forge/m02-z-lift";
import type { RelayStructure } from "./m02-z-scaffold";
import { createRailCart } from "./rail-cart";
import { createHoldDriver } from "./rail-hold";
import type { RailLine, RailVec } from "./rail-line";

type Cab = {
  id: string;
  body: R.RigidBody;
  hull: R.Collider;
  riderId: string;
  rider: R.RigidBody;
  capsule: R.Collider;
};
type Dispatch = Readonly<{
  tick: number;
  fingerprint: string;
  power: boolean;
  authority: boolean;
  cartId: string;
  riderId: string;
  exclusiveOccupants: readonly string[];
}>;
type Direction = 1 | -1;
const eps = 1e-5;
const sign = (x: number): Direction => (x > 0 ? 1 : -1);
export function startZRelay(plan: RelayAssembly, site: RelayStructure, world: R.World, cab: Cab) {
  const { units, tracks } = site,
    { stages, landings } = plan,
    n = units.length;
  if (
    plan.region.atlas.scope !== "preview" ||
    plan.spec.links.length ||
    !cab.id ||
    !cab.riderId ||
    cab.id === cab.riderId ||
    !cab.body.isKinematic() ||
    !cab.rider.isKinematic() ||
    cab.body.handle === cab.rider.handle ||
    cab.hull.parent()?.handle !== cab.body.handle ||
    cab.capsule.parent()?.handle !== cab.rider.handle
  )
    throw Error("Z: preview requires one seated participant and no world edge");
  const handles = [cab.body.handle, cab.rider.handle, cab.hull.handle, cab.capsule.handle];
  const offset = -Math.min(...landings.flatMap((l) => [l.from, l.to]));
  const lengthM = offset + Math.max(...landings.flatMap((l) => [l.from, l.to]));
  let level = 0,
    flight: number | null = null,
    tick = 0,
    dir: Direction = 1,
    action: "hold" | "auto" | "one" = "hold";
  let fault = "",
    eligible = false,
    phase = "parked",
    overlapCount = 0,
    queryCount = 0,
    observed = 0;
  const events: {
    tick: number;
    kind: string;
    stage: number;
    level: number;
    x: number;
    y: number;
    gaps: number[];
  }[] = [];
  const altitude = () => (flight === null ? landings[level].y : units[flight].datum()[1]);
  const destination = () => (dir === 1 ? landings[level].to : landings[level].from);
  const endpoint = () => (level === 0 && dir === -1) || (level === n && dir === 1);
  const lane: RailLine["routes"]["main"] = {
    branch: "main",
    edges: [],
    lengthM,
    berthM: lengthM,
    at(s: number) {
      const l = landings[level],
        x = s - offset;
      if (flight === null && x >= l.left && x <= l.right) return tracks[level].lane.at(x - l.left);
      return {
        position: [x, altitude(), 0] as RailVec,
        tangent: [1, 0, 0] as RailVec,
        bankRad: 0,
        edgeId: flight === null ? "stationary-landing" : stages[flight].config.id,
      };
    },
  };
  const line: RailLine = {
    schema: "windstars.rail.gameplay.v1",
    id: plan.spec.id + ".relay",
    gaugeM: 1.06,
    routes: { main: lane, siding: lane },
    maxGrade: 0.16,
    switchM: lengthM,
    homeM: landings[0].from + offset,
  };
  const hull = new R.Cuboid(1.22, 1.15, 0.66),
    q = new T.Quaternion();
  const solid = (c: R.Collider) =>
    c.handle !== handles[2] && c.handle !== handles[3] && c.isEnabled() && !c.isSensor();
  const pos = (s: number) => new T.Vector3(s - offset, altitude() + 1.39, 0);
  const cart = createRailCart(
    line,
    (a, b) => {
      queryCount++;
      const d = Math.abs(b - a),
        v = new T.Vector3(b - a, 0, 0);
      const hit = world.castShape(
        pos(a),
        q,
        v,
        hull,
        0.012,
        1,
        true,
        undefined,
        undefined,
        undefined,
        undefined,
        solid,
      );
      return hit
        ? { freeM: Math.max(0, Math.min(1, hit.time_of_impact)) * d, blockerId: "physical-obstruction" }
        : { freeM: d, blockerId: null };
    },
    {
      fixedLane: "main",
      speedLimitMps: 1.25,
      endContinuous: true,
      reverseContinuous: true,
      scopedStop: () => destination() + offset,
      localReverse: { minimum: () => destination() + offset, maxMps: 1.25 },
    },
  );
  const driver = createHoldDriver(cart);
  const record = (kind: string, stage: number, gaps: number[] = []) => {
    events.push({ tick, kind, stage, level, x: cart.view().s - offset, y: altitude(), gaps: [...gaps] });
  };
  function pause() {
    action = "hold";
    driver.park();
    if (!fault) phase = flight === null ? "braking" : "hold-at-next-lock";
  }
  function deny(reason: string) {
    if (!fault) {
      fault = reason;
      record("fault", flight ?? -1);
      pause();
    }
    phase = "fault";
  }
  function drive(direction: Direction, single = false) {
    if (
      !eligible ||
      flight !== null ||
      fault ||
      action !== "hold" ||
      cart.view().v !== 0 ||
      (direction !== 1 && direction !== -1)
    )
      return false;
    const l = landings[level],
      x = cart.view().s - offset;
    if (
      (direction === 1 && level === n && Math.abs(l.to - x) < eps) ||
      (direction === -1 && level === 0 && Math.abs(l.from - x) < eps)
    )
      return false;
    dir = direction;
    action = single ? "one" : "auto";
    phase = "ready";
    return true;
  }
  function step(dt: number, host: Dispatch | null) {
    if (!(dt > 0 && dt <= 1 / 30)) throw Error("Z: fixed host step required");
    tick++;
    const prev = cart.view(),
      actual = cab.body.translation(),
      seat = cab.rider.translation();
    const x = prev.s - offset,
      y = altitude();
    const identity =
      handles[0] === cab.body.handle &&
      handles[1] === cab.rider.handle &&
      handles[2] === cab.hull.handle &&
      handles[3] === cab.capsule.handle &&
      cab.hull.isEnabled() &&
      cab.capsule.isEnabled();
    const seated =
      identity && Math.hypot(seat.x - actual.x + 0.18, seat.y - actual.y - 0.77, seat.z - actual.z) < 0.012;
    const fits = Math.hypot(actual.x - x, actual.y - y - 0.72, actual.z) < 0.005;
    const valid =
      host?.tick === tick &&
      host.fingerprint === plan.region.fingerprint &&
      host.authority === true &&
      host.cartId === cab.id &&
      host.riderId === cab.riderId &&
      Array.isArray(host.exclusiveOccupants) &&
      host.exclusiveOccupants.length === 1 &&
      host.exclusiveOccupants[0] === cab.id;
    if (!valid) deny("authorization-or-occupancy");
    if (!fits || !seated) deny("custody");
    if (!site.supported()) deny("fixed-support");
    if (host?.power !== true) deny("power");
    const contacts = units.map((u, i) => {
      const { valid: ports, gaps } = site.scan(i);
      if (!ports.every(Boolean)) deny("landing-steel");
      const [cx, cy] = u.datum();
      const aboard = Math.abs(actual.x - cx) < eps && Math.abs(actual.y - 0.72 - cy) < 0.003;
      const near = Math.abs(actual.x - cx) < plan.halfM + 1.21 && Math.abs(actual.y - 0.72 - cy) < 0.1;
      const next = u.step(dt, {
        tick,
        power: host?.power === true,
        authority: valid && !fault,
        physicalPortReady: ports,
        cart: near
          ? {
              id: cab.id,
              fullyOnDeck: aboard && fits,
              riderOnCart: seated,
              brakeHeld: prev.v === 0 && prev.arm === "brake",
              vx: prev.v,
              colliders: [cab.hull, cab.capsule],
            }
          : null,
      });
      if (next.phase === "fault" || next.phase === "emergencyBrake") deny("lift-arrest");
      return { gaps, open: u.permitted(next.side, tick)?.landing };
    });
    world.updateSceneQueries();
    const available = () =>
      !fault &&
      (level === 0 || contacts[level - 1].open === "high") &&
      (level === n || contacts[level].open === "low");
    eligible = false;
    // There is at most one moving loaded device. Its owner alone supplies Y.
    // A soft takeover during travel parks at the proven locked landing.
    if (flight !== null) {
      const i = flight,
        device = units[i],
        m = device.fixtures(),
        v = device.view(),
        end = dir === 1 ? "high" : "low";
      if (v.owner !== cab.id || prev.v !== 0 || prev.arm !== "brake") deny("flight-ownership");
      if (v.phase === "transfer" && (!m.gateClosed.every(Boolean) || !m.chockLocked || !m.allBoltsClear))
        deny("physical-lock");
      if (!fault && v.phase === "dock") {
        if (
          v.side !== end ||
          contacts[i].open !== end ||
          contacts[i].gaps.length !== 2 ||
          !m.berthLock[dir === 1 ? 1 : 0] ||
          !m.chockClear
        )
          deny("release");
        else {
          level += dir;
          flight = null;
          record("release", i, contacts[i].gaps);
          if (action === "one") pause();
          phase = action === "hold" ? "parked" : "released";
        }
      }
    } else {
      if (!available() && !fault) deny("no-locked-path");
      eligible = available() && prev.v === 0 && prev.arm === "brake";
      if (fault || action === "hold") {
        driver.park();
        if (!fault) phase = prev.v === 0 ? "parked" : "braking";
        if (prev.v !== 0) cart.step(dt);
      } else if (Math.abs(x - destination()) < eps && prev.v === 0) {
        driver.park();
        if (endpoint()) {
          action = "hold";
          phase = "arrived";
          record("arrive", -1);
        } else if (prev.arm === "brake") {
          const i = dir === 1 ? level : level - 1;
          if (contacts[i].gaps.length !== 2 || !units[i].request(dir === 1 ? "high" : "low", cab.id, tick))
            deny("capture");
          else {
            flight = i;
            eligible = false;
            phase = "loaded";
            record("capture", i, contacts[i].gaps);
          }
        }
      } else {
        phase = "track";
        driver.apply(sign(destination() - x), dt);
        cart.step(dt);
        const next = cart.view();
        if (next.reason === "QUERY_FAULT" || (next.blockedBy && next.v === 0)) deny("obstruction");
      }
    }
    const v = cart.view(),
      z = altitude();
    if (Math.abs(v.s - prev.s) > eps && Math.abs(z - y) > eps) deny("two-integrators");
    if (flight !== null && Math.abs(v.s - prev.s) > eps) deny("longitudinal-drift");
    // Raised chocks intentionally meet the wheels below the chassis. During
    // vertical custody test the occupied shell, not the lowered driving sweep.
    const hit = world.intersectionWithShape(
      flight === null ? pos(v.s) : pos(v.s).setY(z + 1.47),
      q,
      flight === null ? hull : new R.Cuboid(1.22, 1.07, 0.66),
      undefined,
      undefined,
      undefined,
      undefined,
      solid,
    );
    observed++;
    if (hit) {
      overlapCount++;
      deny("swept-envelope");
    }
    // Never correct an externally displaced car or rider by teleporting it.
    if (fits && seated) {
      cab.body.setNextKinematicTranslation({ x: v.s - offset, y: z + 0.72, z: 0 });
      cab.rider.setNextKinematicTranslation({ x: v.s - offset - 0.18, y: z + 1.49, z: 0 });
    }
  }
  return {
    step,
    drive,
    pause,
    view: () => ({
      level,
      tick,
      phase,
      action,
      dir,
      flight,
      eligible,
      fault,
      events,
      cartId: cab.id,
      riderId: cab.riderId,
      railS: cart.view().s,
      x: cart.view().s - offset,
      y: altitude(),
      arm: cart.view().arm,
      v: cart.view().v,
      travelM: cart.view().travelM,
      railTicks: cart.view().tick,
      overlapCount,
      queryCount,
      observed,
    }),
  };
}
