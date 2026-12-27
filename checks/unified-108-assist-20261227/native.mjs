// Headless host supplies an input adapter. Real browser trust is checked separately.
import assert from 'node:assert/strict'
import {host} from './host.mjs'
import {appendFileSync} from 'node:fs'
import {join} from 'node:path'
await host(async({w,R,T,r,p,d,game,service,frame,stats,tick,put,out,guard,phys})=>{
 const records=[],runs=[],rows=[],stops=[],mark=80.030182
 const trains=()=>JSON.parse(d.m02DualTrains),others=trains().slice(1)
 const panel=()=>document.body.children.find(x=>x.id==='m02-rail-controls'&&!x.hidden)
 const btn=k=>panel().querySelector('[data-m02="'+k+'"]')
 const custom=k=>panel().children.find(x=>x.dataset?.m02===k)
 const speed=()=>panel().children.find(x=>x.dataset?.m02SpeedPanel==='1')
 const slider=()=>speed().children.find(x=>x.dataset?.m02==='speed')
 const car=()=>trains()[0],s=()=>car()[1],v=()=>car()[2]
 const state=()=>({n:stats.ticks,s:s(),v:v(),phase:d.m02RidePhase,rev:+d.m02RideRevision,
   arm:speed()?.dataset.arm,command:speed()?.dataset.command,reason:speed()?.dataset.reason,
   station:d.m02Station,block:d.m02Blocker??null,notice:panel()?.querySelector('output').textContent,
   target:d.m02Target??null,mode:d.m02StopMode??null,trial:custom('trial')?.hidden?'':custom('trial')?.textContent,
   exit:!btn('exit').hidden,chosen:+slider().value,grounded:phys.grounded,capsule:phys.capsule.isEnabled()})
 const log=name=>{
    const row={name,...state()};records.push(row)
    appendFileSync(join(out,'events.local.jsonl'),JSON.stringify(row)+'\n')
    console.log(name,row.n,row.s,row.v,row.trial,row.exit,row.notice,row.block||'')
    return row
 }
 const key=(code,down=true)=>assert(r.keyEvent({code,repeat:false},down))
 function choose(x){
    const el=slider();assert(!el.disabled)
    el.valueAsNumber=x;el.oninput({isTrusted:true})
    assert.equal(+el.value,x)
 }
 let last=s(),err=0,seatErr=0,tracking='',firstBrake=null,normalSteps=0
 function step(n=1){
   for(let i=0;i<n;i++){
    tick()
    assert.deepEqual(trains().slice(1),others)
    const a=s(),b=v(),delta=a-last
    err=Math.max(err,Math.abs(delta-b/60))
    assert(Math.abs(delta-b/60)<1e-9&&Math.abs(delta)<.052)
    last=a
    if(r.mounted()){
     const f=frame(a),seat=new T.Vector3(-.18,.999,0).applyQuaternion(f.q).add(f.p)
     seatErr=Math.max(seatErr,p.distanceTo(seat))
     assert(seatErr<.00005&&!phys.capsule.isEnabled()&&r.busy())
    }
    if(tracking){
     const t=state()
     assert(t.phase==='ride'&&t.rev===1&&!t.station&&!t.mode&&!t.target&&!t.capsule)
     if(b!==0)assert(!t.exit,'exit visible during '+tracking)
     rows.push([tracking,t.n,a,b,t.arm,t.command,+t.exit,+!!t.trial])
     if(!firstBrake&&t.arm==='brake')firstBrake=t
    }
    if(stats.ticks%600===0)console.log('progress',stats.ticks,a,b,guard().active)
   }
 }
 function until(check,limit=1200){
   for(let i=0;i<=limit;i++){if(check())return;step()}
   console.error('timeout',state());assert.fail('no expected state')
 }
 function settle(){until(()=>v()===0,160);step(4);assert.equal(v(),0)}
 const press=()=>custom('trial').onclick({isTrusted:true})
 const start=(tag,dir,distance,coast=0)=>{
   const code=dir>0?'KeyW':'KeyS'
   key(code)
   until(()=>v()*dir>0&&(mark-s())*dir<=distance,2000)
   if(!tracking&&tag==='fast')normalSteps=stats.ticks
   const shown=log(tag+'-offer');assert.equal(shown.trial,'辅助试停')
   if(coast){key(code,false);step(coast)}
   const before=log(tag+'-click')
   assert.equal(before.trial,'辅助试停')
   custom('trial').click()
   assert(!btn('exit').hidden)
   press()
   assert(btn('exit').hidden)
   if(!coast)key(code,false)
   tracking=tag;firstBrake=null
   step()
   assert.equal(state().trial,'取消试停')
   key('KeyF');key('KeyF',false)
   assert.equal(+d.m02RideRevision,1)
   return before
 }
 const finish=(input,dir)=>{
   until(()=>v()===0,1100);const immediate=log(tracking+'-rest')
   assert(!immediate.exit||immediate.v===0)
   step(5)
   const after=log(tracking+'-park')
   assert(after.exit&&after.notice==='已停稳 · 可下车探索'&&after.v===0&&!after.target&&!after.mode&&!after.station)
   assert(Math.abs(after.s-mark)<.02&&after.arm==='brake'&&after.command==='PARK'&&after.chosen===input.chosen)
   assert(firstBrake&&Math.abs(firstBrake.v)<.51&&firstBrake.n>input.n&&dir*(after.s-input.s)>0)
   runs.push({tag:tracking,dir,leadM:dir*(mark-input.s),input,firstBrake,stop:after,errorM:after.s-mark,steps:immediate.n-input.n})
   tracking=''
 }
 const driveAway=(dir,untilM)=>{
   const code=dir===1?'KeyW':'KeyS'
   choose(2.3);key(code);until(()=>dir*(s()-untilM)>=0,1000);key(code,false)
   custom('brake').click();settle();assert(r.mounted())
 }
 const back=()=>driveAway(-1,71.3)
 const rejected=(name,act)=>{
   const a=s(),rev=d.m02RideRevision
   act();step(3)
   assert(s()===a&&v()===0&&r.mounted()&&d.m02RideRevision===rev&&!phys.capsule.isEnabled())
   stops.push(log(name))
 }
 log('platform');assert(game.localUse());step(38);assert(r.mounted())
 assert(!state().trial);press();step(2);assert.equal(v(),0);assert(!state().trial)
 console.log('stops',service.berths.map(k=>[k.id,k.sM]))
 finish(start('fast',1,8.1,10),1)
 // A last-moment obstruction or weather change must invalidate a visible exit.
 const f=frame(s()),point=f.p.clone().addScaledVector(f.right,-3.15).addScaledVector(f.f,.02)
 const box=(x,y,z)=>w.createCollider(R.ColliderDesc.cuboid(.17,.24,.17).setTranslation(x,y,z))
 const obstacle=box(point.x,point.y+.92,point.z);w.updateSceneQueries()
 rejected('blocked-landing',()=>btn('exit').click())
 assert(!state().exit)
 w.removeCollider(obstacle,true);w.updateSceneQueries();step(2);assert(state().exit)
 globalThis.weather54=false
 rejected('late-weather',()=>btn('exit').click())
 assert(!state().exit);globalThis.weather54=true;step(2);assert(state().exit)
 driveAway(1,83.18);choose(1.2)
 finish(start('reverse',-1,2.05),-1)
 back();choose(1.7);finish(start('middle',1,4.05,4),1)
 driveAway(-1,76.2);choose(.5);finish(start('slow',1,1.35),1)
 back();choose(3.1)
 for(const kind of ['cancel','brake','blur','weather','obstacle']){
   if(s()>71.4)back()
   choose(2.4)
   start(kind,1,7.1)
   step(13)
   let fixture=null
   if(kind==='cancel')press()
   if(kind==='brake')custom('brake').click()
   if(kind==='blur')window.dispatchEvent(new Event('blur'))
   if(kind==='weather')globalThis.weather54=false
   if(kind==='obstacle'){
     globalThis.obstacleCase=true
     const p=frame(s()+2.65).p
     fixture=box(p.x,p.y+.92,p.z);w.updateSceneQueries()
   }
   const before=log(kind+'-request')
   step()
   const hit=log(kind+'-next')
   assert.equal(hit.trial,'')
   if(fixture)assert.equal(hit.block,'m02.visible.obstruction')
   else assert.equal(hit.arm,'brake')
   settle()
   const after=log(kind+'-stop')
   assert(after.s<78.32&&!after.exit&&!after.trial&&after.command==='PARK'&&after.arm==='brake')
   if(fixture){
     w.removeCollider(fixture,true);w.updateSceneQueries()
     globalThis.obstacleCase=false
   }
   globalThis.weather54=true;step(30)
   assert(s()===after.s&&v()===0&&!state().trial)
   rejected(kind+'-refuse',()=>btn('exit').click())
   stops.push({kind,before,hit,after});tracking=''
 }
 back();choose(2.3);start('takeover',1,6.75);step(12)
 tracking='';key('KeyS');step();assert(state().command==='PARK'&&v()>0&&!state().trial)
 until(()=>v()===0,150);const zero=log('reverse-zero')
 until(()=>v()<0,45);const moved=log('reverse-moving')
 assert(moved.n-zero.n>=9&&moved.s<zero.s);key('KeyS',false)
 custom('brake').click();settle()
 // Cross the window without ever enabling assistance. Reject an expired offer.
 choose(3.1);key('KeyW')
 until(()=>state().trial==='辅助试停');const offered=log('manual-offer')
 until(()=>!state().trial);const late=log('manual-too-late')
 press();step(4);assert(!state().trial&&v()>0&&state().exit)
 until(()=>s()>=82.82);key('KeyW',false);custom('brake').click();settle()
 const outside=log('manual-past');assert(outside.s>81.04&&!outside.trial)
 rejected('manual-refuse',()=>btn('exit').click())
 const home=service.berths[0]
 btn('auto').click();step(2)
 const picker=panel().children.find(b=>b.dataset?.m02Picker)
 const dest=picker.children.find(b=>b.dataset?.m02Destination===home.id)
 assert(!picker.hidden&&dest&&!dest.disabled);dest.click();step(2)
 const auto=log('auto-start');assert(auto.mode==='AUTO'&&auto.target===home.id)
 let autoTicks=0
 until(()=>{assert(!state().trial);autoTicks++;return d.m02Station===home.id&&v()===0},5500)
 step(5);const returned=log('auto-home')
 assert(Math.abs(returned.s-home.sM)<=.04&&!returned.target&&!returned.mode&&returned.exit)
 btn('exit').click();until(()=>!r.busy(),90);step(6)
 const exit=log('platform-exit');assert(phys.grounded&&phys.capsule.isEnabled()&&exit.phase==='walk')
 put('trace.local.json',JSON.stringify(rows))
 return {status:'PASS',mark,normalSteps,err,seatErr,runs,stops,records,steps:rows.length,others,autoTicks,home:home.sM}
})
