// Feedback goes to the real virtual stick. No game object is written or called.
import assert from 'node:assert/strict'
export async function run(api){
 const {page,info,collect,mark,wait,current,up,tap,touch,shot,anchor,checkStorage,landed,frames,
        destination,waypoints,platform,sourceStop,slide,save}=api
 const still=q=>q.train[1]===landed.train[1]&&q.train[2]===0
 const onFoot=q=>q.phase==='walk'&&!q.busy&&q.foot&&q.collider&&!q.trial[0]
 const rect=await page.evaluate(()=>{
   const stick=document.getElementById('stick'),b=stick.getBoundingClientRect()
   if(!stick.contains(document.elementFromPoint(b.x+b.width*.5,b.y+b.height*.5)))throw Error('stick occluded')
   return [b.x+b.width/2,b.y+b.height/2,b.width*.355,b.height*.355]
 })
 assert(rect[2]>=20)
 info.layouts.stick=rect
 const gap=(q,[x,z])=>Math.hypot(x-q.actor[0],z-q.actor[2])
 const steps=[]
 info.steering=steps
 for(const [i,goal] of waypoints.entries()){
   let q=await current(),miss=gap(q,goal)
   const label='C'+(i+1)
   for(let pass=0;pass<9&&miss>.072;pass++){
     assert(onFoot(q)&&still(q)&&!q.mode)
     const radius=miss>3?.807:miss>1.25?.732:miss>.78?.654:miss>.45?.495:miss>.28?.395:miss>.18?.306:miss>.115?.244:.201
     const end=miss>3?.57:miss>1.25?.405:miss>.78?.29:miss>.45?.203:miss>.28?.125:miss>.18?.092:miss>.115?.062:.039
     const point={x:rect[0]+rect[2]*radius*(goal[0]-q.actor[0])/miss,y:rect[1]+rect[3]*radius*(goal[1]-q.actor[2])/miss}
     assert(await page.evaluate(({x,y})=>document.querySelector('#stick').contains(document.elementFromPoint(x,y)),point))
     const before=q.step
     let best=miss,lastImproved=before,cut
     await touch('touchStart',point)
     try{
       cut=await wait(label+'-leg-'+pass,r=>{
         assert(onFoot(r)&&still(r),'walking contact or stationary vehicle lost')
         const d=gap(r,goal)
         if(d<best-.001){lastImproved=r.step;best=d}
         return d<end||d>best+.027||r.step-lastImproved>=42||r.step-before>=235
       },310,true)
     }finally{await up()}
     const released=await current()
     q=await wait(label+'-rest-'+pass,r=>r.step>=released.step+12&&onFoot(r)&&still(r),100,true)
     const residual=gap(q,goal)
     steps.push({label,pass,before,cut:cut.step,rest:q.step,miss,best,residual,radius})
     console.log(label,pass,before,cut.step,q.step,'gap',miss,residual,'foot',q.foot,'board',q.board,'call',q.call)
     await collect()
     miss=residual
   }
   await mark(label,q)
   assert(miss<=.075&&onFoot(q)&&still(q),label+' waypoint miss '+miss)
   if(i===1||i===2)await shot(label)
 }
 const ready=await wait('north-deck',q=>q.call[0]&&!q.call[1]&&!q.board&&q.hud?.controls.call?.hit&&onFoot(q)&&still(q),120)
 assert(ready.text.endsWith('点按请求召车 · 将核验站位与线路')&&ready.owner===landed.owner)
 info.deckError=Math.hypot(...ready.actor.map((x,i)=>x-platform[i]))
 assert(info.deckError<.105)
 info.atRequest=await checkStorage()
 await shot('call-ready')
 const start=landed.train[1]
 await tap('call')
 const dispatch=await wait('dispatch',q=>q.mode==='AUTO'&&q.target===destination&&q.call[0]&&q.call[1]&&!q.board&&onFoot(q),90)
 assert(dispatch.train[1]>=start&&dispatch.train[1]<start+.32)
 const rolling=await wait('empty-moving',q=>q.train[1]>start+1&&q.train[2]>.1&&q.mode==='AUTO'&&!q.board&&onFoot(q),390)
 await shot('empty-moving')
 const arrived=await wait('north-arrived',q=>q.station===destination&&!q.mode&&!q.target&&q.board&&!q.call[0]&&onFoot(q)&&q.train[2]===0&&q.hud?.controls.board?.hit,590)
 assert(arrived.train[1]===sourceStop&&arrived.owner===landed.owner)
 info.emptyM=arrived.train[1]-start
 await shot('arrived')
 await tap('board')
 const seat=await wait('north-ride',q=>q.phase==='ride'&&q.revision===3&&q.busy&&!q.collider&&q.enabled&&q.hud?.controls.exit?.hit,165)
 assert(seat.station===destination&&seat.train[1]===sourceStop&&seat.train[2]===0&&seat.value===3.1&&!seat.call[0]&&!seat.trial[0])
 await shot('north-ride')
 // Exercise the original controls only while parked. Do not select another route.
 info.extra=[]
 const parked=q=>q.phase==='ride'&&q.revision===3&&q.train[1]===sourceStop&&q.train[2]===0&&!q.target&&!q.mode
 async function old(name,op){
   try{
     const r=await op()
     assert(parked(r))
     info.extra.push([name,'PASS',r.step])
   }catch(e){info.extra.push([name,'HOLD',String(e)]);console.warn('secondary',name,String(e))}
   save()
 }
 await old('brake',async()=>{
   await tap('brake')
   return await wait('brake',q=>parked(q)&&q.arm==='brake'&&q.command==='PARK'&&q.text.includes('制动停车'),70)
 })
 if(seat.controls.includes('选择站点')){
   await old('pick',async()=>{
     await tap('auto')
     const opened=await wait('picker-open',q=>q.picker&&parked(q)&&!q.enabled,85)
     info.picker=await page.evaluate(()=>{
       const buttons=Array.from(document.querySelectorAll('#m02-rail-controls [data-m02-picker] button'))
       return buttons.filter(b=>b.getClientRects().length).map(b=>{
         const r=b.getBoundingClientRect()
         return [b.textContent,b.disabled,b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))]
       })
     })
     await shot('picker')
     return opened
   })
   if((await current()).picker)await old('close',async()=>{
     await tap('auto')
     return await wait('picker-close',q=>!q.picker&&parked(q)&&q.enabled,85)
   })
 }
 if((await current()).enabled){
   await old('speed-down',()=>slide('speed-down',.43,v=>v>1.2&&v<2.1))
   if((await current()).value!==3.1)await old('speed-back',()=>slide('speed-back',1,v=>v===3.1))
 }
 await tap('exit')
 const ground=await wait('north-ground',q=>q.revision===4&&onFoot(q)&&q.station===destination&&q.board&&!q.call[0]&&!q.mode&&!q.target,145)
 assert(ground.train[1]===sourceStop&&ground.train[2]===0&&ground.owner===landed.owner)
 await shot('north-ground')
 const steady=await wait('finish',q=>q.step>=ground.step+24&&q.revision===4&&onFoot(q)&&q.board&&q.station===destination&&q.train[2]===0,120)
 const saved=await anchor()
 info.finishSave={layer:saved.layer,region:saved.region}
 info.finished=true
 await collect()
 const segment=frames.filter(q=>q.step>=landed.step&&q.step<=ready.step)
 assert(segment.every(q=>onFoot(q)&&still(q)))
 const walked=segment.slice(1).reduce((s,q,i)=>s+Math.hypot(...q.actor.map((x,k)=>x-segment[i].actor[k])),0)
 info.walkChordM=walked
 console.log('closed loop',walked,info.emptyM,ground.train[1],steady.step,info.finishSave)
}

