"""Independent old-control and denied-exit probe. Reuse the primary touch harness, never its telemetry."""
from pathlib import Path
import sys,hashlib,json
if not __debug__:raise SystemExit('assertions required')
d=Path(sys.argv[1])
original=(d/'drive.mjs').read_bytes()
assert hashlib.sha256(original).hexdigest()=='a814385090b33f98a23afdd330679a6b91ee583e3ec092c943d83d49ce19fe92'
s=original.decode()
s=s[:s.index(" await hold('forward')")]
s=s.replace("await shot('origin');await tap('board')","await tap('board')")
s=s.replace("return {hud:measure(ui),now:", """const run=document.getElementById('ws-full-perf-run'),copy=document.getElementById('ws-full-perf-copy')
    const r=run.getBoundingClientRect(),range=document.createRange()
    range.selectNodeContents(run)
    const ink=range.getBoundingClientRect(),points=[[.5,.5],[.2,.25],[.2,.75],[.8,.25],[.8,.75]]
    const runHits=points.filter(([x,y])=>run.contains(document.elementFromPoint(r.x+x*r.width,r.y+y*r.height))).length
    return {walkUI:{runHits,label:run.textContent,lines:range.getClientRects().length,copyHidden:copy.hidden,
       copyBoxes:copy.getClientRects().length,copyDisplay:getComputedStyle(copy).display,
       rect:[r.left,r.top,r.right,r.bottom],ink:[ink.left,ink.top,ink.right,ink.bottom]},hud:measure(ui),now:""")
s+=r"""
 const parked=q=>q.phase==='ride'&&q.revision===1&&!q.station&&q.train[2]===0&&q.arm==='brake'&&q.command==='PARK'
 await hold('forward')
 let f
 try{f=await wait('drive',q=>q.train[1]>6.85&&q.train[2]>1.8,410,true)}
 finally{await up()}
 await mark('drive',f)
 await tap('exit')
 const reject=await wait('rejected',q=>q.phase==='ride'&&q.revision===1&&q.text.includes('请先在任一站台停稳再下车'),105)
 const still=await wait('station-required',parked,210)
 assert(still.train[1]>6.85&&!still.collider&&!still.station&&still.busy)
 await hold('back')
 let reverse
 try{reverse=await wait('back',q=>q.train[2]<-.78&&q.gear===-1&&q.train[1]<still.train[1]-.75,270,true)}
 finally{await up()}
 await mark('back',reverse)
 await tap('brake')
 const rest=await wait('braked',q=>parked(q)&&q.text.includes('制动停车'),160)
 assert(rest.train[1]<reverse.train[1]&&rest.train[1]>3.65)
 await tap('auto')
 await wait('picker',q=>q.picker&&!q.enabled,85)
 const point=await page.evaluate(full=>{
    const b=Array.from(document.querySelectorAll('#m02-rail-controls [data-m02-destination]')).find(a=>a.dataset.m02Destination===full)
    if(!b||b.disabled)throw Error('home not available')
    const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
    if(!b.contains(document.elementFromPoint(x,y)))throw Error('home occluded')
    return {x,y}
 },home)
 try{await touch('touchStart',point)}finally{await up()}
 const cruise=await wait('return',q=>q.mode==='AUTO'&&q.target===home&&q.train[2]<0&&!q.enabled,135)
 const arrived=await wait('home',q=>q.station===home&&q.train[2]===0&&q.phase==='ride'&&!q.mode&&!q.target&&q.enabled,780)
 assert(Math.abs(arrived.train[1]-3.6)<=.04)
 await tap('exit')
 const landed=await wait('home-ground',q=>q.phase==='walk'&&q.revision===2&&q.board&&q.foot&&q.collider&&!q.busy,110)
 await collect()
 // Walk via a real touch only after the return. Stop at the first rail-free frame.
 const stick=await page.evaluate(()=>{
    const b=document.querySelector('#stick'),r=b.getBoundingClientRect(),x=r.x+r.width*.5,y=r.y+r.height*.72
    if(!b.contains(document.elementFromPoint(x,y)))throw Error('stick occluded')
    return {x,y}
 })
 let foot
 await touch('touchStart',stick)
 try{
   foot=await wait('off-deck',q=>!q.panels&&q.foot&&q.collider&&!q.busy&&q.phase==='walk',210,true)
 }finally{await up()}
 await mark('off-deck',foot)
 const outside=await wait('walk-hud',q=>q.step>=foot.step+18&&q.foot&&q.collider&&!q.busy&&!q.panels,100)
 await shot('walk-hud')
 info.after=await checkStorage();assert.deepEqual(info.after,info.before)
 await collect()
 assert(info.inputs.every(e=>e[3]&&e[1]!=='pointercancel'&&e[4]==='touch'))
 assert(frames.every(q=>!q.oldErrors&&!q.call[0]&&!q.trial[0]&&!q.block&&!q.full&&!q.fallback&&!q.lost&&!q.motion83Fault&&!q.cabin85Fault))
 assert.deepEqual(errors,[])
 info.status='PASS'
 save()
 console.log('PASS',info.frames,frames.at(-1).step,info.after.preserved)
}catch(e){
 info.status='HOLD';info.failure=String(e);console.error('HOLD',e)
 try{await collect()}catch{}save();throw e
}finally{await ctx.close()}
"""
with (d/'old.mjs').open('x') as f:f.write(s)

