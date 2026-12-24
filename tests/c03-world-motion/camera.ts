// Read Three's actual view vector, including lookAt, layer selection and near-plane sweeps.
// No manual view selector is present in this entry. The moving service and layer are test inputs.
report.viewScope = { rendered: false, manualToggle: false, realCamera: true, syntheticLayer: true };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const eq = (a, b, tol = 1e-6) => assert(Math.abs(a - b) < tol, JSON.stringify({ got: a, expected: b }));
const view = ({ io }) => {
  io.follow(step);
  const c = io.camera, v = c.getWorldDirection(new V());
  assert(v.toArray().every(Number.isFinite) && c.position.toArray().every(Number.isFinite));
  assert(c.projectionMatrix.elements.every(Number.isFinite));
  const az = Math.atan2(v.x, -v.z), pitch = Math.asin(-v.y);
  eq(wrap(az - io.read().yaw), 0);
  eq(pitch, io.read().pitch);
  return { az, pitch, show: c.layers.isEnabled(1), range: c.position.distanceTo(hero.root.position.clone().add(new V(0, 1.46, 0))) };
};
const wall = ({ phys, g }, w = 8) => {
  const c = phys.box(g.p.x, g.p.y + 1.1, g.p.z + .82, w, 4, .25);
  phys.world.updateSceneQueries();
  return () => { phys.world.removeCollider(c, false); phys.world.updateSceneQueries(); };
};
const photoKey = (io) => { io.keyboard('KeyP', true); io.keyboard('KeyP', false); };
const modes = ['open', 'auto-close', 'shoulder', 'bench', 'shaft', 'shaft-close', 'photo'];
const prepare = (f, mode) => {
  const { rail, service, io, seat, tick, g } = f;
  if (mode === 'auto-close' || mode === 'shaft-close') wall(f);
  if (mode === 'shoulder') wall(f, .24);
  if (mode.startsWith('shaft')) {
    rail.liveLayer = () => 'L-1';
    service.active = true;
  }
  if (mode === 'bench') {
    assert(seat.sit());
    tick(27);
    assert.equal(seat.view().phase, 'seated');
  }
  if (mode === 'photo') { view(f); photoKey(io); assert(io.read().lens); }
  const v = view(f);
  assert.equal(v.show, !mode.endsWith('close'));
  if (mode === 'shoulder') assert(Math.abs(io.camera.position.x - g.p.x) > .5);
  if (mode.startsWith('shaft')) {
    const meter = JSON.parse(io.canvas.dataset.m02ReturnCamera);
    eq(meter.eye[1] - g.p.y, .59);
    assert(meter.clearAtEye && meter.range <= 2.55 && meter.range <= meter.room);
    assert.equal(meter.range < 1.18, mode.endsWith('close'));
  }
  return v;
};
for (const mode of modes) {
  for (const type of ['touch', 'mouse']) {
    await run(mode + ' / ' + type + ' left and right', (f) => {
      const { g, io, tick } = f, v = prepare(f, mode), origin = g.p.clone();
      const drag = (x, y) => io.canvas.dispatch('pointermove', 1, 120 + x, 86 + y, type);
      io.canvas.dispatch('pointerdown', 1, 120, 86, type);
      drag(36, 20);
      const right = view(f);
      drag(-36, -20);
      const left = view(f);
      drag(0, 0);
      io.canvas.dispatch('pointerup', 1, 120, 86, type);
      const end = view(f);
      eq(wrap(right.az - v.az), .18);
      eq(wrap(left.az - v.az), -.18);
      eq(right.pitch - v.pitch, .08);
      eq(left.pitch - v.pitch, -.08);
      eq(wrap(end.az - v.az), 0);
      assert([right, left, end].every((x) => x.show === v.show));
      tick(35);
      assert(!f.impacts.length && !g.queue.length && g.hold < 0);
      assert(Math.hypot(origin.x - g.p.x, origin.z - g.p.z) < .002);
      return { right: pack(right.az), left: pack(left.az), layer1: v.show };
    });
  }
}
const withPad = (f, fn) => {
  const pad = { index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: [] };
  const old = Object.getOwnPropertyDescriptor(navigator, 'getGamepads');
  Object.defineProperty(navigator, 'getGamepads', { value: () => [pad], configurable: true });
  try { f.tick(2); return fn(pad); } finally {
    if (old) Object.defineProperty(navigator, 'getGamepads', old);
    else delete navigator.getGamepads;
  }
};
for (const mode of modes) {
  await run(mode + ' / gamepad right stick', (f) => {
    prepare(f, mode);
    return withPad(f, (pad) => {
      const v = view(f);
      pad.axes[2] = .13; f.tick(4); eq(view(f).az, v.az);
      pad.axes[2] = 1; f.tick(4); const right = view(f);
      pad.axes[2] = -1; f.tick(8); const left = view(f);
      pad.connected = false; f.tick(8);
      eq(view(f).az, left.az);
      eq(wrap(right.az - v.az), .18);
      eq(wrap(left.az - v.az), -.18);
      assert(v.show === left.show && v.show === right.show && !f.impacts.length);
      return { right: pack(right.az), left: pack(left.az), disconnected: pack(view(f).az) };
    });
  });
}
await run('single drag survives auto-close and returns', (f) => {
  const { io } = f;
  io.canvas.dispatch('pointerdown', 4, 100, 100);
  const states = [];
  for (const [x, hide] of [[15, false], [30, true], [45, false], [5, true], [-15, false]]) {
    const clear = hide ? wall(f) : noop;
    io.canvas.dispatch('pointermove', 4, 100 + x, 100);
    const v = view(f);
    eq(v.az, x * .005);
    assert.equal(v.show, !hide);
    states.push([pack(v.az), v.show]);
    clear();
  }
  io.canvas.dispatch('pointerup', 4, 85, 100);
  return states;
});
await run('shaft to surface and dismount preserve look', (f) => {
  const { io, service, rail } = f;
  let layer = 'L-1';
  service.active = true;
  rail.liveLayer = () => layer;
  io.canvas.dispatch('pointerdown', 2, 70, 90);
  io.canvas.dispatch('pointermove', 2, 135, 70);
  const under = view(f);
  assert(io.canvas.dataset.m02ReturnCamera);
  layer = 'L0';
  const over = view(f);
  assert(!io.canvas.dataset.m02ReturnCamera);
  service.active = false;
  const off = view(f);
  io.canvas.dispatch('pointermove', 2, 105, 70);
  const left = view(f);
  io.canvas.dispatch('pointerup', 2, 105, 70);
  eq(wrap(over.az - under.az), 0);
  eq(wrap(off.az - over.az), 0);
  eq(wrap(left.az - off.az), -.15);
  return [under, over, off, left].map((v) => pack(v.az));
});
await run('wrap at both poles and clamp pitch', (f) => {
  const { io } = f;
  io.canvas.dispatch('pointerdown', 5, 0, 0);
  const v = [];
  for (const [x, y] of [[626, 600], [631, 600], [-625, -600], [-631, -600], [0, 0]]) {
    io.canvas.dispatch('pointermove', 5, x, y);
    const w = view(f);
    eq(wrap(w.az - .005 * x), 0);
    if (y !== 0) eq(w.pitch, y > 0 ? 1.39 : -1.32);
    v.push([pack(w.az), pack(w.pitch)]);
  }
  io.canvas.dispatch('pointerup', 5, 0, 0);
  return v;
});
await run('pinch isolates zoom then surviving finger resumes look', (f) => {
  const { io } = f;
  const c = io.canvas;
  c.dispatch('pointerdown', 1, 20, 40); c.dispatch('pointerdown', 2, 120, 40);
  c.dispatch('pointermove', 2, 500, 40);
  const min = view(f);
  c.dispatch('pointermove', 2, 40, 40);
  const back = view(f);
  c.dispatch('pointercancel', 2, 40, 40);
  c.dispatch('pointermove', 1, 4, 40);
  const after = view(f);
  c.dispatch('pointerup', 1, 4, 40);
  c.onwheel({ deltaY: 10000 });
  const max = view(f);
  eq(min.range, 2.2); eq(max.range, 13);
  assert(back.range > min.range);
  eq(min.az, 0); eq(back.az, 0); eq(after.az, -.08);
  return { min: pack(min.range), max: pack(max.range), resumed: pack(after.az) };
});
for (const end of ['pointercancel', 'lostpointercapture', 'blur']) {
  await run('stale drag ignored / ' + end, (f) => {
    const { io } = f, c = io.canvas;
    c.dispatch('pointerdown', 11, 20, 40);
    c.dispatch('pointermove', 11, 80, 40);
    const before = view(f);
    if (end === 'blur') io.blur(); else c.dispatch(end, 11);
    c.dispatch('pointermove', 11, 200, 100);
    eq(view(f).az, before.az);
    c.dispatch('pointerdown', 12, 120, 40);
    c.dispatch('pointermove', 12, 110, 40);
    c.dispatch('pointerup', 12, 110, 40);
    eq(view(f).az, before.az - .05);
    assert(!f.impacts.length && !f.g.queue.length && f.g.hold < 0);
  });
}
for (const s of [-1, 1]) {
  await run('while moving / ' + s + ' across the yaw wrap', (f) => {
    const { io, g, tick } = f;
    const drag = (angle) => io.canvas.dispatch('pointermove', 7, s * angle / .005, 0);
    io.canvas.dispatch('pointerdown', 7, 0, 0);
    drag(Math.PI - .05);
    io.stick(0, 1);
    tick(26);
    const from = view(f);
    drag(Math.PI + .05);
    const to = view(f);
    eq(wrap(to.az - from.az), s * .1);
    tick();
    eq(wrap(io.read().heading - to.az), 0);
    const q = g.p.clone();
    tick(28);
    const d = g.p.clone().sub(q);
    assert(d.z > 1 && d.x * s < 0);
    assert(Math.abs(wrap(Math.atan2(d.x, -d.z) - to.az)) < .02);
    io.stick(0, 0, 'pointerup');
    io.canvas.dispatch('pointerup', 7);
    tick(24);
    return { x: pack(d.x), z: pack(d.z), heading: pack(to.az) };
  });
}
let reference;
for (const photo of [false, true]) {
await run(photo ? 'photo exit / first fresh step matches direct turn' : 'direct turn / first fresh step', (f, rec) => {
  const { io, g, tick } = f;
  view(f);
  const p = g.p.clone();
  if (photo) photoKey(io);
  io.canvas.dispatch('pointerdown', 7, 0, 0);
  io.canvas.dispatch('pointermove', 7, Math.PI / .01, 0);
  io.canvas.dispatch('pointerup', 7);
  if (photo) {
    io.stick(0, 1);
    tick(25);
    assert(p.equals(g.p));
  }
  const look = view(f);
  eq(look.az, Math.PI / 2);
  if (photo) photoKey(io);
  tick(10);
  assert(g.p.distanceTo(p) < .002 && !io.read().lens && !io.read().stickY);
  io.stick(0, 0, 'pointerup');
  io.stick(0, 1);
  tick(25);
  const d = g.p.clone().sub(p);
  rec.result = { camera: pack(look.az), x: pack(d.x), z: pack(d.z), yaw: pack(g.yaw), heading:pack(io.read().heading), speed: pack(g.motion.speed), dir: [pack(g.v.x), pack(g.v.z)] };
  assert(d.x > 1 && Math.abs(g.v.z) < 1e-6);
  if (!photo) reference = rec.result;
  else assert.deepEqual(rec.result, reference);
  io.stick(0, 0, 'pointerup');
  return rec.result;
});
}
// Preserve the separate 2 mm diagnostic. A matching heading does not imply
// that the capsule's cross-axis travel meets the stricter physical bound.
await run('direct turn / cross-axis displacement under 2 mm over 25 steps', (f, rec) => {
  assert(reference);
  rec.result = reference;
  assert(Math.abs(reference.z) < .002, 'lateral movement on the synthetic lane');
});
// Freeze one real state at a time to isolate follow(dt). Equal elapsed time must
// produce the same projection, including the starting lens from the actual entry.
for (const mode of ['ground', 'flight', 'dodge', 'shaft']) {
  await run('zoom / equal elapsed time / ' + mode, (f, r) => {
    const { io, g, tick, service, rail } = f;
    if (mode === 'flight') { io.tap('R'); tick(5); assert(g.fly); }
    if (mode === 'dodge') { io.tap('dodge'); tick(); assert(g.burst > 0); }
    if (mode === 'shaft') { service.active = true; rail.liveLayer = () => 'L-1'; }
    const c = io.camera, start = c.fov;
    eq(start, 56);
    const runs = r.result = {};
    for (const hz of [10, 20, 30, 40, 60, 90, 120]) {
      c.fov = start;
      for (let i = 0; i < hz / 5; i++) io.follow(1 / hz);
      assert(c.projectionMatrix.elements.every(Number.isFinite));
      runs[hz] = pack(c.fov);
    }
    const z = Object.values(runs);
    assert(Math.max(...z) - Math.min(...z) < .00001, 'equal 200 ms produced unequal fields of view');
    assert(mode === 'flight' || mode === 'dodge' ? runs[60] > start : runs[60] < start);
  });
}
await run('zoom / no time elapsed', (f, r) => {
  const before = f.io.camera.fov;
  f.io.follow(0);
  r.result = { before, after: pack(f.io.camera.fov) };
  eq(f.io.camera.fov, before);
});
finish();
