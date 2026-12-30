
const handles=new WeakMap(),keys=JSON.parse(here('keys-private.json')).map(k=>k.split(',').map(Number))
const cpu=require('./clock.node'),wall=()=>performance.now()*1e3,mem=()=>{const m=process.memoryUsage();return [m.rss,m.heapUsed,m.external,m.arrayBuffers]}
const fix=n=>+n.toFixed(3)
globalThis.__unit=(scene,tile)=>handles.set(scene,tile)
function expose(s,b){
 const body=s.slice(s.indexOf('export function meadow('))
 const name=b?'meadowB':'meadowA'
 const call=b?'tile(a,b,packed?work:undefined)':'tile(a,b)'
 return body.replace('export function meadow(','export function '+name+'(').replace('  const crag =','  globalThis.__unit(scene,(a,b,work)=>'+call+');\n  const crag =')
}
const probe={name:'point-unit',enforce:'pre',transform(s,id){
 if(!id.endsWith('/src/nature.ts'))return null
 assert.equal(sha(s),'5ce21918696aca8422e0d498dc2676e6870dda8907fb4727cb5fea0c511c7e86')
 return {code:[s,expose(s,false),expose(here('src/nature.ts'),true)].join('\n'),map:null}
}}
const gcMark=(label)=>require('node:fs').writeSync(1,'@@'+label+'\n')
function digest(mesh){
 const g=mesh.geometry,hash=createHash('sha256')
 for(const key of ['position','tint','sway'])hash.update(g.attributes[key].array)
 return hash.digest('hex')
}
async function runUnits({mod}){
 const nature=await mod('nature'),host={}
 for(const side of ['A','B']){
  const scene=new T.Scene()
  nature['meadow'+side](scene)
  host[side]={scene,tile:handles.get(scene)}
 }
 function batch(side,base){
  const {scene,tile}=host[side],work={},objects=[],grid=[]
  const w=wall(),s=cpu()
  for(let j=base;j<base+7;j++){
   const [a,b]=keys[j]
   const t=cpu()
   const obj=tile(a,b,work)
   const e=cpu()
   grid.push(fix(e-t));objects.push(obj)
  }
  const end=cpu(),wallEnd=wall(),memory=mem()
  const bytes=objects.reduce((n,m)=>n+m.geometry.attributes.position.count*28,0)
  assert.equal(work.data?.byteLength??0,side==='B'?1441440:0)
  const hashes=objects.map(digest)
  for(const m of objects){
   assert.equal(m.parent,scene)
   for(const a of Object.values(m.geometry.attributes))assert.notEqual(a.array.buffer,work.data?.buffer)
   scene.remove(m);m.geometry.dispose()
  }
  return {cpu:fix(end-s),elapsed:fix(wallEnd-w),grid,bytes,memory,hashes}
 }
 const runs=[]
 // Same seven-key groups and order for each side. One throwaway warm-up per side.
 for(const id of ['warmA','warmB','u1A','u1B','u1C','u2A','u2B','u2C','u3A','u3B','u3C']){
  const side=id.endsWith('B')?'B':'A'
  global.gc()
  const before=mem()
  gcMark('begin '+id)
  const groups=[]
  for(let i=0;i<keys.length;i+=7)groups.push(batch(side,i))
  gcMark('end '+id)
  const immediate=mem()
  global.gc()
  gcMark('post '+id)
  const after=mem()
  const h=createHash('sha256')
  for(const g of groups){for(const hex of g.hashes)h.update(hex);delete g.hashes}
  const hash=h.digest('hex')
  assert.equal(hash,'bca93dd33236d658c097a2cdb2b136622f8a6f5cbfe3754eae0d09dccc6993b7')
  runs.push({id,side,groups,before,immediate,after,hash})
  await new Promise(resolve=>setImmediate(resolve))
 }
 flush('unit.json',runs);gcMark('OK')
}
await withHost(null,null,runUnits,'field')
