// Field-only host. Prohibit both local and session storage, including reads hidden inside catch blocks.
const watch={installations:0,reads:0,writes:0}
for(const key of ['localStorage','sessionStorage']){
 const fail=()=>{watch.reads++;throw Error('field storage access')}
 Object.defineProperty(globalThis,key,{configurable:true,get:fail,set(value){
  if(!(value instanceof Memory)){watch.writes++;throw Error('unexpected storage initialization')}
  watch.installations++
  const bound={get:fail,set(){watch.writes++;throw Error('storage mutation')}}
  Object.defineProperty(globalThis,key,bound)
  Object.defineProperty(globalThis.window,key,bound)
 }})
}
async function storageGuard({land,mod,active,waters}){
 assert(!active.trial&&active.exteriors.length===1&&active.districts.length===3)
 const nature=await mod('nature'),{shieldBanks}=await mod('cartography/water/bank-roots')
 const ref=JSON.parse(here('bake.json')),records=JSON.parse(here('check.json'))
 const a=newLayer(nature),b=newLayer(nature),digests=[]
 loadIndex();assert(current.files)
 const modes=['raw','br','gzip','raw','br']
 land.beginLandmarks()
 const controls=Array.from({length:4},()=>land.rand())
 land.beginLandmarks()
 assert.equal(land.rand(),controls[0])
 for(const [i,r]of ref.rows.entries()){
  const key=ctx12.area[r.name]
  const m=a.tile(...key)
  assert.equal(checkMesh(a,m),r.geometry)
  dispose(a,m)
 }
 assert.equal(land.rand(),controls[1])
 const detach=shieldBanks(b.scene,waters)
 for(let j=4;j>=0;j--){
   const name=names12[j],key=ctx12.area[name]
   current.mode=modes[j]
   const m=b.select(...key)
   b.tiles.set(String(key),m);b.apply(m.geometry,2,0,0)
   assert.equal(b.trial.count(m.geometry),ref.rows[j].vertices)
   if(name==='bank')assert.equal(m.geometry.attributes.position.count,records.masks[0].realBank.after)
   else assert.equal(checkMesh(b,m),ref.rows[j].geometry)
 }
 assert.equal(land.rand(),controls[2])
 // Original release invokes a tile refresh for the actual S4 bank.
 current.mode='br';detach()
 for(const [j,r]of ref.rows.entries()){
  const m=b.tiles.get(String(ctx12.area[r.name]))
  const d=checkMesh(b,m)
  assert.equal(d,r.geometry)
  digests.push(d)
 }
 assert.equal(land.rand(),controls[3])
 assert.equal(current.misses,0);assert.equal(current.used,6)
 empty(b)
 assert.deepEqual(watch,{installations:2,reads:0,writes:0})
 flush('state.json',{fieldOnly:true,guard:watch,worldStorageTested:false,mixedModes:modes,reverse:true,bankRefresh:true,
   accepted:current.used,missed:current.misses,unchangedLandmarkDraws:controls.length,restored:digests})
 console.log('No storage access during field initialization, generation, replay, bank registration or release',watch)
}
await withHost(null,null,storageGuard,'field')
