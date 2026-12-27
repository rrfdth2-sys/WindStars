  const call=()=>readout('m02TideCall'),recalling=()=>!!rail.calling?.(),tideButton=k=>buttonOf("board")?.prev?.find(x=>x.dataset.m02===k);
  const stepEvents=report.stepEvents=[],highM=st.stop.find(x=>x[0]===high.id)[1],tape=report.tape=[];
  let shell,other,yardOther,seen="";
  function inspect(){
    const c=call(),l=lift(),z=sw(),m=car(),y=status();
    if(c){
      const col=w.getCollider(c.body*Number.MIN_VALUE);
      assert(col&&col.isEnabled()&&!col.isSensor()&&col.isValid());
      shell??=col;assert.equal(shell,col);assert.deepEqual({...col.translation()},c.position);
      assert(c.id===st.id&&c.live&&m[0]==="m02.ridge-tide");
    }
    const p=game.p,platform=feet(p);
    return {n:report.ticks,p:p.toArray(),ground:phys.grounded,air:game.air,capsule:phys.capsule.isEnabled(),
      calling:recalling(),busy:rail.busy(),mounted:rail.mounted(),role:d.m02DualActive,train:m.slice(1),cart:role()?d.m02Cart.split(',').map(Number):null,
      call:c,l,z,active:p0().active,keys:keysOK(),foot:platform,phase:role()?d.m02RidePhase:null,
      canBoard:role()&&d.m02CanBoard==="true",station:role()?d.m02Station:null,ui:!widget()?.hidden,
      button:tideButton('call')?[tideButton('call').hidden,tideButton('call').disabled,tideButton('call').textContent]:null,
      query:+d.m02Queries,proof:readout("m02TideProofs"),block:d.m02Blocker??null,hit:readout("m02TideObstacle"),
      window:!!phys.railWindow,solves:worldSteps,layer:world.layer(p),saves,
      rig:[y?.mine?.moving,y?.occupiedAvatar,y?.dock?.open,y?.receiver?.bufferEnabled,y?.receiver?.bufferSolid]};
  }
  function observeTrip(record){
    const a=inspect(),l=a.l,m=a.train;
    const otherNow=readout('m02DualTrains').slice(0,2),yardNow=[status().mine,status().passenger];
    other??=otherNow;yardOther??=yardNow;assert.deepEqual(other,otherNow);assert.deepEqual(yardOther,yardNow);
    assert(a.active===106&&a.keys===8&&a.n===a.solves);
    if(a.calling){
      assert(!a.busy&&!a.mounted&&!a.canBoard&&a.capsule&&a.phase==="walk"&&a.role==="m02.ridge-tide");
      assert(a.call.id===st.id&&!l?.rider&&a.call.direction===1&&m[1]>=0&&m[1]<=1.15);
      if(Math.abs(l?.dy??0)>1e-9)assert(l.owner===st.id&&l.empty&&l.deckFit&&l.brake==="brake"&&
        l.closed.every(Boolean)&&l.boltsClear&&l.clamped&&!l.free&&!l.gate.some(Boolean)&&!l.pins.some(Boolean)&&
        !l.permit&&!l.movingWithPin&&l.custody==="deck"&&m[1]===0&&m[0]===st.deck);
    }
    record.tide=a;
    const label=JSON.stringify([a.phase,a.call?.block,a.call?.fault,a.calling,l?.phase,l?.side,a.z?.stage,a.canBoard]);
    if(label!==seen||a.n%480===0){seen=label;stepEvents.push(a);console.log("STATE",a.n,label,m,a.p,a.block,l?.y,a.z?.real?.locked,a.call?.arm,a.button)}
  }
  function capture(k){
    const a=inspect();
    tape.push({k,...a,feet:!rail.busy()?feet(game.p,true):null,exit:readout('m02ShaftDismount'),messages:[...messages]});
    console.log("MARK",k,JSON.stringify(a),JSON.stringify(messages));checkpoint();saveRaw();
  }
  function use(k){
    const b=k==="call"||k==="stop-tide"?tideButton(k):buttonOf(k);
    assert(role()&&widget()&&!widget().hidden&&b&&!b.disabled&&!b.hidden&&typeof b.onclick==="function","unavailable "+k);
    pendingInput.push(["rail",k]);b.click();reads.clicks.push([report.ticks,k,recalling()]);
  }
  report.station={high,low,st};report.started=new Date().toISOString();
  tick(48,6);capture('ready');
  assert(phys.grounded&&game.p.distanceTo(target)<.12&&car()[1]===st.home&&!rail.busy()&&!recalling());
  const dry=feet(game.p,true);assert(dry.canStand&&dry.dry&&!dry.capObstruction);
  goodWeather=false;use('call');assert(!recalling());capture("stale-weather-refused");goodWeather=true;
  const testPos=[-92.19,-25.08,-196.22];
  const plug=phys.box(...testPos,.14,.64,.48);
  try{
    w.updateSceneQueries();use("call");assert(!recalling());capture("obstacle-refused");
    if(readout("m02TideObstacle"))assert(readout("m02TideObstacle").at.every((v,i)=>Math.abs(testPos[i]-v)<.002));
  }finally{w.removeCollider(plug,true);w.updateSceneQueries();}
  use("call");assert(recalling());capture("requested");
  assert(!rail.board()&&!rail.busy()&&!rail.mounted());
  let intervened=false,unplug;
  for(let j=0;j<12700&&recalling();j++){
    tick(1,6);
    if(!intervened&&report.caseName==="leave"&&car()[1]>5.7){
      intervened=true;capture('leave');key('KeyW',true);unplug=report.ticks+54;
    }else if(!intervened&&report.caseName==="weather"&&lift()?.y>2){
      intervened=true;capture("weather");goodWeather=false;
    }else if(!intervened&&report.caseName==="estop"&&lift()?.y>2){
      intervened=true;use('stop-tide');capture('estop');
    }
    if(unplug===report.ticks)key("KeyW",false);
  }
  if(unplug&&report.ticks<unplug)key("KeyW",false);
  capture("stopped");
  assert(!recalling()&&!phys.railWindow&&car()[2]===0);
  if(intervened){
    goodWeather=true;
    const from=car()[1],y=lift().y;
    tick(32,4);capture("latched");assert(!recalling()&&from===car()[1]&&y===lift().y&&!rail.mounted());
    assert(tape.find(a=>a.k==="stopped").call.fault);report.state="REFUSED";
  }else if(car()[1]===highM&&call().fault===""&&d.m02CanBoard==="true"){
    tick(12,3);capture("high");
    assert(report.caseName==="positive"&&call().travel>129&&lift().side==="high"&&lift().permit&&lift().pins[1]&&lift().gate[1]);
    use("board");stepUntil("on",()=>rail.mounted(),50,1);tick(6,1);capture("boarded");
    assert(rail.busy()&&rail.mounted()&&!phys.capsule.isEnabled()&&lift().rider);
    use("exit");stepUntil("off",()=>!rail.busy()&&phys.grounded,50,1);tick(48,3);capture("exit");
    assert(phys.capsule.isEnabled()&&phys.grounded&&d.m02CanBoard==="true"&&car()[1]===highM);
    report.state="EMPTY_UP_BOARD_EXIT";
  }
  checkpoint();reads.rawHash=ledger.digest("hex");reads.parts=part;reads.legacy=keysOK();
  report.tour.final=guide.snapshot();report.other=other;report.yardOther=yardOther;
  report.end={steps:worldSteps,saves,writes:localStorage.writes.length,maxStep,airTicks,climbTicks,utc:new Date().toISOString()};
  assert.equal(reads.checked,report.ticks);
