const endTest=(complete)=>{
 trip.messages=messages;trip.total=total75;trip.maxStep=stride75;trip.airOpen=air75;trip.flags=Object.keys(observedFlags).length
 trip.solves=worldSteps;trip.solver=canvas.__p0SolverRead();trip.sealed=canvas.__p0SealedRead()
 trip.fleet=[g.vehicles,g.lifts];trip.keys=old.length;trip.saves=saves;trip.health=game.health;trip.final=lastRow75
 trip.cars=priorCars;trip.receiver=[status().receiver.closed,status().receiver.bufferEnabled,status().receiver.bufferSolid]
 trip.startActive=begin.active;trip.snap=guideAt();trip.start=originP
 if(complete){
  assert(stand75()&&role()&&available('call')&&lastRow75.gap<.35&&!stuck75)
  assert(!guide.active()&&guideAt().visited.length===0)
  trip.highFloor=floor72();report.state='AT_STATION'
 }
}
if(!report.guided){
 const area=nature.blockers.filter(([x,z])=>x>=-113&&x<=-32&&z>=-243&&z<=-81)
 const heights=[]
 for(let x=-113;x<=-32;x++)for(let z=-243;z<=-81;z++)heights.push([x,z,height(x,z),land.path(x,z)])
 const marks=[]
 scene.traverse(o=>{
   if(!o.name||!/(bridge|deck|foot|walk|path|apron|board|station|transfer|timber)/i.test(o.name)||!o.geometry)return
   const b=new T.Box3().setFromObject(o);if(b.min.x<=-35&&b.max.x>=-132&&b.max.z>=-240&&b.min.z<=-86&&b.max.y>=8)marks.push([o.name,b.min.toArray(),b.max.toArray()])
 })
 flush('survey.local.json',{area,heights,marks})
 console.log('terrain',area.length,marks.length)
}
tick(24)
assert(stand75()&&world.layer(game.p)==='L0'&&Math.hypot(game.p.x-destination[0],game.p.z-destination[2])<.08)
originP=point75();at75('ore-upper','arrival')
const entries=()=>{
 const list=document.createElement('div')
 let closed=false
 guide.menu(list,game.p,()=>{closed=true})
 const panel=list.parts[0],rows=(panel.parts??[]).filter(b=>typeof b.onclick==='function')
 const strings=b=>typeof b==='string'?b:[b.textContent??'',...(b.parts??[]).map(strings)].join('')
 const texts=rows.map(strings)
 return {texts,select:s=>{const found=rows.filter(b=>strings(b).includes(s));assert(found.length===1&&!found[0].disabled&&!found[0].hidden);found[0].click();assert(closed)}}
}
trip.menu=entries().texts
if(report.guided){
 entries().select('松岭南站');assert(guide.active());tick(1)
}
let done=false,readIndex=0
const startWall=Date.now()
while(!done&&Date.now()-startWall<900000){
 const lines=here('commands.jsonl').split('\n').slice(0,-1)
 if(readIndex===lines.length){Atomics.wait(delay72,0,0,170);continue}
 const batch=JSON.parse(lines[readIndex++])
 assert(Array.isArray(batch))
 for(const cmd of batch){
  const [op,label,...args]=cmd
  phase75=label;actions75.push([report.ticks,cmd])
  // Drive only from the text the player sees. No target coordinates, camera writes or direct motion.
  if(op==='arrows'){
   assert(report.guided&&guide.active())
   let held=false,run=false,seenHint="",since=0
   trip.decisions=[]
   while(guide.active()&&report.ticks<5600){
    const cue=guide.hint(game.p,io.read().yaw)
    const m=/^([↑↗→↘↓↙←↖]) (.+) · (\d+) m$/.exec(cue)
    if(!m||stuck75||phys.wall||report.ticks-since>150){console.warn("stop at cue",cue,report.ticks,point75());break}
    if(cue!==seenHint){since=report.ticks;seenHint=cue}
    const dir="↑↗→↘↓↙←↖".indexOf(m[1])*Math.PI/4
    const close=/缓行|中线|小转弯|站台|放慢/.test(m[2])
    const fast=!close&&Number(m[3])>4
    const amp=Number(m[3])<=1?.52:1
    phase75="arrows"
    trip.decisions.push([report.ticks,cue,fast,amp])
    if(fast!==run){key72("ShiftLeft",fast);run=fast}
    stick75(Math.sin(dir)*amp,-Math.cos(dir)*amp,held?'pointermove':'pointerdown');held=true
    for(let t=0;t<6&&guide.active()&&!stuck75&&!phys.wall;t++)tick()
   }
   if(held)stick75(0,0,'pointerup')
   if(run)key72("ShiftLeft",false)
   tick(16);at75(label,'release')
   if(guide.active()||stuck75||phys.wall){done=true;endTest(false);break}
   continue
  }
  if(op==='walk'){if(!walk75(label,...args))break}
  else if(op==='wait'){assert(Number.isInteger(args[0])&&args[0]<=120);tick(args[0]);at75(label,'wait')}
  else if(op==='finish'||op==='hold'){done=true;endTest(op==='finish');break}
  else assert.fail('Unknown command')
 }
 console.log('batch',readIndex,'at',report.ticks)
}
