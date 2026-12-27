  const d=canvas.dataset,st=shaft,down=new V(0,-1,0),up=new V(0,1,0);
  const car=()=>readout('m02DualTrains')[2],lift=()=>readout('m02LiftRide'),sw=()=>readout('m02TideSwitch');
  const widget=()=>elements.get('m02-rail-controls'),buttonOf=name=>widget()?.querySelector('[data-m02="'+name+'"]');
  const role=()=>d.m02DualActive==='m02.ridge-tide';
  const switches=()=>nodes.filter(x=>x.dataset.m02Shaft),goals=()=>nodes.filter(x=>x.dataset.m02Destination===high.id);
  const R=(await import(pathToFileURL(es).href)).default;
  const solid=c=>c.isEnabled()&&!c.isSensor()&&c.handle!==phys.capsule.handle;
  const ray=(origin,u,m)=>w.castRayAndGetNormal(new R.Ray(origin,u),m,true,undefined,undefined,phys.capsule,undefined,solid);
  const idx=c=>c?Math.round(c.handle/Number.MIN_VALUE):null;
  const target=new V(...high.platform.center),identity=new T.Quaternion();
  const info=c=>c?{shape:c.shapeType(),id:idx(c),center:c.translation(),box:c.shapeType()===1?c.halfExtents():null,
    member:supportNames.get(c.handle)??null,enabled:c.isEnabled(),sensor:c.isSensor()}:null;
  function feet(p,full=false){
    const h=ray(p.clone().addScaledVector(up,.31),down,1.55),roof=ray(p.clone().addScaledVector(up,.1),up,4.9);
    const y=h?p.y+.31-h.timeOfImpact:null;
    if(!full)return [y,h?.normal.y??null,roof?roof.timeOfImpact+.1:null,h?.collider.shapeType()??null];
    const block=w.intersectionWithShape(p.clone().addScaledVector(up,.90),identity,phys.capsule.shape,undefined,undefined,phys.capsule,undefined,solid);
    return {p:p.toArray(),floorY:y,normal:h?.normal,gap:y===null?null:p.y-y,support:info(h?.collider),headroomM:roof?roof.timeOfImpact+.1:5,
      ceiling:info(roof?.collider),capObstruction:info(block),dry:!waters.sample(p,game.time),canStand:phys.canStand(p)};
  }
  report.trip={originStation,high,low,shaft:st,route,steps:[],clearance:[],phase:'start',started:new Date().toISOString()};
  const stats=report.trip;
  let oldTrains,segmentID='restore';
  function observeTrip(record){
    const all=readout('m02DualTrains'),cart=all[2];
    assert.equal(cart[0],'m02.ridge-tide');oldTrains??=all.slice(0,2);assert.deepEqual(oldTrains,all.slice(0,2));
    const l=lift(),z=sw(),r=role(),p=game.p;
    const extra={segment:segmentID,train:cart.slice(1),activeId:d.m02DualActive,station:r?d.m02Station:'',phase:r?d.m02RidePhase:'',serial:r?+d.m02RideRevision:null,
      l:r?l:null,turnout:r?z:null,cart:r?d.m02Cart.split(',').map(Number):null,blocked:r?d.m02Blocker:null,
      originClear:!rail.busy()?feet(p):null,layer:rail.liveLayer?.()??world.layer(p),health:game.health,canBoard:r&&d.m02CanBoard==='true',
      operator:!widget()?.hidden,coachBody:q()?.body,chunkCount:phys.chunks.size,at:readout('m02TideReverseBrake')};
    if(l&&r){assert.equal(l.id,st.id);assert(!l.movingWithPin&&l.phase!=='fault');}
    if(l&&r&&Math.abs(l.dy)>1e-9)assert(!l.pins.some(Boolean)&&l.rider&&l.deckFit&&l.brake==='brake'&&cart[2]===0);
    if(record.n%480===0)console.log("STATUS",record.n,segmentID,cart.slice(1),extra.cart,extra.blocked,record.active);
    record.transfer=extra;
    if(record.n>40000)throw Error("step budget");
  }
  function event(name){
    const t={name,n:report.ticks,p:pos(),layer:rail.liveLayer?.()??world.layer(game.p),train:car(),coach:q()?.phase,ground:phys.grounded,capsule:phys.capsule.isEnabled(),
      role:d.m02DualActive,station:role()?d.m02Station:null,phase:role()?d.m02RidePhase:null,blocker:role()?d.m02Blocker:null,goal:d.m02Target,serial:role()?+d.m02RideRevision:null,
      sig:sw(),lift:lift(),reverse:readout('m02TideReverseBrake'),proof:readout('m02TideProofs'),exit:readout('m02ShaftDismount'),
      board:role()&&d.m02CanBoard==='true',old:keysOK(),active:p0().active,enabled:!widget()?.hidden,layerSave:copy.book.data.position.layer,
      floor:!rail.busy()?feet(game.p,true):null};
    stats.steps.push(t);checkpoint();saveRaw();
    console.log('EVENT',name,t.n,t.p,t.train.slice(1),t.phase,t.station,t.lift?.phase,t.lift?.side,t.blocker,t.board,t.active);
  }
  function press(name){
    let b=name==='west'||name==='main'?switches().find(n=>n.dataset.m02Shaft===name):
      name==='high'?goals()[0]:name==='lift'?nodes.find(x=>x.dataset.m02==='lift'&&!x.hidden):buttonOf(name);
    assert(role()&&widget()&&!widget().hidden&&b&&!b.disabled&&!b.hidden&&typeof b.onclick==='function','not offered '+name);
    pendingInput.push(['rail',name]);b.click();
  }
  function advance(name,until,limit,drive){
    segmentID=name;
    if(drive)key(drive,true);
    let ok=false,stall=0;
    try{
      for(let i=0;i<limit;i++){
        tick(1,6);
        if(until()){ok=true;break;}
        if(drive&&car()[2]===0&&++stall>100)break;
        if(car()[2]!==0)stall=0;
        if(role()&&d.m02Blocker&&car()[2]===0&&i>10)break;
      }
    }finally{if(drive)key(drive,false)}
    event(name);if(!ok)throw Error('hold '+name+' '+d.m02Blocker);
  }
  const stopped=m=>Math.abs(car()[1]-m)<0.00008&&car()[2]===0;
  const arrive=id=>role()&&d.m02Station===id&&car()[2]===0;
  function onboard(name){
    press('board');advance(name,()=>rail.mounted()&&role()&&lift()?.id===st.id,50);
  }
  function getoff(name){
    press('exit');advance(name,()=>!rail.busy()&&phys.capsule.isEnabled()&&phys.grounded,45);
  }
  function moveLift(side){
    if(!lift()?.ready)advance('braked-'+side,()=>lift()?.ready,80);
    assert(lift().rider&&lift().deckFit&&lift().brake==='brake'&&stopped(st.deck));press('lift');
    advance('lift-'+side,()=>lift()?.phase==='dock'&&lift().side===side&&lift().permit,6200);
    assert(lift().pins[+(side==='high')]&&lift().gate[+(side==='high')]&&lift().align[+(side==='high')]);
  }
  const lock=side=>{const z=sw();return z?.selected===side&&z.authorized&&!z.real.moving&&z.real.locked===side&&z.real.seated===side&&z.real.proved};
  function upTrip(){
    assert(originStation==='tide'&&arrive(low.id));onboard('board-low');
    advance('lower-signal',()=>stopped(st.signal),450,'KeyW');
    tick(12,3);event('signal-brake');assert(lift().brake==='brake'&&stopped(st.signal));press('west');advance('west-lock',()=>lock('west'),450);
    advance('at-low-deck',()=>stopped(st.deck),4500,'KeyW');
    moveLift('high');tick(10,2);event('high-unlocked');
    advance('above-high-port',()=>car()[1]>st.highPort+2.21,750,'KeyW');
    press('auto');tick(1,1);press('high');
    advance('high-berth-request',()=>d.m02Target===high.id&&car()[2]===0,280);
    advance('high-stop',()=>arrive(high.id),7600,'KeyW');
    getoff('high-exit');
  }
  function downTrip(){
    assert(arrive(high.id));onboard('reboard-high');
    advance('at-high-deck',()=>stopped(st.deck),8500,'KeyS');
    moveLift('low');tick(10,2);event('low-unlocked');
    advance('reverse-stop',()=>stopped(st.signal),6000,'KeyS');
    assert(readout('m02TideReverseBrake')?.observations===1);
    tick(12,3);event('main-brake');press('main');advance('main-lock',()=>lock('main'),450);
    advance('low-stop',()=>arrive(low.id),450,'KeyS');
    getoff('low-exit');tick(12,3);event('low-steady');
  }
  function coach(){
    assert(!q()&&!rail.busy()&&phys.grounded&&(horizontal(game.p,point(4.1))<.35||horizontal(game.p,access)<.12));
    segmentID='coach';event('outside-coach');
    /*COACH*/
    event('outside-again');
  }
  function leg(label,x,z,slow=.72){
    const to=new V(x,0,z);assert(!rail.busy()&&!game.fly&&phys.capsule.isEnabled());
    assert(x>=-108&&x<=-46&&z>=-239&&z<=-167&&slow>=.22&&slow<=.92);
    const dist=()=>horizontal(to,game.p);
    segmentID=label;
    section={label,ticks:0,air:0,climb:0,wall:0,maxY:0,maxUp:0};sample.sections.push(section);
    let lastBest=dist(),idle=0;
    const limit=Math.max(120,Math.ceil(dist()*78+75));
    try{
      for(let j=0;j<limit;j++){
        const p=to.clone().sub(game.p).setY(0);if(p.length()<.10)break;
        const strength=Math.min(slow,.234+p.length()*.30);
        const dir=p.normalize(),a=io.read().yaw;
        io.stick((dir.x*Math.cos(a)+dir.z*Math.sin(a))*strength,(dir.x*Math.sin(a)-dir.z*Math.cos(a))*strength,j?'pointermove':'pointerdown');
        tick(1,4);
        if(dist()<lastBest-.01){lastBest=dist();idle=0}else idle++;
        if(idle>18||game.climb||game.swim||game.fly)break;
      }
    }finally{released()}
    tick(16,4);section=null;
    event(label);
    if(dist()>.28||!phys.grounded||game.climb){probe(x,z);return false}
    return true;
  }
  function probe(x,z){
    const u=new V(x-game.p.x,0,z-game.p.z).normalize();
    const ahead=[];
    for(let j=0;j<=25;j++){
      const d=j*.1,b=game.p.clone().addScaledVector(u,d);
      const h=ray(b.clone().addScaledVector(up,2.4),down,5);
      const rays=[.16,.34,.72,1.35,1.74].map(y=>{const r=ray(game.p.clone().addScaledVector(up,y),u,3);
        return r?[r.timeOfImpact,r.normal,info(r.collider)]:null});
      ahead.push({d,x:b.x,z:b.z,floor:h?b.y+2.4-h.timeOfImpact:null,normal:h?.normal,solid:info(h?.collider),rays:j===0?rays:undefined});
    }
    let block=w.castShape(game.p.clone().addScaledVector(up,.89),identity,u,phys.capsule.shape,0,2.5,true,undefined,undefined,phys.capsule,undefined,solid);
    const r={n:report.ticks,p:pos(),to:[x,z],high:high.platform.center,dy:target.y-game.p.y,gap:horizontal(game.p,target),
      feet:feet(game.p,true),ahead,block:block?{d:block.time_of_impact,normal:block.normal1,solid:info(block.collider)}:null};
    stats.clearance.push(r);saveRaw();console.log('PROBE',JSON.stringify([r.feet,r.block,ahead[0].rays]));
  }
  function survey(name,x0,x1,z0,z1,inc=.4){
    assert(/^[a-z0-9-]+$/.test(name)&&x0>=-115&&x1<=-42&&z0>=-243&&z1<=-150&&inc>=.1);
    const array=[];
    const chunks=new Set([...phys.chunks.values()].flat().map(c=>c.handle));
    for(let i=0;i<=(x1-x0)/inc+.001;i++)for(let j=0;j<=(z1-z0)/inc+.001;j++){
      const x=x0+i*inc,z=z0+j*inc;
      const h=ray(new V(x,42,z),down,32);if(!h)continue;
      const y=42-h.timeOfImpact,b=new V(x,y+.02,z);
      const blocked=w.intersectionWithShape(b.clone().addScaledVector(up,.91),identity,phys.capsule.shape,undefined,undefined,phys.capsule,undefined,solid);
      array.push([i,j,round(y),round(h.normal.y),h.collider.shapeType(),+!!blocked,+!!waters.sample(b,game.time),+chunks.has(h.collider.handle),idx(h.collider),round(ground(x,z))]);
    }
    flush('survey-'+name+'.local.json',{n:report.ticks,ref:pos(),x0,x1,z0,z1,inc,array});console.log('Survey',name,array.length);
  }
  tick(24,4);event('start');console.log('Site',JSON.stringify([st,route,high,low]));
  const rl=(await import('node:readline')).createInterface({input:process.stdin,terminal:false});
  function finish(){
    checkpoint();reads.rawHash=ledger.digest("hex");reads.parts=part;reads.legacy=keysOK();report.tour.final=guide.snapshot();
    assert.equal(reads.legacy,8);assert.equal(reads.checked,report.ticks);
    report.path={walkM:round(walkM),maxStepM:round(maxStep),maxVerticalM:round(maxVertical),airTicks,climbTicks,
      noRescueWarp:true,worldSteps,trace:trace.digest('hex'),coachTrace:travelTrace.digest('hex')};
    stats.end=new Date().toISOString();stats.saves=saves;stats.writes=localStorage.writes.length;
    report.state=report.trips&&stats.steps.some(s=>s.name==='low-steady')?'REVIEW_RETURN':'REVIEW_HOLD';
  }
  if(originStation==='silver'){coach();event('prepare-walk')}
  console.log("READY");
  for await(const line of rl){
    if(!line.trim())continue;
    const [op,...args]=JSON.parse(line);
    append(local('commands.local.jsonl'),JSON.stringify([op,...args])+'\n');
    if(op==='finish'){event('finish');finish();rl.close();break}
    try{
      if(op==='up')upTrip();
      else if(op==='go'){const [keyCode,at,budget]=args;assert(['KeyS','KeyW'].includes(keyCode)&&[st.deck,st.signal,st.home].includes(at)&&budget<=7500);advance('continue',()=>stopped(at),budget,keyCode)}
      else if(op==='berth'){press('auto');tick(1,1);press('high');advance('choose-berth',()=>d.m02Target===high.id&&car()[2]===0,300)}
      else if(op==='approach'){assert(d.m02Target===high.id);advance('high-stop',()=>arrive(high.id),7300,'KeyW');getoff('high-exit')}
      else if(op==='lower'){assert(stopped(st.deck)&&lift().side==='high');moveLift('low')}
      else if(op==='stop'){assert(rail.mounted()&&role());tick(135,4);event('normal-brake')}
      else if(op==='down')downTrip();
      else if(op==='coach')coach();
      else if(op==='walk'){for(const [n,x,z,v] of args){if(!leg(n,x,z,v))break}}
      else if(op==='survey')survey(...args);
      else if(op==='probe')probe(...args);
      else if(op==='station'){leg('station',target.x,target.z,.50)}
      else if(op==='info')event('status');
      else if(op==='exit')getoff('manual-exit');
      else if(op==='still'){assert(args[0]>=1&&args[0]<=50);tick(args[0],3);event('steady')}
      else throw Error('unknown operation');
    }catch(e){stats.errors??=[];stats.errors.push(String(e.stack).slice(0,700));console.error('HOLD',String(e.stack).slice(0,700));checkpoint();saveRaw()}
    console.log('READY');
  }
