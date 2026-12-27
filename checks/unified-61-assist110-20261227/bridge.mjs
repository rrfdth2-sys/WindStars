// Leave the stopped cart, walk the four original C waypoints in the same session,
// then call that same vehicle from its actual position. No reload between modes.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {host} from './bridge-host.mjs'
const before=JSON.parse(read(new URL('before.json',import.meta.url)))
await host(async({r,T,stats,game,p,phys,w,d,tick,world,put,guard})=>{
 const V=T.Vector3
 const panel=()=>document.body.children.find(a=>a.id==='m02-rail-controls'&&!a.hidden)
 const btn=k=>panel()?.querySelector('[data-m02="'+k+'"]')
 const custom=k=>document.body.children.flatMap(a=>a.children).find(b=>b.dataset.m02===k)
 const trial=custom('trial'),call=custom('call')
 const trains=()=>JSON.parse(d.m02DualTrains),others=trains().slice(1),owner=trains()[0][0]
 const s=()=>trains()[0][1],v=()=>trains()[0][2],deck=new V(...before.platform)
 const n=()=>stats.ticks,records=[],ticks=[],windows={}
 const mark=name=>{
   const q={name,n:n(),s:s(),v:v(),riding:r.mounted(),calling:r.calling(),ground:phys.grounded&&phys.capsule.isEnabled(),
     call:!!panel()&&!call.hidden&&!call.disabled,trial:!!panel()&&!trial.hidden,canBoard:d.m02CanBoard==='true',phase:d.m02RidePhase,
     step:+d.m02RideRevision,tiles:phys.chunks.size,active:guard().active}
   records.push(q);console.log(name,n(),s(),v(),q.phase,q.call,q.trial)
 }
 let pos=s(),phase='ride',walked=0,onFoot=0,first=0,seen=0,queries=0,checks=0,rays=0,clicking=false,scans=0
 const stand=phys.canStand,cast=w.castRay,sweep=w.castShape
 phys.canStand=function(...a){if(clicking)checks++;if(r.calling())queries++;return stand.apply(this,a)}
 w.castRay=function(...a){if(clicking&&new Error().stack.includes('stockSafe'))rays++;return cast.apply(this,a)}
 w.castShape=function(...a){if(clicking)scans++;return sweep.apply(this,a)}
 Error.stackTraceLimit=30
 function advance(dir){
   const previous=p.clone()
   if(dir)tick(1,dir);else tick()
   assert.equal(trains()[0][0],owner);assert.deepEqual(trains().slice(1),others)
   assert(!(r.calling()&&r.busy())&&(trial.hidden||call.hidden))
   const x=s(),u=v()
   assert(x-pos>=-1e-10&&x-pos<=3.1/60+.0005&&u>=0&&u<=3.1)
   assert(phys.chunks.size>=9&&phys.chunks.size<=18)
   windows[phys.chunks.size]=(windows[phys.chunks.size]||0)+1
   if(phase==='walk'||phase==='call'){
     assert(phys.grounded&&phys.capsule.isEnabled()&&!game.air&&!game.climb&&!game.swim&&!game.fly&&!phys.wall&&!r.busy()&&trial.hidden)
     assert(!world.inside(p)&&world.layer(p)==='L0'&&p.distanceTo(previous)<.07)
     if(phase==='walk'){
       walked+=p.distanceTo(previous);onFoot++
       assert(!r.calling()&&x===rest&&u===0)
       if(panel()&&!call.disabled&&!call.hidden)first||=n()
     }else{
       assert(p.distanceTo(deck)<.12)
       if(r.calling())assert(!r.board()&&call.disabled&&d.m02StopMode==='AUTO'&&d.m02Target===before.id)
       seen++
     }
   }
   ticks.push([n(),x,u,+r.calling(),+r.busy(),+r.mounted(),+phys.capsule.isEnabled(),+phys.grounded,
     +(!!panel()&&!call.hidden&&!call.disabled),+(!!panel()&&!trial.hidden),phys.chunks.size,guard().active])
   pos=x
 }
 const many=k=>{for(let i=0;i<k;i++)advance()}
 const until=(pred,cap)=>{for(let i=0;i<cap&&!pred();i++)advance();assert(pred())}
 const key=(code,down)=>assert(r.keyEvent({code,repeat:false},down))
 const reference=80.030182
 assert(call&&trial&&s()===3.6&&game.localUse());many(40);assert(r.mounted())
 key('KeyW',true);until(()=>v()>0&&reference-s()<=8.1,2000);key('KeyW',false);many(10)
 assert(!trial.hidden&&call.hidden);mark('trial-request')
 trial.onclick({isTrusted:true});assert(btn('exit').hidden);advance()
 assert(trial.textContent==='取消试停'&&!r.calling())
 until(()=>v()===0,900);many(10);const rest=s()
 assert(Math.abs(rest-reference)<.02&&r.mounted()&&call.hidden&&!btn('exit').hidden)
 mark('trial-stopped');btn('exit').click();many(62)
 assert(!r.busy()&&phys.grounded&&phys.capsule.isEnabled()&&v()===0&&s()===rest)
 mark('trial-ground');phase='walk';many(10)
 for(const [i,[x,z]] of before.path.entries()){
   const goal=new V(x,0,z)
   for(let j=0;;j++){
     const u=goal.clone().sub(p).setY(0),gap=u.length()
     if(gap<.075)break
     assert(j<420,'waypoint '+i)
     const pace=i!==2?.65:gap<.92&&gap>.27?.84:.73
     advance(u.normalize().multiplyScalar(Math.min(pace,gap*1.8)))
   }
   mark('C'+(i+1))
 }
 many(16);mark('platform')
 assert(first&&p.distanceTo(deck)<.1&&!call.disabled&&!call.hidden&&trial.hidden&&!r.board()&&!r.calling())
 clicking=true;try{call.click()}finally{clicking=false}
 assert(r.calling()&&!r.busy()&&call.disabled&&s()===rest&&v()===0&&checks===2&&rays===72)
 trial.onclick({isTrusted:true});assert(r.calling()&&!r.mounted())
 phase='call';mark('dispatch');until(()=>!r.calling(),900)
 assert(queries===seen&&s()===before.sourceStop&&v()===0&&d.m02CanBoard==='true'&&!phys.railWindow&&phys.chunks.size===9)
 mark('arrived');phase='board';many(12)
 btn('board').click();many(32);assert(r.mounted()&&trial.hidden&&call.hidden&&!r.calling());mark('station-seated')
 btn('exit').click();many(40)
 assert(!r.busy()&&phys.capsule.isEnabled()&&phys.grounded&&d.m02CanBoard==='true'&&!r.calling())
 mark('station-ground');put('ticks.local.json',JSON.stringify(ticks))
 return {status:'PASS',records,walked,onFoot,first,checks,rays,scans,queries,seen,windows,emptyM:s()-rest}
})

