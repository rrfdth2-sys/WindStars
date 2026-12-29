// Node fixture only. Model the real mount-before-confirm order and retain nonempty
// synthetic legacy values. No Profile, real user record, WebView or native port.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync as read} from 'node:fs'
import {createRequire} from 'node:module'
import {join,resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
const [clean,code]=process.argv.slice(2).map(x=>resolve(x)),here=dirname(fileURLToPath(import.meta.url))
const sha=x=>createHash('sha256').update(x).digest('hex')
const report=JSON.parse(read(join(here,'build.json')))
const entry='https://appassets.androidplatform.net/index.html'
const old=['windstars.save.2','wind-stars-v1','windstars.backup.pre2','windstars.backup.import','windstars.u01-g-copy-v2.windstars.save.2','windstars.u01-g-ridge-link-copy-v2.windstars.save.2','wind-stars:quest:1:cloud-harbor:dawn','wind-stars:quest:1:cloud-harbor:dusk']
const nodes=new Map(),el=key=>{if(!nodes.has(key))nodes.set(key,{id:key,append(){}});return nodes.get(key)}
globalThis.document={baseURI:entry,getElementById:el,createElement:()=>({})}
globalThis.location=new URL(entry)
globalThis.window={addEventListener(type){assert.equal(type,'message')}}
const js=JSON.stringify
const h=x=>sha(js(x))
const results=[]
for(const [index,root] of [clean,code].entries()){
 for(const [key,digest] of Object.entries(report.changes))assert.equal(sha(read(join(root,key))),digest[index])
 for(const key of ['src/core/u01-v2-copy.ts','src/core/save.ts','src/core/m02-save-scope.ts'])assert.equal(sha(read(join(root,key))),report.unchanged[key])
 const es=createRequire(join(root,'package.json'))('esbuild')
 const bytes=es.buildSync({stdin:{contents:'export * from "./src/core/save.ts"; export * from "./src/core/u01-v2-copy.ts"; export * from "./src/core/manage.ts";',resolveDir:root},platform:'node',format:'esm',bundle:true,write:false,define:{'import.meta.env':'{"VITE_WS_M02_UNIFIED":"1"}'},logLevel:'silent'}).outputFiles[0].contents
 const mod=await import('data:text/javascript;base64,'+Buffer.from(bytes).toString('base64'))
 const data=new Map(),writes=[]
 const raw={get length(){return data.size},key:i=>[...data.keys()][i]??null,getItem:k=>data.get(k)??null,setItem(k,v){writes.push(k);data.set(k,String(v))},removeItem(){assert.fail()},clear(){assert.fail()}}
 const live=new mod.SaveBook(raw)
 live.data.clock.hour=11.5
 assert(live.persist())
 for(const [i,k] of old.entries())if(!data.has(k))data.set(k,i<6?js(mod.migrate({open:[0],found:[i]})):'lit')
 const values=()=>old.map(k=>sha(data.get(k))),original=values()
 const scope=mod.copyPrefix
 const start=()=>mod.prepareV2Copy(raw,entry)
 const mount=stage=>{
  nodes.clear()
  mod.manage({writable:true,packs:[],head:{active:{}}},stage.book,{points:[]},()=>stage.book.persist(),()=>assert.fail())
  assert(el('exportPrevious').hidden&&!stage.book.hasBackup())
 }
 const toggle=()=>el('content').ontoggle?.()
 const state=()=>h([...data])
 writes.length=0
 const initial=start();mount(initial)
 assert.equal(writes.length,0)
 initial.confirm(true,[],null);toggle()
 assert(el('exportPrevious').hidden)
 assert(initial.book.persist())
 const originalSlot=raw.getItem(scope+mod.SLOT)
 const next=mod.migrate({open:[0,1],found:[3,4]})
 initial.book.restore(next)
 assert.equal(raw.getItem(scope+mod.RESTORE),originalSlot)
 const trial=start(),before=state();mount(trial)
 toggle()
 assert(el('exportPrevious').hidden&&!trial.book.hasBackup()&&state()===before)
 assert.throws(()=>trial.confirm(false,[],null),/候选存储不可写/)
 toggle()
 assert(el('exportPrevious').hidden&&!trial.book.hasBackup()&&state()===before)
 const restart=start()
 mount(restart)
 restart.confirm(true,[],null)
 assert(restart.book.hasBackup()&&el('exportPrevious').hidden)
 const n=writes.length
 toggle()
 const revealed=!el('exportPrevious').hidden
 assert.equal(revealed,!!index)
 assert.equal(state(),before)
 const rawPrevious=await restart.book.export(true)
 assert.equal(JSON.parse(rawPrevious).payload,originalSlot)
 assert.deepEqual(await mod.decodeSave(rawPrevious),JSON.parse(originalSlot))
 assert.deepEqual(values(),original)
 assert(writes.every(k=>k.startsWith(scope))&&writes.length===n)
 results.push({stage:index?'fixed':'base',legacyBefore:original,legacyAfter:values(),legacyWrites:writes.filter(k=>old.includes(k)).length,
   emptyHidden:true,stagingHidden:true,rejectedHidden:true,availableAfterActivation:true,revealedOnExpand:revealed,
   originalSha:sha(originalSlot),previousSha:sha(JSON.parse(rawPrevious).payload),writesOnToggleOrRead:writes.length-n})
}
console.log(js({scope:'Node staged copy and synthetic DOM only',script:sha(read(fileURLToPath(import.meta.url))),legacyNames:old,results},null,2))
