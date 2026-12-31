// One ordinary trail pickup in the old world, then a separate launch from identical bytes.
// No map jumps, slot writes, game API mutations, synthetic quest or key changes.
id=pass
const log=(kind,extras={})=>{
 const live=snapshot(),slot=projection(localStorage.getItem(primaryKey)),saved=saveProof()
 const rec={pass,kind,step:report.ticks,chain:latch76.copy().digest('hex'),live,slot,saved,found:io.found.length,notices:labels.slice(),...extras}
 row('journal',rec)
 assert.deepEqual(saved.data,saved.slot)
 assert(saved.quality===2&&saved.adaptive===false&&saved.protected&&saved.compatible&&saved.writable)
 assert(live.l==='L0'&&!dialog.open&&!rail.busy())
 assert.deepEqual(io.read().keys,[])
 console.log(pass,kind,report.ticks,live.p.map(x=>+x.toFixed(3)),io.found.length,labels.slice(-1))
 return rec
}
const star='windstars.base.star.001'
const confirmCount=n=>{
 assert.deepEqual(io.found,n?[0]:[])
 assert.deepEqual(book.data.stars,n?[star]:[])
 assert.deepEqual(JSON.parse(localStorage.getItem(primaryKey)).stars,book.data.stars)
 assert.deepEqual(JSON.parse(localStorage.getItem(oldKey)).found,io.found)
}
const start=log(fresh?'natural-spawn':'restored')
confirmCount(fresh?0:1)
assert(stable(start.live))
const target=[land.trail(106),106]
const gap=()=>Math.hypot(game.p.x-target[0],game.p.z-target[1])
const held=(x,z,until,limit)=>{
 const mag=.84/Math.hypot(x,z),yaw=io.read().yaw
 const a=mag*(x*Math.cos(yaw)+z*Math.sin(yaw)),b=mag*(x*Math.sin(yaw)-z*Math.cos(yaw))
 const n=report.ticks
 row('orders',{kind:'hold',pass,n,x:a,y:b,limit,from:game.p.toArray()})
 say(0,0,'pointerdown')
 try{
  say(a,b,'pointermove')
  while(!until()&&report.ticks-n<limit)tick()
 }finally{say(0,0,'pointerup')}
 row('orders',{kind:'released',pass,n:report.ticks,p:game.p.toArray(),found:io.found.length,stick:io.read().stickId})
 assert(until(),'walk budget reached')
 assert(io.read().stickId<0)
}
if(fresh){
 assert(gap()>10&&xz(start.live.p,[0,0,115])<.25)
 phase76='walk-trail'
 held(target[0]-game.p.x,target[1]-game.p.z,()=>io.found.length===1,495)
 confirmCount(1)
 const hit=log('pickup',{gap:gap()})
 assert(hit.gap<1.8&&labels.filter(s=>s==='星光  +1').length===1)
}else{
 const before=projection(localStorage.getItem(primaryKey))
 assert(before.at&&before.counts.stars===1&&labels.every(s=>!s.includes('星光')))
 // Approach the old pickup instead of moving away, so a duplicated collectible would fire.
 phase76='resume-walk'
 const p0=start.live.p
 const u=target[0]-game.p.x,v=target[1]-game.p.z
 assert(Math.hypot(u,v)<2.5)
 held(u||-.3,v||-.35,()=>xz(p0,game.p.toArray())>1.20,118)
 assert(labels.every(s=>!s.includes('星光')))
 confirmCount(1)
}
phase76='release-and-settle'
tick(26)
for(let i=0;i<65&&!stable(snapshot());i++)tick()
const end=snapshot()
assert(stable(end)&&!dialog.open&&xz(end.p,start.live.p)>(fresh?8:.65))
assert(!book.notice||!book.notice.includes('保护'))
const beforeHide=storeTag(localStorage.getItem(primaryKey))
row('orders',{kind:'pagehide',pass,n:report.ticks,p:end.p})
window.dispatchEvent(new Event('pagehide'))
confirmCount(1)
const last=log('pagehide-saved',{beforeHide,delta:xz(end.p,start.live.p)})
assert(last.slot.at.layer===end.l&&last.slot.at.region===sha(end.region))
assert(Math.hypot(...last.slot.at.offset.map((v,i)=>v-world.locate(game.p,end.yaw).xyz[i]))<.03)
assert(last.saved.legacy==='d2d523f4e85929d6d6531a4987942bcd3e1ace12e4de71dbeadc3bd671083375')
assert(!fresh?last.saved.main!==start.saved.main:true)
assert(localStorage instanceof FileLocal&&sessionStorage.length===0)
localStorage.audit('close')
seq=io.found.length
