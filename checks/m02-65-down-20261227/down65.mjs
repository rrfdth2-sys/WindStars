// Runs inside the SAME living native 63 yard, after the real high stop + board.
// Only key edges and enabled production callbacks are used for motion.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, appendFileSync, watch } from 'node:fs';
const file = s => new URL(s, import.meta.url);
const v3 = p => [p.x,p.y,p.z];
const near = (a,b,eps=1e-5) => Math.abs(a-b)<eps;
const xyz = (a,b) => Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);

// Acquire only the channel at the surveyed centre. A bounded point query at
// each mesh centre finds the solid Rapier counterpart. No full-world scan.
function physical({st,scene,w,V,idx,report}){
  const centre = new V(...st.center);
  const solids = (p,size) => {
    const found=[];
    w.intersectionsWithPoint(p,c=>{
      if(c.shapeType()===1&&xyz(p,c.translation())<.00005&&
         xyz(size,new V().copy(c.halfExtents()).multiplyScalar(2))<.00005)found.push(c);
      return true;
    });
    assert.equal(found.length,1,'expected one solid at '+v3(p));
    return found[0];
  };
  const groups=[];
  scene.traverse(q=>{
    if(q.name==='M02 loaded lift landing fixtures' &&
       q.children.some(f=>f.name==='wheel-chock'&&
       Math.hypot(f.position.x-centre.x,f.position.z-centre.z)<1.3))groups.push(q);
  });
  assert.equal(groups.length,1,'Tide fixture group');
  const named = name=>groups[0].children.filter(x=>x.name===name);
  const gates=named('landing-bar'), pins=named('landing-lock-pin'), shoes=named('wheel-chock');
  assert.deepEqual([gates.length,pins.length,shoes.length],[6,2,4]);
  const parts=[...gates,...pins,...shoes];
  const matched=parts.map(x=>solids(x.position,x.scale));
  const deck=solids(centre.clone().add(new V(0,st.rise-.085,0)),
    new V(st.highPort-st.lowPort-.024,.163,2.50-.055));
  const all=[...matched,deck];
  assert.equal(new Set(all.map(idx)).size,13);
  const inv=pins[0].quaternion.clone().invert();
  const local=c=>new V().copy(c.translation()).sub(centre).applyQuaternion(inv);
  report.fixtures={
    handles:all.map(idx), sizes:all.map(c=>v3(c.halfExtents()).map(v=>v*2)),
    atHigh:all.map(c=>v3(local(c))),
    kinds:[...parts.map(m=>m.name),'deck'], count:all.length,
    rotation:pins[0].quaternion.toArray(), pointQueries:13,
  };
  return ()=>{
    const deckM=local(deck).y+.085;
    const bars=matched.slice(0,6).map((c,j)=>local(c).y-(j>=3?st.rise:0)-[.28,.68,1.08][j%3]);
    const bolt=matched.slice(6,8).map(c=>1.51-local(c).z);
    const chock=matched.slice(8).map(c=>local(c).y-deckM);
    const error=Math.max(...matched.map((c,i)=>xyz(c.translation(),parts[i].position)));
    return {deckM,bars,bolt,chock,error,solid:all.every(c=>c.isValid()&&c.isEnabled()&&!c.isSensor())};
  };
}

export async function returnTide(ctx){
  const {st,low,high,highM,nodes,w,V,d,readout,lift,sw,car,call,rail,phys,game,idx,
    buttonOf,widget,role,tick,key,capture,use,recalling,pendingInput,report,reads,
    feet,keysOK,checkpoint,saveRaw,observeFixtures}=ctx;
  const shell=w.getCollider(call().body*Number.MIN_VALUE),capsule=phys.capsule;
  const actions=report.operations=[],marks=report.marks=[],pauses=report.pauses=[];
  const stopAt=s=>Math.abs(car()[1]-s)<1e-7&&car()[2]===0;
  const lock=side=>{
    const z=sw();
    return z?.selected===side&&!z.pending&&z.authorized&&!z.real.moving&&
      z.real.locked===side&&z.real.seated===side&&z.real.proved;
  };
  const output=()=>widget()?.querySelector('output')?.textContent??null;
  let sense=null,segment='seated',held=false;
  function mark(label){
    const obj={label,n:report.ticks,train:car(),call:call(),p:game.p.toArray(),body:v3(shell.translation()),
      phase:d.m02RidePhase,station:d.m02Station,target:d.m02Target??null,stop:d.m02StopMode??null,
      status:output(),layer:rail.liveLayer(),seated:rail.mounted(),busy:rail.busy(),enabled:capsule.isEnabled(),
      ground:phys.grounded,keys:keysOK(),sw:sw(),l:lift(),hardware:sense?.()??null,held,
      reverse:readout('m02TideReverseBrake'),block:d.m02Blocker??null,hit:readout('m02TideObstacle'),
      exit:readout('m02ShaftDismount'),proof:readout('m02TideProofs'),fullFoot:rail.busy()?null:feet(game.p,true)};
    marks.push(obj);
    console.log('MARK65',obj.n,label,obj.train.slice(1),obj.p,obj.status,obj.block);
    checkpoint();saveRaw();
  }
  // A local, optional wall-clock budget never changes a simulation tick.
  // Pause in memory between complete steps until an explicit new UTC limit.
  const budget=file('until.utc');
  const limit=()=>existsSync(budget)?Date.parse(readFileSync(budget,'utf8').trim()):Infinity;
  async function withinWindow(){
    if(Date.now()<limit())return;
    const p={n:report.ticks,segment,held,at:new Date().toISOString()};
    pauses.push(p);mark('window-end');
    await new Promise(resolve=>{
      const onChange=()=>{if(Date.now()<limit()){watcher.close();resolve();}};
      const watcher=watch(file('.'),onChange);onChange();
    });
    p.resumed=new Date().toISOString();mark('window-resume');
  }
  function post(){
    const b=shell.translation(),r=shell.rotation(),p=game.p;
    const seat=new V(-.18,.369,0).applyQuaternion(r).add(b);
    const row={n:report.ticks,segment,held,body:v3(b),rot:[r.x,r.y,r.z,r.w],
      seatError:rail.mounted()?seat.distanceTo(p):null,layer:rail.liveLayer(),
      live:shell.isValid()&&shell.isEnabled()&&!shell.isSensor()&&idx(shell)===call().body&&
           shell===w.getCollider(shell.handle)&&phys.capsule===capsule,
      exit:readout('m02ShaftDismount'),status:output()};
    appendFileSync(file('post.local.jsonl'),JSON.stringify(row)+'\n');
    assert(row.live&&!recalling()&&keysOK()===8);
    if(rail.mounted())assert(rail.busy()&&!capsule.isEnabled()&&role()&&row.seatError<.001);
    const l=lift();
    if(l.dy<0)assert(rail.mounted()&&l.rider&&l.owner===st.id&&l.custody==='deck'&&l.deckFit&&
      l.brake==='brake'&&l.ports.every(Boolean)&&!l.permit&&!l.movingWithPin&&
      !l.gate.some(Boolean)&&!l.pins.some(Boolean)&&stopAt(st.deck));
  }
  function press(k){
    assert(role()&&widget()&&!widget().hidden&&rail.mounted());
    const before=buttonOf('exit')?.prev??[];
    const b=k==='main'?before.find(b=>b.dataset.m02Shaft==='main'):
      k==='lift'?before.find(b=>b.dataset.m02==='lift'):
      k==='low'?nodes.find(b=>b.dataset.m02Destination===low.id&&!b.hidden&&!b.disabled):buttonOf(k);
    if(k==='low')assert(nodes.some(x=>x.dataset.m02Picker==='true'&&!x.hidden));
    assert(b&&!b.hidden&&!b.disabled&&typeof b.onclick==='function','not available '+k);
    actions.push({n:report.ticks,click:k,station:d.m02Station,text:b.textContent??null,
      target:b.dataset.m02Destination??null,hidden:b.hidden,disabled:b.disabled});
    if(['auto','exit'].includes(k))use(k);
    else {pendingInput.push(['rail',k]);b.click();reads.clicks.push([report.ticks,k,recalling()]);}
    saveRaw();
  }
  function reverse(down){
    assert(held!==down&&role()&&rail.mounted()&&!buttonOf('back').hidden);
    held=down;actions.push({n:report.ticks,key:'KeyS',down});key('KeyS',down);
  }
  async function run(label,until,n,drive=false){
    segment=label;
    let rest=0,done=false;
    if(drive)reverse(true);
    try{
      for(let i=0;i<n;i++){
        await withinWindow();tick(1,1);post();
        if(until(i+1)){done=true;break;}
        rest=car()[2]===0?rest+1:0;
        if(drive&&rest>140||lift()?.phase==='fault'||call().reason==='QUERY_FAULT')break;
      }
    }finally{if(drive&&held)reverse(false)}
    mark(label);
    if(!done)throw Error('HOLD '+label+' at '+car()[1]+' '+(d.m02Blocker??output()));
  }
  const dwell=(label,n)=>run(label,i=>i===n,n);
  try{
    assert(stopAt(highM)&&d.m02Station===high.id&&rail.mounted()&&lift().rider&&lock('west'));
    try{ensureFixtures()}catch(e){report.fixtureError=String(e.message).slice(0,140);console.log('FIXTURES',report.fixtureError)}
    mark('high-seat-confirmed');
    await run('reverse-to-high-deck',()=>stopAt(st.deck),8500,true);
    await run('high-ready',()=>lift().ready,90);
    assert(lift().side==='high'&&lift().rider&&lift().deckFit&&lift().brake==='brake'&&stopAt(st.deck));
    press('lift');
    await run('down',()=>lift().phase==='dock'&&lift().side==='low'&&lift().permit,4700);
    assert(lift().pins[0]&&lift().gate[0]&&lift().align[0]&&stopAt(st.deck));
    await dwell('low-ready',10);
    await run('reverse-to-switch',()=>stopAt(st.signal),4200,true);
    assert(readout('m02TideReverseBrake')?.observations===1);
    await dwell('signal-braked',12);
    assert(stopAt(st.signal)&&call().arm==='brake'&&lift().brake==='brake'&&!sw().real.occupied);
    press('main');
    await run('main-locked',()=>lock('main'),300);
    press('auto');await dwell('picker',1);press('low');
    await run('target-low',()=>d.m02Target===low.id&&d.m02StopMode==='MANUAL'&&car()[2]===0,50);
    await run('reverse-to-low',()=>d.m02Station===low.id&&car()[2]===0,450,true);
    await dwell('low-parked',12);
    assert(stopAt(st.home)&&lock('main')&&call().arm==='brake'&&!d.m02Target&&rail.mounted());
    press('exit');
    await run('exit-low',()=>!rail.busy()&&capsule.isEnabled()&&phys.grounded,60);
    await dwell('on-platform',48);capture('low-stable');
    const foot=feet(game.p,true),receipt=readout('m02ShaftDismount');
    assert(capsule.isEnabled()&&phys.grounded&&!rail.busy()&&!rail.mounted()&&
      receipt?.id===low.id&&receipt.capsuleEnabled&&d.m02CanBoard==='true'&&
      foot.canStand&&foot.dry&&!foot.capObstruction&&stopAt(st.home)&&
      game.p.distanceTo(new V(...low.platform.center))<.08&&keysOK()===8);
    report.state='EMPTY_UP_LOADED_DOWN_EXIT';
  }catch(e){
    mark('hold');throw e;
  }
  function ensureFixtures(){
    sense=physical(ctx);observeFixtures(sense);
    const h=sense();assert(h.solid&&near(h.deckM,st.rise,.0001));
  }
}
