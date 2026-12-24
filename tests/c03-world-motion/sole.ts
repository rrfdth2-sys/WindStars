// R20 sole landmarks are selected from bound skin weights, independently for each leg.
const mesh = hero.actor.getObjectByName('Liora'), sk = mesh.skeleton;
const { position, skinIndex, skinWeight } = mesh.geometry.attributes;
function candidates(s) {
  const k = sk.bones.indexOf(hero.bone('foot' + s)), points = [];
  assert(k >= 0);
  for (let i = 0; i < position.count; i++) {
    let w = 0;
    for (let j = 0; j < 4; j++) if (skinIndex.getComponent(i, j) === k) w += skinWeight.getComponent(i, j);
    if (w < .9) continue;
    const v = new V().fromBufferAttribute(position, i).applyMatrix4(mesh.bindMatrix).applyMatrix4(sk.boneInverses[k]);
    points.push({ i, w, v });
  }
  return points;
}

import { createHash as digest } from 'node:crypto';
const samples = [-1, 1].map((s) => {
  const list = candidates(s);
  const low = Math.min(...list.map((q) => q.v.y));
  const sole = list.filter((q) => q.v.y < low + .008);
  assert(sole.length > 50 && sole.every((q) => q.w >= .9));
  return { s, sole, prev: sole.map(() => new V()), next: sole.map(() => new V()) };
});
const gap = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const stats = (list) => {
  assert(list.length);
  const ordered = [...list].sort((a,b)=>a-b);
  return { n: list.length, min: pack(ordered[0]), mean: pack(list.reduce((a,b)=>a+b,0) / list.length),
    p95: pack(ordered[Math.ceil(.95 * ordered.length)-1]), max: pack(ordered.at(-1)) };
};
report.sampling = { tickHz: 60, groundY: 160, candidateVerticesPerShoe: samples.map((q) => q.sole.length),
  mask: 'foot influence >= .9, 8 mm lowest bind band', units: 'm' };
function recordSole(sample, state, active, bottom, contacts) {
  let lowest = Infinity, index = -1;
  const {s, sole, prev, next} = sample;
  for (let i=0; i<sole.length; i++) {
    const p = mesh.getVertexPosition(sole[i].i, next[i]).applyMatrix4(mesh.matrixWorld);
    if (p.y < lowest) { lowest = p.y; index = i; }
  }
  const p = hero.bone('foot'+s).getWorldPosition(new V());
  if (active) {
    bottom.push(lowest-160);
    if (state.active) {
      // Select the previous frame's lowest vertex. Follow that exact vertex,
      // even when the lowest index moves to the toe on the next frame.
      const old = prev[state.index], now = next[state.index];
      const slide = gap(old,now), ankle = gap(state.p,p);
      contacts.push({s,slide,ankle,y:lowest-160,old:old.y-160,newY:now.y-160});
    }
  }
  sample.prev = next; sample.next = prev;
  state.active = active; state.index = index; state.p = p;
}
for (const [r, sprint, angle] of [[.18,false,0],[.25,false,0],[.45,false,0],[.7,false,0],
  [.88,false,0],[1,false,0],[1,false,45],[1,false,90],[.85,true,0],[1,true,0],[1,true,45]]) {
  await run('sole / ' + r + ' / ' + (sprint ? 'boost' : 'normal') + ' / ' + angle, (f,rec) => {
    const { g, phys, io, tick } = f;
    phys.box(0,159.5,0,100,1,100);
    g.warp(0,160,24,0);
    tick(40);
    if (sprint) io.el('run').dispatch('pointerdown',5);
    const theta = angle * Math.PI / 180;
    io.stick(Math.sin(theta)*r,Math.cos(theta)*r);
    tick(48);
    const states = [{}, {}], bottom = [], contacts = [], loss = [], names = [];
    const path = digest('sha256');
    for (let j=0; j<210; j++) {
      tick();
      path.update(JSON.stringify([g.p.toArray(),g.v.toArray(),g.yaw,g.motion.phase,phys.grounded,g.anim]));
      const m = g.motion;
      if (!phys.grounded || g.air) loss.push(j);
      sequence(names,g.anim);
      for (let i=0; i<2; i++) {
        const sample = samples[i];
        const u = (m.phase + (sample.s < 0 ? .5 : 0)) % 1;
        recordSole(sample, states[i], phys.grounded && !g.air && u < m.contact, bottom, contacts);
        const knee = hero.bone('calf'+sample.s).rotation.x;
        assert(knee >= -2.35 && knee <= .16);
      }
    }
    const data = rec.result = {
      path: path.digest('hex'), names, speed: pack(g.motion.speed), unsupported: loss,
      clearance: stats(bottom), slide: stats(contacts.map(q=>q.slide)), ankle: stats(contacts.map(q=>q.ankle)),
      belowFloor10mm: bottom.filter(y=>y<-.01).length,
      aboveFloor25mm: bottom.filter(y=>y>.025).length,
      peak: contacts.slice().sort((a,b)=>b.slide-a.slide).slice(0,3),
    };
    assert(contacts.length >= 10);
    assert(data.ankle.mean < .026,'original 26 mm ankle criterion');
    assert(data.slide.mean < .01,'diagnostic 10 mm mean sole displacement');
    assert(data.belowFloor10mm === 0,'diagnostic 10 mm penetration');
  });
}
finish();
