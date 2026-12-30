// One fast and one cancelled click. Field-only guard, no WorldCore rerun.
// Landing selection and warp are event spies based on the prior measured trajectory.
const probe={name:'short-negative',enforce:'pre',transform(){return null}}
hook15(probe)
async function negative15({mod,land}){
 const {rows}=JSON.parse(here('B.raw.json'))
 const origin=new T.Vector3().fromArray(rows[15].actor)
 const at=new T.Vector3().fromArray(rows[17].actor)
 const [cx,cy,cz]=rows[16].cam
 const scene=new T.Scene(),n=await mod('nature'),grass=n.meadow(scene)
 const archive15=n.archiveFor(scene),quality=2
 const main=here('src/main.ts'),mapSource=read('src/map.ts','utf8')
 assert.equal(sha(main),meta15.candidate['src/main.ts'])
 /* original menu binder */
 const el=k=>document.getElementById(k)
 const id='windstars.base.strata.crystal'
 const releaseControls=()=>{},noop=()=>{},no=()=>false
 let warps=0,landings=0
 const game={p:origin.clone(),time:0,resetFootActions:noop,warp(x,y,z){warps++;this.p.set(x,y,z)}}
 const m04tour={clear:noop,pause:noop}
 const world={markers:[{id,at,layer:'L-1',title:'辉晶洞窟'}],points:[],layer:()=>game.p.equals(origin)?'L0':'L-1'}
 const rail={busy:no,mounted:no,perfTravelClear:()=>true}
 const phys={capsule:{isEnabled:()=>true},carriers:[]}
 const chooseLanding=()=>{landings++;return at.clone()}
 const {travelBlock}=await mod('perf-travel')
 const {stations,stationById}=await mod('cartography/stations')
 const route={sites:[{name:'origin'}],count:0};route.next=route.sites[0]
 install({world,chooseLanding,travelBlock,rail,phys,game,sites:land.sites,ground:land.ground,stationById,stations,
  diveSites:[],route,open:[0],LAYERS:(await mod('core/protocol')).LAYERS,stopTracking:noop,releaseControls,m04tour,
  toast:noop,dialog,androidPreviewScope:false,view:noop,archive15,quality})
 attachReader15()
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
 const select=()=>{
   assert(dialog.open)
   el('layerNav').children.find(x=>x.dataset.layer==='L-1').click()
   const group=el('journey').children.find(x=>x.id==='mapPanel')
   const button=group.children.find(x=>x.id==='destinations').children.find(x=>x.id===id)
   assert(button&&!button.disabled&&archive15.current)
   return button
 }
 el('map').click()
 assert(!archive15.current)
 const initial=scene.children.length
 select()
 const first=archive15.current
 await wait(0)
 const before=elapsed15(),cancelReady=first.stats.checks
 el('close').click()
 const closed=elapsed15()
 assert(!dialog.open&&!archive15.current&&!first.stats.held&&!warps&&!landings)
 el('map').click()
 const reopened=elapsed15()
 assert(dialog.open&&!archive15.current&&game.p.equals(origin))
 await first.done
 const drained=elapsed15()
 assert(!load15.open&&!load15.readsLive&&!first.stats.inflight&&first.stats.checks===cancelReady)
 assert(!warps&&!landings&&!live.g.size&&scene.children.length===initial)
 const cancel={release:first.stats.reason,atMs:before-first.stats.start,ready:cancelReady,hits:first.stats.hits,fallback:first.stats.misses,
   clickMs:closed-before,reopenMs:reopened-closed,drainedMs:drained-before,held:first.stats.held,opened:dialog.open,
   aborted:load15.aborted,requests:load15.requests,read:load15.fsBytes,warps,landings,unchanged:game.p.equals(origin)}
 const dest=select()
 const second=archive15.current
 assert.notEqual(second,first)
 await wait(17)
 const click=elapsed15()
 dest.click()
 const accepted=elapsed15()
 assert(second.selected&&!dialog.open&&warps===1&&landings===1&&game.p.equals(at))
 grass(cx,cz,2,cy,1)
 const finish=elapsed15()
 assert.equal(live.g.size,49)
 const liveHeld=second.stats.held
 const activeAfter=!!archive15.current
 archive15.cancel("end-of-test")
 await second.done
 const end=elapsed15(),s=second.stats
 const cells=JSON.parse(here('window.json')).cells
 const keys=JSON.parse(here('coords.json')).slice(0,49)
 let equal=0
 for(const [key,m]of live.g){
   const h=createHash('sha256')
   for(const k of ['position','tint','sway'])h.update(m.geometry.attributes[k].array)
   equal+=+(h.digest('hex')===cells[keys.indexOf(key)].data)
 }
 const fast={liveHeld,activeAfter,release:second.stats.reason,atMs:click-s.start,ready:s.nSelect,atTake:s.nFirst,hits:s.hits,fallback:s.misses,broken:s.broken,
   original:calls15[0],restore:calls15[2],confirmedMs:accepted-click,grassMs:finish-accepted,
   startThroughGrassMs:finish-s.start,drainAfterGrassMs:end-finish,held:s.held,inflight:s.inflight,
   requests:load15.requests-cancel.requests,read:load15.fsBytes-cancel.read,aborted:load15.aborted-cancel.aborted,
   equal,warps,landings,open:load15.open}
 assert.equal(s.hits+s.misses,49);assert.equal(calls15[0],s.misses);assert.equal(calls15[2],s.hits)
 assert.equal(s.nFirst?49:0,s.hits);assert.equal(equal,49)
 assert(!s.held&&!s.inflight&&!load15.open&&!archive15.current)
 flush('negatives.json',{fieldOnly:true,arrivalSpy:true,negativeRuns:2,cancelWaitMs:0,fastWaitMs:17,cancel,fast})
 console.log(JSON.stringify({cancel,fast}))
}
await withHost(null,null,negative15,'field')
