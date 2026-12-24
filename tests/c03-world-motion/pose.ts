import { createHash as createTrace } from 'node:crypto';
// Count only work performed inside Character.update. Instrumentation is restored
// before leaving each fixture. These counts are not timings or device FPS.
function probe(f, record, hz, script) {
  const { g, phys, io, rail } = f;
  const ratio = 60 / hz;
  const transforms = createTrace('sha256'),
    trajectory = createTrace('sha256');
  const values = new Float64Array(16 * rig.length);
  const bytes = Buffer.from(values.buffer);
  const stages = [],
    tracks = [],
    events = [],
    counters = {};
  const cleanup = [];
  let frames = 0,
    ticks = 0,
    active = false;
  const wrap = (o, key, name) => {
    const fn = o[key],
      own = Object.hasOwn(o, key);
    assert.equal(typeof fn, 'function');
    counters[name] = 0;
    o[key] = function (...args) {
      if (active) counters[name]++;
      return fn.apply(this, args);
    };
    cleanup.push(() => {
      if (own) o[key] = fn;
      else delete o[key];
    });
  };
  const advance = (n) => {
    for (let i = 0; i < n; i++) {
      io.simulate(step);
      ticks++;
      sequence(stages, g.anim);
      trajectory.update(
        JSON.stringify([g.p.toArray(), g.v.toArray(), g.air, g.anim, g.yaw, g.motion.phase, g.motion.draw]),
      );
      if (ticks % ratio) continue;
      rail.restoreHero();
      const p = g.p.clone();
      hero.root.position.copy(g.p);
      hero.root.rotation.y = g.yaw;
      active = true;
      try {
        hero.update(
          step * ratio,
          g.time,
          g.anim,
          Math.hypot(g.v.x, g.v.z),
          phys,
          !g.air,
          g.traversalAnim,
          g.motion,
          1,
        );
      } finally {
        active = false;
      }
      rail.draw(1);
      hero.root.updateMatrixWorld(true);
      assert(p.equals(g.p));
      frames++;
      sequence(tracks, hero.poseState);
      for (let j = 0; j < rig.length; j++) {
        const b = rig[j];
        assert(b.matrixWorld.elements.every(Number.isFinite));
        assert(Math.abs(b.quaternion.length() - 1) < 1e-4);
        values.set(b.matrixWorld.elements, 16 * j);
      }
      transforms.update(bytes);
      if (g.motion.draw === 1) {
        const grip = hero.bone('hand1').localToWorld(new V(0.002, -0.046, -0.017));
        assert(hero.bone('blade').getWorldPosition(new V()).distanceTo(grip) < 1e-5);
      }
      const weight = [...hero.clips.values()].reduce((total, c) => total + (c.isScheduled() ? c.weight : 0), 0);
      assert(Math.abs(weight - 1) < 0.01);
    }
  };
  try {
    wrap(T.Object3D.prototype, 'updateWorldMatrix', 'worldRefresh');
    wrap(T.Object3D.prototype, 'updateMatrix', 'localRefresh');
    wrap(T.Matrix4.prototype, 'multiplyMatrices', 'matrixProducts');
    wrap(T.Matrix4.prototype, 'invert', 'inversions');
    wrap(T.Vector3.prototype, 'clone', 'vectorCopies');
    wrap(phys, 'ray', 'rays');
    wrap(phys, 'surface', 'surfaces');
    wrap(phys, 'tailSweep', 'tailSweeps');
    script({ advance, io, f, g, events });
    const result = {
      hz,
      frames,
      ticks,
      stages,
      tracks,
      events,
      counters,
      matrices: frames * rig.length,
      matrices64: transforms.digest('hex'),
      motion: trajectory.digest('hex'),
      contacts: f.impacts.map((x) => x.anim),
    };
    record.result = result;
    assert(frames === Math.floor(ticks / ratio) && frames >= 10);
    assert.equal(g.chargeStage, 0);
    assert(!g.queue.length && g.hold < 0);
    return result;
  } finally {
    for (const undo of cleanup.reverse()) undo();
  }
}
const runs = {
  ground({ advance: a, io }) {
    a(60);
    io.stick(0.18);
    a(132);
    io.stick(-0.18, 0, 'pointermove');
    a(96);
    io.stick(0, 0.56, 'pointermove');
    a(96);
    io.stick(0, 1, 'pointermove');
    a(72);
    io.stick(0, -1, 'pointermove');
    a(54);
    io.stick(0, 0, 'pointerup');
    a(48);
    io.tap('jump');
    a(126);
  },
  attack({ advance: a, io }) {
    for (let i = 0; i < 180; i++) {
      if ([0, 23, 48, 75].includes(i)) io.tap('attack');
      a(1);
    }
    io.el('attack').dispatch('pointerdown', 9);
    a(102);
    io.el('attack').dispatch('pointerup', 9);
    a(120);
    io.tap('Q');
    a(12);
    io.tap('Q');
    a(126);
  },
  air({ advance: a, io }) {
    io.tap('E');
    a(16);
    for (let j = 0; j < 3; j++) {
      io.tap('Q');
      a(17);
    }
    a(161);
    io.tap('R');
    a(20);
    io.tap('attack');
    a(154);
  },
  seat({ advance: a, f, io }) {
    a(12);
    assert(f.seat.sit());
    a(66);
    assert(f.seat.view().phase === 'seated');
    assert(f.seat.stand());
    a(72);
    io.tap('attack');
    a(84);
  },
  water({ advance: a, g, io }) {
    g.warp(0, -0.69, 50, 0);
    a(144);
    assert(g.swim);
    io.stick(0, 1);
    a(120);
    io.el('run').dispatch('pointerdown', 9);
    a(84);
    io.el('run').dispatch('pointerup', 9);
    io.stick(0, 0, 'pointerup');
    io.el('jump').dispatch('pointerdown', 10);
    a(132);
    io.el('jump').dispatch('pointerup', 10);
    a(24);
  },
};
for (const hz of [60, 20, 10]) {
  for (const [name, script] of Object.entries(runs)) {
    await run(name + ' / ' + hz + ' Hz pose samples, 60 Hz simulation', (f, r) => probe(f, r, hz, script));
  }
}
finish();
