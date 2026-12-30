
// Keep all original expressions in place. Each wrapper observes and returns its original result.
const original='5ce21918696aca8422e0d498dc2676e6870dda8907fb4727cb5fea0c511c7e86'
const {keys,groups}=JSON.parse(here('private.json'))
const once=(s,x,y)=>{assert.equal(s.split(x).length,2,x);return s.replace(x,()=>y)}
const names=['height','path','reserved','cliff','circleOne','circleTwo','tooLow','road','accepted','random']
let row,tile
const seen=globalThis.__rejectTrace={
 install:cb=>{tile=cb},bump:(k,v)=>{if(k==='random'||k==='path'||k==='height'||v)row[k]++;return v}
}
const probe={name:'original-census',enforce:'pre',transform(source,id){
 if(!id.endsWith('/src/nature.ts'))return null
 assert.equal(sha(source),original)
 let s=source
 for(const [k,expr]of [
  ['height','height(x, z)'],['path','path(x, z)'],['reserved','reserved(x, z)'],['cliff','riverPass?.cliff(x,z)'],
  ['circleOne','hypot(x - 38, z - 76) < 15'],['circleTwo','hypot(x - 130, z + 142) < 8'],
  ['tooLow','y < 0.58'],['road','p < 1.12 + rand() * 0.49']
 ])s=once(s,expr,'globalThis.__rejectTrace.bump("'+k+'",'+expr+')')
 s=once(s,'    const rand = () =>','    const next = () =>')
 s=once(s,'    const pos: number[] = [],','    const rand=()=>globalThis.__rejectTrace.bump("random",next());\n    const pos: number[] = [],')
 s=once(s,'      let size = 0.164','      globalThis.__rejectTrace.bump("accepted",true);let size = 0.164')
 s=once(s,'  const crag =','  globalThis.__rejectTrace.install(tile);\n  const crag =')
 return {code:s,map:null}
}}
async function census({mod}){
 const {meadow}=await mod('nature')
 const scene=new T.Scene(),rows=[]
 meadow(scene)
 assert.equal(typeof tile,'function')
 const start=scene.children.length
 const aggregate=createHash('sha256')
 for(const k of keys){
   row=Object.fromEntries(names.map(s=>[s,0]))
   const mesh=tile(...k.split(',').map(Number))
   assert.equal(mesh.parent,scene)
   assert.equal(row.height,1560);assert.equal(row.path,1560)
   row.skipHeight=row.reserved+row.cliff+row.circleOne+row.circleTwo
   row.skipPath=row.skipHeight+row.tooLow
   assert.equal(row.skipPath+row.road+row.accepted,1560)
   row.bytes=0
   const digest=createHash('sha256')
   for(const n of ['position','tint','sway']){
     const v=mesh.geometry.attributes[n].array;digest.update(v);row.bytes+=v.byteLength
   }
   assert.equal(row.bytes,mesh.geometry.attributes.position.count*28)
   row.data=digest.digest('hex');aggregate.update(row.data)
   rows.push(row)
   scene.remove(mesh);mesh.geometry.dispose()
 }
 assert.equal(scene.children.length,start)
 const cohorts={}
 for(const [label,ks]of Object.entries(groups)){
  const ids=ks.map(k=>keys.indexOf(k));assert(ids.every(i=>i>=0))
  const sums=Object.fromEntries([...names,'skipHeight','skipPath','bytes'].map(k=>[k,ids.reduce((s,i)=>s+rows[i][k],0)]))
  cohorts[label]={ids,...sums}
  console.log(label,ids.length,'skipH',sums.skipHeight,'skipP',sums.skipPath,'each',sums.height,'pct',...[sums.skipHeight,sums.skipPath].map(n=>(100*n/sums.height).toFixed(3)))
 }
 assert.equal(cohorts.cold.bytes,26836404)
 assert.equal(cohorts.settle.bytes,4171860)
 assert.equal(cohorts.hot.bytes,33360516)
 flush('census.json',{original,originalOrder:true,candidate:false,unmaskedUpperBound:true,rows,cohorts,digest:aggregate.digest('hex')})
}
await withHost(null,null,census,'field')
