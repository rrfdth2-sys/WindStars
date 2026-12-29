// Node-only harness. Synthetic DOM, storage, user signals and artifact events.
// Runs actual SaveBook, manage(), output() and the desktop persistence handler.
// Never supplies a MessagePort and never runs or represents an Android host.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync as read,writeFileSync as write,mkdirSync,mkdtempSync,existsSync,readdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {resolveObjectURL} from 'node:buffer'
import {EventEmitter} from 'node:events'
process.umask(0o077)
const [base,code,runner,root]=process.argv.slice(2).map(p=>resolve(p))
const req=createRequire(join(code,'package.json')),es=req('esbuild'),sha=v=>createHash('sha256').update(v).digest('hex')
const dir=mkdtempSync(join(root,'node-export-')),launch=read(join(runner,'play.mjs'),'utf8')
const w=join(dir,'launcher-unit.mjs')
write(w,launch+'\nexport {desktopSaves};\n')
const {desktopSaves,entry}=await import(pathToFileURL(w))
const old=['windstars.save.2','wind-stars-v1','windstars.backup.pre2','windstars.backup.import','windstars.u01-g-copy-v2.windstars.save.2','windstars.u01-g-ridge-link-copy-v2.windstars.save.2']
const out={scope:'Node fixtures only, not browser, WebView or real gestures',launcher:sha(launch),script:sha(read(fileURLToPath(import.meta.url))),cases:[],nativeBridgeInjected:false,profiles:0}
const yes=(label,v)=>{assert(v,label);out.cases.push(label)}
const nativeOrigin=new URL(entry).origin
let open,downloadAttr=true,pulses=0,linkClicks=0,offerCalls=0,mode='normal',currentHost,hostPage
const fileA='WindStars-save.json',fileB='WindStars-previous.json'
const headers='X-WindStars-Save'
let inspect=null,slot=0
function installHost(folder) {
 hostPage=new EventEmitter();hostPage.url=()=>entry
 currentHost=desktopSaves(hostPage,folder)
 return currentHost
}
function element(tag){
 const b={tagName:tag.toUpperCase(),hidden:false,children:[],dataset:{},append(k){this.children.push(k)},replaceChildren(){this.children=[]},scrollIntoView(){}}
 if(tag==='a'&&downloadAttr)Object.assign(b,{download:'',click(){
  linkClicks++
  const blob=resolveObjectURL(this.href);assert(blob instanceof Blob)
  assert.equal(blob.type,'application/json')
  if(mode==='regular'){inspect={name:this.download,blob};return}
  assert.match(this.download,/^WindStars-(save|previous)-[0-9a-f]{32}\.json$/)
  const tmp=join(dir,'download-'+(++slot)+'.local')
  inspect={name:this.download,blob}
  hostPage.emit('download',{suggestedFilename:()=>this.download,url:()=>'blob:'+nativeOrigin+'/test-blob',
   path:async()=>{write(tmp,new Uint8Array(await blob.arrayBuffer()));return tmp}})
 }})
 return b
}
let nodes={},activation=true
const id=n=>nodes[n]??=(Object.assign(element('button'),{id:n}))
const win={addEventListener(t,cb){assert.equal(t,'message')}}
Object.assign(globalThis,{window:win,top:win,isSecureContext:true,location:new URL(entry),document:{hidden:false,baseURI:entry,createElement:element,getElementById:id}})
Object.defineProperty(navigator,'userActivation',{configurable:true,value:{get isActive(){return activation}}})
navigator.vibrate=()=>pulses++
const delay=globalThis.setTimeout
globalThis.setTimeout=(fn,t,...a)=>{const h=delay(fn,t,...a);if(t===30000)h.unref();return h}
globalThis.fetch=async(path,options)=>{
 assert.equal(path,'/__windstars_installed_build.json')
 assert.equal(options.credentials,'omit');assert.equal(options.mode,'same-origin')
 assert.equal(options.redirect,'error');assert.equal(options.cache,'no-store')
 assert(!options.body)
 const value=options.headers[headers]
 offerCalls++
 if(mode==='denied')throw Error('missing host')
 if(mode==='expired')activation=false
 let response='';if(mode==='normal')response=await currentHost(value)
 if(mode==='version')return new Response('{}',{status:200,headers:{[headers]:'WindStars-save-'+'0'.repeat(32)+'.json'}})
 if(mode==='wrong')response='WindStars-previous-'+'0'.repeat(32)+'.json'
 if(mode==='traversal')response='../WindStars-save.json'
 if(mode==='expired'||mode==='unsupported'||mode==='bad-ack')response=value===fileA?'WindStars-save-'+'b'.repeat(32)+'.json':'unavailable'
 return new Response(null,{status:204,headers:response?{[headers]:response}:{}})
}
function bucket(){
 const m=new Map()
 return {get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(k)??null,
  setItem(k,v){m.set(k,String(v))},removeItem(k){m.delete(k)},clear(){throw Error('must never clear')}}
}
async function bundle(path,web=false){
 globalThis.location=new URL(web?'https://ordinary.example.invalid/index.html':entry)
 const result=es.buildSync({stdin:{contents:'export * from "./src/core/save.ts";export * from "./src/core/manage.ts";export * from "./src/core/files.ts";export * from "./src/core/u01-v2-copy.ts"',resolveDir:path,loader:'ts'},
  platform:'node',format:'esm',bundle:true,write:false,define:{'import.meta.env':'{"VITE_WS_M02_UNIFIED":"1"}'},logLevel:'silent'})
 const dest=join(dir,web?'ordinary.mjs':path===base?'clean.mjs':'candidate.mjs')
 write(dest,result.outputFiles[0].contents)
 return import(pathToFileURL(dest))
}
const orig=await bundle(base),app=await bundle(code),raw=bucket()
const source=new orig.SaveBook(raw)
source.data.clock.hour=11;assert(source.persist())
for(let k of old)if(raw.getItem(k)===null)raw.setItem(k,'test-only-'+old.indexOf(k))
const before=()=>old.map(k=>sha(raw.getItem(k))),oldAtStart=before()
function activate(){
 const scoped=app.prepareV2Copy(raw,entry)
 scoped.confirm(true,[],scoped.book.data.position)
 return scoped.book
}
const oldBook=activate()
assert.equal(app.copyPrefix,'windstars.u01-g-m02-unified-copy-v2.')
const incoming=orig.migrate({open:[0,1],found:[1,3]});incoming.clock.hour=15
oldBook.restore(incoming)
const book=activate(),home=join(dir,'user')
const path=join(home,'Downloads','WindStars')
installHost(home)
const manager={writable:true,packs:[],slots:[],head:{active:{}}}
function mount(m,b=book){nodes={};m.manage(manager,b,{points:[]},()=>b.persist(),()=>assert.fail())}
function event(n='exportSave'){return {isTrusted:true,type:'click',target:id(n)}}
async function click(n='exportSave',e=event(n)){
 id('packStatus').textContent=''
 await id(n).onclick(e)
 return id('packStatus').textContent
}
const asJSON=bytes=>new Blob([bytes],{type:'application/json'})
mount(orig)
yes('clean Four reproduces the missing-port message',(await click()).includes('安卓导出尚未就绪')&&!linkClicks&&!offerCalls)
mount(app)
app.actionHaptics(()=>true)('land')
yes('unchanged: no Web vibration under the Android origin',pulses===0)
yes('candidate copy backup available after real SaveBook.restore',book.hasBackup()&&!id('exportPrevious').hidden)
const current=await book.export(false),previous=await book.export(true)
assert.notEqual(current,previous)
yes('current save uses the clean decoder',JSON.stringify(await orig.decodeSave(current))===JSON.parse(current).payload)
yes('previous save uses the clean decoder',JSON.stringify(await orig.decodeSave(previous))===JSON.parse(previous).payload)
for(const [n,source] of [['exportSave',current],['exportPrevious',previous],['exportSave',current]]){
 const notice=await click(n)
 assert(notice.includes('已保存到')&&!notice.includes('安卓'),notice)
 const data=read(join(path,inspect.name),'utf8')
 assert.equal(data,source)
 assert.equal(await inspect.blob.text(),data)
 await orig.decodeSave(data)
}
yes('three confirmed saves, byte-exact, repeat does not overwrite',readdirSync(path).length===3&&linkClicks===3)
out.primarySha=sha(current);out.previousSha=sha(previous)
yes('old keys and import backup unchanged',before().every((v,i)=>v===oldAtStart[i])&&previous===await book.export(true))
const safe=JSON.parse(current)
await assert.rejects(orig.decodeSave(JSON.stringify({...safe,payload:safe.payload+' '})),/存档校验失败/)
yes('tampered payload rejected by original decoder',true)
let locked=linkClicks
for(let k of ['denied','unmarked','wrong','version','traversal','expired','unsupported']){
 mode=k;activation=true;downloadAttr=k!=='unsupported'
 const msg=await click()
 yes('no download: '+k,msg.startsWith('操作未完成')&&!msg.includes('安卓')&&linkClicks===locked)
}
activation=true;downloadAttr=true;mode='normal'
const attempts=offerCalls
for(const [why,e] of [['untrusted',{...event(),isTrusted:false}],['wrong target',event('exportPrevious')],['wrong event',{...event(),type:'change'}]]){
 yes('no offer: '+why,(await click('exportSave',e)).startsWith('操作未完成')&&offerCalls===attempts)
}
activation=false
yes('no offer: no active user input',(await click()).startsWith('操作未完成')&&offerCalls===attempts)
activation=true
top={};yes('no offer: subframe',(await click()).startsWith('操作未完成'));top=window
isSecureContext=false;yes('no offer: insecure context',(await click()).startsWith('操作未完成'));isSecureContext=true
location=new URL(entry+'?preview=1');yes('no offer: wrong URL',(await click()).startsWith('操作未完成'));location=new URL(entry)
for(let [name,b]of [[fileA,asJSON('')],[fileA,asJSON('x'.repeat(1048577))],['../save.json',asJSON(current)],['photo.png',new Blob(['photo'],{type:'image/png'})]]){
 await assert.rejects(app.output(name,b,event()))
}
yes('empty, oversized, arbitrary name and photo never use this route',linkClicks===locked&&offerCalls===attempts)
mode='bad-ack'
yes('no success message without a positive write receipt',(await click()).includes('未确认文件保存'))
mode='normal'
const closed=join(dir,'not-a-directory')
write(closed,'blocked')
installHost(closed)
yes('real file-system error cannot yield success',(await click()).includes('未确认文件保存')&&read(closed,'utf8')==='blocked')
async function rejectArtifact(k,raw,filenameOK=true,originOK=true,stale=false){
 const where=join(dir,'negative-'+k)
 const issue=installHost(where),name=await issue(fileA)
 assert.equal(await issue(fileA),'busy')
 const f=join(dir,'negative-download-'+k)
 write(f,raw)
 if(stale){mkdirSync(join(where,'Downloads','WindStars'),{recursive:true});write(join(where,'Downloads','WindStars',name),'must-stay')}
 let accessed=0
 hostPage.emit('download',{suggestedFilename:()=>filenameOK?name:'not-requested.json',url:()=>originOK?'blob:'+nativeOrigin+'/unit':'blob:https://fake.invalid/unit',path:async()=>{accessed++;return f}})
 if(!filenameOK||!originOK){
  assert.equal(accessed,0)
  hostPage.emit('download',{suggestedFilename:()=>name,url:()=>'blob:'+nativeOrigin+'/unit',path:async()=>{throw Error('cancelled')}})
 }
 const msg=await issue(name)
 assert.equal(msg,'unavailable');assert.equal(await issue(name),'unavailable')
 if(stale)assert.equal(read(join(where,'Downloads','WindStars',name),'utf8'),'must-stay')
 else assert(!existsSync(join(where,'Downloads','WindStars',name)))
 yes('desktop reject: '+k,true)
}
await rejectArtifact('unexpected-name',current,false)
await rejectArtifact('foreign-blob',current,true,false)
await rejectArtifact('checksum',JSON.stringify({...safe,payload:safe.payload+'!'}))
await rejectArtifact('oversize','0'.repeat(1048577))
await rejectArtifact('collision',current,true,true,true)
const ordinary=await bundle(code,true);mount(ordinary)
mode='regular'
yes('ordinary Web still uses the original download path',(await click()).includes('已请求浏览器下载存档')&&inspect.name===fileA&&await inspect.blob.text()===current)
assert.deepEqual(before(),oldAtStart)
out.oldKeys=oldAtStart.length;out.backupShaUnchanged=sha(await book.export(true))===sha(previous)
out.noAndroidOrWebClaim=true
console.log(JSON.stringify(out,null,2))
