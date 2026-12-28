tick(24)
assert(stand75()&&world.layer(game.p)==='L0'&&Math.hypot(game.p.x,game.p.z-115)<.12)
originP=point75()
at75('meadow','start')
if(!report.guided){
 const blockers=nature.blockers.filter(([x,z])=>x>15&&x<52&&z>=73&&z<=122)
 const grid=[]
 for(let x=18;x<52;x++)for(let z=75;z<112;z++)grid.push([x,z,height(x,z)])
 flush('survey.local.json',{blockers,grid})
 for(const args of JSON.parse(here('survey.json'))){
  phase75=args[0]
  if(!walk75(...args))break
 }
}else{
 const menus=trip.menus=[], decisions=trip.decisions=[], stops=trip.stops=[]
 function menu(){
   const list=document.createElement('div')
   let closed=false
   guide.pause()
   guide.menu(list,game.p,()=>{closed=true})
   const panel=list.parts.find(p=>p.dataset?.m04Quay==='lantern-tea')
   assert(panel?.open)
   const all=b=>typeof b==='string'?b:[b.textContent??'',...(b.parts??[]).map(all)].join('')
   const buttons=panel.parts.filter(b=>typeof b.onclick==='function')
   const labels=buttons.map(all)
   menus.push([report.ticks,all(panel.parts[0]),...labels])
   return {select:v=>{
     const matches=buttons.filter(b=>all(b).includes(v))
     assert(matches.length===1&&!matches[0].disabled)
     matches[0].click()
     assert(closed);console.log('select',v,report.ticks)
   }}
 }
 menu().select('看茶罐')
 assert(guide.active())
 tick()
 let held=false,sprint=false,asked=0,prev='',from=report.ticks
 const release=()=>{
   if(held)stick75(0,0,'pointerup')
   if(sprint)key72('ShiftLeft',false)
   held=sprint=false
 }
 while(guide.active()&&report.ticks<3300){
  const cue=guide.hint(game.p,io.read().yaw)
  if(cue!==prev){prev=cue;from=report.ticks}
  if(stuck75||phys.wall||report.ticks-from>150){console.log('blocked',cue,point75());break}
  if(cue.includes('停步看茶案')||cue.includes('地图答题')){
   release();phase75='watch'
   for(let j=0;j<36;j++){
     tick(2)
     io.follow(1/30)
     io.camera.updateMatrixWorld(true)
     guide.observe(io.camera,1/30,true)
   }
   const pauseCue=guide.hint(game.p,io.read().yaw)
   console.log('view',pauseCue,point75())
   if(!pauseCue.includes('地图答题'))break
   assert(asked<2)
   stops.push([report.ticks,pauseCue,point75(),io.camera.position.toArray()])
   menu().select(asked===0?'两只':'一只')
   assert(guideAt().index===(asked===0?8:9))
   asked++;tick();continue
  }
  if(cue.startsWith('松开移动')){release();phase75='stop';tick(25);continue}
  const q=/^([↑↗→↘↓↙←↖]) (.+) · (\d+) m$/.exec(cue)
  if(!q){console.log('unhandled',cue,point75());break}
  const angle='↑↗→↘↓↙←↖'.indexOf(q[1])*Math.PI/4
  const fast=Number(q[3])>6&&!/茶|灯|紫藤|柱|青罐|进棚|石板/.test(q[2])
  const amp=Number(q[3])<=1?.55:1
  decisions.push([report.ticks,cue,+fast,amp])
  if(fast!==sprint){key72('ShiftLeft',fast);sprint=fast}
  phase75='walk'
  stick75(Math.sin(angle)*amp,-Math.cos(angle)*amp,held?'pointermove':'pointerdown')
  held=true
  for(let i=0;i<6&&guide.active()&&!stuck75&&!phys.wall;i++)tick()
 }
 release()
 console.log('summary',report.ticks,guideAt(),point75(),decisions.length)
 if(!guide.active()&&guideAt().stamped)menu()
 assert(asked===2&&!guide.active()&&guideAt().stamped&&menus.at(-1)[1].includes("已收录"))

}
tick(30)
at75('finish','stand')
Object.assign(trip,{total:total75,first:originP,latest:lastRow75,maxStep:stride75,solver:canvas.__p0SolverRead(),sealed:canvas.__p0SealedRead(),startActive:begin.active,fleet:[g.vehicles,g.lifts],messages,launchStars,ledger,finishedStars:counter.found,quay:copy.book.data.visits.includes('windstars.base.trail.quay'),snap:guideAt(),keys:old.length,saves,receiver:[status().receiver.closed,status().receiver.bufferEnabled,status().receiver.bufferSolid]})
assert(stand75()&&lastRow75.gap<.65&&!stuck75&&counter.found.includes(3)&&trip.quay&&!guide.active())
report.state='ROUND_TRIP'
