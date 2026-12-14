import { coastToStop } from "./m01d-buffer-coast.mjs";
import { ironGeometry, ironScreen, missingHead } from "./m01d-buffer-sweep.mjs";
import { R, T, Physics, step } from "./m01p-host-deps.ts";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { readHinge, createStationObserver } from "./m01d-station-observer.mjs";

const C = R.ColliderDesc;
const V = (...v) => new T.Vector3(...v);
const Q = () => new T.Quaternion();
const origins = {
  signal: V(35.35, 3.2, 84.5),
  lever: V(36.56, 3.2, 84.5),
  position: V(37.72, 3.2, 84.5),
  flag: V(38.67, 3.2, 84.5),
  stop: V(40.02, 3.2, 84.1),
};
const types = {
  signal: "semaphore_signal",
  lever: "switch_control_lever",
  position: "turnout_position_indicator",
  flag: "track_occupancy_indicator",
};
const endpoints = {
  signal: ["stop_rad", "clear_rad"],
  lever: ["straight_rad", "diverging_rad"],
  position: ["straight_rad", "diverging_rad"],
  flag: ["occupied_rad", "clear_rad"],
};
const check = (v, msg) => {
  if (!v) throw Error(msg);
};

function shape(box, origin, pivot, q0) {
  const R = box.axes;
  const basis = new T.Matrix4().set(
    ...R[0],
    0,
    ...R[1],
    0,
    ...R[2],
    0,
    0,
    0,
    0,
    1,
  );
  const inv = q0.clone().invert();
  const rot = Q().setFromRotationMatrix(basis).premultiply(inv).normalize();
  const offset = V(...box.center)
    .add(origin)
    .sub(pivot)
    .applyQuaternion(inv);
  return C.cuboid(...box.half)
    .setTranslation(...offset.toArray())
    .setRotation(rot);
}

function mount(world, key, source, origin, visual = null) {
  const { name, pivot: localPivot, motion } = source.meta.movable_parts[0];
  const limits = endpoints[key].map((k) => motion[k]),
    axis = motion.motion.at(-1);
  const pivot = origin.clone().add(V(...localPivot)),
    q0 = Q().fromArray(source.rotation[name]);
  const a0 = 2 * Math.atan2(q0[axis], q0.w);
  const fixed = world.createRigidBody(
    R.RigidBodyDesc.fixed()
      .setTranslation(...pivot.toArray())
      .setRotation(q0),
  );
  const arm = world.createRigidBody(
    R.RigidBodyDesc.dynamic()
      .setAdditionalSolverIterations(4)
      .setCanSleep(false)
      .setCcdEnabled(true)
      .setTranslation(...pivot.toArray())
      .setRotation(q0),
  );
  const joint = world.createImpulseJoint(
    R.JointData.revolute(V(), V(), V().setComponent(axis === "y" ? 1 : 2, 1)),
    fixed,
    arm,
    true,
  );
  joint.setLimits(Math.min(...limits) - a0, Math.max(...limits) - a0);
  // Only the two joint partners overlap at their pin. Every external contact stays live.
  joint.setContactsEnabled(false);
  for (const box of source.parts.fixed)
    world.createCollider(shape(box, origin, pivot, q0), fixed);
  const colliders = source.parts[name].map((box) =>
    world.createCollider(
      shape(box, origin, pivot, q0).setMass(1 / source.parts[name].length),
      arm,
    ),
  );
  const probes = source.meta.sensors.map(({ pos, target_part }) => {
    check(target_part === name, "sensor bound to wrong part");
    return world.createCollider(
      C.ball(0.008)
        .setTranslation(
          ...V(...pos)
            .add(origin)
            .toArray(),
        )
        .setSensor(true),
    );
  });
  // Position sensor is physically keyed to the yellow plate, not both plates.
  const target = colliders[0];
  if (key === "position" && colliders.length === 3) {
    check(
      Math.abs(target.halfExtents().x - 0.02) < 0.0001 &&
        Math.abs(target.halfExtents().z - 0.22) < 0.0001,
      "wrong keyed plate",
    );
  }
  const mesh = visual?.getObjectByName(name);
  if (visual)
    check(
      mesh && mesh.position.distanceTo(V(...localPivot)) < 1e-5,
      "visual pivot mismatch",
    );
  function sync() {
    if (!mesh) return;
    mesh.position.copy(arm.translation()).sub(origin);
    mesh.quaternion.copy(arm.rotation());
  }
  function motor(end) {
    const q = arm.rotation(),
      present = 2 * Math.atan2(q[axis], q.w) - a0;
    arm.resetTorques(false);
    if (end === null) return joint.configureMotorPosition(present, 0, 0);
    // Servo gravity feed-forward at the measured moment arm, about the pivot
    // only. No gravity disable, pose correction, or software detent.
    const moment = V()
      .copy(arm.worldCom())
      .sub(arm.translation())
      .cross(world.gravity);
    arm.addTorque(
      V().setComponent(axis === "y" ? 1 : 2, -arm.mass() * moment[axis]),
      true,
    );
    const delta = limits[end] - a0 - present;
    joint.configureMotorPosition(
      present + Math.max(-0.091, Math.min(0.091, delta)),
      4700,
      142,
    );
  }
  return { target, probes, arm, joint, limits, pivot, axis, motor, sync };
}

function contactNs(w, a, b) {
  let impulse = 0;
  w.contactPair(a, b, (m) => {
    for (let i = 0; i < m.numContacts(); i++)
      impulse += Math.max(m.contactImpulse(i), 0);
  });
  return impulse;
}

function stopRig(w, source, iron) {
  const origin = origins.stop;
  const base = w.createRigidBody(
    R.RigidBodyDesc.fixed().setTranslation(...origin.toArray()),
  );
  const staticParts = source.parts.fixed.map((box) =>
    w.createCollider(shape(box, V(), V(), Q()), base),
  );
  // The stock COL beam does not include its visible cast-iron buffer heads.
  // Use the actual indexed iron geometry, not a portal marker or an invisible plate.
  const stop = w.createCollider(C.trimesh(...iron), base);
  const { rail_spec: r } = source.meta;
  const probeCenter = origin
    .clone()
    .add(
      V(
        0.35 * r.gauge_m,
        0.12 + r.rail_height_m + 0.52 * r.wheel_diameter_m,
        -1.95,
      ),
    );
  // A 1 kg impulse witness isolated from gravity, NOT the 280 kg vehicle.
  const body = w.createRigidBody(
    R.RigidBodyDesc.dynamic()
      .setTranslation(...probeCenter.toArray())
      .setGravityScale(0)
      .setCcdEnabled(true)
      .setCanSleep(false),
  );
  const ball = w.createCollider(
    C.ball(0.055).setMass(1).setRestitution(0),
    body,
  );
  const zone = w.createCollider(
    C.cuboid(0.7, 0.14, 0.75)
      .setTranslation(origin.x, probeCenter.y, origin.z - 0.85)
      .setActiveCollisionTypes(R.ActiveCollisionTypes.ALL)
      .setSensor(true),
  );
  return { zone, stop, base, body, ball, beams: staticParts.slice(-2) };
}

const compact = (row) => ({
  end: row.end,
  error: row.error,
  contacts: row.switches,
  rad: +row.angle.toFixed(5),
  omega: +row.omega.toFixed(5),
});

export async function commissioning(fixtures, contactMatrix = false) {
  const { scene, renderer, camera, p, phys } = debug;
  const before = JSON.stringify([
    localStorage,
    sessionStorage,
    p.toArray(),
    phys.carriers.length,
  ]);
  const host = new Physics(),
    w = host.world;
  host.stream(origins.position);
  check(Math.abs(w.timestep - step) < 1e-6, "not host dt");
  // Measure the existing local heightfield, including the supporting beam
  // sleepers. No lab terrain, plate, asset-origin correction or live map edits.
  const groundErrors = [];
  const intrusion = phys.world.intersectionWithShape(
    V(38, 4.81, 84.5),
    Q(),
    new R.Cuboid(2.89, 1.55, 1.26),
    R.QueryFilterFlags.EXCLUDE_SENSORS,
  );
  check(!intrusion, "existing collider in isolated rig footprint");
  for (const [kind, o] of Object.entries(origins)) {
    const [l, d, dx] =
      kind === "stop" ? [0.73, 0.08, [0.22, 0.6, 0.98]] : [0.14, 0.12, [0]];
    for (const x of [-l, 0, l])
      for (const z of [-d, d])
        for (const dz of kind === "stop"
          ? [0, -1.2, -2.4, -3.6].flatMap((z) => dx.map((v) => v + z))
          : dx) {
          const ray = new R.Ray(
            V(o.x + x, o.y + 0.21, o.z + z + dz),
            V(0, -1, 0),
          );
          const found = w.castRay(
            ray,
            0.4,
            true,
            R.QueryFilterFlags.ONLY_FIXED,
          );
          check(found, "no supporting terrain");
          groundErrors.push(Math.abs(found.timeOfImpact - 0.21));
        }
  }
  check(Math.max(...groundErrors) < 0.002, "non-flat bench footing");
  const cameraStart = {
    p: camera.position.clone(),
    q: camera.quaternion.clone(),
  };
  const group = new T.Group();
  scene.add(group);
  const visuals = {};
  for (const [k, type] of Object.entries({ ...types, stop: "buffer_stop" })) {
    const scene = (
      await new GLTFLoader().loadAsync("/__m01d/" + type + "/model.glb")
    ).scene;
    scene.position.copy(origins[k]);
    group.add(scene);
    visuals[k] = scene;
  }
  const h = Object.fromEntries(
    Object.entries(types).map(([k, type]) => [
      k,
      mount(w, k, fixtures[type], origins[k], visuals[k]),
    ]),
  );
  const delivered = {};
  for (const key of ["lever", "position"]) {
    delivered[key] = mount(
      w,
      key,
      fixtures["asDelivered_" + types[key]],
      origins[key].clone().add(V(0, 0, 9)),
    );
  }
  const jammer = mount(w, "lever", fixtures[types.lever], V(0, 142, 50));
  const block = w.createCollider(
    C.cuboid(0.06, 0.07, 0.08).setTranslation(0, 142 + 0.18 + 0.79, 50),
  );
  const stock = (
    await new GLTFLoader().loadAsync("/__m01d/stock_b2_pitch_stop/model.glb")
  ).scene;
  const iron = ironGeometry(visuals.stop),
    meta = fixtures.buffer_stop.meta;
  const sweep = {
    stock: ironScreen(ironGeometry(stock), fixtures.stock_b2_pitch_stop.meta),
    revised: ironScreen(iron, meta),
    faults: [-1, 1].map(
      (side) => ironScreen(missingHead(iron, meta.rail_spec, side), meta).error,
    ),
  };
  check(
    sweep.revised.clearUntilHead && !sweep.stock.clearUntilHead,
    "unproved buffer head",
  );
  const stop = stopRig(w, fixtures.buffer_stop, iron);
  const samples = [],
    readings = (parts) =>
      Object.fromEntries(
        Object.entries(parts).map(([k, v]) => [k, readHinge(w, v)]),
      );
  const snapshot = (parts) =>
    Object.fromEntries(
      Object.entries(readings(parts)).map(([k, x]) => [k, compact(x)]),
    );
  const result = {
    stepSeconds: w.timestep,
    rapier: R.version(),
    phases: [],
    sweep,
    terrainSamples: groundErrors.length,
    terrainMaxGapM: Math.max(...groundErrors),
  };
  let jamNs = 0,
    peakDrift = 0;
  function advance() {
    const t = performance.now();
    w.step();
    samples.push(performance.now() - t);
    jamNs += contactNs(w, jammer.target, block);
    for (const part of Object.values(h)) {
      part.sync();
      peakDrift = Math.max(
        peakDrift,
        part.pivot.distanceTo(part.arm.translation()),
      );
    }
  }
  const frames = [];
  function render(label) {
    camera.position.set(38, 4.78, 88.43);
    camera.lookAt(38, 4.51, 84.65);
    camera.updateMatrixWorld();
    renderer.render(scene, camera);
    renderer.getContext().finish();
    frames.push([label, renderer.domElement.toDataURL("image/png")]);
  }
  // Commissioning drive is disconnected from the railway; M2 grants nothing.
  for (const end of [0, 1, 0, 1]) {
    const consecutive = {},
      settledAt = {};
    for (let i = 0; i < 180; i++) {
      for (const part of [...Object.values(h), ...Object.values(delivered)])
        part.motor(end);
      jammer.motor(1);
      advance();
      for (const [k, r] of Object.entries(readings(h))) {
        consecutive[k] = r.end === end ? (consecutive[k] ?? 0) + 1 : 0;
        if (consecutive[k] === 0) delete settledAt[k];
        if (consecutive[k] === 3) settledAt[k] = i + 1;
      }
    }
    const observed = snapshot(h),
      raw = snapshot(delivered);
    result.phases.push({ end, observed, raw, settledAt });
    if (result.phases.length <= 2) render("end" + end);
  }
  result.jam = {
    ...compact(readHinge(w, jammer)),
    impulseNs: +jamNs.toFixed(5),
  };
  const routeIds = { main: "m01d.rig.main", branch: "m01d.rig.branch" };
  const sensorIds = {
    blade: "m01d.blade",
    frog: "m01d.frog",
    lock: "m01d.lock",
    occupancy: "m01d.occupancy",
  };
  const config = {
    routeIds,
    sensorIds,
    leverOptions: { stationS: 2.55, stationWindow: 0.05, settleTicks: 12 },
  };
  const panel = createStationObserver({
    world: w,
    hinges: h,
    zone: stop.zone,
    stop: stop.stop,
    config,
    watchedRoute: routeIds.main,
  });
  stop.body.applyImpulse(V(0, 0, 1), true);
  let hits = 0,
    first = null,
    imp = 0,
    occupiedTicks = 0,
    firstStop = null,
    beamNs = 0,
    firstFlag = null;
  const reasons = new Set(),
    blocks = [];
  for (let tick = 0; tick < 260; tick++) {
    const row = panel.read({
      tick,
      grant: {
        tick,
        routeId: routeIds.main,
        direction: 1,
        turnout: "main",
        moveGrantM: 1,
        targetSpeedMps: 0.5,
      },
    });
    reasons.add(row.decision.m2Reason);
    check(
      !row.observedClear &&
        row.command.signal === 0 &&
        !row.decision.permit &&
        row.decision.brake === "emergency",
      "missing M2 source released railway",
    );
    if (!row.block.clear) occupiedTicks++;
    if (!blocks.length || blocks.at(-1).clear !== row.block.clear)
      blocks.push({ tick, clear: row.block.clear });
    if (row.buffer.impulseNs > 0) {
      hits++;
      imp += row.buffer.impulseNs;
      first ??= {
        tick,
        zM: +(stop.body.translation().z - origins.stop.z).toFixed(6),
      };
    }
    for (const beam of stop.beams) beamNs += contactNs(w, stop.ball, beam);
    if (row.physical.signal.end === 0) firstStop ??= tick;
    if (!row.block.clear && row.physical.flag.end === 0) firstFlag ??= tick;
    if (!row.block.clear && firstFlag !== null)
      check(row.physical.flag.end === 0, "flag did not hold occupied");
    if (firstStop !== null)
      check(row.physical.signal.end === 0, "signal did not hold STOP");
    h.signal.motor(row.command.signal);
    h.flag.motor(row.command.flag);
    h.lever.motor(1);
    h.position.motor(1);
    jammer.motor(null);
    advance();
  }
  result.interlock = {
    reasons: [...reasons],
    firstStop,
    firstFlag,
    blocks,
    occupiedTicks,
    final: snapshot(h),
    hitTicks: hits,
    first,
    headImpulseNs: +imp.toFixed(6),
    mainBeamImpulseNs: +beamNs.toFixed(6),
    lastSpeedMps: +stop.body.linvel().z.toFixed(6),
  };
  render("m2Stop");
  camera.position.set(39.24, 4.18, 82.94);
  camera.lookAt(39.99, 3.48, 84.71);
  camera.updateMatrixWorld();
  renderer.render(scene, camera);
  renderer.getContext().finish();
  frames.push(["braces", renderer.domElement.toDataURL("image/png")]);
  check(
    !phys.world.intersectionWithShape(
      V(40.02, 4.51, 82.3),
      Q(),
      new R.Cuboid(0.795, 1.25, 1.8),
      R.QueryFilterFlags.EXCLUDE_SENSORS,
    ),
    "approach occupied by existing geometry",
  );
  const coastFixture = {
    source: fixtures.buffer_stop,
    visual: visuals.stop,
    iron,
    shape,
    origin: origins.stop,
    scene,
  };
  result.controls = [
    { defaultFriction: true },
    {},
    { extra: 4 },
    { continuous: true, extra: 4 },
    ...(contactMatrix
      ? [
          { continuous: true, swap: true },
          { continuous: true, solid: true },
          { continuous: true, solid: true, swap: true },
          { continuous: true, solid: true, extra: 4 },
          { continuous: true, solid: true, swap: true, extra: 4 },
          ...[2, 4, 8].flatMap((pgs) =>
            [false, true].map((swap) => ({ continuous: true, pgs, swap })),
          ),
        ]
      : []),
  ].map((options) => coastToStop({ ...coastFixture, ...options }));
  result.coast = coastToStop({
    ...coastFixture,
    continuous: true,
    capture(label) {
      camera.position.set(36.53, 5.21, 82.26);
      camera.lookAt(40.02, 3.82, 82.95);
      camera.updateMatrixWorld();
      renderer.render(scene, camera);
      renderer.getContext().finish();
      frames.push([label, renderer.domElement.toDataURL("image/png")]);
    },
  });
  // Fault injections after commissioning, never used for positive measurements.
  const detached = h.lever.target;
  h.lever.target = h.position.target;
  result.foreignTarget = readHinge(w, h.lever).error;
  h.lever.target = detached;
  const pin = h.lever.probes[0];
  h.lever.probes[0] = h.lever.probes[1];
  result.duplicate = readHinge(w, h.lever).error;
  h.lever.probes[0] = pin;
  w.removeCollider(pin, true);
  result.removed = readHinge(w, h.lever).error;
  w.removeCollider(stop.zone, true);
  w.removeCollider(stop.stop, true);
  const denied = panel.read({ tick: 260 });
  result.unplugged = {
    block: denied.block,
    signal: denied.command.signal,
    brake: denied.decision.brake,
    stop: denied.buffer,
  };
  result.peakPivotDriftM = +peakDrift.toFixed(8);
  result.benchTicks = samples.length;
  samples.sort((a, b) => a - b);
  result.stepMs = {
    median: samples[Math.floor(0.5 * samples.length)],
    p95: samples[Math.floor(0.95 * samples.length)],
  };
  result.hostUnchanged =
    JSON.stringify([
      localStorage,
      sessionStorage,
      p.toArray(),
      phys.carriers.length,
    ]) === before;
  w.free();
  group.removeFromParent();
  camera.position.copy(cameraStart.p);
  camera.quaternion.copy(cameraStart.q);
  camera.updateMatrixWorld();
  return { result, frames };
}

// Separate entry point: no rendering exports, no old station mechanisms,
// same host origin / temporary Physics and B3 v3 pinned geometry.
export async function compliantCommissioning(fixtures) {
  const { scene, phys, p } = debug;
  const snapshot = () =>
    JSON.stringify([
      localStorage,
      sessionStorage,
      p.toArray(),
      phys.carriers.length,
      scene.children.length,
    ]);
  const before = snapshot();
  const source = fixtures.buffer_stop;
  const visual = (
    await new GLTFLoader().loadAsync("/__m01d/buffer_stop/model.glb")
  ).scene;
  check(
    !phys.world.intersectionWithShape(
      V(40.02, 4.51, 82.3),
      Q(),
      new R.Cuboid(0.795, 1.25, 1.8),
      R.QueryFilterFlags.EXCLUDE_SENSORS,
    ),
    "approach occupied",
  );
  const ground = [];
  const temp = new Physics();
  try {
    temp.stream(origins.stop);
    for (const z of [
      -3.38, -3, -2.62, -2.18, -1.8, -1.42, -0.98, -0.6, -0.22, 0.22, 0.6, 0.98,
      1.15,
    ])
      for (const x of [-0.73, 0, 0.73]) {
        const ray = new R.Ray(
          origins.stop.clone().add(V(x, 0.21, z)),
          V(0, -1, 0),
        );
        const c = temp.world.castRay(
          ray,
          0.4,
          true,
          R.QueryFilterFlags.ONLY_FIXED,
        );
        check(c, "no ground under bench");
        ground.push(Math.abs(c.timeOfImpact - 0.21));
      }
    check(Math.max(...ground) < 0.002, "poor ground fit");
  } finally {
    temp.world.free();
  }
  const iron = ironGeometry(visual);
  const rows = [false, true].flatMap((compliant) =>
    [false, true].map((swap) =>
      coastToStop({
        source,
        visual,
        iron,
        shape,
        origin: origins.stop,
        scene,
        solid: true,
        continuous: true,
        swap,
        compliant,
      }),
    ),
  );
  check(before === snapshot(), "host modified");
  return {
    rapier: R.version(),
    groundSamples: ground.length,
    groundErrorM: Math.max(...ground),
    rows,
    hostUnchanged: true,
  };
}
