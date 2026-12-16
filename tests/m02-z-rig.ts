// Isolated rig, not a production registration. Caller supplies the sole
// Rapier world and its seated player. Never reposition after initial spawn.
import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import type { RelayAssembly } from "../studio/forge/m02-z-lift";
import { mountRelayStructure } from "../src/cartography/m02-z-scaffold";
import { startZRelay } from "../src/cartography/m02-z-drive";
import { bogieOffsets, railHeadTopM } from "../src/cartography/rail-volume";

export function makeRig(plan: RelayAssembly, world: R.World, rider: R.RigidBody, capsule: R.Collider) {
  const group = new T.Group(),
    x = plan.landings[0].from,
    dt = 1 / 60;
  world.timestep = dt;
  const id = plan.spec.id + ".cart",
    riderId = plan.spec.id + ".rider";
  const body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(x, 0.72, 0));
  const hull = world.createCollider(R.ColliderDesc.cuboid(1.2, 0.32, 0.62), body);
  rider.setTranslation({ x: x - 0.18, y: 1.49, z: 0 }, true);
  world.step();
  const site = mountRelayStructure(group, world, plan);
  const drive = startZRelay(plan, site, world, { id, body, hull, riderId, rider, capsule });
  const dockReads: {
    tick: number;
    stage: number;
    kind: string;
    side: number;
    owner: string | null;
    aligned: boolean;
    pinned: boolean;
    pinM: number;
    gateOpen: boolean;
    oppositeClosed: boolean;
    chockClear: boolean;
    stationary: boolean;
    traction: string | null;
  }[] = [];
  const order: {
    stage: number;
    terminal: number;
    lastDyM: number;
    movingPinM: number;
    extend: number;
    pinM: number;
    pinned: number;
    opened: number;
    clear: number;
    grant: number;
  }[] = [];
  const result = {
    dockReads,
    order,
    maxMovingPinM: 0,
    fixedSteps: 0,
    cartHandleStable: true,
    seatHandleStable: true,
    maxStepM: 0,
    maxDxM: 0,
    maxDyM: 0,
    maxCabErrorM: 0,
    maxSeatErrorM: 0,
    totalHorizontalM: 0,
    totalVerticalM: 0,
    overlapAxes: 0,
    railTicksOnDeck: 0,
    lockedSteps: 0,
    lockLoss: 0,
    wheelSamples: 0,
    unsupported: 0,
    nearestSideM: Infinity,
    nearestRoofM: Infinity,
    headClearanceM: Infinity,
    widthClearanceM: Infinity,
  };
  const handles = [body.handle, rider.handle],
    down = new T.Vector3(0, -1, 0),
    up = new T.Vector3(0, 1, 0);
  const exclude = (c: R.Collider) =>
    c.handle !== hull.handle && c.handle !== capsule.handle && c.isEnabled() && !c.isSensor();
  function ray(o: T.Vector3, d: T.Vector3, len: number) {
    return world.castRay(new R.Ray(o, d), len, true, undefined, undefined, undefined, undefined, exclude)
      ?.timeOfImpact;
  }
  let power = true;
  function frame(changes: Partial<NonNullable<Parameters<typeof drive.step>[1]>> = {}) {
    const before = drive.view(),
      a = body.translation();
    drive.step(dt, {
      tick: before.tick + 1,
      authority: true,
      cartId: id,
      riderId,
      exclusiveOccupants: [id],
      fingerprint: plan.region.fingerprint,
      power,
      ...changes,
    });
    world.step();
    const v = drive.view(),
      b = body.translation(),
      p = rider.translation(),
      dx = Math.abs(a.x - b.x),
      dy = Math.abs(a.y - b.y);
    result.fixedSteps++;
    result.cartHandleStable &&= handles[0] === body.handle;
    result.seatHandleStable &&= handles[1] === rider.handle;
    result.maxStepM = Math.max(result.maxStepM, Math.hypot(dx, dy, b.z - a.z));
    result.maxDxM = Math.max(result.maxDxM, dx);
    result.maxDyM = Math.max(result.maxDyM, dy);
    result.totalHorizontalM += dx;
    result.totalVerticalM += dy;
    if (dx > 1e-5 && dy > 1e-5) result.overlapAxes++;
    result.maxCabErrorM = Math.max(result.maxCabErrorM, Math.hypot(b.x - v.x, b.y - 0.72 - v.y, b.z));
    result.maxSeatErrorM = Math.max(
      result.maxSeatErrorM,
      Math.hypot(p.x + 0.18 - b.x, p.y - b.y - 0.77, p.z - b.z),
    );
    // Sample actual gate, pin and shoe bodies *after* the single Rapier step.
    // Requests consume their grant; only a release still has a live grant.
    const event = v.events.at(-1);
    if (event?.tick === v.tick && (event.kind === "capture" || event.kind === "release")) {
      const u = site.units[event.stage],
        m = u.fixtures(),
        s = u.view(),
        i = s.side === "low" ? 0 : 1;
      dockReads.push({
        tick: v.tick,
        stage: event.stage,
        kind: event.kind,
        side: i,
        owner: s.owner,
        aligned: m.aligned[i],
        pinned: m.berthLock[i],
        pinM: m.boltExtensionM[i],
        gateOpen: m.gateOpen[i],
        oppositeClosed: m.gateClosed[1 - i],
        chockClear: m.chockClear,
        stationary:
          s.v === 0 && s.dy === 0 && v.v === 0 && Math.abs(b.y - a.y) < 1e-5 && Math.abs(b.x - a.x) < 1e-5,
        traction: s.traction?.landing ?? null,
      });
    }
    if (before.flight !== null) {
      const u = site.units[before.flight],
        m = u.fixtures();
      if (v.railTicks !== before.railTicks) result.railTicksOnDeck++;
      const s = u.view(),
        target = s.goal === "low" ? 0 : 1;
      if (s.phase === "landing" && s.dy !== 0) {
        order.push({
          stage: before.flight,
          terminal: v.tick,
          lastDyM: s.dy,
          movingPinM: Math.max(...m.boltExtensionM),
          extend: 0,
          pinM: 0,
          pinned: 0,
          opened: 0,
          clear: 0,
          grant: 0,
        });
      }
      const row = order.at(-1);
      if (row && !row.grant && row.stage === before.flight) {
        if (!row.extend && m.boltExtensionM[target] > 0.0001) {
          row.extend = v.tick;
          row.pinM = m.boltExtensionM[target];
        }
        if (m.berthLock[target]) row.pinned ||= v.tick;
        if (m.gateOpen[target]) row.opened ||= v.tick;
        if (m.chockClear) row.clear ||= v.tick;
        if (s.traction) row.grant = v.tick;
      }
      if (dy > 1e-5 || s.dy !== 0) {
        result.maxMovingPinM = Math.max(result.maxMovingPinM, ...m.boltExtensionM);
        result.lockedSteps++;
        if (
          !m.gateClosed.every(Boolean) ||
          !m.chockLocked ||
          !m.allBoltsClear ||
          u.view().traction ||
          u.view().owner !== id
        )
          result.lockLoss++;
      }
    }
    // Steel presence only, sampled over a ±9 mm wheel footprint. This is not
    // a wheel-force simulation and is not substituted for the host body sweep.
    for (const d of bogieOffsets)
      for (const sign of [-1, 1]) {
        result.wheelSamples++;
        if (
          ![0, 0.009, -0.009].some((u) => {
            const to = ray(new T.Vector3(b.x + d + u, v.y + railHeadTopM + 0.08, sign * 0.53), down, 0.1);
            return to !== undefined && Math.abs(to - 0.08) < 0.002;
          })
        )
          result.unsupported++;
      }
    if (result.fixedSteps % 4 === 1)
      for (const shift of [-1.15, 0, 1.15]) {
        const top = ray(new T.Vector3(b.x + shift, v.y + 1.2, 0), up, 6);
        if (top !== undefined) result.nearestRoofM = Math.min(result.nearestRoofM, top + 1.2);
        for (const d of [-1, 1]) {
          const side = ray(new T.Vector3(b.x + shift, v.y + 0.47, 0), new T.Vector3(0, 0, d), 3);
          if (side !== undefined) result.nearestSideM = Math.min(result.nearestSideM, side);
        }
      }
    result.headClearanceM = result.nearestRoofM - 2.54;
    result.widthClearanceM = result.nearestSideM - 0.66;
    return v;
  }
  return {
    group,
    site,
    drive,
    body,
    rider,
    result,
    frame,
    cut: () => {
      power = false;
    },
  };
}
