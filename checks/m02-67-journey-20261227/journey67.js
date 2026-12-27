  let sampleHardware,stage='approach';
  const boot67={w,game,hero,phys,rail,cap:phys.capsule,rig,io};
  const info67=report.session67={id:(await import("node:crypto")).randomUUID(),started:new Date().toISOString(),actions:[],pauses:[]};
  // Receiver permissions include !host.busy(). Check the separate physical crossbar,
  // which must remain solid even while the Tide service has exclusive control.
  const namedCross=[];
  scene.traverse(m=>{if(m.name.endsWith(".receiver-closed-crossbar"))namedCross.push(m)});
  assert.equal(namedCross.length,1);
  const bar=namedCross[0];
  const mapped=(p,size)=>{
    const found=[];
    w.intersectionsWithPoint(p,c=>{
      if(c.shapeType()===1&&new V().copy(c.translation()).distanceTo(p)<.00005&&
          new V().copy(c.halfExtents()).multiplyScalar(2).distanceTo(size)<.00005)found.push(c);
      return true;
    });
    assert(found.length<=1);return found[0];
  };
  const barSolid=mapped(bar.position,bar.scale);
  const barLive=()=>!!barSolid&&barSolid.isValid()&&barSolid.isEnabled()&&!barSolid.isSensor()&&
    barSolid===w.getCollider(barSolid.handle)&&bar.position.distanceTo(barSolid.translation())<.00005;
  assert(barLive());info67.crossbar={name:bar.name,id:idx(barSolid),p:bar.position.toArray(),size:bar.scale.toArray()};
  let originalTide;
  const tideOrigin=new V(...low.platform.center).add(new V(0,.63-low.platform.datumOffsetM,low.platform.centerOffsetM));
  const same67=()=>boot67.w===phys.world&&game===boot67.game&&phys===boot67.phys&&boot67.cap===phys.capsule&&boot67.hero===hero&&boot67.rail===rail&&boot67.rig===rig&&boot67.io===io;
  const where67=()=>({n:report.ticks,stage,step,time:game.time,live:same67(),input:io.read(),pending:structuredClone(pendingInput),
    capsule:idx(phys.capsule),legacy:keysOK(),solves:worldSteps,active:p0().active,p:game.p.toArray(),tide:inspect(),coach:q(),part,segment:report.marks?.at(-1)?.label??null});
  logControl67=(panel,k,b)=>{
    const parent=panel==='rail'?widget():elements.get("m02-unified-yard-controls");
    assert(!parent.hidden&&!b.hidden&&!b.disabled&&typeof b.onclick==='function');
    info67.actions.push({n:report.ticks,panel,k,text:b.textContent??null,hidden:!!b.hidden,disabled:!!b.disabled,offered:!parent.hidden,callback:true});
  };
  const limit67=()=>Date.parse(here('window.utc').trim());
  assert(Number.isFinite(limit67()));
  boundary67=()=>{
    if(Date.now()<limit67())return;
    checkpoint();
    const state=where67();
    const v={n:report.ticks,at:new Date().toISOString(),state,rawSHA:ledger.copy().digest('hex'),snapshotSHA:sha(JSON.stringify(state))};
    info67.pauses.push(v);saveRaw();
    flush('pause-'+info67.pauses.length+'.local.json',v);
    console.log('PAUSE67',v.n,v.rawSHA,v.state.stage);
    const wait=new Int32Array(new SharedArrayBuffer(4));
    while(!(Date.now()<limit67()))Atomics.wait(wait,0,0,400);
    assert.equal(sha(JSON.stringify(where67())),v.snapshotSHA);assert.equal(ledger.copy().digest('hex'),v.rawSHA);
    v.resume=new Date().toISOString();v.resumedSHA=sha(JSON.stringify(where67()));saveRaw();
    console.log('RESUME67',v.n,v.resumedSHA);
  };
  function observe67(record,a){
    const c=q(),b=phys.capsule,p=game.p,live=same67();
    assert(live&&!game.glide&&!game.climb&&keysOK()===8);
    const h=b.isEnabled()?ray(p.clone().addScaledVector(up,.31),down,1.55):null;
    const hit=b.isEnabled()?w.intersectionWithShape(b.translation(),b.rotation(),b.shape,undefined,undefined,b,undefined,solid):null;
    const contact=h?.collider.contactCollider(b,.35);
    assert(barLive());
    if(!originalTide&&record.n<=24)originalTide=mapped(tideOrigin,new V(2.4,.72,1.30));
    if(originalTide){
      assert(originalTide.isEnabled()&&originalTide.isValid()&&!originalTide.isSensor()&&originalTide===w.getCollider(originalTide.handle));
      if(shell)assert.equal(originalTide,shell);
      info67.tideFrom??={n:record.n,body:idx(originalTide),p:new V().copy(originalTide.translation()).toArray()};
    }
    record.link={stage,live,crossbar:barLive(),shellXYZ:originalTide?new V().copy(originalTide.translation()).toArray():null,time:game.time,layer:rail.liveLayer?.()??world.layer(p),dry:!waters.sample(p,game.time),
      gap:contact?.distance??null,hit:idx(hit),floor:idx(h?.collider),found:!!h,stand:!!h&&phys.grounded,
      coach:c?{tick:c.tick,id:c.id,body:c.body,handles:c.handles.map(x=>Math.round(x/Number.MIN_VALUE)),mine:c.mine,b:c.berth,legs:c.legs,point:c.point,hold:c.hold}:null,
      tideBody:idx(originalTide??shell)};
    if(!c)assert(status());
    if(c)assert(!status()&&(c.receiver||stage.startsWith("tide-")&&c.phase==="docked"&&c.v===0&&!c.door&&c.seat.phase==="walk"&&barLive())&&c.donor===false&&c.shaft===null);
    if(stage==='walk')assert(c&&c.phase==='docked'&&!c.door&&c.v===0&&!a.busy&&!a.calling&&b.isEnabled());
    if(stage==='tide-empty'||stage==='tide-rider')assert(c&&c.phase==='docked'&&c.v===0&&!c.door&&c.legs===3);
    if(stage==='coach'||stage==='walk'||stage==='approach')assert(a.train[0]===st.home&&a.train[1]===0);
  }
  /*COACH*/
  /*WALK*/
  report.station={high,low,st};report.route=route;report.started=info67.started;
  tick(24,4);capture('restored');
  assert(phys.grounded&&game.p.distanceTo(access)<.15&&car()[1]===st.home);
  coach();
  stage='walk';
  report.goals=[["A2",-53.75,-206,0.84],["B2",-53.75,-226.25,0.87],["C2",-54.5,-227,0.72],["D2",-60.5,-227,0.87],["E2",-65.75,-223.25,0.87],["F2",-83.25,-204,0.88],["G2",-84.5,-184.75,0.85],["Outer2",-84.2,-183.65,0.78],["Lip2",-86.46,-184.56,0.84],["Mid2",-89.564,-188.255,0.85],["High",-94.555989,-194.123511,0.82]];
  for(const g of report.goals)assert(leg66(...g),'blocked '+g[0]);
  tick(48,4);capture('ready');
  assert(phys.grounded&&game.p.distanceTo(target)<.16&&car()[1]===st.home&&!rail.busy()&&!recalling());
  const dry=feet(game.p,true);assert(dry.canStand&&dry.dry&&!dry.capObstruction);
  stage='tide-empty';
