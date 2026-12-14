import { R, T, step } from "./m01p-host-deps.ts";
import { sameHead } from "./m01d-head-contact.mjs";

const V = (...a) => new T.Vector3(...a);
const Q = () => new T.Quaternion();
const C = R.ColliderDesc;
const round = (n) => +n.toFixed(6);

// Identical nominal heads, low-speed bench only. Read pre-step displacement
// and speed, then apply a held Kelvin-Voigt force to each *head*, never the car.
export const compliance = Object.freeze({
  springNPerM: 6000,
  dampingNsPerM: 1200,
  headKg: 28.58,
  stemKg: 1.65,
  travelM: 0.06,
  jointSafetyLimitM: 0.061,
  backingShiftM: 0.15,
});

function part(w, fixed, group, size, at, color, q = Q(), mass = 0) {
  const half = V(...size).multiplyScalar(0.5);
  const c = w.createCollider(
    C.cuboid(...half.toArray())
      .setTranslation(...at.toArray())
      .setRotation(q)
      .setMass(mass),
    fixed,
  );
  const m = new T.Mesh(
    new T.BoxGeometry(...size),
    new T.MeshStandardMaterial({ color }),
  );
  m.position.copy(at);
  m.quaternion.copy(q);
  group.add(m);
  return c;
}

const penetrate = (a, b) =>
  !!a && !!b && (a.contactCollider(b, 0)?.distance ?? 0) < -0.0001;
const cast = (a, b, max = 0.1) =>
  a.castCollider(V(0, 0, 1), b, V(), 0, max, true)?.time_of_impact ?? null;
const support = ({
  beam,
  plate,
  foot,
  toe,
  post,
  brace,
  stem,
  head,
  guides,
}) => {
  if (
    !penetrate(beam, plate) ||
    !penetrate(post, beam) ||
    !penetrate(post, foot) ||
    !penetrate(brace, beam) ||
    !penetrate(brace, toe)
  )
    throw Error("DISCONTINUOUS_BACKING");
  if (
    !guides ||
    guides.length !== 4 ||
    new Set(guides.map((g) => g.handle)).size !== 4 ||
    !guides.every((g) => penetrate(g, plate))
  )
    throw Error("MISSING_GUIDE");
  if (!penetrate(stem, head)) throw Error("DISCONNECTED_STEM");
  if (
    guides.some(
      (g) =>
        cast(stem, g) !== null || cast(head, g, compliance.travelM) !== null,
    )
  )
    throw Error("GUIDE_JAMS_STROKE");
  const z = cast(stem, plate);
  if (z == null || Math.abs(z - compliance.travelM) > 0.00025)
    throw Error("WRONG_REAL_ENDSTOP");
  return z;
};

export function assembleCompliant({
  w,
  fixed,
  group,
  origin,
  positions,
  sets,
  swap,
  source,
  parts,
  sleepers,
  shape,
}) {
  const r = source.meta.rail_spec;
  const deck = sleepers.filter((c) => c.translation().z >= origin.z);
  const toe = deck.find(
    (c) => Math.abs(c.translation().z - origin.z - 0.22) < 0.001,
  );
  const foot = deck.find(
    (c) => Math.abs(c.translation().z - origin.z - 0.98) < 0.001,
  );
  if (!toe || !foot || parts.length !== 2) throw Error("BACKING_INPUT");
  const block = new T.Group();
  block.position.copy(origin);
  group.add(block);
  const shifted = parts.map((box, i) => {
    const [x, y, z] = box.center;
    const center = V(x, y, z + compliance.backingShiftM);
    const m = new T.Mesh(
      new T.BoxGeometry(...box.half.map((v) => 2 * v)),
      new T.MeshStandardMaterial({ color: i === 0 ? 0xae4230 : 0xddd6c0 }),
    );
    m.position.copy(center);
    block.add(m);
    return w.createCollider(
      shape({ ...box, center: center.toArray() }, V(), V(), Q()),
      fixed,
    );
  });
  const [beam, plate] = shifted;
  const setsBySide = [];
  for (const side of swap ? [1, 0] : [0, 1]) {
    const id = side === 1 ? 1 : -1;
    const x = id * r.gauge_m * 0.35,
      y = 0.12 + r.rail_height_m + r.wheel_diameter_m * 0.52;
    const base = V(x, y, 0.78);
    const local = new Float32Array(positions.length);
    for (let i = 0; i < positions.length; i += 3) {
      local[i] = positions[i] - base.x;
      local[i + 1] = positions[i + 1] - base.y;
      local[i + 2] = positions[i + 2] - base.z;
    }
    const { desc, evidence } = sameHead(local, sets[side]);
    if (evidence.negative.join() !== "OPEN_HEAD,NON_CONVEX_HEAD")
      throw Error("UNPROVED_HEAD");
    const body = w.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(...base.clone().add(origin).toArray())
        .setCanSleep(false)
        .setCcdEnabled(true),
    );
    const head = w.createCollider(
      desc.setMass(compliance.headKg).setFriction(0.5).setRestitution(0),
      body,
    );
    const view = new T.Group();
    block.add(view);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(local, 3));
    g.setIndex(new T.BufferAttribute(new Uint32Array(sets[side]), 1));
    g.computeVertexNormals();
    view.add(new T.Mesh(g, new T.MeshStandardMaterial({ color: 0x25303b })));
    // Visible solid shank runs inside the hollow four-bar guide (3 mm each side).
    const stem = part(
      w,
      body,
      view,
      [0.05, 0.05, 0.084],
      V(0, 0, 0.118),
      0x6e7b83,
      Q(),
      compliance.stemKg,
    );
    const guides = [];
    for (const dir of [-1, 1]) {
      guides.push(
        part(
          w,
          fixed,
          block,
          [0.016, 0.088, 0.082],
          V(x + dir * 0.036, y, 0.966),
          0x34434b,
        ),
      );
      guides.push(
        part(
          w,
          fixed,
          block,
          [0.056, 0.016, 0.082],
          V(x, y + dir * 0.036, 0.966),
          0x34434b,
        ),
      );
    }
    const sx = id * (r.cart_width_m / 2 + 0.07);
    const post = part(
      w,
      fixed,
      block,
      [0.08, 0.25, 0.08],
      V(sx, 0.235, 1.01),
      0x39474c,
    );
    const low = V(sx, 0.11, 0.22),
      high = V(sx, 0.3464, 1.11);
    const mid = low.clone().lerp(high, 0.5);
    const length = high.distanceTo(low);
    const brace = part(
      w,
      fixed,
      block,
      [0.08, length, 0.08],
      mid,
      0x39474c,
      Q().setFromUnitVectors(V(0, 1, 0), high.sub(low).normalize()),
    );
    const j = w.createImpulseJoint(
      R.JointData.prismatic(base, V(), V(0, 0, 1)),
      fixed,
      body,
      true,
    );
    j.setLimits(0, compliance.jointSafetyLimitM);
    const sample = () => ({
      x: body.translation().z - origin.z - base.z,
      v: body.linvel().z,
    });
    setsBySide[side] = {
      body,
      head,
      stem,
      view,
      base,
      beam,
      plate,
      foot,
      toe,
      post,
      brace,
      guides,
      sample,
      evidence,
      j,
    };
  }

  // Rapier geometry readback; run before the car is brought into this world.
  const loadPaths = setsBySide.map((s) => {
    const stopM = support(s);
    const missing = [
      { ...s, plate: null },
      { ...s, foot: null },
      { ...s, brace: null },
      { ...s, foot: s.toe },
      { ...s, guides: s.guides.slice(1) },
      { ...s, guides: s.guides.map(() => s.guides[0]) },
      { ...s, stem: s.guides[0] },
    ].map((f) => {
      try {
        support(f);
        return "FALSE_PASS";
      } catch (e) {
        return e.message;
      }
    });
    return {
      stopM: round(stopM),
      missing,
      shape: s.evidence,
      massKg: round(compliance.headKg + compliance.stemKg),
    };
  });
  const history = [],
    work = [0, 0],
    damper = [0, 0],
    maxForce = [0, 0],
    maxStroke = [0, 0],
    minimum = [0, 0],
    hardNs = [0, 0],
    impacts = [0, 0];
  let peakSpring = 0,
    maxDiff = 0,
    activeTick = null,
    lastRecord = -1,
    lastContact = null,
    maxEnergy = 0,
    initialEnergy = 0;
  const faces = setsBySide.map((s) => s.head);
  let loads = null;

  function before() {
    loads = setsBySide.map((s) => {
      const { x, v } = s.sample();
      const forceN = -compliance.springNPerM * x - compliance.dampingNsPerM * v;
      s.body.resetForces(true);
      s.body.addForce(V(0, 0, forceN), true);
      return { x, v, forceN };
    });
  }
  function energy(car) {
    const frame = Q()
      .copy(car.rotation())
      .multiply(Q().copy(car.principalInertiaLocalFrame()));
    const a = V().copy(car.angvel()).applyQuaternion(frame.invert()),
      I = car.principalInertia();
    const cartJ =
      0.5 *
      (car.mass() * V().copy(car.linvel()).lengthSq() +
        I.x * a.x * a.x +
        I.y * a.y * a.y +
        I.z * a.z * a.z);
    const springJ = setsBySide.reduce((sum, s) => {
      const x = s.sample().x;
      return sum + 0.5 * compliance.springNPerM * x * x;
    }, 0);
    const headJ = setsBySide.reduce(
      (sum, s) =>
        sum + 0.5 * s.body.mass() * V().copy(s.body.linvel()).lengthSq(),
      0,
    );
    const gravityJ = baseline == null ? 0 : potential(car) - baseline;
    return {
      cartJ,
      headJ,
      springJ,
      gravityJ,
      totalJ: cartJ + headJ + springJ + gravityJ,
    };
  }
  const potential = (car) =>
    car.mass() * Math.abs(w.gravity.y) * (car.worldCom().y - origin.y) +
    setsBySide.reduce(
      (n, s) =>
        n +
        s.body.mass() *
          Math.abs(w.gravity.y) *
          (s.body.worldCom().y - origin.y),
      0,
    );
  let baseline = null;
  function launched(car) {
    baseline = potential(car);
    initialEnergy = energy(car).totalJ;
    maxEnergy = initialEnergy;
  }
  function after(tick, ns, car, impulse) {
    const now = setsBySide.map((s, i) => {
      const result = s.sample(),
        d = loads[i];
      if (![result.x, result.v, s.body.mass()].every(Number.isFinite))
        throw Error("HEAD_NUMERIC");
      if (
        Math.abs(s.body.mass() - (compliance.headKg + compliance.stemKg)) > 1e-4
      )
        throw Error("HEAD_MASS");
      s.view.position.copy(s.body.translation()).sub(origin);
      s.view.quaternion.copy(s.body.rotation());
      // Applied generalized force is held for this step. The damping integral
      // based on sampled velocity is a model estimate, not solver work.
      work[i] += d.forceN * (result.x - d.x);
      damper[i] += compliance.dampingNsPerM * d.v * d.v * step;
      maxForce[i] = Math.max(maxForce[i], Math.abs(d.forceN));
      maxStroke[i] = Math.max(maxStroke[i], result.x);
      minimum[i] = Math.min(minimum[i], result.x);
      hardNs[i] += impulse(w, s.stem, s.plate);
      impacts[i] += ns[i];
      return result;
    });
    const { totalJ, springJ, cartJ, headJ, gravityJ } = energy(car);
    maxEnergy = Math.max(maxEnergy, totalJ);
    peakSpring = Math.max(peakSpring, springJ);
    maxDiff = Math.max(maxDiff, Math.abs(now[0].x - now[1].x));
    if (ns.some((n) => n > 1e-7)) {
      activeTick ??= tick;
      lastContact = tick;
    }
    if (
      activeTick != null &&
      (lastRecord === -1 || tick - lastRecord >= 8 || tick === 480)
    ) {
      history.push({
        tick,
        strokeMm: now.map((s) => round(1000 * s.x)),
        headVelMps: now.map((s) => round(s.v)),
        forceN: loads.map((s) => round(s.forceN)),
        contactNs: ns.map(round),
        cartJ: round(cartJ),
        springJ: round(springJ),
        headJ: round(headJ),
        gravityDeltaJ: round(gravityJ),
      });
      lastRecord = tick;
    }
  }
  function receipt() {
    return {
      loadPaths,
      firstContactTick: activeTick,
      lastContactTick: lastContact,
      minStrokeMm: minimum.map((n) => round(n * 1000)),
      maxStrokeMm: maxStroke.map((n) => round(n * 1000)),
      maxDifferenceMm: round(1000 * maxDiff),
      finalStrokeMm: setsBySide.map((s) => round(1000 * s.sample().x)),
      finalHeadMps: setsBySide.map((s) => round(s.sample().v)),
      stopContactNs: hardNs.map(round),
      headContactNs: impacts.map(round),
      maxAppliedAbsN: maxForce.map(round),
      initialEnergyJ: round(initialEnergy),
      peakMechanicalJ: round(maxEnergy),
      peakSpringJ: round(peakSpring),
      appliedWorkJ: work.map(round),
      dashpotSampleEstimateJ: damper.map(round),
      trace: history,
    };
  }
  return {
    faces,
    beams: shifted,
    fixtures: setsBySide.flatMap((s) => [s.stem, s.post, s.brace, ...s.guides]),
    before,
    after,
    launched,
    receipt,
  };
}
