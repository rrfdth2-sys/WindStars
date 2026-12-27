// Existing four-stop through service. Foot input and on-screen buttons only.
import assert from "node:assert/strict"
import {writeFileSync as write,existsSync} from "node:fs"
import {join,resolve} from "node:path"
import {pathToFileURL} from "node:url"
import {createHash} from "node:crypto"
process.umask(0o077)
const [driver,recovery,web,out]=process.argv.slice(2).map(s=>resolve(s))
assert(out&&!existsSync(out))
const {scenario}=await import(pathToFileURL(join(driver,"tests/m04-tour/scenario.mjs")))

await scenario(recovery,web,async s=>{
 const {game,phys,r,pos,canvas,mod,T,book,step}=s,p=game.p,ds=canvas.dataset
 const first="m02.silver-foothills.foot",next="m02.north-ring.pine"
 const events=[],path=[],commands=[],detours=[]
 const digest=createHash("sha256")
 const run={steps:0,forward:0,reverse:0,peakForward:0,peakReverse:0,pausedTicks:0,first,turn:next}
 const writeReport=(stage,status="IN PROGRESS")=>{
   const data={stage,status,events,path,detours,commands,run,sha256:digest.copy().digest("hex"),timing:s.timing(),
    audit:{...s.audit,final:canvas.__p0SealedRead(),guard:canvas.__p0Guard53()}}
   write(out,JSON.stringify(data,null,2)+"\n",{mode:0o600})
 }
 assert(!book.data.position&&Math.hypot(p.x,p.z-115)<.001)
 const {mines}=await mod("preview/m04-tour/paths")
 const legs=[20,...mines.slice(1,9),[-90.39,32],[-94.34,24],[-94.33,16],[-92.48,8],[-91.43,0],[-92.48,-8],[-94.33,-16],[-94.34,-24],[-90.39,-32],[-86.47,-36],[-81.16,-40],[-74.91,-44],[-68.84,-48],[-63.79,-52],[-59.85,-56],[-61.12,-60],[-61.3,-65],[-61,-69.3],[-58.5,-71.5],[-53.5,-72.05],[-48.913,-71.50],[-46.2,-69.4],[-43.72,-67.32],[-43,-67.22],[-42.45,-67.56],[-41.52,-68.26],[-39.0175,-69.8208],26]
 const advance=q=>{step(q);digest.update(JSON.stringify(["walk",...q.toArray(),...p.toArray(),+phys.grounded])+"\n")}
 const dir=new T.Vector3()
 let air=0,climb=0
 for(const [n,node] of legs.entries()){
   if(typeof node==="number")for(let i=0;i<node;i++)advance(dir.setScalar(0))
   else {
    const [x,z]=node,dist=()=>Math.hypot(p.x-x,p.z-z)
    const v=n<legs.length-5?1:.68
    let min=Infinity,age=0,tries=0
    while(dist()>.15){
      if(min-dist()>.01){min=dist();age=0}
      if(++age>38){
        assert(++tries<=6&&n<legs.length-5,"Foot route blocked at "+n+" "+p.toArray())
        const hand=tries%3===0?-1:1
        const a=Math.atan2(z-p.z,x-p.x)+hand*1.45
        const count=tries%3===0?85:40
        detours.push({n,tick:pos().tick,hand,count,p:pos().p})
        console.log("detour",detours.at(-1))
        for(let j=0;j<count;j++)advance(dir.set(Math.cos(a),0,Math.sin(a)))
        min=Infinity;age=0
      }
      advance(dir.set(x-p.x,0,z-p.z).normalize().multiplyScalar(Math.min(v,dist()*1.6)))
      assert(!r.busy()&&phys.capsule.isEnabled()&&pos().tick<7200)
      if(!phys.grounded)air++
      if(game.climb)climb++
    }
   }
   r.updateUI()
   path.push({n,goal:node,at:pos().p,tick:pos().tick,m:pos().m,ground:phys.grounded})
   console.log(n,pos().tick,pos().p,ds.m02DualActive,ds.m02CanBoard)
   writeReport("walk")
 }
 run.walkAir=air;run.walkClimb=climb
 assert(ds.m02Station===first&&ds.m02CanBoard==="true"&&phys.canStand(p)&&phys.grounded)
 const owner=ds.m02DualActive,train=ds.m02Cart
 assert(owner==="m02.silver-foothills")
 const others=()=>JSON.parse(ds.m02DualTrains).filter(v=>v[0]!==owner)
 const parked=others()
 assert.equal(parked.length,2)
 const controls=()=>document.body.children.find(x=>x.id==="m02-rail-controls"&&!x.hidden)
 const bar=controls()
 const key=k=>bar.querySelector('[data-m02="'+k+'"]')
 const picker=bar.children.find(b=>b.dataset.m02Picker)
 const trip=bar.children.find(b=>b.dataset.m02Cruise)
 const item=(panel,title)=>panel.children.find(b=>b.textContent===title)
 const readState=()=>({tick:pos().tick,owner:ds.m02DualActive,phase:ds.m02RidePhase,station:ds.m02Station,
    serial:+ds.m02RideRevision,s:+ds.m02RailS,v:+ds.m02Speed,mode:ds.m02StopMode,target:ds.m02Target,trip:ds.m02Cruise,
    blocker:ds.m02Blocker,cart:ds.m02Cart,capsule:phys.capsule.isEnabled(),health:game.health,ground:phys.grounded})
 const mark=name=>{const q=readState();events.push({name,...q});console.log(name,q);writeReport(name)}
 const tap=(parent,b,label)=>{
   assert(parent&&!parent.hidden&&b&&!b.hidden&&!b.disabled&&typeof b.onclick==="function","control "+label)
   commands.push([pos().tick,label])
   b.click();r.updateUI()
 }
 const tick=()=>{
   step();r.updateUI()
   const q=readState()
   assert(q.owner===owner&&!q.blocker&&q.health===100,JSON.stringify(q))
   assert.deepEqual(others(),parked)
   run.steps++
   if(q.v>0)run.forward++
   if(q.v<0)run.reverse++
   run.peakForward=Math.max(run.peakForward,q.v);run.peakReverse=Math.min(run.peakReverse,q.v)
   if(q.trip==="pause")run.pausedTicks++
   digest.update(JSON.stringify(q)+"\n")
   return q
 }
 const wait=(name,cond,max=3600)=>{
   for(let i=0;i<max;i++){const q=tick();if(cond(q)){mark(name);return}}
   throw Error(name+" "+JSON.stringify(readState()))
 }
 mark("at-platform")
 tap(bar,key("board"),"上车")
 wait("seated",q=>q.phase==="ride"&&!q.capsule,100)
 tap(bar,key("auto"),"选择站点")
 assert(!picker.hidden)
 run.available=picker.children.filter(b=>!b.hidden&&b.dataset.m02Destination).map(b=>[b.dataset.m02Destination,b.textContent])
 assert.equal(run.available.length,4)
 tap(picker,item(picker,"编辑巡航"),"编辑巡航")
 assert(!trip.hidden)
 const loop=item(trip,"环线（当前未闭合）")
 assert(loop&&loop.disabled);run.loopDisabled=true
 for(const name of ["终点 北环望湖站","往返","确认巡航"])tap(trip,item(trip,name),name)
 wait("auto-depart",q=>q.trip==="run"&&q.mode==="AUTO"&&q.v>.2&&q.s>7&&q.target===next)
 tap(trip,item(trip,"暂停巡航"),"暂停巡航")
 wait("held",q=>q.trip==="pause"&&q.v===0&&!q.station,360)
 const held=+ds.m02RailS
 for(let i=0;i<60;i++)assert.equal(tick().s,held)
 mark("held-one-second")
 tap(trip,item(trip,"确认巡航"),"确认巡航")
 wait("resumed",q=>q.trip==="run"&&q.mode==="AUTO"&&q.v>0&&q.s>held&&q.target===next,240)
 wait("north-stop",q=>q.station===next&&q.v===0&&q.trip==="run")
 wait("auto-reverse",q=>q.mode==="AUTO"&&q.target===first&&q.v<0&&q.trip==="run",240)
 wait("home-stop",q=>q.station===first&&q.v===0&&q.trip==="off",4500)
 run.terminalDelta=Math.hypot(...ds.m02Cart.split(",").map((v,i)=>+v-Number(train.split(",")[i])))
 assert(run.terminalDelta<.041&&Math.abs(+ds.m02RailS-events[0].s)<=.04)
 tap(bar,key("exit"),"下车")
 wait("home-foot",q=>q.phase==="walk"&&q.ground&&q.capsule&&ds.m02CanBoard==="true",150)
 assert(phys.canStand(p)&&game.health===100)
 assert.equal(+ds.m02RideRevision,2)
 assert.deepEqual(others(),parked)
 writeReport("home-foot","PASS")
 console.log("PASS",run)
})
