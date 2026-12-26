// R8 world with the normal input callbacks, character and physical rail owners.
// Warp only at the start of each independent fixture, never during a move.
// The first test uses a shipped opponent. No target, AI, damage or ray overrides.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

export async function runField(ctx) {
  const { io, tick, game: g, hero, phys, rail, report, note, ground, round, horizontal,
    localStorage, old, copyPrefix, origin, prepareV2Copy, world, initial, status, V, T } = ctx;
  const cases = report.cases = [];
  const a = io.el('attack');
  const degrees = a => round(Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) * 180 / Math.PI);
  let trajectory;
  function advance(n, read = () => {}) {
    for (let i = 1; i <= n; ++i) {
      tick();
      io.follow(ctx.step);
      assert(io.camera.position.toArray().every(Number.isFinite));
      assert(!rail.busy() && !rail.mounted() && !status().routeGrant && phys.capsule.isEnabled());
      assert(g.health > 0);
      trajectory.update(JSON.stringify([g.p.toArray(),g.v.toArray(),phys.relative.toArray(),phys.grounded]));
      read(i);
    }
  }
  function trial(name, test, x = 0, z = 115) {
    const r = { name, ok: false, at: report.ticks };
    cases.push(r);
    const first = report.contacts.length;
    trajectory = createHash('sha256');
    try {
      io.releaseControls();
      g.warp(x, ground(x,z), z, 0);
      advance(36);
      assert(g.courtSkills && g.anim === 'idle' && phys.grounded && !g.air && !g.swim);
      test(r);
      assert(g.anim === 'idle' && phys.grounded && !g.air && g.hold < 0 && !g.queue.length);
      r.ok = true;
    } catch (e) {
      r.failure = String(e.message).slice(0,200);
    } finally {
      r.steps = report.ticks - r.at;
      r.contacts = report.contacts.slice(first);
      r.motion = trajectory.digest('hex');
      note(name, { ok:r.ok });
    }
  }
  // Hold, then change direction without touching the camera. Observe the
  // charge, actor and actual rendered pose before auto-alignment on release.
  function turn(r, x, y, hold, n, want) {
    a.dispatch('pointerdown',7);
    advance(hold);
    assert(g.chargeStage > 0 && g.anim === 'charge');
    const p = g.p.clone();
    io.stick(x,y);
    const stick = io.read();
    r.stick = [x,y];
    r.shaped = round(Math.hypot(stick.stickX,stick.stickY));
    r.startCharge = g.chargeStage;
    r.stepsHeld = hold;
    r.yawErrorDeg = [];
    r.poseInterruptions = [];
    r.forwardSteps = 0;
    advance(n,i=>{
      assert(phys.grounded && !g.air && io.read().yaw === 0);
      if (phys.relative.x*x - phys.relative.z*y > 0) ++r.forwardSteps;
      r.yawErrorDeg.push(degrees(g.yaw - want));
      if (g.anim !== 'charge' || hero.poseState !== 'charge')
        r.poseInterruptions.push([i,g.anim,hero.poseState]);
    });
    r.deltaXZ = [round(g.p.x-p.x),round(g.p.z-p.z)];
    r.releaseTier = g.chargeStage;
    r.errorAtRelease = r.yawErrorDeg.at(-1);
    r.firstWithin5 = r.yawErrorDeg.findIndex(d=>d<=5)+1 || null;
    assert.equal(io.read().attackOwner,7);
  }
  const stop = () => io.stick(0,0,'pointerup');
  const cancel = () => a.dispatch('pointercancel',7);
  const release = () => a.dispatch('pointerup',7);
  const aligned = r => {
    assert(r.errorAtRelease <= 5, 'did not face the movement direction');
    assert.deepEqual(r.poseInterruptions,[], 'charge pose displaced by gait');
  };

  const enemy = g.foes[2];
  assert(enemy.metal && !enemy.practice && enemy.hp === 95);
  trial('live metal opponent / reverse micro-step into first charge',r=>{
    r.hpStart = enemy.hp;
    turn(r,0,-.30,28,24,Math.PI);
    const start = report.ticks;
    const impact = g.impact;
    const hits = r.hits = [];
    g.impact = function(...args) {
      const d = enemy.root.position.clone().sub(g.p);
      const distance = Math.hypot(d.x,d.z);
      const origin = g.p.clone(); origin.y += .85;
      const ray = enemy.root.position.clone().sub(origin);
      const range = ray.length(), room = phys.ray(origin,ray.normalize(),range);
      const hp = enemy.hp;
      const entry = { step:report.ticks - start + 1, action:g.action, hp,
        horizontal:round(distance), radius:args[0], vertical:round(Math.abs(d.y)),
        dot:round((g.look.x*d.x+g.look.z*d.z)/distance), ray:round(range), room:round(room),
        clear:room>=range-.13, frontArc:args[4], sword:args[5] };
      const result = impact.apply(this,args);
      hits.push({...entry, lost:hp-enemy.hp});
      return result;
    };
    try {
      release(); advance(1); stop(); advance(55);
    } finally { g.impact = impact; }
    r.hpEnd = enemy.hp;
    r.health = g.health;
    assert(r.releaseTier===1 && r.deltaXZ[1]>.01 && r.forwardSteps>12);
    assert(hits.length===1 && hits[0].clear && hits[0].frontArc && hits[0].sword);
    assert(hits[0].horizontal<=hits[0].radius && hits[0].vertical<=2.2);
    assert.deepEqual(hits.map(h=>[h.step,h.action,h.lost]),[[24,'heavy',57]]);
    assert.equal(enemy.hp,38);
    aligned(r);
  },enemy.home.x,enemy.home.z-6.3);

  // Two symmetric opponents use the existing practice path. Observe where a
  // released charge goes after the movement pointer has returned to centre.
  for (const [name,radius,want,damage] of [
    ['reverse micro-step',.30,Math.PI,[0,82]],
    ['centred within dead zone',.119,0,[82,0]],
    ['ordinary reverse',.62,Math.PI,[0,82]],
  ]) trial('second charge / '+name, r=>{
    const targets = [-1,1].map(side=>{
      const root = new T.Group();
      root.position.copy(g.p).add(new V(0,1,side*2));
      return {root,home:root.position.clone(),push:new V(),hp:500,delay:0,practice:true,metal:false};
    });
    g.foes.push(...targets);
    try {
      turn(r,0,-radius,61,24,want);
      stop(); advance(2); release(); advance(90);
      r.lostFrontBack = targets.map(t=>500-t.hp);
      assert.equal(r.releaseTier,2);
      assert.deepEqual(r.lostFrontBack,damage);
      aligned(r);
    } finally {
      for (const target of targets.reverse()) assert.equal(g.foes.pop(),target);
    }
  });

  for (const x of [-.3,.3,.54]) trial('side step during charge / '+x,r=>{
    const count=report.contacts.length;
    turn(r,x,0,28,24,-Math.sign(x)*Math.PI/2);
    cancel(); stop(); advance(48);
    r.afterCancel = { charge:g.chargeStage, queued:g.queue.length, impacts:report.contacts.length-count };
    assert.deepEqual(r.afterCancel,{charge:0,queued:0,impacts:0});
    assert(r.deltaXZ[0]*Math.sign(x)>.005);
    aligned(r);
  });
  for (const [key,value] of old) assert.equal(localStorage.getItem(key),value);
  assert(localStorage.writes.every(key=>key.startsWith(copyPrefix)));
  const reopened=prepareV2Copy(localStorage,origin);
  const restored=world.restore(reopened.book.data.position);
  assert(restored && horizontal(restored,world.restore(initial))<.01);
  note('memory copy unchanged',{protectedKeys:old.length,copyReopened:true,privateStorageOnly:true});
  report.pass=cases.filter(r=>r.ok).length;
  report.total=cases.length;
  assert.equal(report.pass,report.total,'see independent charge-turn checks');
  report.state='PASS_NATIVE_CHARGE_TURN';
}
