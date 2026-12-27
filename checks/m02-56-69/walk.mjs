import assert from 'node:assert/strict'
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
export async function run(api){
 const {page,info,save,collect,mark,wait,current,hold,up,tap,touch,picture,anchor,checkStorage,landed,ground,frames}=api
 const here=landed.actor, car=landed.train[1]
 const delta=q=>[here[0]-q.actor[0],here[2]-q.actor[2]]
 const miss=q=>Math.hypot(...delta(q))
 const grounded=q=>!q.busy&&q.foot&&q.collider&&q.train[1]===car&&q.train[2]===0
 const rect=await page.evaluate(()=>{
   const stick=document.getElementById('stick'),b=stick.getBoundingClientRect()
   if(!stick.contains(document.elementFromPoint(b.x+b.width*.5,b.y+b.height*.5)))throw Error('stick occluded')
   return [b.x+b.width/2,b.y+b.height/2,b.width*.355,b.height*.355]
 })
 assert(rect[2]>=20)
 info.layouts.stick=rect
 const stick=(x,z,amount)=>({x:rect[0]+x*amount*rect[2],y:rect[1]+z*amount*rect[3]})
 async function leg(label,point,pred,steps){
    await touch('touchStart',point)
    let cutoff
    try{cutoff=await wait(label,pred,steps,true)}finally{await up()}
    await mark(label,cutoff)
    const q=await current()
    return await wait(label+'-rest',r=>r.step>=q.step+12&&grounded(r),90)
 }
 const far=await leg('explore',stick(.61921576,-.78522088,.672),q=>grounded(q)&&!q.board&&miss(q)>=2.49,235)
 assert(!far.board&&miss(far)>2.4&&far.train[1]===car&&far.train[2]===0)
 info.distance=distance(here,far.actor)
 info.farHorizontal=miss(far)
 info.atExploration=await checkStorage()
 save()
 await picture('away')
 let returning=await current()
 for(let i=0;i<10&&(!returning.board||miss(returning)>.119);i++){
   const [dx,dz]=delta(returning),len=Math.hypot(dx,dz)
   if(len<.015)break
   const amount=len>1.1?.607:len>.52?.425:len>.27?.317:len>.18?.249:.207
   const aim=len>1.1?.73:len>.52?.34:len>.27?.161:len>.18?.094:.067
   const point=stick(dx/len,dz/len,amount)
   const prior=returning.step
   let best=len
   returning=await leg('return'+i,point,q=>{
      const m=miss(q);best=Math.min(best,m)
      return grounded(q)&&(m<aim||m>best+.035||q.step-prior>185)
   },245)
   console.log('remaining',i,len,miss(returning),returning.board)
 }
 if(!returning.board&&miss(returning)<.18) return await retryBoard()
 assert(returning.board&&grounded(returning)&&distance(here,returning.actor)<.18)
 await board()
 async function retryBoard(){
   returning=await wait('recheck-standing',q=>q.board&&grounded(q)&&distance(here,q.actor)<.18,65)
   await board()
 }
 async function board(){
   const ready=await wait('returned',q=>q.board&&grounded(q)&&q.text.includes('跨栏上车')&&q.controls.includes('上车'),65)
   info.returnError=distance(here,ready.actor);info.returnHorizontal=miss(ready)
   assert(info.returnError<.18&&ready.revision===2&&!ready.station)
   info.atReturn=await checkStorage()
   save()
   await picture('returned')
   await tap('board')
   const climb=await wait('climb',q=>q.phase==='board'&&q.busy&&!q.collider&&q.revision===3,110)
   assert(climb.text==='跨栏上车'&&climb.train[1]===car)
   await picture('board')
   const seat=await wait('back-in-seat',q=>q.phase==='ride'&&q.revision===3&&q.enabled&&q.train[1]===car&&q.train[2]===0,170)
   assert(seat.command==='PARK'&&seat.arm==='brake'&&seat.value===.5)
   const foot=await anchor()
   assert(foot.region===ground.region&&foot.layer==='L0')
   info.atReboard=await checkStorage()
   info.walkSpan=ready.step-landed.step
   await collect()
   const onFoot=frames.filter(q=>q.step>=landed.step&&q.step<=ready.step)
   assert(onFoot.every(grounded))
   info.maxRange=Math.max(...onFoot.map(q=>distance(here,q.actor)))
   info.onFootFrames=onFoot.length
   save()
   await hold('back')
   let moving
   try{moving=await wait('drive-again',q=>q.train[1]<car-.39&&q.v<-.15&&q.command==='DRIVE'&&q.gear===-1,245,true)}finally{await up()}
   await tap('brake')
   await mark('drive-again',moving)
   const last=await wait('final-park',q=>q.arm==='brake'&&q.command==='PARK'&&q.reason==='BRAKE'&&q.v===0&&q.train[2]===0&&q.s<80.76,210)
   await tap('exit')
   const refused=await wait('adjacent-refused',q=>q.phase==='ride'&&q.train[1]===last.train[1]&&q.revision===3&&q.text.includes('停稳再下车')&&q.step>=last.step+24,150)
   assert(!refused.board&&refused.busy&&!refused.collider&&!refused.station&&refused.v===0&&refused.command==='PARK')
   assert.deepEqual(await anchor(),foot)
   info.atRejection=await checkStorage()
   save()
   await picture('refused')
 }
}
