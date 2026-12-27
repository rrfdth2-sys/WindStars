  const safe=new V(-62.161033630371094,31.243931427001954,-202.97425842285156);
  const unit=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,z])=>new V(x,0,z));
  const ready=(panel,b)=>!!(panel&&!panel.hidden&&b&&!b.hidden&&!b.disabled&&typeof b.onclick==="function");
  function controls66(){
    const passenger=button("passenger"),tide=tideButton("call");
    return [ready(panel,passenger)&&passenger.textContent==="召唤客车",
      !!(role()&&ready(widget(),tide)&&tide.textContent==="召唤潮汐矿车")];
  }
  const sourceKind=c=>supportNames.get(c.handle)??(c.shapeType()===7?"terrain":c.shapeType()===6?"mesh":"solid");
  function observeTrip(record){
    const m=car(),y=status(),p=game.p,b=phys.capsule,k=phys.controller;
    const otherNow=readout('m02DualTrains').slice(0,2),yardNow=[y.mine,y.passenger];
    other??=otherNow;yardOther??=yardNow;assert.deepEqual(other,otherNow);assert.deepEqual(yardOther,yardNow);
    assert(!rail.busy()&&!rail.mounted()&&!recalling()&&!q()&&b.isEnabled()&&!game.glide);
    assert(!y.routeGrant&&y.receiver.closed&&y.receiver.bufferSolid&&y.receiver.bufferEnabled&&!y.receiver.authority);
    assert(m[0]==="m02.ridge-tide"&&m[1]===st.home&&m[2]===0&&m[3]===0);
    const pt=b.translation(),eye=new V().copy(pt);
    assert(eye.distanceTo(p.clone().addScaledVector(up,.86))<1e-5);
    const above=ray(p.clone().addScaledVector(up,.1),up,4.9);
    const h=ray(p.clone().addScaledVector(up,.31),down,1.55);
    const contact=h?.collider.contactCollider(b,.35);
    const hit=w.intersectionWithShape(pt,b.rotation(),b.shape,undefined,undefined,b,undefined,solid);
    const sides=unit.map(u=>ray(eye,u,2)?.timeOfImpact??2);
    record.walk66={y:h?p.y+.31-h.timeOfImpact:null,ny:h?.normal.y??null,id:idx(h?.collider),kind:h?sourceKind(h.collider):null,
      gap:contact?.distance??null,cn:contact?.normal1.y??null,overlap:idx(hit),head:above?above.timeOfImpact+.1:5,sides,
      dry:!waters.sample(p,game.time),groundHeight:ground(p.x,p.z),hp:game.health,layer:world.layer(p),computed:k.computedGrounded(),
      station:controls66(),tide:m.slice(1),on:role(),call:call()?.fault??"",cell:phys.chunks.size,position:idx(b)};
    if(record.n%120===0)console.log("POS",record.n,record.label,pos(),airTicks,record.walk66.station);
    if(record.n>8500)throw Error('on-foot limit');
  }
  function mark66(id){
    const passenger=button('passenger'),tide=tideButton("call");
    const a={id,n:report.ticks,p:game.p.toArray(),ground:phys.grounded,air:game.air,endpoint:controls66(),
      floor:feet(game.p,true),layer:world.layer(game.p),station:role()?d.m02Station:null,
      coach:passenger?[panel.hidden,passenger.hidden,passenger.disabled,passenger.textContent,typeof passenger.onclick]:null,
      tide:tide?[widget().hidden,tide.hidden,tide.disabled,tide.textContent,typeof tide.onclick]:null,
      call:call(),stock:car(),health:game.health};
    tape.push(a);console.log('MARK',id,a.n,pos(),a.ground,a.endpoint,a.floor.canStand,a.floor.dry,a.floor.capObstruction?.id,airTicks);
    checkpoint();saveRaw();
  }
  function survey66(name,x0,x1,z0,z1,inc){
    assert(/^[a-z0-9-]+$/.test(name)&&x0>=-98&&x1<=-45&&z0>=-235&&z1<=-175&&inc>=.02&&inc<=.25);
    const array=[];
    for(let i=0;i<=(x1-x0)/inc+.001;i++)for(let j=0;j<=(z1-z0)/inc+.001;j++){
      const x=x0+i*inc,z=z0+j*inc;
      const h=ray(new V(x,42,z),down,32);if(!h)continue;
      const y=42-h.timeOfImpact,b=new V(x,y+.02,z);
      const blocked=w.intersectionWithShape(b.clone().addScaledVector(up,.91),identity,phys.capsule.shape,undefined,undefined,phys.capsule,undefined,solid);
      array.push([i,j,round(y),round(h.normal.y),h.collider.shapeType(),+!!blocked,+!!waters.sample(b,game.time),idx(h.collider),round(ground(x,z))]);
    }
    flush('survey-'+name+'.local.json',{n:report.ticks,ref:pos(),x0,x1,z0,z1,inc,array});console.log('Survey',name,array.length);
  }
  function leg66(label,x,z,slow=.82,margin=.10,hold=16){
    const to=new V(x,0,z);
    assert(x>=-96&&x<=-50&&z>=-229&&z<=-180&&slow>=.22&&slow<=.92&&margin>=.035&&margin<.4&&hold>=0&&hold<=60);
    const dist=()=>horizontal(to,game.p);
    section={label,ticks:0,air:0,climb:0,wall:0,maxY:0,maxUp:0};sample.sections.push(section);
    let lastBest=dist(),idle=0;
    const limit=Math.max(120,Math.ceil(dist()*78+75));
    try{
      for(let j=0;j<limit;j++){
        const p=to.clone().sub(game.p).setY(0);if(p.length()<margin)break;
        const strength=Math.min(slow,.234+p.length()*.30);
        const dir=p.normalize(),a=io.read().yaw;
        io.stick((dir.x*Math.cos(a)+dir.z*Math.sin(a))*strength,(dir.x*Math.sin(a)-dir.z*Math.cos(a))*strength,j?'pointermove':'pointerdown');
        tick(1,4);
        if(dist()<lastBest-.01){lastBest=dist();idle=0}else idle++;
        if(idle>18||game.climb||game.swim||game.fly)break;
      }
    }finally{released()}
    tick(hold,4);section=null;mark66(label);
    return dist()<Math.max(.28,margin+.08)&&!game.climb;
  }
  report.station={high,low,st};report.route=route;report.started=new Date().toISOString();
  tick(48,4);mark66('ready');
  assert(phys.grounded&&game.p.distanceTo(new V(...destination))<.12&&car()[1]===st.home);
  const dry=feet(game.p,true);assert(dry.canStand&&dry.dry&&!dry.capObstruction);
  const rl=(await import('node:readline')).createInterface({input:process.stdin,terminal:false});
  console.log("READY");
  for await(const line of rl){
    if(!line.trim())continue;
    const [op,...args]=JSON.parse(line);
    append(local('commands.local.jsonl'),JSON.stringify([op,...args])+'\n');
    if(op==='finish'){mark66('finish');report.state="WALK_CAPTURED";rl.close();break}
    if(op==='walk'){
      for(const goal of args)if(!leg66(...goal)){console.log("blocked",goal);break}
    }else if(op==='survey')survey66(...args);
    else if(op==='still'){assert(args[0]>=1&&args[0]<=60);tick(args[0],4);mark66(args[1]??'steady')}
    else if(op==='ramp'){
      if(args[0]==='out'){walk('deck-to-ramp',point(.35),.13);mark66('deck-to-ramp');walk('ramp-out',point(4.1),.13);mark66('ramp-out')}
      else{walk('return-deck',point(.35),.13);mark66('return-deck');walk('safe',safe,.075);mark66('safe')}
    }else throw Error('unknown operation');
    console.log("READY");
  }
