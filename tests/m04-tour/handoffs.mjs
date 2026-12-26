// Local staged V2 handoffs, using the existing native walking inputs. No position fixtures.
import assert from "node:assert/strict"
import {writeFileSync,appendFileSync,mkdirSync} from "node:fs"
import {join} from "node:path"
import {scenario,walk} from "./scenario.mjs"
import {operator} from "./operator.mjs"
import {bindTour} from "./journal.mjs"
import {json,digest} from "../../tools/m04-a/pins.mjs"

const [recovery,atlas,lane,source,pose,out]=process.argv.slice(2)
assert(out&&["meadow","pass","return","train"].includes(lane),"RECOVERY RAILS meadow|pass|return|train FRESH_LOCAL_COPY LOCAL_POSE NEW_DIR")
const seed=json(source),origin=json(pose),now=Date.now()
const expected=origin.before??origin.end??origin.home?.end
assert(expected?.ground&&expected.min===100&&expected.p.length===3)
if(origin.savedKeys!==undefined)assert(Object.keys(seed).length===origin.savedKeys)
else assert(origin.home?.end&&Object.keys(seed).length>0)
mkdirSync(out,{mode:0o700})
const record=x=>{appendFileSync(join(out,"approach.ndjson"),JSON.stringify(x)+"\n",{mode:0o600});console.log(Math.round((Date.now()-now)/1000),x.kind,x.id??"",x.tick,x.m,x.p,x.hp)}
await scenario(recovery,atlas,async s=>{
  const {mod,game,phys,r,pos,canvas,world,book,d,T}=s,p=game.p
  assert(book.data.position&&!r.busy())
  const {copyPrefix}=await mod("core/u01-v2-copy"),{SLOT}=await mod("core/save")
  const {walks,watch,bridge}=await mod("preview/m04-tour/paths")
  assert.equal(digest(walks.pass),s.m.routeD)
  const idle=n=>{for(let k=0;k<n;k++)s.step();r.updateUI()}
  idle(18)
  const error=Math.hypot(...pos().p.map((v,i)=>v-expected.p[i]))
  assert(error<.25&&phys.canStand(p)&&phys.grounded&&pos().hp===100)
  record({kind:"restore",...pos(),error})
  function checkpoint(id,yaw=0){
    const current=pos()
    assert(!r.busy()&&current.ground&&!game.air&&!game.fly&&!game.climb&&!game.swim&&phys.canStand(p))
    assert.equal(current.min,100)
    assert(!r.yardTransferSaveTarget?.()&&phys.capsule.isEnabled())
    const cold=canvas.forgeColdReadOnly()
    assert(cold.buffersEnabled&&cold.retained===52211)
    book.data.position=world.locate(p,yaw)
    assert(book.persist())
    const slot=Object.fromEntries([...localStorage.data].filter(([k])=>k.startsWith(copyPrefix)))
    assert.deepEqual(JSON.parse(slot[copyPrefix+SLOT]),book.data)
    const pose={kind:"foot",id,...current,yaw,stand:true,station:canvas.dataset.m02Station,
      enabledBuffers:cold.buffersEnabled,active:cold.activeForge,session:d.base.session.snapshot().discovered.length}
    writeFileSync(join(out,id+".slot.local.json"),JSON.stringify(slot),{flag:"wx",mode:0o600})
    writeFileSync(join(out,id+".pose.json"),JSON.stringify(pose,null,2)+"\n",{flag:"wx",mode:0o600})
    record(pose)
  }
  const way=(n)=>{const q=pos();assert(!r.busy()&&!game.swim&&q.hp===100);record({kind:"way",id:n,...q})}
  if(lane==="pass"){
    // Same through-stride as surface.mjs. The first saved position is before any clues.
    assert(Math.hypot(p.x,p.z-115)<.28)
    for(const [n,[x,z]] of walks.pass.entries()){
      const loop=n>=bridge.length-1, stop=loop||n===0
      const radius=loop ? .145 : stop ? .14 : x>=92&&x<=96&&z<=40 ? .16 : .53
      const dir=new T.Vector3(),dist=()=>Math.hypot(x-p.x,z-p.z)
      let best=Infinity,stall=0
      while(dist()>radius){
        if(best-dist()>.013){best=dist();stall=0}
        assert(++stall<=98&&pos().tick<7000,"blocked "+[n,x,z,...p.toArray()])
        const span=p.x>104&&p.x<110&&p.z>-3&&p.z<37
        const stride=span&&phys.wall ? .4 : p.x>91.5&&p.x<99&&p.z<40 ? .76 : 1
        s.step(dir.set(x-p.x,0,z-p.z).normalize().multiplyScalar(Math.min(stride,stop?dist()*1.6:1)))
      }
      if(n===0)idle(15)
      way(n)
      const marker=n-(bridge.length-1)
      if(marker===3){idle(21);assert.equal(d.base.session.snapshot().discovered.length,0);checkpoint("pass")}
      if(marker===4){idle(16);checkpoint("mouth",Math.atan2(139-p.x,p.z+16))}
      if(marker===9){idle(16);checkpoint("brook",Math.atan2(142-p.x,p.z+22))}
      if(marker===15){idle(16);checkpoint("wings",Math.atan2(147.25-p.x,p.z+30.35))}
      if(marker===18){
        idle(30)
        const found=d.base.session.snapshot()
        assert.equal(found.discovered.length,4)
        assert.equal(found.collected.length,0)
        checkpoint("summit",Math.atan2(p.x-149.7,-46.4-p.z))
        break
      }
    }
  }else if(lane==="train"){
    const ui=await bindTour(s,()=>{})
    assert.equal(ui.select("04").leg,"up")
    const op=operator(s,e=>record({kind:"ride",...pos(),id:e.event,info:e}))
    op.ascend()
    assert.equal(d.visit.snapshot().phase,"walking")
    assert.equal(s.guide.snapshot().leg,"dye")
    const car=canvas.dataset.m02Cart,station=p.clone()
    checkpoint("platform",Math.atan2(-126.121642-p.x,p.z+216.386353))
    for(const [i,node] of walks.dye.entries()){
      const q=walk(s,[node],{eps:.115,pace:(i<=5||i>=15) ? .78 : 1})
      assert(!q.air&&!q.wet)
      if([1,2,8,18,19].includes(i))idle(30)
      if(i===20)idle(18)
      way(i)
      if(i===7)checkpoint("cloth")
      if(i===8)checkpoint("dye",Math.atan2(-125.65-p.x,p.z+224.65))
    }
    assert.equal(d.visit.snapshot().phase,"back")
    assert.equal(canvas.dataset.m02Cart,car)
    const error=p.distanceTo(station)
    assert(error<.22&&canvas.dataset.m02CanBoard==="true")
    assert.equal(s.guide.snapshot().visited.length,0)
    op.board("m02.silver-ridge.b")
    assert.equal(canvas.dataset.m02Cart,car)
    assert.equal(+canvas.dataset.m02RideRevision,3)
    assert.equal(d.visit.snapshot().phase,"returned")
    assert.deepEqual(s.guide.snapshot().visited,["岩台晒染坡"])
    record({kind:"reboard",...pos(),journal:s.guide.snapshot(),phase:d.visit.snapshot().phase,error,sameCar:canvas.dataset.m02Cart===car})
  }else{
    const entries=lane==="meadow"?{5:"rock",13:"petal"}:{13:"copper",18:"mica"}
    const road=walks[lane],views=watch[lane]
    for(const [i,node] of road.entries()){
      walk(s,[node]);way(i)
      if(entries[i]){idle(20);checkpoint(entries[i])}
      if(views[i]){
        idle(26)
        const [x,z]=views[i].look
        checkpoint(entries[i-1]+"-view",Math.atan2(x-p.x,p.z-z))
        if(i===Math.max(...Object.keys(views).map(Number)))break
      }
    }
  }
  record({kind:"finish",...pos(),timing:s.timing()})
},store=>{
  for(const [k,v] of Object.entries(seed)){
    assert(k.startsWith("windstars.u01-g-m02-unified-copy-v2."))
    store.setItem(k,v)
  }
})
