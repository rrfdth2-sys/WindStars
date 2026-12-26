// Drive through existing operator inputs. No starting-position fixture, carrier helpers or force operations.
import assert from "node:assert/strict";
export function operator({r,game,phys,canvas,step,pos,d},note){
  const state=canvas.dataset,read=k=>JSON.parse(state["m02"+k]||"null");
  r.updateUI();
  const site=read("TideShaft"),owner="m02.ridge-tide",home="m02.tide-ledge.b",ridge="m02.silver-ridge.b";
  const stop=id=>site.stop.find(v=>v[0]===id)[1];
  const controls=()=>document.body.children.find(x=>x.id==="m02-rail-controls"&&!x.hidden);
  const key=(k,isDown)=>assert(r.keyEvent({code:"Key"+k,repeat:false},isDown),"key rejected "+k);
  const tap=b=>{assert(b&&!b.disabled&&!b.hidden,"control unavailable");b.click()};
  const same=s=>Math.abs(Number(state.m02RailS)-s)<.0001&&+state.m02Speed===0;
  const parked=()=>read("DualTrains").filter(t=>t[0]!==owner);
  const others=parked();
  assert.equal(others.length,2);assert(others.every(t=>t[2]===0));
  function mark(event){
    const v=read("LiftRide");
    const entry={event,tick:pos().tick,sM:+state.m02RailS,speed:+state.m02Speed,at:state.m02Station,
      phase:state.m02RidePhase,revision:+state.m02RideRevision,car:state.m02Cart,vehicle:v?.id,
      pinMotion:v?.movingWithPin,transferSteps:v?.movingSteps,side:v?.side,player:pos().p,health:game.health,
      capsule:phys.capsule.isEnabled(),standing:phys.grounded,observer:d.visit.snapshot().phase};
    assert.equal(state.m02DualActive,owner,event);
    assert.deepEqual(parked(),others);
    assert(!v||v.phase!=="fault");
    note(entry);
  }
  function wait(label,predicate,limit=10800){
    for(let i=0;i<limit;i++){
      step();
      if(i%4===0){
        r.updateUI();
        if(predicate()){mark(label);return}
        assert.notEqual(read("LiftRide")?.phase,"fault");
      }
    }
    throw Error(JSON.stringify({label,s:state.m02RailS,speed:state.m02Speed,block:state.m02Blocker,phase:state.m02RidePhase,mode:state.m02StopMode,station:state.m02Station,target:state.m02Target}));
  }
  function drive(label,s,forward=true){
    const k=forward?"W":"S";key(k,true);
    try{wait(label,()=>same(s))}finally{key(k,false)}
    for(let i=0;i<12;i++)step();r.updateUI();
  }
  function points(side){
    tap(controls().children.find(c=>c.dataset.m02Shaft===side));
    wait("lock-"+side,()=>{
      const v=read("TideSwitch");
      return v.selected===side&&v.real.locked===side&&!v.real.moving&&v.real.proved&&(side==="main"||v.authorized);
    },380);
  }
  function lift(side){
    wait("ready-"+side,()=>read("LiftRide").ready,480);
    tap(controls().children.find(x=>x.dataset.m02==="lift"));
    wait("motion-"+side,()=>read("LiftRide").phase==="transfer",350);
    assert.deepEqual(read("LiftRide").pins,[false,false]);
    assert.deepEqual(read("LiftRide").gate,[false,false]);
    wait("dock-"+side,()=>{
      const v=read("LiftRide");assert.equal(v.id,site.id);
      assert(same(site.deck)&&v.rider&&!phys.capsule.isEnabled()&&v.movingWithPin===0);
      return v.side===side&&v.phase==="dock"&&v.permit;
    },4200);
    const v=read("LiftRide"),i=side==="high"?1:0;
    assert(v.align[i]&&v.gate[i]&&v.pins[i]&&v.movingSteps>=3000);
  }
  function board(at){
    wait("platform-"+at,()=>state.m02Station===at&&state.m02CanBoard==="true"&&phys.grounded,120);
    assert(r.board());
    wait("board-"+at,()=>state.m02RidePhase==="ride",140);
    assert(!phys.capsule.isEnabled());
    for(let i=0;i<5;i++)step();
    r.updateUI();
  }
  function alight(at){
    assert(same(stop(at))&&state.m02Station===at);
    key("F",true);key("F",false);
    wait("exit-"+at,()=>!r.busy()&&phys.capsule.isEnabled()&&phys.grounded&&state.m02CanBoard==="true",215);
    for(let i=0;i<6;i++)step();r.updateUI();
    const landing=read("ShaftDismount");assert(landing?.id===at&&landing.capsuleEnabled);
    assert(phys.canStand(game.p));mark("foot-"+at);
  }
  function ascend(){
    board(home);drive("signal",site.signal);points("west");drive("lower-deck",site.deck);lift("high");
    key("W",true);
    try{wait("clear-high",()=>+state.m02RailS>site.highPort+3.2,900)}finally{key("W",false)}
    key("F",true);key("F",false);
    wait("braked",()=>+state.m02Speed===0&&read("LiftRide").brake==="brake",620);
    assert.equal(state.m02RidePhase,"ride");
    tap(controls().querySelector('[data-m02="auto"]'));r.updateUI();
    const picker=controls().children.find(x=>x.dataset.m02Picker);assert(!picker.hidden);
    tap(picker.children.find(x=>x.dataset.m02Destination===ridge));r.updateUI();
    assert.equal(state.m02StopMode,"MANUAL");assert.equal(state.m02Target,ridge);
    drive("north-stop",stop(ridge));alight(ridge);
  }
  function descend(){
    const car=state.m02Cart;board(ridge);assert.equal(state.m02Cart,car);
    assert.equal(d.visit.snapshot().phase,"returned");
    drive("upper-deck",site.deck,false);lift("low");drive("reverse-signal",site.signal,false);
    const brake=read("TideReverseBrake");assert(brake&&brake.observations===1&&Math.abs(brake.s-site.reverseSignal)<.0001&&brake.brake==="brake"&&brake.v===0);
    points("main");drive("original-stop",stop(home),false);alight(home);
    assert.equal(+state.m02RideRevision,4);assert.deepEqual(parked(),others);
  }
  return {ascend,descend,board,alight,drive,lift,points,mark,wait,site};
}
