// LocalStorage backend for this CPU harness only. The file lives in a new temporary
// directory and is created only by real setItem calls. Never exports the raw values.
import {existsSync,renameSync} from 'node:fs'
const pass=process.argv[3]
assert(pass==='earn'||pass==='restart')
const fresh=pass==='earn'
const slotFile=resolve(process.argv[2],'../isolated-local.json')
const scope='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
const primaryKey=scope+'windstars.save.2',oldKey=scope+'wind-stars-v1'
const safeKey=k=>k===primaryKey?'v2':k===oldKey?'compatibility':k==='windstars.u01-g-copy-v2.wayfinding.1'?'navigation':'unknown'
const projection=s=>{
 if(!s)return null
 const d=JSON.parse(s)
 const sig=k=>sha(JSON.stringify(d[k]))
 return {schema:d.saveSchemaVersion,fields:Object.fromEntries(Object.keys(d).map(k=>[k,sig(k)])),
   counts:Object.fromEntries(['stars','quests','visits','items','enabled','unlocked'].map(k=>[k,d[k].length])),
   at:d.position?{layer:d.position.layer,region:sha(d.position.region),offset:d.position.xyz,yaw:d.position.yaw}:null,
   high:d.prefs.quality,adaptive:d.prefs.adaptive}
}
const storeTag=s=>s===null?null:{bytes:Buffer.byteLength(s),sha256:sha(s)}
const profileTrace=event=>append(local('stores.jsonl'),JSON.stringify(event)+'\n',{flush:true})
let atStep=()=>0
class FileLocal extends Memory{
 constructor(){
  super()
  assert.equal(!existsSync(slotFile),fresh,'unexpected profile')
  if(!fresh){
   const entries=JSON.parse(read(slotFile,'utf8'))
   assert(entries.every(([k,v])=>safeKey(k)!=='unknown'&&typeof v==='string'))
   this.data=new Map(entries)
   assert.equal(this.data.size,entries.length)
  }
  this.audit('open')
 }
 audit(type){
  const present=existsSync(slotFile)
  const bytes=present?read(slotFile,'utf8'):null
  if(present)assert.deepEqual(JSON.parse(bytes),[...this.data])
  const slot=this.getItem(primaryKey)
  profileTrace({type,pass,n:atStep(),file:storeTag(bytes),keys:[...this.data].map(([k,v])=>[safeKey(k),sha(k),storeTag(v)]),slot:projection(slot)})
 }
 setItem(k,v){
  const role=safeKey(k);assert.notEqual(role,'unknown','unexpected storage key')
  const old=super.getItem(k)
  super.setItem(k,v)
  write(slotFile+'.part',JSON.stringify([...this.data]),{mode:0o600,flush:true})
  renameSync(slotFile+'.part',slotFile)
  profileTrace({type:'setItem',role,pass,n:atStep(),key:sha(k),prior:storeTag(old),after:storeTag(super.getItem(k)),
   slot:role==='v2'?projection(super.getItem(k)):null,file:storeTag(read(slotFile,'utf8'))})
 }
 removeItem(){throw Error('unexpected deletion')}
 clear(){throw Error('unexpected clear')}
}
