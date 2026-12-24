import { createHash as digest } from 'node:crypto';
// Fixed-step ground path. Record actual boot transforms, not only selected clips.
const foot = (s) => hero.bone('foot' + s).getWorldPosition(new V());
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const unsigned = (x) => Math.abs(Math.atan2(Math.sin(x), Math.cos(x)));
const degrees = (x) => pack((unsigned(x) * 180) / Math.PI);
const addTick = (sha, g) => {
  const { p, v, phys } = g;
  sha.update(JSON.stringify([p.x, p.y, p.z, v.x, v.y, v.z, g.air, phys.grounded]));
};
const thresholds = { stance: 0.026, slowFrame: 0.06 };
function strideTrial(f, rec, r, angle, sprint = false) {
  const { g, io, tick, phys } = f;
  const sign = (angle * Math.PI) / 180;
  const series = digest('sha256');
  const start = g.p.clone();
  if (sprint) io.el('run').dispatch('pointerdown', 5);
  io.stick(Math.sin(sign) * r, Math.cos(sign) * r);
  const count = r < 0.16 ? 450 : r < 0.36 ? 300 : 126;
  let slips = 0,
    contacts = 0,
    peak = 0,
    sameStep = 0,
    cycles = 0,
    frame49 = 0,
    active = 0,
    minKnee = 1e6,
    maxKnee = -1e6,
    weightError = 0;
  const lift = [0, 0],
    previous = [],
    stance = [],
    landings = [0, 0],
    stances = [0, 0];
  let lastPhase = 0;
  const previousBoot = [foot(-1), foot(1)];
  let startPeak = 0,
    stopPeak = 0;
  const updateBootPeak = (old) => {
    for (let j = 0; j < 2; j++) {
      const b = foot(j ? 1 : -1);
      old = Math.max(old, gap(b, previousBoot[j]));
      previousBoot[j] = b;
    }
    return old;
  };
  const names = [],
    loss = [];
  for (let i = 0; i < count + 48; i++) {
    tick();
    addTick(series, g);
    if (i < 48) {
      startPeak = updateBootPeak(startPeak);
      continue;
    }
    if (!phys.grounded || g.air) loss.push([i + 1, pack(g.p.y - start.y), pack(g.v.y), g.anim]);
    if (i === 48) frame49 = degrees(g.yaw + sign);
    sequence(names, g.anim);
    if (['walk', 'run', 'sprint'].includes(g.anim)) active++;
    const sum = [...hero.clips.values()].reduce((v, c) => v + (c.isScheduled() ? c.weight : 0), 0);
    weightError = Math.max(weightError, Math.abs(sum - 1));
    const m = g.motion;
    if (lastPhase > m.phase) cycles++;
    lastPhase = m.phase;
    let both = true;
    for (const [i, s] of [-1, 1].entries()) {
      const b = foot(s),
        inStance = (m.phase + (s < 0 ? 0.5 : 0)) % 1 < m.contact;
      const knee = hero.bone('calf' + s).rotation.x;
      minKnee = Math.min(knee, minKnee);
      maxKnee = Math.max(knee, maxKnee);
      if (previous[i]) {
        const d = gap(previous[i], b);
        if (!inStance && stance[i]) landings[i]++;
        if (inStance && stance[i]) {
          slips += d;
          contacts++;
          stances[i]++;
        }
        peak = Math.max(peak, d);
        both = both && d > thresholds.slowFrame;
      } else both = false;
      if (!inStance) lift[i] = Math.max(lift[i], b.y - 100);
      previous[i] = b;
      stance[i] = inStance;
    }
    if (both) sameStep++;
  }
  const pose = g.anim,
    heading = degrees(g.yaw + sign),
    travel = gap(start, g.p),
    speed = Math.hypot(g.v.x, g.v.z);
  previousBoot[0] = previous[0];
  previousBoot[1] = previous[1];
  io.stick(0, 0, 'pointerup');
  if (sprint) io.el('run').dispatch('pointerup', 5);
  for (let i = 0; i < 40; i++) {
    tick();
    stopPeak = updateBootPeak(stopPeak);
    addTick(series, g);
  }
  const stable = g.p.clone(),
    facing = g.yaw;
  for (let i = 0; i < 90; i++) {
    tick();
    addTick(series, g);
  }
  const out = {
    r,
    angle,
    sprint,
    speed: pack(speed),
    travel: pack(travel),
    tick49deg: frame49,
    endDegrees: heading,
    pose,
    names,
    walkingTicks: active,
    measuredTicks: count,
    loss,
    cycles,
    swings: landings,
    stanceTicks: stances,
    stanceMeanM: pack(slips / Math.max(1, contacts)),
    peakHorizontalStepM: pack(peak),
    startPeakM: pack(startPeak),
    stopPeakM: pack(stopPeak),
    bothOver6cm: sameStep,
    lift: lift.map(pack),
    knees: [pack(minKnee), pack(maxKnee)],
    clipWeightError: pack(weightError),
    afterReleaseM: pack(gap(stable, g.p)),
    path: series.digest('hex'),
  };
  rec.result = out;
  assert.equal(g.anim, 'idle');
  assert.equal(g.v.x, 0);
  assert.equal(g.v.z, 0);
  assert(gap(stable, g.p) < 0.002 && unsigned(g.yaw - facing) < 1e-5);
  assert(minKnee >= -2.35 && maxKnee <= 0.16 && weightError < 0.01);
  assert(contacts > 10 && slips / contacts < thresholds.stance);
  const issues = [];
  if (loss.length) issues.push('support');
  if (heading > 5 || frame49 > 5) issues.push('facing');
  if (active !== count) issues.push('gait');
  if (!landings.every((n) => n > 0)) issues.push('alternating swing');
  if (speed < 0.5 && peak > thresholds.slowFrame) issues.push('foot jump');
  assert.deepEqual(issues, []);
}
for (const [radius, angle, fast = false] of [
  [0.135, 90],
  [0.15, 0],
  [0.18, 90],
  [0.18, -90],
  [0.18, 180],
  [0.18, 0],
  [0.2, 45],
  [0.22, 0],
  [0.25, 0],
  [0.28, 90],
  [0.3, 0],
  [0.36, 0],
  [0.45, 0],
  [0.56, 0],
  [0.7, 0],
  [1, 0],
  [1, 0, true],
]) {
  await run('gait / ' + radius + ' radius, ' + angle + ' degrees' + (fast ? ', sprint' : ''), (f, rec) =>
    strideTrial(f, rec, radius, angle, fast),
  );
}
await run('gait / dead zone leaves pose and direction alone', (f) => {
  const { g, io, tick } = f,
    p = g.p.clone(),
    yaw = g.yaw,
    phase = g.motion.phase;
  for (let i = 0; i < 240; i++) {
    io.stick(0.119 * Math.cos(i * 0.23), 0.119 * Math.sin(i * 0.23), i ? 'pointermove' : 'pointerdown');
    tick();
    assert.equal(g.anim, 'idle');
    assert.equal(g.yaw, yaw);
    assert.equal(g.motion.phase, phase);
  }
  assert(gap(p, g.p) < 0.002);
  return { residualM: pack(gap(p, g.p)), phase: pack(g.motion.phase) };
});
await run('gait / small input reverses and releases while grounded', (f, rec) => {
  const { io, g, tick } = f;
  io.stick(0, 0.18);
  tick(96);
  const last = [foot(-1), foot(1)];
  let peak = 0;
  let backward = 0,
    turn = 0;
  io.stick(0, -0.18, 'pointermove');
  tick(90, {
    observe: (i) => {
      for (let j = 0; j < 2; j++) {
        const b = foot(j ? 1 : -1);
        peak = Math.max(peak, gap(b, last[j]));
        last[j] = b;
      }
      if (!backward && g.v.z > 0) backward = i + 1;
      if (!turn && degrees(g.yaw - Math.PI) < 5) turn = i + 1;
    },
  });
  io.stick(0, 0, 'pointercancel');
  tick(32);
  rec.result = { velocityReversed: backward, within5deg: turn, peakFootDelta: pack(peak), post: g.anim };
  assert(backward > 0 && backward <= 5 && turn > 0 && turn <= 30);
  assert.equal(g.anim, 'idle');
});
await run('gait / wall prevents a cosmetic step in place', (f, rec) => {
  const { io, g, tick, phys } = f;
  phys.box(g.p.x + 0.65, 101, g.p.z, 0.28, 2, 6);
  phys.world.updateSceneQueries();
  io.stick(0.18);
  tick(194);
  const p = g.p.clone(),
    phase = g.motion.phase,
    yaw = g.yaw;
  tick(90);
  rec.result = {
    settledDistanceM: pack(gap(p, g.p)),
    pose: g.anim,
    phaseAdvanced: pack(Math.abs(g.motion.phase - phase)),
    turn: degrees(yaw - g.yaw),
  };
  assert.equal(g.anim, 'idle');
  assert(gap(p, g.p) < 0.005 && Math.abs(g.motion.phase - phase) < 0.001);
});
finish();
