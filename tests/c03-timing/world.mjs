// Loaded by the original yard host in field mode. Extra ray queries are
// read-only. No teleport during a gesture, AI edits, damage overrides or new floors.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export async function runField(ctx) {
  const {io,tick,game:g,phys,rail,report,note,V,T,step,ground,localStorage,old,copyPrefix,origin,
    prepareV2Copy,world,initial,round:q,horizontal,status} = ctx;
  const req = createRequire(resolve(process.argv[2],'package.json'));
  const R = await import(pathToFileURL(join(dirname(req.resolve('@dimforge/rapier3d-compat')),'rapier.es.js')).href);
  const cases = report.cases = [];
  const up = new V(0,1,0), down = new V(0,-1,0);
  const gaps = [34,54,54,54,45];
  const attacks = ['riser','chase','returnCut','wheelCut','plungeLand'];
  const logVec = v => [q(v.x),q(v.y),q(v.z)];
  function ray(origin,dir,range) {
    const room = phys.ray(origin,dir,range);
    const hit = phys.world.castRayAndGetNormal(new R.Ray(origin,dir),range,true,undefined,undefined,phys.capsule);
    if (!hit) { assert.equal(room,range); return {length:q(range),room:q(room)}; }
    assert(Math.abs(room-hit.timeOfImpact)<1e-4);
    const c=hit.collider;
    return {length:q(range),room:q(room),shape:R.ShapeType[c.shapeType()],
      inTerrainChunks:[...phys.chunks.values()].some(list=>list[0]?.handle===c.handle),
      fixed:!c.parent() || c.parent().isFixed(),normal:logVec(hit.normal)};
  }
  function measure(foe,args) {
    const [radius,damage,,,arc,sword]=args;
    const target=foe.root.position;
    const d=target.clone().sub(g.p);
    const h=Math.hypot(d.x,d.z);
    const dot=h?(d.x*g.look.x+d.z*g.look.z)/h:0;
    const dy=d.y-(attacks.slice(1,4).includes(g.action)?.78:0);
    const from=g.p.clone().addScaledVector(up,.85);
    const delta=target.clone().sub(from),len=delta.length();
    const sight=ray(from,delta.normalize(),len);
    const blockers=[];
    if (foe.hp<=0) blockers.push('defeated');
    if (h>radius) blockers.push('range');
    if (arc && dot<-.04) blockers.push('facing');
    if (sword && Math.abs(dy)>2.2) blockers.push('height');
    if (sword && len>.16 && sight.room<len-.13) blockers.push('occlusion');
    return {action:g.action,damage,hp:foe.hp,radius,arc,sword,grounded:phys.grounded,
      horizontal:q(h),dot:q(dot),dy:q(dy),actorYFromHome:q(g.p.y-foe.home.y),
      targetYFromHome:q(target.y-foe.home.y),targetTravel:q(horizontal(target,foe.home)),
      targetFloor:q(phys.ray(target,down,16)),sight,blockers};
  }
  let motion, at;
  function advance(n,r) {
    for(let i=0;i<n;i++) {
      tick();
      io.follow(step);
      assert(io.camera.position.toArray().every(Number.isFinite));
      assert(!rail.busy() && !rail.mounted() && !status().routeGrant && phys.capsule.isEnabled());
      assert(g.health>0);
      if(r && r.states.at(-1)?.[1]!==g.anim)r.states.push([report.ticks-at,g.anim]);
      motion.update(JSON.stringify([g.p.toArray(),g.v.toArray(),g.yaw,g.air,phys.grounded,g.anim]));
    }
  }
  function trial(name,x,y,z,deg,body) {
    const r={name,deg,ok:false,states:[]};
    cases.push(r);
    const start=report.ticks, index=report.contacts.length;
    motion=createHash('sha256');
    try {
      io.releaseControls();
      const angle=deg*Math.PI/180, dx=(angle-io.read().yaw)/.005;
      if (Math.abs(dx)>1e-8) {
        io.canvas.dispatch('pointerdown',28,0,0);
        io.canvas.dispatch('pointermove',28,dx,0);
        io.canvas.dispatch('pointerup',28,dx,0);
      }
      assert(Math.abs(io.read().yaw-angle)<1e-6);
      g.warp(x,y,z,-angle);
      advance(36);
      assert(g.courtSkills && g.anim==='idle' && phys.grounded && !g.air && !g.swim && !g.queue.length);
      at=report.ticks;
      r.startFloor=ray(g.p.clone().addScaledVector(up,.5),down,2);
      body(r);
      r.final={anim:g.anim,hp:g.health,empty:!g.queue.length && g.hold<0,grounded:phys.grounded};
      assert(r.final.empty && r.final.grounded && !g.air && g.anim==='idle' && !g.motion.spiral.active);
      if (r.hits) {
        assert.deepEqual(r.hits.map(v=>v.action),attacks);
        assert.deepEqual(r.hits.slice(0,4).map(v=>v.step),[13,29,45,67]);
        assert(r.hits.every(v=>v.lost===(v.blockers.length?0:v.damage)));
        if (r.practice) assert.deepEqual(r.hits.map(v=>v.lost),gaps,'original five-hit expectation');
        else assert(r.lost>0 && !r.practice);
      } else assert(r.movedM>.5,'initial 38-step walk below 0.5 m');
      r.ok=true;
    } catch(e) {
      r.failure=String(e.message).slice(0,220);
    } finally {
      r.steps=report.ticks-start;
      r.contacts=report.contacts.slice(index);
      r.trajectory=motion.digest('hex');
      note(name,{ok:r.ok});
    }
  }
  function combo(r,enemy) {
    const yaw=io.read().yaw, root=new T.Group();
    root.position.copy(g.p).add(new V(Math.sin(yaw)*2.3,1,-Math.cos(yaw)*2.3));
    const foe=enemy??{root,home:root.position.clone(),push:new V(),hp:500,delay:0,practice:true,metal:false};
    if (!enemy) g.foes.push(foe);
    r.practice=!!foe.practice;
    r.startHp=foe.hp;
    r.startGap=q(horizontal(foe.root.position,g.p));
    r.startFloorAtTarget=ray(foe.root.position,down,16);
    const original=g.impact;
    const hits=r.hits=[];
    g.impact=function(...args) {
      const row=measure(foe,args);
      const result=original.apply(this,args);
      hits.push({step:report.ticks-at+1,...row,lost:row.hp-foe.hp,verticalAfter:q(foe.vertical??0)});
      return result;
    };
    try {
      io.tap('E'); advance(16,r);
      for(let i=0;i<3;i++){io.tap('Q');advance(17,r);}
      advance(85,r);
    } finally {
      g.impact=original;
      if(!enemy)assert.equal(g.foes.pop(),foe);
      r.lost=r.startHp-foe.hp;
      assert.equal(r.lost,hits.reduce((n,v)=>n+v.lost,0));
    }
  }
  // Same practice fixture and input on the spawn slope and the larger
  // existing starCourt disc (11 m radius, 100 m elevation).
  for (const [place,x,y,z] of [['spawn',0,ground(0,115),115],['starCourt',130,100,-233]])
    for(const deg of [0,90,180,-90])
      trial(place+' / '+deg,x,y,z,deg,r=>combo(r));
  trial('spawn / 26 held + 12 unheld',0,ground(0,115),115,0,r=>{
    const p=g.p.clone(), a=io.el('attack'), before=report.contacts.length;
    io.stick(0,.54);a.dispatch('pointerdown',7);
    advance(26,r);
    r.at26M=q(horizontal(p,g.p));r.stage=g.chargeStage;
    a.dispatch('pointercancel',7);
    r.stickAfterCancel=q(io.read().stickY);
    advance(1,r);r.speedAt27=q(-g.v.z);
    advance(11,r);r.at38M=q(horizontal(p,g.p));
    io.stick(0,0,'pointerup');advance(32,r);
    const end=g.p.clone();r.movedM=q(horizontal(p,end));
    advance(60,r);r.restM=q(horizontal(end,g.p));
    assert.equal(r.stage,1);assert(r.restM<.01 && report.contacts.length===before);
  });
  // This original metal opponent retains its real spawn, HP, AI and movement.
  const enemy=g.foes[2];
  assert(!enemy.practice && enemy.metal && enemy.hp===95);
  const {x,z}=enemy.home;
  trial('live metal opponent / no practice flag',x,ground(x,z+4.3),z+4.3,0,r=>combo(r,enemy));
  for(const [key,value] of old)assert.equal(localStorage.getItem(key),value);
  assert(localStorage.writes.every(key=>key.startsWith(copyPrefix)));
  const restored=world.restore(prepareV2Copy(localStorage,origin).book.data.position);
  assert(restored && horizontal(restored,world.restore(initial))<.01);
  note('memory copy unchanged',{protectedKeys:old.length,copyReopened:true,privateStorageOnly:true});
  report.pass=cases.filter(r=>r.ok).length;
  report.total=cases.length;
  assert.equal(report.pass,report.total,'see independent timing diagnostics');
  report.state='PASS_NATIVE_TIMING';
}
