// Use the real render accumulator and input edges. The floor and the seat
// support are fixtures. Active game, attack, rig and Rapier methods are intact.
import {createHash as digest} from 'node:crypto';

const errorDeg = (a,b) => pack(Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))*180/Math.PI);
const neutral = f => {
  assert.equal(f.g.anim,'idle');
  assert(f.phys.grounded && f.g.hold<0 && !f.g.queue.length && f.g.chargeStage===0);
  assert.equal(f.io.read().attackOwner,undefined);
};
function start(f,x=.30) {
  const {g,io,tick}=f;
  io.el('attack').dispatch('pointerdown',7);
  tick(28);
  assert.equal(g.chargeStage,1);
  io.stick(x,0);
  tick(24);
}
function cancel(f) {
  f.io.el('attack').dispatch('pointercancel',7);
  f.io.stick(0,0,'pointerup');
}

const paths = new Map();
for (const hz of [10,30,60,120]) for (const x of [-.30,.54]) {
  await run('charge and steer / '+x+' at '+hz+' Hz',(f,r)=>{
    const {g,io,phys}=f, a=io.el('attack');
    const path=digest('sha256');
    const d=r.result={hz,x,frames:0,poseBreaks:0,lightBreaks:0,sequence:[],errors:[]};
    let n=0;
    function before(){
      if(n===0)a.dispatch('pointerdown',7);
      if(n===28)io.stick(x,0);
      if(n===52){io.stick(0,0,'pointerup');a.dispatch('pointerup',7);}
    }
    function after(){
      n++;
      if(n<=128)path.update(JSON.stringify([g.p.toArray(),g.v.toArray(),phys.grounded,g.air]));
      if(n>28 && n<=52)d.errors.push(errorDeg(g.yaw,-Math.sign(x)*Math.PI/2));
    }
    while(n<128) {
      const frame=io.present((++d.frames*1000/hz)+.1,before,after);
      assert(d.frames<300 && !frame.paused);
      sequence(d.sequence,hero.poseState);
      hero.root.updateMatrixWorld(true);
      assert(rig.every(b=>b.matrixWorld.elements.every(Number.isFinite)));
      if(n>28 && n<=52) {
        if(g.anim!=='charge' || hero.poseState!=='charge')++d.poseBreaks;
        const light=g.fx.gathering, meter=io.el('charge-meter');
        if(meter.hidden || meter.dataset.stage!=='1' || !light.visible || light.count!==12)++d.lightBreaks;
      }
    }
    d.motion=path.digest('hex');
    d.impacts=f.impacts.map(i=>[i.anim,i.power]);
    if(!paths.has(x))paths.set(x,d.motion);
    assert.equal(paths.get(x),d.motion);
    neutral(f);
    assert.deepEqual(d.impacts,[['heavy',1]]);
    assert(d.errors.at(-1)<5,'charge facing');
    assert.equal(d.poseBreaks,0,'charge pose');
    assert.equal(d.lightBreaks,0,'charge particles or meter');
  });
}
for (const x of [-.36,-.30,-.22,.22,.30,.36]) await run('wall / blocked micro-step '+x,(f,r)=>{
  const {g,phys,tick,io}=f;
  phys.box(g.p.x+Math.sign(x)*.412,g.p.y+1,g.p.z,.2,3,4);
  phys.world.updateSceneQueries();
  const p=g.p.clone();
  start(f,x);
  r.wall=phys.wall;
  r.progressM=pack(g.p.x-p.x);
  r.facingDeg=errorDeg(g.yaw,0);
  r.charge=g.chargeStage;
  cancel(f);tick(45);
  neutral(f);
  assert(r.wall && r.charge===1 && Math.abs(r.progressM)<.001 && r.facingDeg<1);
  assert.deepEqual(f.impacts,[]);
});
await run('after rotating camera / forward on stick follows new heading',(f,r)=>{
  const {io,g,tick}=f;
  io.canvas.dispatch('pointerdown',21,0,0);
  io.canvas.dispatch('pointermove',21,Math.PI/.01,0);
  io.canvas.dispatch('pointerup',21,Math.PI/.01,0);
  const p=g.p.clone();
  io.el('attack').dispatch('pointerdown',7);tick(28);
  io.stick(0,.30);tick(24);
  r.camera=pack(io.read().yaw);
  r.movedX=pack(g.p.x-p.x);
  r.errorDeg=errorDeg(g.yaw,-Math.PI/2);
  io.blur();tick(40);neutral(f);
  assert(!f.impacts.length && r.movedX>.01 && r.errorDeg<5);
});
await run('real hit during a held turn / no delayed heavy',(f,r)=>{
  const {io,g,tick}=f;
  start(f);
  const foe=g.foes[0];
  foe.root.position.copy(g.p).add(new V(0,.85,-.94));
  foe.home.copy(foe.root.position);
  tick();
  r.health=g.health;
  assert(g.anim==='hit' && !g.queue.length && g.hold<0 && r.health===89);
  io.el('attack').dispatch('pointerup',7);io.stick(0,0,'pointerup');tick(64);
  neutral(f);
  assert.deepEqual(f.impacts,[]);
  io.tap('attack',8);tick(48);
  r.actions=f.impacts.map(i=>i.anim);
  assert.deepEqual(r.actions,['slash1']);
});
await run('seat owns held turn / ignored release and neutral return',(f,r)=>{
  const {io,g,phys,seat,tick}=f;
  start(f);
  assert(seat.sit());
  io.el('attack').dispatch('pointerup',7);
  io.stick(0,-.3,'pointermove');tick(27);
  assert(seat.view().phase==='seated' && !phys.capsule.isEnabled());
  io.tap('Q');io.keyboard('KeyZ',true);io.stick(.54,0);tick(4);
  assert(!g.queue.length && g.hold<0 && !f.impacts.length);
  assert(seat.stand());tick(27);
  io.keyboard('KeyZ',false);
  const p=g.p.clone(), a=g.yaw;
  tick(40);neutral(f);
  r.residualM=pack(g.p.distanceTo(p));
  r.yawChange=errorDeg(g.yaw,a);
  assert(phys.capsule.isEnabled() && r.residualM<.005 && !r.yawChange && !f.impacts.length);
  io.stick(0,1);tick(24);io.stick(0,0,'pointerup');tick(30);neutral(f);
  r.freshM=pack(g.p.distanceTo(p));
  assert(r.freshM>1);
});
await run('pad stick drift within dead zone then deliberate reverse',(f,r)=>{
  const {io,g,tick}=f;
  const pad={connected:true,index:0,mapping:'standard',axes:[0,0,0,0],
    buttons:Array.from({length:16},()=>({pressed:false}))};
  const prev=Object.getOwnPropertyDescriptor(navigator,'getGamepads');
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
  try {
    tick(2);
    pad.buttons[2].pressed=true;pad.axes[1]=.16;tick(30);
    r.drift=errorDeg(g.yaw,0);
    assert(io.read().attackOwner==='pad' && g.chargeStage===1 && r.drift===0);
    pad.axes[1]=.33;tick(24);
    r.reverseError=errorDeg(g.yaw,Math.PI);
    pad.connected=false;tick(45);neutral(f);
    assert(!f.impacts.length && r.reverseError<5);
  } finally {
    if(prev)Object.defineProperty(navigator,'getGamepads',prev);
    else delete navigator.getGamepads;
  }
});
await run('pre-charge tap / later stick cannot redirect a committed sword',(f,r)=>{
  const {io,g,tick}=f;
  io.el('attack').dispatch('pointerdown',7);io.stick(.18,0);tick(5);
  r.before=errorDeg(g.yaw,0);
  io.el('attack').dispatch('pointerup',7);tick();
  io.stick(-.30,0,'pointermove');tick(16);
  r.after=errorDeg(g.yaw,0);
  io.stick(0,0,'pointerup');tick(40);neutral(f);
  r.contacts=f.impacts.map(i=>i.anim);
  assert.deepEqual(r.contacts,['slash1']);
  assert(!r.before && !r.after);
});
finish();
