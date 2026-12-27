import assert from 'node:assert/strict'
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
const inRange=q=>q.train[1]>=80.76&&q.train[1]<=81.04
const parked=q=>q.phase==='ride'&&q.arm==='brake'&&q.command==='PARK'&&q.reason==='BRAKE'&&q.train[2]===0&&q.v===0&&!q.station&&!q.mode&&!q.target
export async function run(api){
 const {page,info,save,collect,mark,wait,current,hold,up,tap,touch,shot,anchor,checkStorage,saved}=api
 async function picture(name){
   if(!['exit','landed','away','board','refused'].includes(name))return
   try{await shot(name)}catch(e){(info.imageErrors??=[]).push([name,String(e)]);save()}
 }
 let stop=await current()
 assert(parked(stop)&&stop.value===.5&&stop.revision===1)
 async function trim(i,aim){
   const d=aim-stop.train[1],sign=Math.sign(d),remain=Math.abs(d)
   const threshold=aim-sign*(remain>.49?.389:remain+.005)
   await hold(sign===1?'forward':'back')
   let cut
   try{
     cut=await wait('trim'+i,q=>q.command==='DRIVE'&&q.train[2]*sign>(remain>.49?.40:remain>.32?.146:remain>.23?.07:0)&&(q.train[1]-threshold)*sign>=0,1200,true)
   }finally{await up()}
   await tap('brake')
   await mark('trim'+i,cut)
   const rest=await wait('stopped'+i,parked,220)
   console.log('distance after releasing',i,rest.train[1]-cut.train[1])
   return rest
 }
 let launch
 for(let i=0;i<8;i++){
   if(!inRange(stop)){
     stop=await trim(i,80.911)
     if(!inRange(stop))continue
   }
   const stable=await wait('stable'+i,q=>parked(q)&&q.step>=stop.step+18&&q.train[1]===stop.train[1],95)
   assert(stable.trip==='off'&&!stable.board&&stable.weather!==2&&stable.revision===1)
   info.atStop=await checkStorage()
   assert.deepEqual(await anchor(),saved)
   await tap('exit')
   const event=await wait('decision'+i,q=>q.phase==='exit'&&q.revision===2||q.phase==='walk'&&q.revision===2||
     q.phase==='ride'&&q.revision===1&&q.text.includes('停稳再下车')&&q.step>=stable.step+24,125)
   if(event.revision===2){launch=event;break}
   assert(parked(event)&&event.train[1]===stable.train[1])
   stop=await trim('retry'+i,80.29)
 }
 assert(launch&&launch.revision===2&&inRange(launch))
 assert(launch.train[1]===stop.train[1])
 if(launch.phase==='exit'&&launch.text==='跨栏下车')await picture('exit')
 const landed=await wait('ground',q=>q.phase==='walk'&&q.foot&&q.collider&&q.board&&q.revision===2&&!q.busy,160)
 assert(!landed.station&&landed.train[1]===stop.train[1]&&landed.train[2]===0)
 assert(landed.controls.includes('上车')&&landed.text.includes('跨栏上车'))
 const ground=await anchor()
 assert(ground.region==='windstars.base.site.mirror'&&ground.layer==='L0')
 assert(Math.abs(ground.yaw)<.00001)
 info.groundSave={region:ground.region,layer:ground.layer,yaw:ground.yaw}
 info.landing=landed.actor
 info.atLanding=await checkStorage()
 await picture('landed')
 await (await import('./walk.mjs')).run({...api,landed,ground,picture})
}
