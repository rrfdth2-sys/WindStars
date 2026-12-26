// This block runs inside the pinned C03 yard harness. Only controls drive the motion.
{
  
  const spec=JSON.parse(read(join(root,'studio/examples/m02/ridge-transfer.candidate.json')));
  const pair=JSON.parse(read(join(root,'studio/examples/m02/ridge-tide-link.candidate.json')));
  const {buildTransferSite}=await v.ssrLoadModule('/studio/forge/m02-transfer-site.ts');
  const site=buildTransferSite(spec,pair.map.runs.find(q=>q.id===spec.source.mineLead),
    '2b89badf33f4f38dc165e7f09c6733f5a3566af595e674db9384129279876090');
  const {SURFACE_PASSENGER_PROFILE}=await mod('cartography/m02-vehicle-profile');
  const {ground}=await mod('land');
  const deck=new V(...site.deck.center),along=new V(...site.deck.rail.tangent).setY(0).normalize();
  const outer=new V(-along.z,0,along.x).multiplyScalar(site.deck.side),f=outer.clone().negate();
  const r=new V(-f.z,0,f.x),heading=Math.atan2(f.x,-f.z);
  const berth=site.contract.berths.passenger.find(b=>b.zone==='platform');
  const anchor=deck.clone().addScaledVector(along,SURFACE_PASSENGER_PROFILE.cells[1].centerSM*berth.facing);
  const gate=deck.clone().addScaledVector(along,2.8);
  const point=m=>gate.clone().addScaledVector(outer,m);
  const access=point(12.8);
  access.y=ground(access.x,access.z)+.015;
  const route={station:spec.id,origin:deck.toArray(),gate:gate.toArray(),outer:outer.toArray(),
    approach:access.toArray(),anchor:anchor.toArray(),yaw:heading,width:site.deck.widthM,stationId:spec.source.originalStop};
  const vec=a=>new V(...a);
  const q=()=>readout('m02Coach');
  const pos=()=>game.p.toArray().map(round);
  const p0=()=>{
    const s=canvas.__p0SealedRead(),g=canvas.__p0Guard53();
    assert(s.total===7784&&s.buffers.length===2&&s.buffers.every(Boolean)&&g.vehicles===5&&g.lifts===2);
    if(s.fallback)assert.equal(s.active,7784);
    return {active:s.active,steps:s.steps,controllers:s.controllers,fallback:s.fallback,reason:g.reason};
  };
  const mark=(label,extra={})=>note(label,{position:pos(),grounded:phys.grounded,...extra,p0:p0()});
  const released=()=>io.stick(0,0,'pointerup');
  const key=(code,down)=>io.keyboard(code,down);
  const tapKey=code=>{key(code,true);key(code,false)};
  const push=(direction,strength)=>{
    const y=io.read().yaw,dx=direction.x*Math.cos(y)+direction.z*Math.sin(y),dz=direction.x*Math.sin(y)-direction.z*Math.cos(y);
    io.stick(dx*strength,dz*strength);
  };
  const stepUntil=(label,pred,limit,pose=6)=>{
    for(let i=0;i<limit;i++){tick(1,pose);if(pred())return}
    throw Error('timeout '+label+' '+JSON.stringify({tick:report.ticks,p:pos(),ground:phys.grounded,
      phase:q()?.phase,seat:q()?.seat?.phase,anim:game.anim}));
  };
  let last=game.p.clone(),walkM=0,maxStep=0,maxVertical=0;
  const motions=[],liveSteps={calling:0,outbound:0,inbound:0},metres={calling:0,outbound:0,inbound:0};
  let prior=null,handles,mine,peakBody=0,lockedTicks=0,blockedCommands=0,airTicks=0,climbTicks=0;
  const trace=createHash('sha256'),travelTrace=createHash('sha256');
  const watch=q=>{
    assert(q.same&&q.receiver&&!q.donor&&q.shaft===null&&!q.travel.lastFault,'custody or receiver');
    assert(q.id===site.contract.vehicles.passenger&&q.tick===report.ticks);
    if(!handles){handles=q.handles;mine=q.mine}
    assert.deepEqual(q.handles,handles);assert.deepEqual(q.mine,mine);
    if(q.hold)assert(lane==='brake'&&q.hold==='user-stop',q.hold);
    if(q.door)assert(q.fixed&&q.v===0&&q.phase==='docked');
    if(q.v>0)assert(!q.fixed&&!q.door);
    if(['outbound','inbound','east'].includes(q.phase)){
      assert(q.lock&&!q.seat.capsule&&!q.door&&q.seat.phase==='seated'&&q.point==='through');
      lockedTicks++;
    }
    if(q.seat.phase!=='walk')blockedCommands=Math.max(blockedCommands,q.queued);
    if(prior){
      const ds=q.s-prior.s,db=new V().copy(q.body).distanceTo(new V().copy(prior.body));
      assert(ds>=0&&ds<.041&&db<=.07,'noncontinuous body');
      peakBody=Math.max(peakBody,db);
      if(ds>0){
        const phase=q.phase in liveSteps?q.phase:prior.phase;
        assert(phase in liveSteps);liveSteps[phase]++;metres[phase]+=ds;
      }
    }
    if(motions.at(-1)!==q.phase)motions.push(q.phase);
    travelTrace.update(JSON.stringify([q.tick,q.phase,q.s,q.v,q.body,q.seat,q.door,q.lock,q.receiver,q.queued])+'\n');
    prior=q;
  };
  observe=()=>{
    const a=q();if(a)watch(a);
    const d=game.p.distanceTo(last);maxStep=Math.max(maxStep,d);maxVertical=Math.max(maxVertical,Math.abs(game.p.y-last.y));
    if(!game.fly&&!rail.busy()&&!(a?.seat.phase==='stand'))walkM+=horizontal(last,game.p);
    if(!phys.grounded&&!rail.busy())airTicks++;
    if(game.climb){
      climbTicks++;
      const events=report.climbObservations??=[];
      if(events.length<8)events.push({tick:report.ticks,position:pos(),vy:round(game.v.y),wall:phys.wall,
        grounded:phys.grounded,deckM:round(horizontal(game.p,deck))});
    }
    assert(d<.8,'unexpected jump in position '+d);
    trace.update(JSON.stringify([report.ticks,...game.p.toArray(),game.anim,phys.grounded,game.climb,game.fly])+'\n');
    last.copy(game.p);
    if(report.ticks%300===0)console.error('tick',report.ticks,pos(),a?.phase??'world',game.anim);
  };
  function walk(label,to,tolerance=.064){
    const dist=()=>horizontal(to,game.p);
    let attempts=0;
    while(dist()>tolerance&&attempts++<5){
      const dir=to.clone().sub(game.p).setY(0).normalize(),d=dist();
      const strength=Math.min(.76,Math.max(.24,.21+.23*d));
      const margin=Math.min(d*.26,(strength-.12)*.27);
      push(dir,strength);
      try{stepUntil(label,()=>to.clone().sub(game.p).dot(dir)<=margin,Math.max(100,Math.ceil(d*135)),6)}
      finally{released()}
      tick(18,6);
    }
    assert(dist()<=tolerance&&phys.grounded,label+' residual '+dist());
    mark(label,{error:round(dist())});
  }
  const keysOK=()=>{
    for(const [k,value] of old)assert.equal(localStorage.getItem(k),value,k);
    // SaveBook.persist writes the candidate's own v1 compatibility mirror after v2.
    const permitted=[copyPrefix+SLOT,copyPrefix+OLD];
    assert(localStorage.writes.every(k=>permitted.includes(k)));
    report.candidateKeys=[...new Set(localStorage.writes)];
    return old.length;
  };
  
  const verifyInitial=()=>{
    assert(panel.hidden&&button('passenger').disabled&&!q()&&!rail.busy());
    assert(phys.grounded&&!game.air);
    assert(status().mine.berth&&status().passenger.id===site.contract.vehicles.passenger);
    assert.deepEqual(status().originalStation,site.deck.center);
    return {yardHidden:panel.hidden,deckM:round(horizontal(game.p,deck)),legacyKeys:keysOK()};
  };
  tick(24,4);
  mark('restored',verifyInitial());
  report.route=route;
  if(lane==='survey'){
    assert(horizontal(game.p,new V(0,0,115))<.05);
    const position=world.locate(access,heading);
    const snapshot={...fixture,position};
    report.fixture=sha(JSON.stringify(snapshot));
    report.privateFixture=snapshot;
    assert(horizontal(access,deck)>12);
    mark('default-spawn',{next:'separate synthetic V2 approach',distance:round(horizontal(access,deck))});
  }else{
    if(lane==='spawn'){
      const {waters,pool}=await mod('cartography/water/map');
      const dry=b=>!waters.sample(b,game.time)&&!pool(b,game.time);
      await approachFromSpawn({io,game,phys,access,walk,stepUntil,push,released,tick,mark,key,tapKey,ground,V,horizontal,dry});
    }else{
      assert(horizontal(game.p,access)<.05,'nonstation V2 restore');
      assert.deepEqual(copy.book.data.stars,fixture.stars);
      assert.deepEqual(copy.book.data.visits,fixture.visits);
      save();assert(horizontal(world.restore(copy.book.data.position),access)<.05);
      assert.equal(rail.yardTransferSaveTarget(),undefined);
      mark('v2-before-station',{ordinarySave:true,unchanged:keysOK()});
    }
    const arrivalStart=report.ticks,preWalk=walkM,preClimb=climbTicks;
    walk('ramp-foot',point(4.1),.135);
    walk('outside-ramp',point(.35),.12);
    walk('at-coach-berth',anchor,.058);
    assert(!panel.hidden&&status().grounded&&button('call').disabled===false&&!button('passenger').disabled);
    assert.equal(rail.yardTransferSaveTarget(),undefined);
    mark('choose',{via:'original seven-step exterior ramp',walkedM:round(walkM-preWalk),steps:report.ticks-arrivalStart,climbTicks:climbTicks-preClimb});
    const mineStart=status().mine;
    if(lane==='mine'){
      click('call');tick(3);
      assert(button('passenger').disabled&&!q());
      stepUntil('mine arrival',()=>!button('deploy').disabled,1500);
      click('deploy');tick(6);
      assert(status().dock.open&&status().dock.physicalPlate&&!q()&&button('passenger').disabled);
      mark('original-mine-unmodified',{vehicle:mineStart.id,occupied:true});
      click('retract');tick(4);assert(!status().dock.open&&!q());
      mark('original-mine-closed',{vehicle:mineStart.id});
    }else{
      click('passenger');tick(1);
      assert(!status()&&q().phase==='calling'&&!q().door&&q().legs===0);
      const startBody=q().body;
      mark('coach-only',{coach:q().id,handles:q().handles.length,originalMine:mineStart.id});
      if(lane==='brake'){
        stepUntil('speed',()=>q().v>.45,220);
        const before=q();click('stop');tick(1);const after=q();
        assert.equal(after.hold,'user-stop');
        stepUntil('halt',()=>q().v===0,150);
        const halted=q();tick(30);assert.deepEqual(q().body,halted.body);
        assert(!q().door&&!q().legs&&!button('restart').disabled&&button('deploy').disabled);
        mark('emergency',{at:before.tick,speed:before.v,after:after.v,rest:halted.v,still:30,unchanged:keysOK()});
      }else{
        stepUntil('empty call',()=>q().phase==='docked'&&q().legs===1,1100);
        const arrived=q(),carAtDock=arrived.body;
        assert(arrived.v===0&&arrived.brake==='brake'&&arrived.berth==='platform');
        assert(Math.abs(arrived.s-18.73928985)<.001);
        mark('called',{m:arrived.s});
        click('deploy');tick(4);
        const on=q();assert(on.door&&on.fixed&&on.ground);
        const edge=vec(on.edge),stand=vec(on.stand),sill=vec(on.sill);
        assert(anchor.distanceTo(vec(on.foot))<.025&&f.dot(sill.clone().sub(edge).normalize())>.999);
        const aisle=stand.clone().addScaledVector(r,-stand.clone().sub(anchor).dot(r));
        mark('opened',{stepM:round(sill.distanceTo(edge)),enabled:true});
        walk('aisle',aisle,.085);assert(q().coachFloor&&button('sit').disabled);
        const retract=(name,expectClosed)=>{
          const before=q(),w=phys.world,orig=w.intersectionWithShape,hits=[];
          const previous=Object.getOwnPropertyDescriptor(w,'intersectionWithShape');
          w.intersectionWithShape=function(...args){
            const hit=orig.apply(this,args);
            hits.push(hit===phys.capsule?'avatar':hit==null?'clear':'other');return hit;
          };
          try{click('retract')}finally{if(previous)Object.defineProperty(w,'intersectionWithShape',previous);else delete w.intersectionWithShape}
          tick(3);
          const after=q(),closed=!after.door;
          const rec={offsetM:round(edge.clone().sub(game.p).dot(f)),deck:before.deck,cabin:before.coachFloor,hits,
            refused:after.blocked-before.blocked,closed,fixed:after.fixed};
          mark(name,rec);
          assert.equal(closed,expectClosed);
          if(closed)assert(!after.fixed&&!rec.refused&&hits.join(',')==='clear,clear');
          else assert(after.fixed&&rec.refused===1&&hits.at(-1)==='avatar');
          return rec;
        };
        retract('inside-refused',false);
        walk('at-window',stand,.095);
        assert(q().coachFloor&&!button('sit').disabled);
        io.el('attack').dispatch('pointerdown',41);
        tick(31,3);
        assert(game.chargeStage===1);
        click('sit');io.el('attack').dispatch('pointerup',41);
        stepUntil('seated',()=>q().seat.phase==='seated',38,1);
        assert(!phys.capsule.isEnabled()&&rail.busy()&&game.queue.length===0&&game.hold===-1);
        const home=rail.yardTransferSaveTarget();
        assert(home&&horizontal(home,anchor)<.005&&phys.canStand(home));
        const camera=io.camera;
        camera.rotation.set(-.115,-io.read().yaw,0,'YXZ');
        assert(rail.cabinCamera.active()&&rail.cabinCamera.follow(camera)&&!camera.layers.isEnabled(1));
        assert(!button('vista').disabled&&!button('vista').hidden);
        click('vista');assert(rail.cabinCamera.follow(camera)&&camera.layers.isEnabled(1));
        click('vista');assert(rail.cabinCamera.follow(camera)&&!camera.layers.isEnabled(1));
        const commands=['KeyE','KeyQ','KeyZ','KeyR','Space','KeyX'];
        const challenge=()=>{
          for(const code of commands)tapKey(code);
          io.tap('Q');io.tap('attack');io.stick(0,1);tick(4,1);
          assert.equal(game.queue.length,0,'queued while seated');
        };
        challenge();
        mark('seated',{commands,queue:game.queue.length,camera:['window','exterior','window'],safeReload:true,legacy:keysOK()});
        click('depart');
        stepUntil('outbound',()=>q().phase==='outbound'&&q().v>.1,150);
        assert(button('stand').disabled&&q().lock&&!q().door);
        save();assert.deepEqual(copy.book.data.position,world.locate(home,io.read().yaw));
        stepUntil('east',()=>q().phase==='east',1400);
        assert(q().v===0&&q().lock&&q().legs===2&&q().berth==='surface'&&button('stand').disabled&&button('deploy').disabled);
        assert(new V().copy(q().body).distanceTo(new V().copy(startBody))<.005);
        mark('east-end',{m:q().s,locked:true,noExit:true});
        click('return');stepUntil('return',()=>q().phase==='docked'&&q().legs===3&&q().door,1500);
        assert(q().seat.phase==='seated'&&!q().lock&&q().fixed&&q().v===0);
        assert(new V().copy(q().body).distanceTo(new V().copy(carAtDock))<.004);
        challenge();
        mark('back-same-train',{m:q().s,queue:game.queue.length});
        click('stand');tick(10);
        key('KeyW',true);tapKey('KeyQ');
        stepUntil('stand',()=>q().seat.phase==='walk'&&!rail.busy(),28,1);
        const start=game.p.clone(),from=report.ticks;
        let drift=0;
        for(let n=0;n<40;n++){tick(1);drift=Math.max(drift,horizontal(start,game.p))}
        key('KeyW',false);released();
        mark('stand-40',{from,driftM:round(drift),queue:blockedCommands,actions:report.contacts.slice()});
        assert(drift<.005&&blockedCommands===0&&phys.grounded&&phys.capsule.isEnabled()&&q().coachFloor);
        assert.deepEqual(report.contacts,[]);
        walk('door-line',aisle,.065);
        walk('edge',edge.clone().addScaledVector(f,-.18),.062);
        assert(q().deck&&phys.grounded&&!q().coachFloor);
        const blocked=retract('plate-refused',false);
        assert.deepEqual(blocked.hits,['avatar']);
        walk('safe',edge.clone().addScaledVector(f,-.92),.075);
        const ok=retract('plate-clear',true);
        assert(ok.offsetM>blocked.offsetM+.4);
        assert.equal(rail.yardTransferSaveTarget(),undefined);
        click('deploy');tick(4);assert(q().door&&q().fixed&&q().same);
        walk('return-aisle',aisle,.07);assert(q().coachFloor);
        walk('return-window',stand,.085);assert(!button('sit').disabled);
        mark('same-car-reentry',{m:q().s,enabled:true});
        walk('exit-aisle',aisle,.065);
        walk('dry-deck',edge.clone().addScaledVector(f,-.92),.07);
        retract('sealed-again',true);
        walk('deck-to-ramp',point(.35),.13);walk('ramp-out',point(4.1),.13);
        walk('world-out',access,.16);assert.equal(rail.yardTransferSaveTarget(),undefined);
        assert(elements.get('m02-unified-yard-controls').hidden&&!rail.busy());
        save();const reopened=prepareV2Copy(localStorage,origin),restored=world.restore(reopened.book.data.position);
        assert(restored&&horizontal(restored,game.p)<.01&&phys.canStand(restored));
        mark('ordinary-reload',{reopened:true,saves,legacy:keysOK()});
        report.trips={metres,liveSteps,totalM:q().s,occupiedM:metres.outbound+metres.inbound,peakBody,
          peakGap:q().peakGap,lockedTicks,motions,handleCount:handles.length,same:true,unchangedMine:true};
        for(const m of Object.values(metres))assert(Math.abs(m-18.73928985)<.001);
        assert(q().peakGap<.001&&q().travel.maxStepM<=.07&&q().travel.maxRemapM<.002);
      }
    }
  }
  report.path={walkM:round(walkM),maxStepM:round(maxStep),maxVerticalM:round(maxVertical),airTicks,climbTicks,
    noRescueWarp:true,worldSteps,trace:trace.digest('hex'),coachTrace:travelTrace.digest('hex')};
  report.state='PASS_'+lane.toUpperCase();
}

// From the untouched default spawn. Use only normal R/Space/Shift and the existing stick.
// The avatar lands and recharges between flights. Terrain and collisions stay authoritative.
async function approachFromSpawn({io,game,phys,access,walk,stepUntil,push,released,tick,mark,key,tapKey,ground,V,horizontal,dry}){
  const p=game.p,origin=p.clone(),line=access.clone().sub(origin).setY(0);
  // Pick a dry, nearly level waypoint on the original terrain. A geometric
  // midpoint alone can be under the lake, where R cannot cancel flight.
  const center=origin.clone().addScaledVector(line,.5),options=[];
  for(let x=-66;x<=66;x+=3)for(let z=-42;z<=42;z+=3){
    const b=center.clone().add(new V(x,0,z));b.y=ground(b.x,b.z);
    if(b.y<3||b.y>57||horizontal(b,access)>215||horizontal(b,origin)>215)continue;
    const rim=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]
       .map(([dx,dz])=>ground(b.x+dx*3,b.z+dz*3));
    const slope=Math.max(...rim.map(h=>Math.abs(h-b.y)))/3;
    if(slope>.30||Math.min(...rim)<2.5)continue;
    options.push({b,score:slope*20+Math.hypot(x,z)*.035});
  }
  const stop=options.sort((a,b)=>a.score-b.score).find(t=>dry(t.b));
  assert(stop&&dry(access),'dry world waypoints required');
  const landings=[stop.b,access];
  for(const [index,target] of landings.entries()){
    stepUntil('wing ready',()=>game.wing>.998&&!game.air&&!game.fly&&!game.swim&&phys.grounded,1350,20);
    const before=p.clone(),height=Math.min(115,Math.max(62,target.y+19,before.y+22));
    mark('flight-start-'+index,{target:target.toArray(),wing:game.wing});
    tapKey('KeyR');tick(2);
    assert(game.fly,'flight not available');
    key('Space',true);push(target.clone().sub(p).setY(0).normalize(),1);
    let climbing=true,diving=false;
    for(let i=0;i<1080&&game.fly;i+=3){
      const remaining=horizontal(p,target);
      if(climbing&&p.y>=height-2.3){key('Space',false);climbing=false}
      if(!diving&&!climbing&&remaining<Math.max(8,(p.y-target.y-6))){key('ShiftLeft',true);diving=true}
      const vel=target.clone().sub(p).setY(0).multiplyScalar(1.32);
      vel.x-=game.v.x*.21;vel.z-=game.v.z*.21;
      const gain=Math.min(1,.13+.87*vel.length()/11);
      vel.normalize();io.stick(vel.x*gain,-vel.z*gain,'pointermove');
      if(remaining<.78&&p.y<target.y+4.8)break;
      tick(3,15);
    }
    key('Space',false);key('ShiftLeft',false);released();
    mark('flight-approach-'+index,{errorM:horizontal(p,target),wing:game.wing});
    if(game.fly)tapKey('KeyR');
    stepUntil('natural landing',()=>!game.fly&&!game.swim&&phys.grounded,500,15);
    tick(28,7);
    mark('flight-land-'+index,{horizontalM:horizontal(before,p),errorM:horizontal(p,target),wing:game.wing});
    assert(horizontal(p,target)<6,'flight missed original approach');
  }
  walk('original-access',access,.16);
}
