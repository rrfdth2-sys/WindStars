// Paired hit/miss controls on an isolated native floor or original streamed ground. No edits to
// Adventure, assistance, damage, displacements, contact frames or collision.
const hits = (f, forward = 2, { x = 0, y = 1, practice = true, wall = false, hp = 500 } = {}) => {
  const { g, phys, tick } = f,
    foe = g.foes[0];
  const origin = g.p.clone();
  foe.root.position.copy(origin).add(new V(x, y, -forward));
  foe.home.copy(foe.root.position);
  foe.root.visible = true;
  foe.hp = hp;
  foe.delay = 0;
  foe.push.set(0, 0, 0);
  foe.practice = practice;
  if (wall) {
    phys.box(origin.x, origin.y + 1.7, origin.z - 1, 6, 3.4, 0.2);
    phys.world.updateSceneQueries();
    const p = origin.clone().add(new V(0, 0.85, 0));
    assert(Math.abs(phys.ray(p, new V(0, 0, -1), 4) - 0.9) < 0.01, 'missing wall');
  }
  const log = [],
    base = g.impact.bind(g);
  let steps = 0,
    maxY = 0;
  g.impact = (...args) => {
    const before = foe.hp;
    const result = base(...args);
    log.push({ tick: steps, action: g.action, damage: before - foe.hp, grounded: phys.grounded });
    return result;
  };
  const advance = (n = 1) => {
    for (let i = 0; i < n; i++) {
      steps++;
      tick();
      maxY = Math.max(maxY, foe.root.position.y - foe.home.y);
      assert(Number.isFinite(foe.hp) && foe.root.position.toArray().every(Number.isFinite));
      if (wall) assert(g.p.z > origin.z - 0.9, 'capsule crossed the wall');
    }
  };
  const read = () => ({
    log,
    lost: hp - foe.hp,
    playerMoved: pack(Math.hypot(g.p.x - origin.x, g.p.z - origin.z)),
    lift: pack(maxY),
  });
  function check(record, expected) {
    const data = read();
    record.result = data;
    assert.deepEqual(
      log.map((q) => [q.action, q.damage]),
      expected,
    );
    assert.equal(
      data.lost,
      expected.reduce((sum, q) => sum + q[1], 0),
    );
    assert.equal(g.anim, 'idle');
    assert.equal(g.queue.length, 0);
    assert.equal(g.hold, -1);
    assert(g.strike <= 0 && phys.grounded && phys.capsule.isEnabled());
    return data;
  }
  return { advance, check, read, foe };
};
const combo = (io, h) => {
  for (let j = 0; j < 180; j++) {
    if ([0, 23, 48, 75].includes(j)) io.tap('attack');
    h.advance();
  }
};
for (const [label, forward, props, expected] of [
  ['in front', 2, {}, [19, 24, 29, 34]],
  ['behind the actor', -2, {}, [0, 0, 0, 0]],
  ['beyond reach', 8, {}, [0, 0, 0, 0]],
  ['above the arc', 2, { y: 4.25 }, [0, 0, 0, 0]],
  ['behind solid wall', 2, { wall: true }, [0, 0, 0, 0]],
]) {
  await run('normal / four hits against one target / ' + label, (f, record) => {
    const h = hits(f, forward, props);
    combo(f.io, h);
    return h.check(
      record,
      expected.map((damage, j) => ['slash' + (j + 1), damage]),
    );
  });
}
for (const [n, level, damage] of [
  [26, 1, 57],
  [60, 2, 82],
  [99, 3, 126],
]) {
  for (const [label, forward, wall, want] of [
    ['in front', 3, false, damage],
    ['behind actor', -3, false, level === 3 ? damage : 0],
    ['occluded', 3, true, 0],
    ['outside', 8, false, 0],
  ]) {
    await run('charge ' + level + ' / ' + label, (f, rec) => {
      const h = hits(f, forward, { wall });
      const a = f.io.el('attack');
      a.dispatch('pointerdown', 7);
      h.advance(n);
      assert.equal(f.g.chargeStage, level);
      assert.equal(h.read().lost, 0);
      a.dispatch('pointerup', 7);
      h.advance(100);
      return h.check(rec, [['heavy', want]]);
    });
  }
}
for (const wall of [false, true]) {
  await run('dive / ' + (wall ? 'occluded' : 'in range'), (f, rec) => {
    const h = hits(f, 2.7, { wall });
    f.io.tap('jump');
    h.advance(52);
    assert(f.g.air && f.g.v.y < 0);
    f.io.tap('attack');
    h.advance(112);
    const d = h.check(rec, [['plungeLand', wall ? 0 : 45]]);
    assert(d.log[0].grounded);
    return d;
  });
  await run('drive / ' + (wall ? 'occluded' : 'in range'), (f, rec) => {
    const h = hits(f, 4.1, { wall });
    f.io.tap('Q');
    h.advance(12);
    f.io.tap('Q');
    h.advance(105);
    const d = h.check(rec, [
      ['lunge', wall ? 0 : 32],
      ['thrust', wall ? 0 : 46],
    ]);
    assert(d.log.every((x) => x.grounded));
    return d;
  });
}
await run('aerial / uninterrupted practice-target chain', (f, rec) => {
  const h = hits(f, 2.3);
  f.io.tap('E');
  h.advance(16);
  for (let j = 0; j < 3; j++) {
    f.io.tap('Q');
    h.advance(17);
  }
  h.advance(160);
  const d = h.check(rec, [
    ['riser', 34],
    ['chase', 54],
    ['returnCut', 54],
    ['wheelCut', 54],
    ['plungeLand', 45],
  ]);
  assert(d.lift > 1);
  return d;
});
await run('interruption / charge cancelled then fresh cut', (f, rec) => {
  const h = hits(f, 2);
  const a = f.io.el('attack');
  a.dispatch('pointerdown', 6);
  h.advance(68);
  assert.equal(f.g.chargeStage, 2);
  a.dispatch('pointercancel', 6);
  a.dispatch('pointerup', 6);
  h.advance(90);
  assert.equal(h.read().lost, 0);
  assert.equal(h.read().log.length, 0);
  f.io.tap('attack');
  h.advance(80);
  return h.check(rec, [['slash1', 19]]);
});
// Live enemies sample ground(x,z) every tick. The artificial plane is only
// for practice targets. Let both the capsule and the AI use the real terrain.
await run(
  'interruption / real enemy breaks attack before contact',
  (f, rec) => {
    const h = hits(f, 1.1, { practice: false });
    const health = f.g.health;
    f.io.tap('attack');
    h.advance(1);
    assert(f.g.health < health && f.g.anim === 'hit');
    h.advance(21);
    assert.equal(h.read().lost, 0);
    assert.equal(h.read().log.length, 0);
    f.io.tap('attack');
    h.advance(43);
    const d = h.check(rec, [['slash1', 19]]);
    return { ...d, actorDamage: health - f.g.health };
  },
  { worldStart: true },
);
await run(
  'target removed / original AI stops taking damage at zero',
  (f, rec) => {
    const h = hits(f, 2.5, { practice: false, hp: 18 });
    combo(f.io, h);
    assert(!h.foe.root.visible);
    const d = h.check(rec, [
      ['slash1', 19],
      ['slash2', 0],
      ['slash3', 0],
      ['slash4', 0],
    ]);
    return { ...d, despawned: true };
  },
  { worldStart: true },
);
finish();
