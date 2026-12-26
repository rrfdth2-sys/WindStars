// The previous finger has completed a valid press/release. Only the next
// uncommitted hold is cancelled. Observe the real queue, pose and target HP.
const pending = g => g.queue.map(({code,level,until})=>[code,level,until]);
function cancelLater(f,h,r,kind,delay) {
  const {io,g}=f, a=io.el('attack');
  const request=g.queue[0], before=pending(g);
  assert(request && before.length===1 && g.hold<0);
  if(kind==='mouse drag'){
    io.canvas.dispatch('pointerdown',1,50,50,'mouse');
    h.advance(delay);
    io.canvas.dispatch('pointermove',1,72,54,'mouse');
    io.canvas.dispatch('pointerup',1,72,54,'mouse');
  }else{
    a.dispatch('pointerdown',8);
    assert.equal(io.read().attackOwner,8);
    h.advance(delay);
    a.dispatch(kind,8);
    a.dispatch('pointerup',8);
  }
  r.preserved=g.queue[0]===request && JSON.stringify(before)===JSON.stringify(pending(g));
  r.saved={code:request.code,level:request.level,remaining:pack(request.until-g.time)};
  assert(r.saved.remaining>0 && g.hold<0 && io.read().attackOwner===undefined);
}
for(const kind of ['pointercancel','lostpointercapture','mouse drag']){
  await run('buffered second strike / '+kind,(f,r)=>{
    const h=hits(f),{io}=f;
    io.tap('attack',6);
    h.advance(12);
    io.tap('attack',7);
    cancelLater(f,h,r,kind,3);
    h.advance(84);
    h.check(r,[['slash1',19],['slash2',24]]);
    assert(r.preserved);
  });
}
for(const [steps,level,damage] of [[26,1,57],[60,2,82],[99,3,126]]){
  await run('latched heavy / tier '+level,(f,r)=>{
    const h=hits(f,2.5), a=f.io.el('attack');
    a.dispatch('pointerdown',7);
    h.advance(steps);
    assert.equal(f.g.chargeStage,level);
    a.dispatch('pointerup',7);
    cancelLater(f,h,r,'pointercancel',0);
    h.advance(98);
    h.check(r,[['heavy',damage]]);
    assert.equal(f.impacts[0].power,level);
    assert(r.preserved);
  });
}
await run('cancel a sole hold / no attack',(f,r)=>{
  const h=hits(f), a=f.io.el('attack');
  a.dispatch('pointerdown',6);
  h.advance(66);
  a.dispatch('pointercancel',6);
  a.dispatch('pointerup',6);
  h.advance(55);
  h.check(r,[]);
});
await run('full blur while a second hold exists',(f,r)=>{
  const h=hits(f), {io}=f;
  io.tap('attack',6);
  h.advance(12);
  io.tap('attack',7);
  io.el('attack').dispatch('pointerdown',8);
  io.blur();
  io.el('attack').dispatch('pointerup',8);
  h.advance(78);
  h.check(r,[['slash1',19]]);
});

await run('control / second strike without later input',(f,r)=>{
  const h=hits(f);
  f.io.tap('attack',6);
  h.advance(12);
  f.io.tap('attack',7);
  h.advance(87);
  h.check(r,[['slash1',19],['slash2',24]]);
});
for (const [ticks,tier,damage] of [[26,1,57],[60,2,82],[99,3,126]]) {
  await run('control / tier '+tier+' without later input',(f,r)=>{
    const h=hits(f,2.5), a=f.io.el('attack');
    a.dispatch('pointerdown',7);
    h.advance(ticks);
    a.dispatch('pointerup',7);
    h.advance(98);
    h.check(r,[['heavy',damage]]);
    assert.equal(f.impacts[0].power,tier);
  });
}
await run('exploration / camera drag after touch release',(f,r)=>{
  f.g.courtSkills=false;
  const h=hits(f);
  f.io.tap('attack',6);
  h.advance(12);
  f.io.tap('attack',7);
  cancelLater(f,h,r,'mouse drag',3);
  h.advance(84);
  h.check(r,[['slash1',19],['slash2',24]]);
  assert(r.preserved);
});
await run('pad disconnect after valid touch release',(f,r)=>{
  const {io,g}=f, h=hits(f);
  const pad={connected:true,index:0,mapping:'standard',axes:[0,0,0,0],
    buttons:Array.from({length:16},()=>({pressed:false}))};
  const prev=Object.getOwnPropertyDescriptor(navigator,'getGamepads');
  Object.defineProperty(navigator,'getGamepads',{value:()=>[pad],configurable:true});
  try {
    io.tap('attack',6); h.advance(12); io.tap('attack',7);
    const old=g.queue[0], pendingAt=pending(g);
    pad.buttons[2].pressed=true;
    h.advance(2);
    assert.equal(io.read().attackOwner,'pad');
    pad.connected=false;
    h.advance();
    r.preserved=!!old && g.queue[0]===old && JSON.stringify(pendingAt)===JSON.stringify(pending(g));
    assert(g.hold<0 && io.read().attackOwner===undefined);
    h.advance(84);
    h.check(r,[['slash1',19],['slash2',24]]);
    assert(r.preserved);
  } finally {
    if(prev)Object.defineProperty(navigator,'getGamepads',prev);
    else delete navigator.getGamepads;
  }
});
await run('early tap is never resurrected',(f,r)=>{
  const h=hits(f);
  f.io.tap('attack',4); h.advance(4); f.io.tap('attack',5);
  assert.equal(f.g.queue.length,0);
  const a=f.io.el('attack');
  a.dispatch('pointerdown',6); a.dispatch('pointercancel',6);
  h.advance(94);
  h.check(r,[['slash1',19]]);
});
await run('hard cancel / direct command with no held input',(f,r)=>{
  const h=hits(f);
  f.io.tap('attack',6); h.advance(12); f.io.tap('attack',7);
  assert.equal(f.g.queue.length,1);
  f.g.press('attackCancel');
  h.advance(84);
  h.check(r,[['slash1',19]]);
});
await run('explicit reset / pending release and newer hold',(f,r)=>{
  const h=hits(f);
  f.io.tap('attack',6); h.advance(12); f.io.tap('attack',7);
  const a=f.io.el('attack');
  a.dispatch('pointerdown',8);
  assert.equal(f.g.queue.length,1);
  f.g.cancelSwordInput();
  a.dispatch('pointerup',8);
  h.advance(84);
  h.check(r,[['slash1',19]]);
});
await run('dodge still interrupts the link',(f,r)=>{
  const h=hits(f);
  f.io.tap('attack',6); h.advance(12); f.io.tap('attack',7);
  const a=f.io.el('attack');
  a.dispatch('pointerdown',8);
  h.advance(3);
  a.dispatch('pointercancel',8);
  f.io.tap('dodge',10);
  h.advance(72);
  assert(f.anims.includes('dodge'));
  h.check(r,[['slash1',19]]);
});

await run('enemy interruption cancels pending and held input',(f,r)=>{
  const {io,g,tick}=f;
  const a=io.el('attack');
  a.dispatch('pointerdown',6); tick(60); a.dispatch('pointerup',6);
  a.dispatch('pointerdown',7);
  assert(g.queue[0]?.level===2 && g.hold>=0);
  const enemy=g.foes[0];
  enemy.root.position.copy(g.p).add(new V(0,.85,-.94));
  enemy.home.copy(enemy.root.position);
  tick();
  assert.equal(g.anim,'hit');
  r.health=g.health;
  assert(g.health<100 && g.hold<0 && !g.queue.length);
  a.dispatch('pointerup',7);
  tick(45);
  assert.deepEqual(swingNames(f),[]);
  idle(f);
  io.tap('attack',9); tick(40);
  r.after=swingNames(f);
  assert.deepEqual(r.after,['slash1']);
});
await run('seat entry clears both inputs / free exit and fresh movement',(f,r)=>{
  const {io,g,tick}=f, a=io.el('attack');
  a.dispatch('pointerdown',6); tick(60); a.dispatch('pointerup',6);
  a.dispatch('pointerdown',7);
  assert(g.queue[0]?.level===2 && g.hold>=0);
  enter(f);
  a.dispatch('pointerup',7); io.tap('attack',9); io.stick(0,1);
  assert(!g.queue.length && g.hold<0 && io.read().stickY===0);
  leave(f);
  const p=g.p.clone();
  tick(30);
  r.afterStandM=pack(horizontal(g.p,p));
  assert(r.afterStandM<.01);
  assert.deepEqual(swingNames(f),[]);
  const from=g.p.clone();
  io.stick(0,1); tick(30); io.stick(0,0,'pointerup'); tick(24);
  r.freshM=pack(horizontal(g.p,from));
  assert(r.freshM>1 && g.anim==='idle');
  io.tap('attack',10); tick(48);
  r.after=swingNames(f);
  assert.deepEqual(r.after,['slash1']);
  idle(f);
});
await run('original terrain / stop and resume after a cancelled touch',(f,r)=>{
  const {io,g,tick}=f;
  const a=io.el('attack');
  const p=g.p.clone();
  io.stick(0,.54);
  a.dispatch('pointerdown',7); tick(26); a.dispatch('pointercancel',7);
  tick(12); io.stick(0,0,'pointerup'); tick(32);
  const q=g.p.clone();
  tick(60);
  r.movedM=pack(horizontal(p,q));
  r.restM=pack(horizontal(q,g.p));
  assert(r.restM<.01 && !f.impacts.length);
  idle(f);
  const start=g.p.clone();
  io.stick(0,1); tick(22); io.stick(0,0,'pointerup'); tick(28);
  r.resumedM=pack(horizontal(start,g.p));
  assert(r.resumedM>.5 && !f.impacts.length);
  idle(f);
  // Keep the original short, partially charged walk diagnostic even if
  // the fresh, full-stick movement works and the position has settled.
  assert(r.movedM>.5,'initial 38-step walk below 0.5 m');
},{worldStart:true});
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
  f.tick(12);
  f.io.tap('attack',7);
  f.io.el('attack').dispatch('pointerdown',8);
  // The public court has no mode button. Exercise the real foot reset.
  f.io.clearFootInput();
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

for(const latest of ['pointercancel','lostpointercapture']){
  await run('four taps / extra cancelled press after tap two / '+latest,(f,r)=>{
    const h=hits(f);
    f.io.tap('attack',6); h.advance(12);
    f.io.tap('attack',7);
    cancelLater(f,h,r,latest,3);
    h.advance(20);
    f.io.tap('attack',9); h.advance(24);
    f.io.tap('attack',10); h.advance(105);
    h.check(r,[['slash1',19],['slash2',24],['slash3',29],['slash4',34]]);
    assert(r.preserved && f.io.read().attackOwner===undefined);
  });
}
await run('control / four taps without later input',(f,r)=>{
  const h=hits(f);
  f.io.tap('attack',6); h.advance(12);
  f.io.tap('attack',7); h.advance(23);
  f.io.tap('attack',9); h.advance(24);
  f.io.tap('attack',10); h.advance(105);
  h.check(r,[['slash1',19],['slash2',24],['slash3',29],['slash4',34]]);
});
finish();
