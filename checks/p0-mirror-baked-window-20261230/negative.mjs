// One fast and one cancelled click. Field-only guard, no WorldCore rerun.
// Landing selection and warp are event spies based on the prior measured trajectory.
const probe={name:'short-negative',enforce:'pre',transform(){return null}}
hook13(probe)
async function negative13({mod,land}){
 const {rows}=JSON.parse(here('B.raw.json'))
 const origin=new T.Vector3().fromArray(rows[15].actor)
 const at=new T.Vector3().fromArray(rows[17].actor)
 const [cx,cy,cz]=rows[16].cam
 const scene=new T.Scene(),n=await mod('nature'),grass=n.meadow(scene)
 const archive13=n.archiveFor(scene),quality=2
 const main=here('src/main.ts'),mapSource=read('src/map.ts','utf8')
 assert.equal(sha(main),meta13.candidate['src/main.ts'])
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
  toast:noop,dialog,androidPreviewScope:false,view:noop,archive13,quality})
 attachReader13()
 const wait=()=>new Promise(resolve=>setTimeout(resolve,17))
 const select=()=>{
   assert(dialog.open)
   el('layerNav').children.find(x=>x.dataset.layer==='L-1').click()
   const group=el('journey').children.find(x=>x.id==='mapPanel')
   const button=group.children.find(x=>x.id==='destinations').children.find(x=>x.id===id)
   assert(button&&!button.disabled&&archive13.current)
   return button
 }
 el('map').click()
 assert(!archive13.current)
 const initial=scene.children.length
 select()
 const first=archive13.current
 await wait()
 const before=elapsed13(),cancelReady=first.stats.timeline.length
 el('close').click()
 const closed=elapsed13()
 assert(!dialog.open&&!archive13.current&&!first.stats.held&&!warps&&!landings)
 el('map').click()
 const reopened=elapsed13()
 assert(dialog.open&&!archive13.current&&game.p.equals(origin))
 await first.done
 const drained=elapsed13()
 assert(!load13.open&&!load13.readsLive&&!first.stats.inflight&&first.stats.timeline.length===cancelReady)
 assert(!warps&&!landings&&!live.g.size&&scene.children.length===initial)
 const cancel={atMs:before-first.stats.start,ready:cancelReady,hits:first.stats.hits,fallback:first.stats.misses,
   clickMs:closed-before,reopenMs:reopened-closed,drainedMs:drained-before,held:first.stats.held,opened:dialog.open,
   aborted:load13.aborted,requests:load13.requests,read:load13.fsBytes,warps,landings,unchanged:game.p.equals(origin)}
 const dest=select()
 const second=archive13.current
 assert.notEqual(second,first)
 await wait()
 const click=elapsed13()
 dest.click()
 const accepted=elapsed13()
 assert(second.selected&&!dialog.open&&warps===1&&landings===1&&game.p.equals(at))
 grass(cx,cz,2,cy,1)
 const finish=elapsed13()
 assert(!archive13.current&&live.g.size===49)
 await second.done
 const end=elapsed13(),s=second.stats
 const cells=JSON.parse(here('window.json')).cells
 const keys=JSON.parse(here('coords.json'))
 let equal=0
 for(const [key,m]of live.g){
   const h=createHash('sha256')
   for(const k of ['position','tint','sway'])h.update(m.geometry.attributes[k].array)
   equal+=+(h.digest('hex')===cells[keys.indexOf(key)].data)
 }
 const fast={atMs:click-s.start,ready:s.nSelect,atTake:s.nFirst,hits:s.hits,fallback:s.misses,broken:s.broken,
   original:calls13[0],restore:calls13[2],confirmedMs:accepted-click,grassMs:finish-accepted,
   startThroughGrassMs:finish-s.start,drainAfterGrassMs:end-finish,held:s.held,inflight:s.inflight,
   requests:load13.requests-cancel.requests,read:load13.fsBytes-cancel.read,aborted:load13.aborted-cancel.aborted,
   equal,warps,landings,open:load13.open}
 assert.equal(s.hits+s.misses,49);assert.equal(calls13[0],s.misses);assert.equal(calls13[2],s.hits)
 assert.equal(s.nFirst,s.hits);assert.equal(equal,49)
 assert(!s.held&&!s.inflight&&!load13.open&&!archive13.current)
 flush('negatives.json',{fieldOnly:true,arrivalSpy:true,negativeRuns:2,mapWaitMs:17,cancel,fast})
 console.log(JSON.stringify({cancel,fast}))
}
await withHost(null,null,negative13,'field')
