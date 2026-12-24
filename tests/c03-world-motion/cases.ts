const horizontal = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
const phase = (a, want) => {
  let i = 0;
  for (const x of a) if (x === want[i]) i++;
  assert.equal(i, want.length, JSON.stringify({ observed: a, want }));
};
const swingNames = (f) => f.impacts.map((x) => x.anim);
const idle = (f) => {
  assert.equal(f.g.anim, 'idle');
  assert.equal(f.g.hold, -1);
  assert.equal(f.g.queue.length, 0);
  assert(f.g.strike <= 0);
  assert(f.phys.grounded);
};
const forward = new V(0, 0, -1);
const traceXY = (p) => [pack(p.x), pack(p.z)];
const press = (io, code) => {
  io.keyboard(code, true);
  io.keyboard(code, false);
};
const enter = (f) => {
  assert(f.seat.sit(), 'seat refused');
  f.tick(27);
  assert.equal(f.seat.view().phase, 'seated');
  assert.equal(f.phys.capsule.isEnabled(), false);
};
const leave = (f) => {
  assert(f.seat.stand(), 'stand refused');
  f.tick(27);
  assert.equal(f.seat.view().phase, 'walk');
  assert.equal(f.phys.capsule.isEnabled(), true);
};
await run(
  'spawn / original streamed terrain',
  (f) => {
    const { g, tick, io } = f;
    const p = g.p.clone();
    io.stick(0, 0.48);
    tick(40);
    io.stick(0, 0, 'pointerup');
    tick(22);
    const q = g.p.clone();
    tick(120, { pose: false });
    const residual = horizontal(q, g.p);
    assert(horizontal(p, q) > 0.4);
    assert(Math.hypot(g.v.x, g.v.z) === 0);
    assert(residual < 0.005, 'sustained drift on streamed terrain');
    return { movedM: pack(horizontal(p, q)), residual2sM: pack(residual) };
  },
  { worldStart: true },
);
await run('touch / radial response and micro movement', (f) => {
  const { io, tick, g } = f;
  const data = [];
  for (const r of [0, 0.05, 0.119, 0.135, 0.18, 0.25, 0.36, 0.52, 0.7, 0.9, 1, 1.7]) {
    io.stick(r, 0, data.length ? 'pointermove' : 'pointerdown');
    const p = g.p.clone();
    tick(36, { pose: false });
    tick();
    data.push({ r, x: pack(io.read().stickX), dx: pack(g.p.x - p.x), speed: pack(g.v.x), anim: g.anim });
  }
  for (let i = 0; i < data.length; i++) {
    const a = data[i];
    if (i < 3) {
      assert.equal(a.x, 0);
      assert.equal(a.speed, 0);
    }
    if (i >= 3 && i <= 10) {
      assert(a.x > data[i - 1].x);
      assert(a.speed > data[i - 1].speed);
      assert(a.dx > 0);
    }
    assert(a.x <= 1);
  }
  assert.equal(data.at(-1).x, 1);
  return data;
});
for (const release of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) {
  await run('touch / ' + release + ' recenters the owner', (f) => {
    const { io, tick, g } = f;
    io.stick(0, 1);
    tick(36);
    io.stick(1, 0, 'pointerdown', 9);
    io.stick(0, 0, 'pointerup', 9);
    assert(Math.abs(io.read().stickY - 1) < 1e-6);
    const start = g.p.clone();
    if (release === 'blur') io.blur();
    else io.stick(0, 0, release);
    io.stick(1, 0, 'pointermove');
    assert.equal(Math.hypot(io.read().stickX, io.read().stickY), 0);
    let stopAt = 0;
    tick(18, {
      observe: (i) => {
        if (!stopAt && !g.v.x && !g.v.z) stopAt = i + 1;
      },
    });
    const end = g.p.clone();
    tick(120, { pose: false });
    const braking = horizontal(start, end),
      drift = horizontal(end, g.p);
    assert(stopAt > 0 && stopAt <= 12);
    assert(braking < 0.15);
    assert(drift < 0.002, 'continued drift after braking');
    idle(f);
    return { zeroVelocityTick: stopAt, brakingM: pack(braking), residual2sM: pack(drift) };
  });
}
await run('touch / exact 180 degree reversal', (f) => {
  const { g, io, tick, anims } = f;
  io.stick(0, 1);
  tick(48);
  const p = g.p.clone();
  io.stick(0, -1, 'pointermove');
  let reverseTick = 0,
    turnTick = 0;
  tick(42, {
    observe: (i) => {
      if (!reverseTick && g.v.z > 0) reverseTick = i + 1;
      if (!turnTick && Math.cos(g.yaw) < -Math.cos(Math.PI / 36)) turnTick = i + 1;
    },
  });
  phase(anims, ['run', 'turn', 'run']);
  assert(reverseTick > 0 && reverseTick <= 4);
  assert(turnTick > 0 && turnTick <= 20);
  assert(g.p.z > p.z + 1);
  assert(Math.abs(g.p.x - p.x) < 0.01);
  return { reverseTick, within5degTick: turnTick, anims };
});
await run('jump / gravity, apex and one supported landing', (f) => {
  const { g, io, tick, anims, phys } = f;
  const y = g.p.y;
  let apex = 0,
    land = 0,
    was = false;
  io.tap('jump');
  tick(130, {
    observe: () => {
      apex = Math.max(apex, g.p.y - y);
      if (was && !g.air) {
        assert(phys.grounded);
        land++;
      }
      was = g.air;
    },
  });
  phase(anims, ['jump', 'air', 'fall', 'land', 'idle']);
  assert.equal(land, 1);
  assert(apex > 2 && apex < 2.5);
  idle(f);
  return { apexM: pack(apex), land, anims };
});
await run('normal / four buffered taps, one resolved strike per beat', (f) => {
  const { io, tick, g, anims } = f;
  const levels = [];
  for (let i = 0; i < 180; i++) {
    if ([0, 23, 48, 75].includes(i)) for (let k = 0; k < 6; k++) io.tap('attack', 3);
    assert(g.queue.filter((e) => e.code === 'slash').length <= 1);
    tick();
    if (g.anim.startsWith('slash')) sequence(levels, g.combo);
  }
  assert.deepEqual(levels, [1, 2, 3, 4]);
  assert.deepEqual(swingNames(f), ['slash1', 'slash2', 'slash3', 'slash4']);
  idle(f);
  assert.equal(g.motion.draw, 0);
  return { levels, anims, contacts: f.impacts };
});
await run('normal / early tap drops, expired combo restarts', (f) => {
  const { io, tick } = f;
  io.tap('attack');
  tick(3);
  io.tap('attack');
  tick(70);
  io.tap('attack');
  tick(65);
  assert.deepEqual(swingNames(f), ['slash1', 'slash1']);
  idle(f);
  return swingNames(f);
});
for (const n of [25, 26, 59, 60, 98, 99]) {
  await run('charge / release on tick ' + n, (f) => {
    const { g, io, tick } = f;
    io.el('attack').dispatch('pointerdown', 8);
    tick(n);
    const stage = g.chargeStage,
      expected = charges.filter((c) => n * step + 1e-8 >= c.at).length;
    assert.equal(stage, expected);
    assert.equal(f.impacts.length, 0);
    io.el('attack').dispatch('pointerup', 8);
    tick(90);
    assert.deepEqual(swingNames(f), [expected ? 'heavy' : 'slash1']);
    assert.equal(f.impacts[0].power, expected);
    idle(f);
    return { stage, resolved: f.impacts[0].anim, pulses: f.cues.filter((x) => x === 'ready').length };
  });
}
await run('attack / touch owner, keyboard and pointer cancellation', (f) => {
  const { io, tick, g } = f;
  const a = io.el('attack');
  a.dispatch('pointerdown', 4);
  tick(30);
  press(io, 'KeyZ');
  a.dispatch('pointerdown', 5);
  a.dispatch('pointerup', 5);
  assert.equal(g.chargeStage, 1);
  a.dispatch('pointercancel', 4);
  a.dispatch('pointerup', 4);
  tick(55);
  assert.deepEqual(swingNames(f), []);
  idle(f);
  io.tap('attack');
  tick(52);
  assert.deepEqual(swingNames(f), ['slash1']);
  return swingNames(f);
});
await run('attack / blur drops a pending chain and charge', (f) => {
  const { io, tick, g } = f;
  io.tap('attack');
  tick(12);
  io.tap('attack');
  assert.equal(g.queue.length, 1);
  io.blur();
  tick(50);
  assert.deepEqual(swingNames(f), ['slash1']);
  io.el('attack').dispatch('pointerdown', 2);
  tick(66);
  io.blur();
  io.el('attack').dispatch('pointerup', 2);
  tick(85);
  assert.deepEqual(swingNames(f), ['slash1']);
  idle(f);
  return swingNames(f);
});
await run('plunge / ascent ignored, descent commits once on contact', (f) => {
  const { io, tick, g, anims } = f;
  io.tap('jump');
  tick(12);
  io.tap('attack');
  tick(40);
  assert(!anims.some((s) => s.startsWith('plunge')) && g.v.y < -0.75);
  io.tap('attack');
  tick(96);
  phase(anims, ['jump', 'air', 'fall', 'plungePrep', 'plunge', 'plungeLand', 'idle']);
  assert.deepEqual(swingNames(f), ['plungeLand']);
  assert(f.impacts[0].grounded);
  idle(f);
  return { anims, contacts: f.impacts };
});
await run('flight / R and press edge initiate one dive', (f) => {
  const { io, tick, g, anims } = f;
  io.tap('R');
  tick(20);
  assert(g.fly && g.air);
  io.el('attack').dispatch('pointerdown', 2);
  assert(!g.fly && g.action === 'plunge' && g.hold === -1);
  io.el('attack').dispatch('pointerup', 2);
  tick(124);
  assert.equal(f.impacts.length, 1);
  idle(f);
  return { anims, contacts: f.impacts };
});
await run('sword / ground Q Q drive, contact and support', (f) => {
  const { io, tick, g, anims } = f;
  const p = g.p.clone();
  io.tap('Q');
  tick(12);
  assert(g.canThrust);
  io.tap('Q');
  tick(98);
  assert.deepEqual(swingNames(f), ['lunge', 'thrust']);
  assert(f.impacts.every((x) => x.grounded));
  assert(horizontal(p, g.p) <= 7.31);
  idle(f);
  return { anims, movedM: pack(horizontal(p, g.p)), contacts: f.impacts };
});
await run('sword / launcher and successive air inputs', (f) => {
  const { io, tick, g, anims } = f;
  io.tap('E');
  tick(16);
  for (let i = 0; i < 3; i++) {
    io.tap('Q');
    tick(17);
  }
  tick(160);
  phase(anims, ['riser', 'chase', 'returnCut', 'wheelCut', 'plunge', 'plungeLand', 'idle']);
  assert.deepEqual(swingNames(f), ['riser', 'chase', 'returnCut', 'wheelCut', 'plungeLand']);
  assert.equal(g.airIndex, 0);
  idle(f);
  return { anims, contacts: f.impacts };
});
await run('sword / dodge cancels buffered cut and returns controls', (f) => {
  const { io, tick, g, anims } = f;
  io.tap('attack');
  tick(15);
  io.tap('attack');
  io.tap('dodge');
  tick(38);
  assert(anims.includes('dodge'));
  assert.deepEqual(swingNames(f), ['slash1']);
  assert.equal(g.combo, 0);
  io.tap('attack');
  tick(50);
  assert.deepEqual(swingNames(f), ['slash1', 'slash1']);
  idle(f);
  return anims;
});
await run('sword / real enemy hit breaks charge, no ghost heavy', (f) => {
  const { io, tick, g, anims } = f;
  io.el('attack').dispatch('pointerdown', 7);
  tick(37);
  assert.equal(g.chargeStage, 1);
  const foe = g.foes[0];
  foe.root.position.copy(g.p).add(new V(0, 0.85, -0.94));
  foe.home.copy(foe.root.position);
  tick();
  assert.equal(g.anim, 'hit');
  assert(g.health < 100);
  io.el('attack').dispatch('pointerup', 7);
  tick(60);
  assert.deepEqual(swingNames(f), []);
  phase(anims, ['charge', 'hit', 'recover', 'idle']);
  idle(f);
  io.tap('attack');
  tick(45);
  assert.deepEqual(swingNames(f), ['slash1']);
  return anims;
});
await run('mode / sword to exploration to sword', (f) => {
  const { io, tick, g, anims } = f;
  io.el('attack').dispatch('pointerdown', 7);
  tick(29);
  io.el('c03-skill-mode').onclick();
  io.el('attack').dispatch('pointerup', 7);
  tick(5);
  assert(!g.courtSkills);
  assert.equal(g.hold, -1);
  io.tap('Q');
  tick(155);
  assert(anims.includes('frost'));
  assert.deepEqual(swingNames(f), ['frost']);
  io.el('c03-skill-mode').onclick();
  assert(g.courtSkills);
  io.tap('Q');
  tick(75);
  assert.deepEqual(swingNames(f), ['frost', 'lunge']);
  idle(f);
  return anims;
});
await run('camera / shoulder view and close-wall self hide preserve yaw', (f) => {
  const { g, io, phys } = f;
  function drag(dx) {
    io.canvas.dispatch('pointerdown', 5, 100, 80);
    io.canvas.dispatch('pointermove', 5, 100 + dx, 80);
    io.canvas.dispatch('pointerup', 5, 100 + dx, 80);
    io.follow(step);
    return io.camera.getWorldDirection(new V()).x;
  }
  const heroYaw = g.yaw;
  io.follow(step);
  assert(io.camera.layers.isEnabled(1));
  const third = drag(20);
  drag(-20);
  const w = phys.box(g.p.x, g.p.y + 1.46, g.p.z + 0.82, 8, 3, 0.25);
  phys.world.updateSceneQueries();
  io.follow(step);
  assert(!io.camera.layers.isEnabled(1));
  const close = drag(20);
  assert(third > 0 && close > 0);
  assert(Math.abs(close - third) < 0.01);
  assert.equal(g.yaw, heroYaw);
  phys.world.removeCollider(w, false);
  phys.world.updateSceneQueries();
  io.follow(step);
  assert(io.camera.layers.isEnabled(1));
  return { thirdRight: pack(third), autoCloseRight: pack(close), manualFirstPerson: false };
});
await run('seat / clear held charge, touch mask, stand on supported floor', (f) => {
  const { g, io, tick, seat } = f;
  io.el('attack').dispatch('pointerdown', 7);
  tick(29);
  assert.equal(g.chargeStage, 1);
  enter(f);
  io.el('attack').dispatch('pointerup', 7);
  io.tap('Q');
  io.tap('jump');
  io.stick(0, 1);
  io.tap('attack');
  tick(7);
  assert.equal(g.queue.length, 0);
  assert.equal(g.hold, -1);
  assert.equal(io.read().stickY, 0);
  leave(f);
  tick(50);
  assert.deepEqual(swingNames(f), []);
  idle(f);
  io.tap('attack');
  tick(55);
  assert.deepEqual(swingNames(f), ['slash1']);
  return { phase: seat.view().phase, contacts: swingNames(f) };
});
await run('seat / disabled bench cannot eject through a blocked stand', (f) => {
  const { bench, seat, phys, tick } = f;
  enter(f);
  assert(seat.stand());
  tick(10);
  bench.standingClear = false;
  tick(20);
  assert.equal(seat.view().phase, 'seated');
  assert(!phys.capsule.isEnabled());
  bench.standingClear = true;
  leave(f);
  tick(20);
  idle(f);
});
await run('seat / keyboard commands during occupied interval are discarded', (f, r) => {
  const { io, g, tick } = f;
  enter(f);
  for (const k of ['KeyQ', 'KeyE', 'KeyR', 'KeyZ', 'Space']) press(io, k);
  tick(3);
  r.queued = g.queue.map((x) => x.code);
  r.hold = g.hold;
  leave(f);
  tick(48);
  r.after = swingNames(f);
  assert.deepEqual(r.queued, [], 'foot queue accepted commands while seated');
  assert.deepEqual(r.after, []);
  idle(f);
});
await run('seat / stand transition rejects keyboard skill without replay', (f, r) => {
  const { io, g, tick, seat } = f;
  enter(f);
  assert(seat.stand());
  tick(9);
  press(io, 'KeyQ');
  r.queued = g.queue.map((x) => x.code);
  tick(78);
  r.after = swingNames(f);
  assert.deepEqual(r.queued, [], 'Q accepted while standing up');
  assert.deepEqual(r.after, []);
  idle(f);
});
await run('seat / held movement across stand waits for fresh press', (f, r) => {
  const { io, g, tick, seat } = f;
  enter(f);
  assert(seat.stand());
  tick(14);
  io.keyboard('KeyW', true);
  tick(12);
  const p = g.p.clone();
  tick(36);
  r.unrequestedM = pack(horizontal(p, g.p));
  io.keyboard('KeyW', false);
  tick(21);
  assert(r.unrequestedM < 0.002, 'held seat input moved the actor without a fresh press');
  io.keyboard('KeyW', true);
  tick(22);
  assert(horizontal(p, g.p) > 0.5);
});
await run('train / mounted command ownership survives player masks', (f) => {
  const { io, g, service } = f;
  const commands = [];
  service.active = true;
  service.intent.press = (owner, sign) => commands.push([owner, sign]);
  service.intent.release = (owner) => commands.push([owner, 0]);
  service.exit = () => commands.push(['exit']);
  for (const k of ['KeyW', 'ArrowDown', 'KeyQ', 'KeyE', 'KeyR', 'KeyZ', 'KeyX', 'Space', 'KeyF']) press(io, k);
  assert.deepEqual(commands, [['k:KeyW', 1], ['k:KeyW', 0], ['k:ArrowDown', -1], ['k:ArrowDown', 0], ['exit']]);
  assert.equal(g.queue.length, 0);
  assert.equal(g.hold, -1);
  assert.equal(io.read().keys.length, 0);
  return commands;
});
await run('plunge / early descent command before fall animation', (f) => {
  const { io, tick, g, anims } = f;
  io.tap('jump');
  tick(48);
  assert(g.v.y < -0.75 && g.anim === 'air');
  io.tap('attack');
  tick(94);
  phase(anims, ['jump', 'air', 'plungePrep', 'plunge', 'plungeLand', 'idle']);
  assert.deepEqual(swingNames(f), ['plungeLand']);
  assert(f.impacts[0].grounded);
  idle(f);
  return { anims, contacts: f.impacts };
});
await run('touch / run owner survives extra pointer release', (f, r) => {
  const { io, tick, g } = f;
  io.stick(0, 1);
  const run = io.el('run');
  run.dispatch('pointerdown', 7);
  tick(30);
  assert.equal(g.anim, 'sprint');
  run.dispatch('pointerdown', 8);
  run.dispatch('pointerup', 8);
  tick(22);
  r.held = io.read().down;
  r.pose = g.anim;
  run.dispatch('pointerup', 7);
  tick(20);
  assert.equal(g.anim, 'run');
  assert(r.held && r.pose === 'sprint', 'extra pointer ended original sprint');
});
await run('touch / secondary jump press while held does not toggle glide', (f, r) => {
  const { io, tick, g } = f;
  const j = io.el('jump');
  j.dispatch('pointerdown', 5);
  tick(9);
  j.dispatch('pointerdown', 7);
  j.dispatch('pointerup', 7);
  tick(19);
  r.up = io.read().up;
  r.glide = g.glide;
  r.anim = g.anim;
  j.dispatch('pointerup', 5);
  assert(!io.read().up);
  assert(r.up && !r.glide, 'duplicate press consumed another jump command');
  j.dispatch('pointerdown', 6);
  tick(2);
  assert(g.glide, 'fresh intentional second press must still glide');
});
await run('touch / stale lost capture after blur leaves replacement hold active', (f, r) => {
  const { io } = f;
  const run = io.el('run'),
    j = io.el('jump');
  run.dispatch('pointerdown', 2);
  j.dispatch('pointerdown', 5);
  io.blur();
  run.dispatch('pointerdown', 3);
  j.dispatch('pointerdown', 6);
  run.dispatch('lostpointercapture', 2);
  j.dispatch('lostpointercapture', 5);
  r.up = io.read().up;
  r.down = io.read().down;
  run.dispatch('pointercancel', 3);
  j.dispatch('pointercancel', 6);
  assert(!io.read().up && !io.read().down);
  assert(r.up && r.down, 'old capture cancelled replacement input');
});
await run('seat / held Z cannot turn into a charge after release', (f, r) => {
  const { io, g, tick, seat } = f;
  enter(f);
  assert(seat.stand());
  tick(12);
  io.keyboard('KeyZ', true);
  tick(52);
  r.level = g.chargeStage;
  io.keyboard('KeyZ', false);
  tick(71);
  r.after = swingNames(f);
  assert.equal(r.level, 0);
  assert.deepEqual(r.after, []);
  idle(f);
});
await run('touch / first owner release while second is captured', (f) => {
  const { io, tick } = f;
  const run = io.el('run');
  run.dispatch('pointerdown', 1);
  run.dispatch('pointerdown', 2);
  run.dispatch('pointerup', 1);
  tick(2);
  assert(!io.read().down, 'secondary contact must not take ownership');
  run.dispatch('pointerup', 2);
  assert(!io.read().down);
});
await run('attack / mouse drag cancels pending slash, fresh click resolves', (f) => {
  const { io, tick, g } = f;
  io.canvas.dispatch('pointerdown', 11, 10, 17, 'mouse');
  io.canvas.dispatch('pointermove', 11, 11, 17, 'mouse');
  assert.equal(g.hold, 0);
  io.canvas.dispatch('pointermove', 11, 20, 17, 'mouse');
  io.canvas.dispatch('pointerup', 11, 20, 17, 'mouse');
  tick(35);
  assert.deepEqual(swingNames(f), []);
  assert(g.hold === -1);
  io.canvas.dispatch('pointerdown', 13, 10, 17, 'mouse');
  io.canvas.dispatch('pointerup', 13, 10, 17, 'mouse');
  tick(40);
  assert.deepEqual(swingNames(f), ['slash1']);
  idle(f);
});
await run('camera / photo travel remains free during stationary seat', (f) => {
  const { io, tick, g } = f;
  enter(f);
  const p = g.p.clone();
  press(io, 'KeyP');
  assert(io.read().lens);
  io.follow(step);
  const from = io.camera.position.clone();
  io.keyboard('KeyW', true);
  tick(8);
  io.follow(step);
  io.keyboard('KeyW', false);
  assert(io.camera.position.distanceTo(from) > 1);
  assert(g.p.distanceTo(p) < 0.001);
  press(io, 'KeyP');
  assert(!io.read().lens);
  leave(f);
  tick(18);
  idle(f);
});
await run('pad / held axis during stand must rearm through neutral', (f, r) => {
  const { io, g, tick, seat } = f;
  const pad = {
    index: 0,
    connected: true,
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 16 }, () => ({ pressed: false })),
  };
  const before = Object.getOwnPropertyDescriptor(navigator, 'getGamepads');
  Object.defineProperty(navigator, 'getGamepads', { value: () => [pad], configurable: true });
  try {
    tick(4);
    enter(f);
    assert(seat.stand());
    tick(13);
    pad.axes[1] = -1;
    tick(13);
    const p = g.p.clone();
    tick(36);
    r.unrequestedM = pack(horizontal(p, g.p));
    pad.axes[1] = 0;
    tick(20);
    const q = g.p.clone();
    pad.axes[1] = -1;
    tick(20);
    r.freshM = pack(horizontal(q, g.p));
    assert(r.freshM > 0.5);
    assert(r.unrequestedM < 0.002, 'pad axis crossed out of rail ownership');
  } finally {
    if (before) Object.defineProperty(navigator, 'getGamepads', before);
    else delete navigator.getGamepads;
  }
});
await run('saves / synthetic v2 copy can persist without replacing original slots', (f) => {
  const store = new Map(),
    writes = [];
  const memory = {
    get length() {
      return store.size;
    },
    key: (i) => [...store.keys()][i] ?? null,
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      writes.push(k);
      store.set(k, String(v));
    },
    removeItem: () => assert.fail('unexpected delete'),
    clear: () => assert.fail('unexpected clear'),
  };
  const source = migrate({ open: [0, 1], found: [5, 20] });
  const url = 'https://appassets.androidplatform.net/index.html';
  assert(copyPrefix.includes('unified-copy-v2'));
  const seed = JSON.stringify(source);
  const old = [
    [OLD, JSON.stringify({ open: [0, 1], found: [5, 20] })],
    [ORIGINAL, 'opaque backup'],
    [RESTORE, seed],
    [SLOT, seed],
    ['windstars.u01-g-copy-v2.' + SLOT, seed],
    ['windstars.u01-g-ridge-link-copy-v2.' + SLOT, seed],
  ];
  for (const [k, v] of old) store.set(k, v);
  const stage = prepareV2Copy(memory, url);
  assert.equal(writes.length, 0);
  stage.confirm(true, [], null);
  f.io.tap('attack');
  f.tick(25);
  f.io.el('c03-skill-mode').onclick();
  enter(f);
  leave(f);
  stage.book.data.clock.elapsed = 12;
  assert(stage.book.persist());
  const again = prepareV2Copy(memory, url);
  assert.equal(again.book.data.clock.elapsed, 12);
  assert(writes.every((k) => k.startsWith(copyPrefix)));
  for (const [k, v] of old) assert.equal(store.get(k), v);
  const broken = new Map(old);
  broken.set(SLOT, 'broken');
  const baseline = writes.length;
  assert.throws(() =>
    prepareV2Copy(
      {
        ...memory,
        getItem: (k) => broken.get(k) ?? null,
        get length() {
          return broken.size;
        },
        key: (i) => [...broken.keys()][i] ?? null,
      },
      url,
    ),
  );
  assert.equal(writes.length, baseline);
  assert.equal(broken.get(SLOT), 'broken');
  return { protectedKeys: old.length, writesToOriginal: 0, invalidRejected: true, reopened: true };
});
finish();
