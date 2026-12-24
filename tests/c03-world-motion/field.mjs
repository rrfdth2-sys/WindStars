// Loaded only by yard.mjs in explicit 'field' mode. The original world and
// services remain mounted. The dummy uses the game's own practice target path.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

// Capture relative geometry before the real plunge resolution.
// This function does not move a target, change damage, or gate Adventure.impact.
function inspectLanding(g, foe, radius, arc, sword) {
  const from = g.p.clone();
  const delta = foe.root.position.clone().sub(from);
  const horizontal = Math.hypot(delta.x, delta.z);
  const vertical = Math.abs(delta.y);
  const unit = from.clone().set(0,-1,0);
  const footing = g.phys.ray(foe.root.position, unit, 16);
  from.y += .85;
  const ray = foe.root.position.clone().sub(from);
  const range = ray.length();
  const clear = range > .16 ? g.phys.ray(from,ray.divideScalar(range),range) : range;
  const q = v => +v.toFixed(6);
  return { radius, horizontal:q(horizontal), vertical:q(vertical), targetGroundBelow:q(footing),
    ray:q(range), room:q(clear), onFloor:g.phys.grounded, arc, sword, live:foe.hp>0,
    geometricLimit:horizontal>radius?'reach':sword&&vertical>2.2?'vertical':
      sword && range>.16 && clear<range-.13?'occluded':'clear' };
}

export async function runField(ctx) {
  const { io, tick, game: g, hero, phys, rail, report, note, V, T, step, ground,
    localStorage, old, copy, copyPrefix, origin, prepareV2Copy, world, initial, round, horizontal, status } = ctx;
  const track = createHash('sha256');
  const events = [];
  const isOrdered = (list, names) => {
    let j=0;
    for (const n of list) if (n===names[j]) j++;
    assert.equal(j,names.length,JSON.stringify({list,names}));
  };
  const advance = (n, sample = () => {}) => {
    for (let i=1;i<=n;i++) {
      tick();
      io.follow(step);
      assert(io.camera.position.toArray().every(Number.isFinite));
      assert(io.camera.projectionMatrix.elements.every(Number.isFinite));
      assert(!rail.busy() && !rail.mounted() && phys.capsule.isEnabled());
      assert(!status().routeGrant);
      assert(g.health>0);
      if (events.at(-1)!==g.anim)events.push(g.anim);
      track.update(JSON.stringify([g.p.toArray(),g.v.toArray(),g.yaw,g.anim,g.air,phys.grounded]));
      sample(i);
    }
  };
  const reset = (angle=0) => {
    io.releaseControls();
    const dx=(angle-io.read().yaw)/.005;
    if(Math.abs(dx)>1e-8) {
      io.canvas.dispatch('pointerdown',28,0,0);
      io.canvas.dispatch('pointermove',28,dx,0);
      io.canvas.dispatch('pointerup',28,dx,0);
    }
    assert(Math.abs(io.read().yaw-angle)<1e-6);
    g.warp(0,ground(0,115),115,-angle);
    advance(36);
    assert(phys.grounded && !g.air && !g.swim && g.anim==='idle');
    assert(g.courtSkills && !g.queue.length && g.hold<0);
    events.length=0;
  };
  const settled = () => assert(g.anim==='idle' && !g.air && phys.grounded &&
    g.hold<0 && !g.queue.length && !g.fly && !g.glide && !g.motion.spiral.active);
  const cases = report.cases = [];
  async function trial(name,fn,angle=0) {
    const rec={ name,ok:false,at:report.ticks }, from=report.contacts.length;
    cases.push(rec);
    try {
      reset(angle);
      fn(rec);
      rec.ok=true;
    } catch(e) {
      rec.failure=String(e.message).slice(0,180);
    } finally {
      rec.steps=report.ticks-rec.at;
      rec.states=events.slice();
      rec.contacts=report.contacts.slice(from);
      note(name,{ok:rec.ok});
    }
  }
  // This is a distinct ephemeral group, never a real enemy or a modified
  // world obstacle. Remove it after every case, including failed assertions.
  const practice = (rec, gap, fn) => {
    const root=new T.Group();
    const yaw=io.read().yaw;
    root.position.copy(g.p).add(new V(Math.sin(yaw)*gap,1,-Math.cos(yaw)*gap));
    const foe={root,home:root.position.clone(),push:new V(),hp:500,delay:0,practice:true,metal:false};
    g.foes.push(foe);
    const impact=g.impact;
    const hits=rec.hits=[];
    const from=report.ticks;
    g.impact=(...args)=>{
      if(g.action==='plungeLand')rec.geometry=inspectLanding(g,foe,args[0],args[4],args[5]);
      const hp=foe.hp;
      const out=impact.apply(g,args);
      hits.push({step:report.ticks-from+1,action:g.action,lost:hp-foe.hp,grounded:phys.grounded});
      return out;
    };
    try { fn(); }
    finally {
      g.impact=impact;
      assert.equal(g.foes.pop(),foe);
      rec.lost=500-foe.hp;
      assert.equal(rec.lost,hits.reduce((n,v)=>n+v.lost,0));
    }
  };
  await trial('micro right, release and residual', rec=>{
    const p=g.p.clone();
    io.stick(.18,0);
    advance(80);
    rec.moved=round(horizontal(g.p,p));
    rec.yawErrorDeg=round(Math.abs(g.yaw+Math.PI/2)*180/Math.PI);
    rec.motion=g.anim;
    io.stick(0,0,'pointerup');
    advance(30);
    const q=g.p.clone();
    advance(90);
    rec.residual=round(horizontal(g.p,q));
    assert(rec.moved>.08 && rec.yawErrorDeg<5 && rec.motion==='walk');
    assert(rec.residual<.01);
    settled();
  });
  await trial('forward then inverse and stop',rec=>{
    io.stick(0,1);
    advance(42);
    const p=g.p.clone();
    io.stick(0,-1,'pointermove');
    advance(46,i=>{
      if(g.v.z>0)rec.reversed??=i;
      if(Math.cos(g.yaw)<-Math.cos(Math.PI/36))rec.facing??=i;
    });
    rec.backM=round(g.p.z-p.z);
    io.stick(0,0,'pointerup');
    advance(48); settled();
    assert(rec.reversed<=4 && rec.facing<=20 && rec.backM>1);
    isOrdered(events,['run','turn','run','brake','idle']);
  });
  await trial('jump and one landing',rec=>{
    const y=g.p.y;
    let oldAir=false, count=0, high=0;
    io.tap('jump');
    advance(132,()=>{
      high=Math.max(high,g.p.y-y);
      if (oldAir&&!g.air) { assert(phys.grounded); count++; }
      oldAir=g.air;
    });
    rec.apexM=round(high);
    rec.landings=count;
    assert(high>2 && high<2.5 && count===1);
    isOrdered(events,['jump','air','fall','land','idle']);
    settled();
  });
  await trial('four taps on one practice target',rec=>{
    practice(rec,2,()=>{
      for(let i=0;i<184;i++){
        if ([0,23,48,75].includes(i))io.tap('attack');
        advance(1);
      }
    });
    assert.deepEqual(rec.hits.map(v=>[v.action,v.lost]),[['slash1',19],['slash2',24],['slash3',29],['slash4',34]]);
    settled();
  });
  await trial('cancel charge, recover and release',rec=>{
    practice(rec,2.5,()=>{
      const a=io.el('attack');
      a.dispatch('pointerdown',7);
      advance(65);
      assert(g.chargeStage===2);
      a.dispatch('pointercancel',7);
      a.dispatch('pointerup',7);
      advance(48);
      assert(g.hold<0 && !rec.hits.length && !g.queue.length);
      a.dispatch('pointerdown',8);
      advance(100);
      assert(g.chargeStage===3 && !rec.hits.length);
      a.dispatch('pointerup',8);
      advance(123);
    });
    assert.deepEqual(rec.hits.map(v=>[v.action,v.lost]),[['heavy',126]]);
    settled();
  });
  await trial('jump, descend and strike',rec=>{
    practice(rec,2.7,()=>{
      io.tap('jump');
      advance(52);
      assert(g.air&&g.v.y<0);
      io.tap('attack');
      advance(108);
    });
    assert.deepEqual(rec.hits.map(v=>[v.action,v.lost,v.grounded]),[['plungeLand',45,true]]);
    settled();
  });
  await trial('ground drive and follow-up',rec=>{
    practice(rec,4.1,()=>{
      io.tap('Q'); advance(12); io.tap('Q'); advance(112);
    });
    assert.deepEqual(rec.hits.map(v=>[v.action,v.lost]),[['lunge',32],['thrust',46]]);
    settled();
  });
  for(const deg of [0,90,180,-90])await trial('launch, pursuit and descent / '+deg,rec=>{
    practice(rec,2.3,()=>{
      io.tap('E'); advance(16);
      for(let j=0;j<3;j++){ io.tap('Q'); advance(17); }
      advance(171);
    });
    settled();
    assert(rec.geometry.onFloor && !rec.geometry.arc && rec.geometry.sword);
    rec.withinRule=rec.hits[4]?.lost===(rec.geometry.geometricLimit==='clear'?45:0);
    assert(rec.withinRule);
    // Preserve the initial all-five-hit expectation, even on uneven terrain.
    assert.deepEqual(rec.hits.map(v=>[v.action,v.lost]),
      [['riser',34],['chase',54],['returnCut',54],['wheelCut',54],['plungeLand',45]]);
  },deg*Math.PI/180);
  await trial('free look in original camera clearance',rec=>{
    const p=g.p.clone(), c=io.canvas;
    c.dispatch('pointerdown',28,100,80);
    c.dispatch('pointermove',28,148,80);
    advance(5);
    rec.right=round(io.camera.getWorldDirection(new V()).x);
    c.dispatch('pointermove',28,52,80);
    advance(5);
    rec.left=round(io.camera.getWorldDirection(new V()).x);
    c.dispatch('pointermove',28,100,80);
    c.dispatch('pointerup',28,100,80);
    advance(12);
    rec.drift=round(horizontal(g.p,p));
    assert(rec.right>0 && rec.left<0 && rec.drift<.01);
    settled();
  });
  report.trajectory=track.digest('hex');
  report.pass=cases.filter(c=>c.ok).length;
  report.total=cases.length;
  for (const [k,val] of old) assert.equal(localStorage.getItem(k),val);
  assert(localStorage.writes.every(k=>k.startsWith(copyPrefix)));
  const reopened=prepareV2Copy(localStorage,origin);
  assert(reopened.book.data.position);
  const restored=world.restore(reopened.book.data.position);
  const original=world.restore(initial);
  assert(restored && original && horizontal(restored,original)<.01);
  note('memory copy unchanged',{protectedKeys:old.length,copyReopened:true,privateStorageOnly:true});
  assert.equal(report.pass,report.total,'see independent field checks');
  report.state='PASS_NATIVE_FIELD';
}
