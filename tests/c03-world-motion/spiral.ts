// Current R20 has two terminal paths. Resolve on the planted sword for a tall dive,
// otherwise on the feet. Both must touch real support and cost the target at most once.
const launch = (f, mode, x, y, z) => {
  const { g, io, tick } = f;
  g.cd.R = 0;
  g.warp(x, y, z, 0);
  tick();
  if (mode === 'powered') {
    io.tap('R');
    tick(4);
    assert(g.air && g.fly);
  } else {
    io.tap('jump');
    tick(8);
    assert(g.air && g.glide);
  }
};
const press = ({ g, io }, id = 7) => {
  const a = io.el('attack');
  a.dispatch('pointerdown', id);
  assert(g.action === 'plunge' && !g.fly && !g.glide && g.air && g.v.y <= -15.5);
  assert(g.hold < 0 && !g.queue.length);
  a.dispatch('pointerup', id);
};
for (const [mode, height, kind, planted, expected] of [
  ['powered', 6, 'near', false, 45],
  ['powered', 6, 'wall', false, 0],
  ['powered', 14, 'near', true, 45],
  ['powered', 14, 'wall', true, 0],
  ['powered', 14, 'outside', true, 0],
  ['powered', 14, 'above', true, 0],
  ['powered', 14, 'repeat', true, 45],
  ['glide', 6, 'near', false, 45],
  ['glide', 14, 'near', true, 45],
  ['glide', 14, 'wall', true, 0],
  ['glide', 14, 'repeat', true, 45],
]) {
  await run(mode + ' / ' + height + ' m / ' + kind, (f, rec) => {
    const { g, phys, io, tick } = f;
    const foe = g.foes[0];
    foe.root.position.set(0, kind === 'above' ? 104 : 101, kind === 'outside' ? 3 : 9.3);
    foe.home.copy(foe.root.position);
    foe.root.visible = true;
    foe.hp = 500;
    foe.practice = true;
    foe.push.setScalar(0);
    if (kind === 'wall') {
      phys.box(0, 101.7, 10.9, 6, 3.4, .2);
      phys.world.updateSceneQueries();
      assert(Math.abs(phys.ray(new V(0, 100.85, 12), new V(0, 0, -1), 4) - 1) < .01);
    }
    launch(f, mode, 0, 100 + height, 12);
    const initial = g.p.y;
    const data = rec.result = { contacts: [], states: [], landingCues: 0, feetTick: null, posePins: 0,
      maxPinErrorM: 0, damage: 0, turnPeak: 0, startHeight: pack(initial - 100) };
    let n = 0;
    const old = g.impact.bind(g);
    g.impact = (...args) => {
      const hp = foe.hp;
      const result = old(...args);
      const d = g.motion.spiral;
      data.contacts.push({ tick: n, action: g.action, planted: d.planted, grounded: phys.grounded,
        lost: hp - foe.hp, clearance: pack(g.p.y - 100), pointHeight: d.planted ? pack(d.point.y - 100) : null });
      return result;
    };
    f.cues.length = 0;
    press(f);
    assert.equal(g.motion.spiral.active, planted);
    for (n = 1; n <= 162; n++) {
      if (kind === 'repeat' && n === 8) {
        io.tap('attack');
        io.tap('jump');
      }
      tick();
      const d = g.motion.spiral;
      sequence(data.states, g.anim);
      data.damage = 500 - foe.hp;
      data.turnPeak = Math.max(data.turnPeak, d.turns);
      if (phys.grounded && data.feetTick === null) data.feetTick = n;
      if (d.planted && !phys.grounded && d.release === 0) {
        const target = d.point.clone();
        target.y -= d.depth;
        const tip = hero.bone('blade').localToWorld(new V(0, 1.085, 0));
        data.posePins++;
        data.maxPinErrorM = Math.max(data.maxPinErrorM, tip.distanceTo(target));
      }
      assert(data.contacts.length <= 1 && data.damage >= 0 && data.damage <= expected);
      assert(!g.glide && !g.fly, 'wing reopened mid-dive');
      if (!data.contacts.length) assert.equal(foe.hp, 500);
    }
    data.landingCues = f.cues.filter((v) => v === 'land').length;
    assert.equal(data.contacts.length, 1);
    const hit = data.contacts[0];
    assert.equal(hit.action, planted ? 'plunge' : 'plungeLand');
    assert.equal(hit.grounded, !planted);
    assert.equal(hit.planted, planted);
    assert.equal(hit.lost, expected);
    assert.equal(data.damage, expected);
    assert.equal(data.landingCues, 1);
    assert(data.feetTick > 0 && data.states.includes('plungeLand'));
    if (planted) {
      assert(hit.tick < data.feetTick && Math.abs(hit.pointHeight) < .002 && Math.abs(hit.clearance - .99) < .022);
      assert(data.posePins > 0 && data.maxPinErrorM < 1e-5 && data.turnPeak >= 1);
    } else {
      assert.equal(hit.tick, data.feetTick);
      assert.equal(data.posePins, 0);
    }
    assert(g.anim === 'idle' && phys.grounded && g.hold < 0 && !g.queue.length && !g.motion.spiral.active);
    g.impact = old; // Keep the fresh input outside the measured dive window.
    io.tap('attack');
    tick(85);
    assert.deepEqual(f.impacts.map((x) => x.anim), [hit.action, 'slash1']);
    assert(g.anim === 'idle' && g.combo === 1 && g.hold < 0 && !g.queue.length);
    data.freshCut = f.impacts.at(-1).anim;
  });
}
await run('powered / low-clearance guard', (f) => {
  f.g.warp(0, 100.15, 12, 0);
  f.tick();
  f.io.tap('R');
  f.tick();
  assert(f.g.fly);
  f.io.tap('attack');
  assert(f.g.fly && !f.g.action.startsWith('plunge') && !f.g.queue.length && f.g.hold < 0);
  f.tick(10);
  assert(f.g.fly && !f.impacts.length);
});
await run('powered / updraft cannot recapture', (f) => {
  launch(f, 'powered', 30, 37, 7);
  const y = f.g.p.y;
  assert(f.g.lift);
  press(f);
  f.tick(12);
  assert(f.g.lift && f.g.action === 'plunge' && f.g.v.y < -15 && y - f.g.p.y > 2);
  assert(!f.g.fly && !f.g.glide && !f.g.liftGlide && !f.impacts.length);
  return { drop: pack(y - f.g.p.y) };
}, { worldStart: true });
for (const h of [10, 24]) {
  await run('powered / water entry ' + h + ' m', (f) => {
    launch(f, 'powered', 6, h, 43);
    press(f);
    f.tick(155);
    const g = f.g;
    assert(g.swim && !g.action.startsWith('plunge') && !f.impacts.length);
    assert(!g.motion.spiral.active && !g.motion.spiral.planted && !g.queue.length && g.hold < 0);
    return { swim: g.swim, damageEvents: f.impacts.length };
  }, { worldStart: true });
}
await run('powered / high flight above streamed ground', (f, rec) => {
  launch(f, 'powered', 0, ground(0, 115) + 96, 115);
  press(f);
  const result = rec.result = { steps: 0, contacts: [], feetTick: null };
  for (let n = 1; n <= 340; n++) {
    f.tick();
    if (f.phys.grounded && result.feetTick === null) result.feetTick = n;
    if (f.impacts.length > result.contacts.length) {
      const d = f.g.motion.spiral;
      result.contacts.push({ n, action: f.impacts.at(-1).anim, planted: d.planted, grounded: f.phys.grounded });
    }
    if (result.feetTick === null) result.steps++;
  }
  assert(result.steps > 135 && result.feetTick && result.contacts.length === 1);
  const hit = result.contacts[0];
  assert(hit.planted ? hit.action === 'plunge' && hit.n < result.feetTick :
    hit.action === 'plungeLand' && hit.n === result.feetTick);
  assert(f.g.anim === 'idle' && f.phys.grounded && !f.g.motion.spiral.active);
}, { worldStart: true });
finish();
