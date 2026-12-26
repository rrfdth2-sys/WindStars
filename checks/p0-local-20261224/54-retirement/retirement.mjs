// P0-54. Derived from 53-host/p0-53-owner.mjs. Only the real host may
// toggle a Forge solid. Retain collider references before arm for an
// independent audit that does not itself wake the world.
import { createRequire } from "node:module";
import { resolve, dirname, relative } from "node:path";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const root = fileURLToPath(new URL("../", import.meta.url)),
  deps = process.env.WS_P0_53_DEPS || root;
const nr = createRequire(resolve(deps, "package.json")),
  ts = nr("typescript"),
  T = nr("three");
const { default: R } = await import(
  pathToFileURL(resolve(deps, "node_modules/@dimforge/rapier3d-compat/rapier.es.js")).href
);
await R.init();
assert.equal(R.version(), "0.17.3");
const sha = (v) => createHash("sha256").update(v).digest("hex"),
  V = T.Vector3;
const used = {},
  output = {
    scope:
      "P0-54 isolated P0-53 source. Injected host actors, actual Forge installation, Rapier and RailCart. No route grant or full game FPS.",
    version: R.version(),
    sources: used,
    runs: [],
    faults: [],
  };
const progress = (...x) => {
  if (process.env.WS_P0_PROGRESS) console.error(...x);
};
const hooks = (output.hooks = {});
const compiled = new Map();
const up = new V(0, 1, 0),
  down = new V(0, -1, 0);
function run(mode) {
  const env = { VITE_WS_M02_UNIFIED: "1", VITE_WS_RECOVERY_SEALED_FORGE: "1" };
  for (const k of [
    "SEALED_CELLS",
    "FINE_SEALED",
    "SOLVER_REGIONS",
    "LOCAL_INDEX",
    "LOCAL_RAYS",
    "DOCK_SWEEP",
    "DOCK_LEAVES",
    "FORGE_51",
  ])
    env["VITE_WS_PRIVATE_P0_" + k] = "1";
  env.VITE_WS_PRIVATE_P0_FORGE_52 = "1";
  if (mode !== "baseline" && mode !== "visit53") env.VITE_WS_PRIVATE_P0_FORGE_54 = "1";
  if (mode === "coarse") delete env.VITE_WS_PRIVATE_P0_FINE_SEALED;
  if (mode === "native")
    for (const k of ["LOCAL_INDEX", "SOLVER_REGIONS", "DOCK_SWEEP", "DOCK_LEAVES", "LOCAL_RAYS"])
      delete env["VITE_WS_PRIVATE_P0_" + k];
  progress("run", mode);
  let B;
  const cache = new Map();
  function req(file) {
    let k = resolve(root, file);
    if (!existsSync(k)) k += ".ts";
    if (cache.has(k)) return cache.get(k).exports;
    const rel = relative(root, k).replaceAll("\\", "/"),
      src = readFileSync(k, "utf8").replace(/\r\n/g, "\n");
    used[rel] = sha(src);
    if (k.endsWith(".json")) return JSON.parse(src);
    const module = { exports: {} };
    cache.set(k, module);
    const r =
      compiled.get(k) ??
      ts.transpileModule(src.replaceAll("import.meta.env", "__flags"), {
        fileName: k,
        reportDiagnostics: true,
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
      });
    compiled.set(k, r);
    assert(!r.diagnostics?.some((x) => x.category === ts.DiagnosticCategory.Error), rel);
    new Function("require", "exports", "module", "__flags", r.outputText)(
      (name) =>
        name === "three"
          ? T
          : name === "@dimforge/rapier3d-compat"
            ? { __esModule: true, default: R }
            : req(resolve(dirname(k), name)),
      module.exports,
      module,
      env,
    );
    if (rel === "studio/forge/p0-playable-forge.ts") {
      const attach = module.exports.installUndergroundChainOptIn;
      module.exports.installUndergroundChainOptIn = (...a) => (B = attach(...a));
    }
    return module.exports;
  }
  if (mode === "gates") {
    const ownerPath = "src/world/p0-owner53.ts";
    const readGate = () => {
      cache.delete(resolve(root, ownerPath));
      return req(ownerPath).useForge54;
    };
    assert.equal(readGate(), true);
    const blocked = [];
    for (const k of [
      "VITE_WS_M02_UNIFIED",
      "VITE_WS_RECOVERY_SEALED_FORGE",
      "VITE_WS_PRIVATE_P0_SEALED_CELLS",
      "VITE_WS_PRIVATE_P0_FORGE_51",
      "VITE_WS_PRIVATE_P0_FORGE_52",
      "VITE_WS_PRIVATE_P0_FORGE_54",
      "VITE_WS_ANDROID_RAIL_PREVIEW",
    ]) {
      const before = env[k];
      if (k === "VITE_WS_ANDROID_RAIL_PREVIEW") env[k] = "1";
      else delete env[k];
      assert.equal(readGate(), false, k);
      blocked.push(k);
      env[k] = before;
    }
    assert.equal(readGate(), true);
    output.gates = { allEnabled: true, blocked };
    return;
  }
  const { mountRecoveredSealedForge } = req("src/cartography/m02-forge-co-install-recovery.local.ts"),
    { armSealedCells } = req("src/world/sealed-cells.ts"),
    o = req("src/world/p0-owner53.ts"),
    { railFrame, bogieOffsets } = req("src/cartography/rail-volume.ts"),
    { createRailCart } = req("src/cartography/rail-cart.ts");
  const w = new R.World({ x: 0, y: -9.81, z: 0 }),
    scene = new T.Scene(),
    owners = ["m02.silver-foothills", "m02.jade-mirror.intertie.passage", "m02.ridge-tide"];
  const canvas = { dataset: { m02Unified: JSON.stringify({ owners }) } };
  const body = w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 98, 115)),
    capsule = w.createCollider(R.ColliderDesc.capsule(0.56, 0.3), body),
    controller = w.createCharacterController(0.012),
    phys = { world: w, body, capsule, controller };
  controller.enableSnapToGround(0.31);
  controller.enableAutostep(0.32, 0.22, false);
  controller.setMaxSlopeClimbAngle(0.88);
  controller.setMinSlopeSlideAngle(0.92);
  const ext = w.createCollider(R.ColliderDesc.cuboid(0.5, 0.5, 0.5).setTranslation(80, 90, 120));
  ext.setEnabled(false);
  const prop = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(2, 100, 115).setGravityScale(0));
  const dynamic = w.createCollider(R.ColliderDesc.ball(0.35), prop);
  const panels = ["baseline", "retire", "route", "visit53", "visit54"].includes(mode) ? 280 : 2,
    parked = [];
  for (let i = 0; i < panels; i++) {
    const rb = w.createRigidBody(
      R.RigidBodyDesc.kinematicPositionBased().setTranslation(
        10 + (i % 15) * 0.18,
        80 + Math.floor(i / 15) * 0.06,
        100,
      ),
    );
    w.createCollider(R.ColliderDesc.cuboid(0.04, 0.025, 0.06), rb);
    parked.push({ body: rb });
  }
  req("src/world/dock-sweep.ts").markSteel(parked);
  const fleet = {},
    devices = [];
  function inserted(k, token, names, args) {
    const file = "src/cartography/" + k + ".ts",
      source = readFileSync(resolve(root, file), "utf8").replace(/\r\n/g, "\n");
    const ast = ts.createSourceFile(file, source, ts.ScriptTarget.ES2022, true),
      matches = [];
    function visit(x) {
      if (ts.isIfStatement(x) && x.expression.getText(ast) === "useForge52" && x.getText(ast).includes(token))
        matches.push(x.getText(ast));
      ts.forEachChild(x, visit);
    }
    visit(ast);
    assert.equal(matches.length, 1, file);
    const code = matches[0];
    hooks[file] = sha(code);
    const exec = ts.transpileModule(code, {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
    }).outputText;
    new Function("useForge52", "railActor53", "liftActor53", "expectVehicles53", ...names, exec)(
      o.useForge52,
      o.railActor53,
      o.liftActor53,
      o.expectVehicles53,
      ...args,
    );
  }
  const cartIds = ["service-lake", "service-jade", "service-tide", "yard-mine", "yard-passenger"];
  const actors = cartIds.map((id, i) => ({ id, point: [i, 90, 108], next: [i, 90, 108], v: 0, extent: 3 }));
  const lifts = [];
  if (o.useForge52) {
    // Run the actual inserted host callbacks with explicit port doubles.
    // This exercises their wiring, not an unmounted passenger service.
    const services = actors.slice(0, 3).map((a) => ({ map: () => ({ dynamic: { vehicles: [{ id: a.id }] } }) }));
    fleet.services = services;
    inserted("m02-jade-mirror-entry", "expectVehicles53", ["world", "services"], [w, services]);
    for (const a of actors.slice(0, 3))
      if (mode !== "missing" || a !== actors[1]) {
        const vehicle = {
          view: () => ({ v: a.v }),
          at: (_, delta) => ({ position: delta === undefined ? a.point : a.next }),
        };
        inserted(
          "m02-world-ride",
          "railActor53",
          ["world", "lift", "o", "spec", "obstacle", "vehicle"],
          [w, undefined, { vehicleId: a.id }, {}, ext, vehicle],
        );
      }
    const roles = ["passenger", "mine"],
      travel = {},
      drives = {},
      site = { contract: { vehicles: {} } };
    roles.forEach((role, i) => {
      const a = actors[i + 3];
      site.contract.vehicles[role] = a.id;
      const c = w.createCollider(R.ColliderDesc.cuboid(0.5, 0.3, 0.4).setTranslation(...a.point));
      travel[role] = { c: [c] };
      drives[role] = {
        point: () => ({ position: a.point }),
        at: () => ({ position: a.next }),
        cart: { view: () => ({ v: a.v, s: 0 }) },
      };
    });
    Object.assign(fleet, { site, travel, drives });
    inserted(
      "m02-unified-yard.local",
      "expectVehicles53",
      ["host", "site", "roles", "drives", "rig"],
      [{ phys }, site, roles, drives, { travel }],
    );
    const shaft =
      mode === "lift"
        ? req("studio/forge/m02-underground-batch.ts")
            .compileUndergroundChain(
              "m02.forge.recovered.closed-survey",
              ["west-trunk", "northwest-arc"].map((id) =>
                req("studio/examples/m02/bluedepth-" + id + ".candidate.json"),
              ),
            )
            .line.routes.main.at(454.186).position
        : null;
    for (const x of [-12, 12]) {
      const center = shaft && x === -12 ? [shaft[0], shaft[1] - 30, shaft[2]] : [x, 80, 120],
        col = w.createCollider(R.ColliderDesc.cuboid(2.7, 0.07, 1.8).setTranslation(...center));
      lifts.push(col);
      const c = {
        id: "test-lift-" + x,
        measuredRiseM: shaft && x === -12 ? 60 : 20,
        deckLengthM: 5.4,
        deckWidthM: 3.6,
      };
      const moving = [{ col, size: [5.4, 0.14, 3.6], direction: 1 }];
      devices.push({ c, moving });
      inserted(
        "m02-loaded-lift-device",
        "liftActor53",
        ["world", "c", "g", "datum", "moving"],
        [w, c, { center }, () => Object.values(col.translation()), moving],
      );
    }
  }
  mountRecoveredSealedForge({ scene, phys, canvas });
  const sealed = JSON.parse(canvas.dataset.m02RecoveredForge);
  assert.equal(sealed.parts, 52211);
  assert.equal(sealed.regions, 10);
  assert.equal(sealed.routable, false);
  assert.equal(sealed.endBuffers, 2);
  assert.equal(B.owned.length, 7784);
  assert.equal(B.meshBounds.size, 319);
  assert.equal(B.registry.cells.size, 932);
  const solids = B.owned.map((h) => w.getCollider(h)),
    stops = B.buffers.map((h) => w.getCollider(h));
  const lane = B.line.routes.main,
    at = (s) => railFrame(lane.at(s)),
    pt = (s) => at(s).p.toArray();
  let visuals = 0;
  scene.traverse((m) => {
    if (m.isInstancedMesh) visuals += m.count;
  });
  assert.equal(visuals, 52211);
  const rec = {
    mode,
    visuals,
    registered: solids.length,
    pins: stops.length,
    panels,
    samples: [],
    drive: [],
    activationReads: 0,
    fullFallbackReads: 0,
  };
  const fault = Object.hasOwn(faults, mode);
  if (!fault) output.runs.push(rec);
  function sample(label) {
    const a = canvas.__p0SealedRead(),
      g = canvas.__p0Guard53?.();
    const count = solids.filter((c) => c.isEnabled()).length;
    assert.equal(a.active, count);
    assert(stops.every((c) => c.isValid() && c.isEnabled() && !c.isSensor()));
    assert(dynamic.isEnabled() && !ext.isEnabled());
    rec.samples.push({ label, step: a.steps, active: count, retired: a.retiredHandles, halos: g?.halos });
    return a;
  }
  const read = () => canvas.__p0SealedRead(),
    is54 = mode !== "baseline" && mode !== "visit53";
  assert.equal(o.useForge54, is54);

  const pos = (s) => new V(...pt(s));
  const solid = (c) => !c.isSensor() && c.isEnabled() && c.handle !== capsule.handle;
  const a = actors[2];
  function step(n = 1) {
    for (let i = 0; i < n; i++) {
      w.step();
      const t = read();
      rec.activationReads++;
      if (t.fallback) rec.fullFallbackReads++;
      assert.equal(t.fallback, "", mode + " " + t.fallback);
      assert(t.buffers.every(Boolean) && t.active >= 2 && t.active <= 7784);
    }
  }
  function park(x = a) {
    const i = actors.indexOf(x);
    x.point = x.next = [i, 90, 108];
    x.v = 0;
  }
  function setActor(x, s, v = 0) {
    x.point = pt(s);
    x.next = pt(s + v / 60);
    x.v = v;
  }
  function clear(label) {
    step(115);
    const t = sample(label);
    if (is54) assert.equal(t.active, 2, label + " retained " + t.active);
    return t;
  }
  const hits = mode === "queries" ? queryCases() : null;
  const allAtMount = w.colliders.len();
  const reference = hits?.map(([name, fn]) => [name, fn()]);
  if (mode === "prearm") {
    const c = solids[0],
      p = c.translation();
    c.setTranslation({ x: p.x + 0.25, y: p.y, z: p.z });
  }
  armSealedCells(phys, canvas);
  const initial = sample("initial");
  if (fault) {
    faultRun();
    w.free();
    return;
  }
  if (mode === "lift") assert(initial.active > 2 && initial.active < 7784);
  else assert.equal(initial.active, 2);
  assert.equal(initial.retirement, is54);
  step(2);
  const guard = canvas.__p0Guard53();
  assert(guard.bodies === panels + 2 && guard.dynamics === 1 && guard.vehicles === 5 && guard.lifts === 2);
  const bodyShape = new R.Cuboid(1.7, (2.775 - 0.352) / 2, 1.145);
  const bodyPos = (f) => new V(0, (2.775 + 0.352) / 2, 0).applyQuaternion(f.q).add(f.p);
  if (mode === "lift") liftRun();
  else if (mode === "visit53" || mode === "visit54") visitRun();
  else if (mode === "queries") queryRun();
  else if (mode === "motion") actorRun();
  else if (mode === "coarse" || mode === "native") indexRun();
  else if (mode === "route") longRun();
  else shortRun();
  rec.guard = canvas.__p0Guard53();
  rec.sealed = read();
  rec.solver = canvas.__p0SolverRead?.();
  rec.index = canvas.__p0LocalRead?.();
  assert.equal(rec.guard.fallbacks, 0);
  assert.equal(rec.sealed.steps, rec.activationReads);
  if (mode !== "visit53") assert.equal(rec.guard.checks, rec.sealed.steps + 1);
  assert.equal(rec.guard.plans + rec.guard.covered, rec.guard.checks);
  assert.equal(rec.sealed.active, initial.active + rec.sealed.wokenHandles - rec.sealed.retiredHandles);
  assert.equal(rec.sealed.retirement, is54);
  if (is54) assert(rec.sealed.retireBatches > 0);
  if (rec.solver && mode !== "visit53")
    assert(rec.solver.steps === rec.solver.restored && rec.solver.bypass === 0);
  assert(solids.every((c) => c.isValid() && !c.parent() && !c.isSensor()));
  assert.equal(w.colliders.len(), allAtMount);
  let after = 0;
  scene.traverse((m) => {
    if (m.isInstancedMesh) after += m.count;
  });
  assert.equal(after, visuals);
  w.free();
  function probes(stats) {
    return function probe(a, b) {
      const len = Math.abs(b - a),
        n = Math.max(1, Math.ceil(len / 0.26));
      let prev = at(a);
      const fail = (why) => {
        if (stats.failures.length < 8) stats.failures.push([a, b, why]);
        return { freeM: 0, blockerId: why };
      };
      for (const axle of bogieOffsets)
        for (const side of [-0.53, 0.53]) {
          const f = at(b + axle),
            o = f.p.clone().addScaledVector(f.right, side).addScaledVector(up, 0.38);
          const h = w.castRayAndGetNormal(
            new R.Ray(o, down),
            0.29,
            true,
            undefined,
            undefined,
            undefined,
            undefined,
            (c) => B.steel.has(c.handle) && c.isEnabled(),
          );
          stats.wheel++;
          if (h) assert(h.collider.isEnabled());
          if (!h || h.normal.y < 0.92 || Math.abs(h.timeOfImpact - 0.174) > 0.024) return fail("support");
        }
      for (let j = 1; j <= n; j++) {
        const f = at(a + ((b - a) * j) / n),
          p = bodyPos(prev),
          q = bodyPos(f);
        stats.sweep++;
        if (
          w.castShape(
            p,
            prev.q,
            q.clone().sub(p),
            bodyShape,
            0.022,
            1,
            true,
            undefined,
            undefined,
            undefined,
            undefined,
            solid,
          )
        )
          return fail("sweep");
        stats.overlap++;
        if (w.intersectionWithShape(q, f.q, bodyShape, undefined, undefined, undefined, undefined, solid))
          return fail("overlap");
        prev = f;
      }
      return { freeM: len, blockerId: null };
    };
  }
  function testDrive(s, mark, order, obstacle = false, continuous = false) {
    const stats = { wheel: 0, sweep: 0, overlap: 0, failures: [] };
    a.point = pt(s);
    a.next = pt(s + 0.08);
    a.v = 0;
    step();
    sample("approach " + s);
    let obst;
    if (obstacle) {
      const p = bodyPos(at(50.7));
      obst = w.createCollider(R.ColliderDesc.cuboid(0.35, 0.38, 0.35).setTranslation(p.x, p.y, p.z));
      w.updateSceneQueries();
    }
    const probe = probes(stats);
    const cart = createRailCart(B.line, probe, { fixedLane: "main", startM: s });
    assert(!cart.input("siding") && cart.view().denied === "FIXED_LANE");
    assert(!cart.input("reverse") && cart.view().denied === "ONE_WAY");
    assert(cart.input("power"));
    let braking = false,
      passed = false,
      peak = 0;
    for (let k = 0; k < (continuous ? 22000 : 310); k++) {
      const prev = cart.view();
      if (!braking && prev.s >= mark) {
        braking = true;
        assert(cart.input(order));
      }
      cart.step(1 / 60);
      const t = cart.view();
      a.point = pt(t.s);
      a.next = pt(t.s + t.v / 60);
      a.v = t.v;
      step();
      if (continuous) recordTick("out", prev.s, t.s, k);
      peak = Math.max(peak, t.v);
      if (prev.s < 49.095 && t.s >= 49.095 && t.v > 0) passed = true;
      if (t.blockedBy || t.reason === "QUERY_FAULT" || (braking && t.v === 0)) break;
    }
    const t = cart.view();
    rec.drive.push({
      s,
      mark,
      order,
      obstacle,
      peak,
      passed,
      stats,
      final: [t.tick, t.s, t.v, t.reason, t.blockedBy],
    });
    if (obstacle) {
      assert(t.blockedBy && ["sweep", "overlap"].includes(t.blockedBy) && t.s < 50.7 && obst.isEnabled());
      w.removeCollider(obst, false);
      w.updateSceneQueries();
    } else {
      assert(braking && t.v === 0 && !t.blockedBy && stats.failures.length === 0);
      if (s < 49) assert(passed);
    }
    return t.s;
  }

  function bothEnds() {
    actors[0].point = pt(24);
    actors[0].next = pt(23.99);
    actors[0].v = -1;
    actors[1].point = pt(lane.lengthM - 24);
    actors[1].next = pt(lane.lengthM - 23.99);
    actors[1].v = 1;
    step();
    sample("both end approaches");
    assert.deepEqual(canvas.__p0Guard53().halos, [true, true]);
    const rays = stops.map((c) => {
      const p = c.translation(),
        ray = new R.Ray({ x: p.x, y: p.y + 5, z: p.z }, down);
      const h = w.castRay(ray, 10, true, undefined, undefined, undefined, undefined, (q) => q.handle === c.handle);
      assert.equal(h?.collider.handle, c.handle);
      return h.timeOfImpact;
    });
    rec.bufferRays = rays;

    const expected = B.registry.pinHalos.map((b) =>
      solids.filter((c) => {
        const shape = B.registry.byHandle.get(c.handle);
        return b.min.every((x, i) => x <= shape.max[i] && b.max[i] >= shape.min[i]);
      }),
    );
    assert(expected.every((row) => row.length > 1 && row.every((c) => c.isEnabled())));
    rec.endCoverage = expected.map((row) => row.length);
    step(120);
    assert(expected.every((row) => row.every((c) => c.isEnabled())));
    park(actors[0]);
    park(actors[1]);
  }
  function walkSide() {
    const f = at(454.186),
      p = f.p.clone().addScaledVector(f.right, 1.5),
      dir = f.f.clone().setY(0).normalize();
    const origin = p.clone().addScaledVector(up, 2),
      h = w.castRay(new R.Ray(origin, down), 4, true, undefined, undefined, capsule, undefined, solid);
    assert(h);
    p.y = origin.y - h.timeOfImpact + 0.87;
    if (mode === "route") {
      clear("age out the character placement ray");
      assert(!h.collider.isEnabled());
    }
    body.setTranslation(p, true);
    body.setNextKinematicTranslation(p);
    w.propagateModifiedBodyPositionsToColliders();
    w.updateSceneQueries();
    const p0 = p.clone();
    let grounded = 0;
    for (let i = 0; i < 40; i++) {
      const d = dir
        .clone()
        .multiplyScalar(i < 34 ? 0.05 : 0)
        .addScaledVector(down, 0.018);
      if (mode === "route" && !i) assert.equal(read().active, 2);
      controller.computeColliderMovement(capsule, d);
      if (mode === "route" && !i) {
        assert(h.collider.isEnabled());
        sample("direct controller cold start");
      }
      if (controller.computedGrounded()) grounded++;
      p.add(controller.computedMovement());
      body.setNextKinematicTranslation(p);
      step();
    }
    rec.walk = { grounded, steps: 40, travel: p.clone().sub(p0).dot(dir), dy: p.y - p0.y };
    assert(grounded === 40 && rec.walk.travel > 1.3 && Math.abs(rec.walk.dy) < 0.45, JSON.stringify(rec.walk));
    sample("controller");

    const home = new V(0, 98, 115);
    body.setTranslation(home, true);
    body.setNextKinematicTranslation(home);
    w.propagateModifiedBodyPositionsToColliders();
    w.updateSceneQueries();
  }
  function shortRun() {
    const s = 47.064978;
    testDrive(s, 49.6, "brake");
    sample("first stop");
    testDrive(756.5, 759, "emergency");
    sample("second stop");
    testDrive(s, 51, "brake", true);
    sample("return with foreign obstacle");
    bothEnds();
    park();
    const peak = sample("depart").active;
    step(88);
    assert.equal(sample("grace").active, peak);
    const cold = clear("away");
    if (!is54) assert.equal(cold.active, peak);
    walkSide();
    clear("walk departure");
    setActor(a, 756.5);
    step();
    sample("revisit B");
    park();
    clear("leave B");
    testDrive(s, 49.6, "brake");
    sample("revisit A");
    park();
    clear("leave A");
    rec.dock = canvas.__p0DockSweepRead();
    assert.equal(rec.dock.reused, panels * rec.activationReads);
  }
  function recordTick(leg, from, to, k) {
    const span = rec.path[leg],
      active = read().active;
    span.steps++;
    span.sum += active;
    span.min = Math.min(active, span.min);
    span.max = Math.max(active, span.max);
    if (k % 2000 === 0) progress(mode, leg, k, to, active);
    for (const r of B.regions.slice(1))
      if (from < r.s0 !== to < r.s0) {
        const samplePoint = sample(leg + " " + r.id);
        span.seams.push([r.s0, samplePoint.active]);
      }
  }
  function longRun() {
    const track = () => ({ steps: 0, sum: 0, min: Infinity, max: 0, seams: [] });
    rec.path = { out: track(), back: track() };
    // The fixed-lane RailCart still rejects reverse and siding. The return is
    // a swept registration fixture, not an instruction to run traffic here.
    const start = 10,
      end = testDrive(start, lane.lengthM - 14, "brake", false, true);
    assert(end > lane.lengthM - 15 && end < lane.berthM);
    sample("far brake");
    park();
    clear("far departure");
    const stats = { wheel: 0, sweep: 0, overlap: 0, failures: [] },
      probe = probes(stats);
    const speed = 4.5;
    for (let k = 0, s = end; s > start; k++) {
      const next = Math.max(start, s - speed / 60);
      setActor(a, s, -speed);
      step();
      const p = probe(s, next);
      assert.equal(p.blockerId, null, JSON.stringify([s, next, p, stats.failures]));
      recordTick("back", s, next, k);
      s = next;
    }
    rec.path.back.probes = stats;
    rec.path.distanceEachM = end - start;
    for (const span of [rec.path.out, rec.path.back]) assert.equal(span.seams.length, 9);
    sample("near return");
    park();
    clear("near departure");
    bothEnds();
    clear("both ends released");
    testDrive(47.064978, 49.6, "brake");
    park();
    clear("rewarmed stop");
    testDrive(47.064978, 51, "brake", true);
    park();
    clear("obstacle after return");
    walkSide();
    clear("walk departure");
  }
  function faultRun() {
    if (mode !== "missing" && mode !== "prearm") {
      assert.equal(initial.active, 2);
      setActor(a, 454);
      step();
      assert(read().active > 2);
      park();
      clear("prior retirement");
      // Exercise the cache-hit path too. Re-registration/missing actors must
      // fail even at rest and even while every handle happens to be live.
      if (mode === "renameService") wakeAllFinite();
      const mutate = {
        removeService: () => fleet.services.pop(),
        renameService: () => (actors[0].id = "renamed"),
        replaceService: () => (fleet.services[0] = { ...fleet.services[0] }),
        changeYard: () => (fleet.site.contract.vehicles.mine = "unknown"),
        changeLoad: () => fleet.travel.mine.c.push(ext),
        liftOutside: () => lifts[0].setTranslation(new V(210, 80, 120)),
        registry: () => B.registry.cells.clear(),
        changeLift: () => (devices[0].c.id = "foreign-lift"),
        missingLiftLeaf: () => devices[0].moving.pop(),
        changePlayer: () => (phys.body = prop),
        lateActor: () => o.railActor53(w, "late", () => actors[1]),
        bodyType: () => prop.setBodyType(R.RigidBodyType.KinematicPositionBased, true),
        nanActor: () => (actors[1].next = [0, NaN, 0]),
        domain: () => (actors[0].next = [32768, 0, 0]),
        epoch: () => {
          const c = solids[0],
            p = c.translation();
          c.setTranslation({ x: p.x + 0.05, y: p.y, z: p.z });
        },
        epochEnabled: () => solids[1].setEnabled(true),
        invalidStep: () => {
          w.timestep = 0.125;
        },
        eventQueue: () => {
          const queue = new R.EventQueue(true);
          try {
            w.step(queue);
          } finally {
            queue.free();
          }
        },
        movingShape: () => dynamic.setRadius(0.36),
        newBody: () => w.createRigidBody(R.RigidBodyDesc.dynamic()),
        attachment: () => w.createCollider(R.ColliderDesc.ball(0.1), prop),
        unbounded: () => w.projectPoint(new V(), true),
        enumeration: () => w.forEachCollider(() => {}),
        snapshot: () => assert(w.takeSnapshot().length > 0),
        contact: () => w.contactPairsWith(capsule, () => {}),
      };
      mutate[mode]();
      if (!read().fallback) w.step();
    }
    const t = sample("fallback");
    assert.equal(t.fallback, faults[mode], mode);
    assert.equal(t.active, 7784);
    if (mode === "invalidStep") w.timestep = 1 / 60;
    if (mode.startsWith("epoch") || mode === "registry") assert.equal(canvas.__p0Guard53().epoch, 2);
    // Once a fallback has happened, even a recovered input may not re-arm.
    for (let i = 0; i < 110; i++) w.step();
    const after = sample("latched");
    assert.equal(after.active, 7784);
    assert.equal(after.fallback, t.fallback);
    output.faults.push({
      mode,
      reason: t.fallback,
      initial: t.active,
      after110: after.active,
      epoch: canvas.__p0Guard53().epoch,
    });
  }
  function wakeAllFinite() {
    const n = read().queries;
    w.collidersWithAabbIntersectingAabb(new V(), new V(4096, 4096, 4096), () => true);
    const t = sample("finite whole area");
    assert.equal(t.active, 7784);
    assert.equal(t.fallback, "");
    assert.equal(t.queries, n + 1);
  }
  function indexRun() {
    wakeAllFinite();
    step(85);
    assert.equal(read().active, 7784);
    clear("finite release");
    setActor(a, 47.064978);
    step();
    assert(sample("local again").active > 2);
    park();
    clear("local release");
  }
  function queryCases() {
    // Use the identical world before arm as the all-enabled oracle. Include a
    // tie: the native tree's first winner, normals, TOI and callback order matter.
    const f = at(454.186),
      floor = f.p.clone().addScaledVector(f.right, 0.53),
      o = floor.clone().addScaledVector(up, 1.25);
    const cube = solids.find((c) => B.footing.has(c.handle) && new V().copy(c.translation()).distanceTo(f.p) < 15);
    assert(cube);
    const center = cube.translation(),
      ray = new R.Ray(o, down),
      ball = new R.Ball(0.22),
      q = new T.Quaternion();
    const corner = at(460),
      top = corner.p.clone().addScaledVector(corner.right, 0.53);
    const twins = [0, 1].map(() =>
      w.createCollider(R.ColliderDesc.cuboid(0.45, 0.2, 0.45).setTranslation(top.x, top.y + 1, top.z)),
    );
    w.updateSceneQueries();
    const tie = new R.Ray(top.clone().addScaledVector(up, 2), down);
    const cached = w.castRayAndGetNormal.bind(w);
    const ids = new Map([...solids, ...twins].map((c, i) => [c.handle, i]));
    const id = (c) => {
      assert(c && c.isEnabled() && ids.has(c.handle));
      return ids.get(c.handle);
    };
    const vector = (v) => v && [v.x, v.y, v.z];
    const hit = (h) => h && [id(h.collider), h.timeOfImpact, vector(h.normal), h.featureType, h.featureId];
    const many = (fn, limit = Infinity) => {
      const list = [];
      fn((c) => {
        list.push(id(c));
        return list.length < limit;
      });
      return list;
    };
    const filter = (c) => solid(c) && B.steel.has(c.handle);
    return [
      ["castRay", () => hit(w.castRay(ray, 2, true, undefined, undefined, capsule, undefined, filter))],
      [
        "castRayAndGetNormal",
        () => hit(w.castRayAndGetNormal(ray, 2, true, undefined, undefined, capsule, undefined, filter)),
      ],
      ["cached world cast", () => hit(cached(ray, 2, true, undefined, undefined, capsule, undefined, filter))],
      [
        "direct pipeline",
        () =>
          hit(
            w.queryPipeline.castRayAndGetNormal(
              w.bodies,
              w.colliders,
              ray,
              2,
              true,
              undefined,
              undefined,
              capsule.handle,
              undefined,
              (h) => B.steel.has(h),
            ),
          ),
      ],
      [
        "intersectionsWithRay",
        () => {
          const r = [];
          w.intersectionsWithRay(
            ray,
            2,
            true,
            (h) => {
              r.push(hit(h));
              return true;
            },
            undefined,
            undefined,
            capsule,
            undefined,
            solid,
          );
          return r;
        },
      ],
      [
        "castShape",
        () => {
          const h = w.castShape(o, q, down, ball, 0.022, 2, true, undefined, undefined, capsule, undefined, solid);
          return (
            h && [id(h.collider), h.time_of_impact, ...[h.witness1, h.witness2, h.normal1, h.normal2].map(vector)]
          );
        },
      ],
      [
        "intersectionWithShape",
        () => id(w.intersectionWithShape(center, q, ball, undefined, undefined, capsule, undefined, solid)),
      ],
      [
        "intersectionsWithShape",
        () =>
          many((cb) =>
            w.intersectionsWithShape(center, q, ball, cb, undefined, undefined, capsule, undefined, solid),
          ),
      ],
      [
        "intersectionsWithPoint",
        () => many((cb) => w.intersectionsWithPoint(center, cb, undefined, undefined, capsule, undefined, solid)),
      ],
      [
        "collidersWithAabbIntersectingAabb",
        () => many((cb) => w.collidersWithAabbIntersectingAabb(center, new V(3, 3, 3), cb)),
      ],
      ["early out", () => many((cb) => w.collidersWithAabbIntersectingAabb(center, new V(3, 3, 3), cb), 1)],
      ["equal TOI", () => hit(w.castRayAndGetNormal(tie, 4, true))],
      ["exclude first twin", () => hit(w.castRayAndGetNormal(tie, 4, true, undefined, undefined, twins[0]))],
      ["exclude second twin", () => hit(w.castRayAndGetNormal(tie, 4, true, undefined, undefined, twins[1]))],
      [
        "predicate excludes twins",
        () => hit(w.castRayAndGetNormal(tie, 4, true, undefined, undefined, undefined, undefined, filter)),
      ],
      [
        "empty filtered ray",
        () => hit(w.castRay(ray, 2, true, undefined, undefined, undefined, undefined, () => false)),
      ],
      ["world.getCollider", () => id(w.getCollider(cube.handle))],
    ];
  }
  function queryRun() {
    const summary = [];
    const oracle = Object.fromEntries(reference);
    assert([7784, 7785].includes(oracle["equal TOI"][0]));
    assert.equal(oracle["exclude first twin"][0], 7785);
    assert.equal(oracle["exclude second twin"][0], 7784);
    assert.equal(oracle["exclude first twin"][1], oracle["exclude second twin"][1]);
    for (let i = 0; i < hits.length; i++) {
      const [name, call] = hits[i],
        expected = reference[i][1];
      assert.equal(read().active, 2);
      if (name !== "empty filtered ray")
        assert(expected !== null && (!Array.isArray(expected) || expected.length), name);
      const got = call();
      assert.deepEqual(got, expected, name);
      const hot = sample("query " + name);
      assert(hot.active > 2, name + " did not wake");
      step(70);
      assert.deepEqual(call(), expected, "renew " + name);
      step(65);
      assert.equal(sample("renewed " + name).active, hot.active, name);
      step(50);
      assert.equal(sample("cold " + name).active, 2);
      summary.push([name, hot.active, sha(JSON.stringify(expected)).slice(0, 16)]);
    }
    rec.parity = {
      passes: summary.length * 2,
      summary,
      tie: reference.find(([k]) => k === "equal TOI")[1],
      rail: reference.find(([k]) => k === "castRayAndGetNormal")[1],
    };
    indexRun();
  }
  function actorRun() {
    // Single-cell exchange without changing the live count forces an
    // identity-based cold-list refresh on the next native build.
    const grid = new Map();
    for (const c of solids) {
      if (stops.includes(c)) continue;
      const p = c.translation(),
        k = B.meshBounds.get(c.handle)?.key ?? [p.x, p.y, p.z].map((n) => Math.floor(n / 6)).join(",");
      const g = grid.get(k) ?? [];
      g.push(c);
      grid.set(k, g);
    }
    const singles = [...grid.values()].filter((g) => g.length === 1).flat();
    assert(singles.length >= 2);
    const first = singles[0],
      last = singles.at(-1);
    w.getCollider(first.handle);
    assert(first.isEnabled());
    assert.equal(read().active, 3);
    let n = 0;
    while (first.isEnabled() && n < 120) {
      step();
      n++;
    }
    assert(n >= 90 && n <= 108);
    const builds = read().fullIndexes;
    w.getCollider(last.handle);
    assert(!first.isEnabled() && last.isEnabled());
    assert.equal(read().fullIndexes, builds + 1);
    assert.equal(sample("equal-count exchange").active, 3);
    rec.holdSteps = n;
    clear("singles released");
    // Full 3-D prediction: the body has not arrived at this piece of rail.
    const c = solids.find(
      (c) =>
        B.steel.has(c.handle) &&
        B.meshBounds.has(c.handle) &&
        new V(...B.meshBounds.get(c.handle).min).distanceTo(pos(454)) < 9,
    );
    assert(c);
    const b = B.meshBounds.get(c.handle);
    const mid = b.min.map((v, i) => (v + b.max[i]) / 2);
    const top = Math.max(...grid.get(b.key).map((q) => B.registry.byHandle.get(q.handle).max[1]));
    const above = (y) => [mid[0], top + y, mid[2]];
    a.point = above(45);
    a.next = mid;
    a.v = 0;
    step();
    assert(c.isEnabled());
    sample("future next position");
    park();
    clear("future released");
    a.point = a.next = above(33);
    a.v = 6.2;
    step();
    assert(c.isEnabled());
    sample("braking envelope");
    a.v = 0;
    step(115);
    assert(!c.isEnabled());
    sample("speed shrank");
    // A new entrant at 19 m does not wake this handle. Existing residents
    // remain warm here because the 16 m entry box has a 6 m exit margin.
    a.point = a.next = above(19);
    step();
    assert(!c.isEnabled());
    w.getCollider(c.handle);
    for (let i = 0; i < 160; i++) {
      a.point = a.next = above(i % 2 ? 18.8 : 19.2);
      step();
      assert(c.isEnabled());
    }
    sample("vertical hysteresis 160");
    park();
    step(89);
    assert(c.isEnabled());
    clear("outside exit margin");
    const roles = ["passenger", "mine"];
    for (const [i, role] of roles.entries()) {
      const x = actors[3 + i],
        col = fleet.travel[role].c[0];
      // A separately positioned vehicle/load extends the measured body reach.
      const here = new V(...above(18)),
        load = new V(...mid);
      x.point = x.next = here.toArray();
      col.setTranslation(load);
      step(120);
      assert(c.isEnabled() && col.isEnabled());
      sample("yard " + role);
      park(x);
      col.setTranslation(new V(...x.point));
      clear(role + " departed");
    }
    // A real independent dynamic collider falls onto the original walk surface.
    const f = at(454.186),
      floor = f.p.clone().addScaledVector(f.right, 1.5);
    const ray = new R.Ray(floor.clone().addScaledVector(up, 2), down);
    const h = w.castRay(ray, 4, true, undefined, undefined, capsule, undefined, solid);
    assert(h && B.registry.byHandle.has(h.collider.handle));
    const ground = ray.origin.y - h.timeOfImpact;
    clear("support query aged out");
    prop.setTranslation(new V(floor.x, ground + 0.95, floor.z), true);
    prop.setGravityScale(1, true);
    step(180);
    const p = prop.translation(),
      v = prop.linvel();
    assert(
      Math.abs(p.y - ground - 0.35) < 0.15 && Math.abs(v.y) < 0.15 && h.collider.isEnabled(),
      JSON.stringify({ p, v, ground }),
    );
    rec.support = { steps: 180, ground, aboveGround: p.y - ground, verticalSpeed: v.y };
    sample("independent load settled");
    prop.setGravityScale(0, true);
    prop.setLinvel(new V(), true);
    prop.setAngvel(new V(), true);
    prop.setTranslation(new V(2, 100, 115), true);
    clear("load departed");
    // A shorter time step must not shorten the safety interval in seconds.
    w.timestep = 1 / 120;
    w.getCollider(first.handle);
    step(175);
    assert(first.isEnabled());
    step(45);
    assert(!first.isEnabled());
    sample("120 Hz expiry");
  }

  function liftRun() {
    const floor = lifts[0],
      base = new V().copy(floor.translation()),
      high = base.clone().addScaledVector(up, 60);
    const center = pos(454.186);
    const track = solids.filter(
      (c) =>
        B.steel.has(c.handle) &&
        B.meshBounds.has(c.handle) &&
        new V(...B.meshBounds.get(c.handle).min).distanceTo(center) < 10,
    );
    assert(track.length >= 2);
    const first = read().active;
    for (const loc of [base, high, base]) {
      floor.setTranslation(loc);
      step(125);
      assert(track.every((c) => c.isEnabled()));
      assert(floor.isEnabled());
      assert.equal(sample("lift " + Math.round(loc.y - base.y)).active, first);
    }
    setActor(a, 756.5);
    step(120);
    assert(sample("second actor").active > first);
    park();
    step(120);
    assert.equal(sample("only shaft").active, first);
    assert(track.every((c) => c.isEnabled()));
    rec.shaft = { stroke: 60, protectedRailPieces: track.length };
  }
  function visitRun() {
    // Revisit the whole chain with the same finite swept samples in each
    // policy. This stresses residency and native rebuild counts, not speed.
    // Independent of the continuous RailCart run, no driving permission.
    const from = 10,
      to = lane.lengthM - 12;
    for (const [start, finish] of [
      [from, to],
      [to, from],
    ]) {
      const count = Math.ceil(Math.abs(finish - start) / 6);
      for (let i = 0; i < count; i++) {
        const at = (j) => pt(start + ((finish - start) * j) / count);
        a.point = at(i);
        a.next = at(i + 1);
        a.v = 0;
        step();
        // Independent full scan. This sample has zero speed, 3 m body
        // extent, a 12 m guard, and a known segment to the next point.
        // Inspect cached colliders before a query can wake a missing piece.
        const min = a.point.map((x, j) => Math.min(x, a.next[j]) - 15);
        const max = a.point.map((x, j) => Math.max(x, a.next[j]) + 15);
        const intersects = (box) => box.min.every((x, j) => x <= max[j] && box.max[j] >= min[j]);
        const halos = B.registry.pinHalos.filter(intersects);
        const audit = (rec.audit ??= { sweeps: 0, examined: 0, required: 0, missing: 0 });
        audit.sweeps++;
        for (const c of solids) {
          audit.examined++;
          const b = B.registry.byHandle.get(c.handle);
          if (
            intersects(b) ||
            halos.some((halo) => b.min.every((x, j) => x <= halo.max[j] && b.max[j] >= halo.min[j]))
          ) {
            audit.required++;
            if (!c.isEnabled()) audit.missing++;
          }
        }
        assert.equal(audit.missing, 0);
      }
      park();
      step(120);
      sample(finish === to ? "far departure" : "home departure");
    }
    const before = sample("quiet start"),
      prior = canvas.__p0LocalRead(),
      bypass = canvas.__p0SolverRead().bypass;
    step(600);
    const after = sample("quiet end"),
      index = canvas.__p0LocalRead();
    rec.quiet = {
      steps: 600,
      active: after.active,
      builds: after.fullIndexes - before.fullIndexes,
      deferred: index.deferred - prior.deferred,
      solverBypass: canvas.__p0SolverRead().bypass - bypass,
    };
    assert.equal(before.active, after.active);
    if (is54) {
      assert.equal(after.active, 2);
      assert.equal(rec.quiet.builds, 10);
      assert.equal(rec.quiet.deferred, 590);
    } else {
      assert.equal(after.active, 7784);
      assert.equal(rec.quiet.builds, 600);
    }
  }
}
// Each fault gets a fresh world, with no feature state shared between runs.
const faults = {
  missing: "incomplete-roster",
  removeService: "incomplete-roster",
  renameService: "incomplete-roster",
  replaceService: "incomplete-roster",
  changeYard: "incomplete-roster",
  changeLoad: "incomplete-roster",
  prearm: "geometry-preflight",
  liftOutside: "invalid-actor",
  registry: "geometry-epoch",
  changeLift: "invalid-actor",
  missingLiftLeaf: "invalid-actor",
  changePlayer: "changed-player",
  lateActor: "incomplete-roster",
  bodyType: "incomplete-roster",
  nanActor: "invalid-actor",
  domain: "out-of-domain-or-motion",
  epoch: "geometry-epoch",
  epochEnabled: "geometry-epoch",
  invalidStep: "invalid-step",
  eventQueue: "step-callbacks",
  movingShape: "shape-change:setRadius",
  newBody: "createRigidBody",
  attachment: "new-attachment",
  unbounded: "projectPoint",
  enumeration: "forEachCollider",
  snapshot: "takeSnapshot",
  contact: "contactPairsWith",
};
try {
  const modes =
    process.argv.length > 2
      ? process.argv.slice(2)
      : [
          "gates",
          "baseline",
          "retire",
          "queries",
          "motion",
          "lift",
          "visit53",
          "visit54",
          "native",
          "coarse",
          ...Object.keys(faults),
          "route",
        ];
  for (const mode of modes) {
    assert(
      Object.hasOwn(faults, mode) ||
        [
          "gates",
          "baseline",
          "retire",
          "queries",
          "motion",
          "lift",
          "visit53",
          "visit54",
          "native",
          "coarse",
          "route",
        ].includes(mode),
    );
    run(mode);
  }
  const [base, active] = ["baseline", "retire"].map((n) => output.runs.find((r) => r.mode === n));
  if (base && active)
    for (const key of ["drive", "walk", "bufferRays", "endCoverage"]) assert.deepEqual(active[key], base[key]);
  const visits = ["visit53", "visit54"].map((n) => output.runs.find((r) => r.mode === n));
  if (visits.every(Boolean)) {
    assert.deepEqual(visits[1].audit, visits[0].audit);
    assert(visits[1].audit.required > 0);
  }
  output.status = "PASS";
} catch (e) {
  output.status = "HOLD";
  output.error = String(e);
  console.error(e.stack?.split("\n").slice(0, 8).join("\n"));
  process.exitCode = 1;
}
console.log(JSON.stringify(output, null, 2));
