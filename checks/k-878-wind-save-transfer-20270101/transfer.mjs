// Only the two shipped launchers. LocalStorage observation is limited to our explicit QA namespace.
// Input uses Chromium touch and the chooser opened by the real import button.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {setTimeout as delay} from 'node:timers/promises'
process.umask(0o077)
const [stage,root,oldHome,oldGame,newGame,browser]=process.argv.slice(2)
const proof=JSON.parse(fs.readFileSync(new URL('identity.json',import.meta.url)))
const src=stage==='export',fresh=stage==='import',cold=stage==='cold'
assert(src||fresh||cold)
const J=JSON.stringify, sha=b=>createHash('sha256').update(b).digest('hex'),fileSHA=f=>sha(fs.readFileSync(f))
const parent=(home,name)=>path.join(home,'.local/share/WindStars',name)
const from=parent(oldHome,proof.oldProfile),to=parent(path.join(root,'receiver'),proof.newProfile)
const dir=src?from:to,boot=src?path.join(oldGame,'P1-Driving-QA/driving.mjs'):path.join(newGame,'play.mjs')
const download=path.join(from,'Downloads/WindStars/Desktop-DryBank-P1')
assert.equal(process.env.HOME,src?oldHome:path.join(root,'receiver'))
assert.equal(fileSHA(boot),src?proof.oldLauncher:proof.newLauncher)
assert.equal(fileSHA(browser),proof.browser)
assert.equal(fs.existsSync(path.join(dir,'Profile/Default')),!fresh)
const {openWorld,entry,expected}=await import(pathToFileURL(boot))
assert.equal(expected,src?proof.oldWeb:proof.newWeb)
assert.equal(entry,'https://appassets.androidplatform.net/index.html')
const test={browser,directory:dir,viewport:{width:800,height:400},touch:true,args:[
 '--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run']}
const start=Date.now(),fd=fs.openSync(path.join(root,stage+'.jsonl'),'wx',0o600)
function emit(event,data={}){
 const ms=Date.now()-start
 fs.writeSync(fd,J({event,ms,...data})+'\n')
 if(!['frame','input'].includes(event))console.log(stage,ms,event,J(data).slice(0,115))
}
const fingerprint=s=>s==null?null:{bytes:Buffer.byteLength(s),sha:sha(s)}
const xzDist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const pos=f=>[f.p[0],f.p[2]]
const pfx='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
const labels=['main','mirror','backup','pre2']
const keys=['windstars.save.2','wind-stars-v1','windstars.backup.import','windstars.backup.pre2'].map(k=>pfx+k)
const code=x=>sha(J(x))
function brief(raw) {
 if(!raw)return null
 const d=JSON.parse(raw),{position,clock,...stable}=d
 return {...fingerprint(raw),schema:d.saveSchemaVersion,region:position?.region,layer:position?.layer,
  xz:position&&[position.xyz[0],position.xyz[2]+115],heightLocal:position?.xyz[1],yaw:position?.yaw,
  hour:clock.hour,elapsed:clock.elapsed,quality:d.prefs.quality,adaptive:d.prefs.adaptive,
  stars:d.stars,visits:d.visits,unlocked:d.unlocked,items:d.items.length,quests:d.quests.length,
  stable:code(stable),rewards:code([d.unlocked,d.visits,d.stars,d.quests,d.items]),
  fields:Object.fromEntries(Object.entries(d).map(([k,v])=>[k,code(v)]))}
}
function earned(q){
 assert.equal(q.schema,2);assert.equal(q.layer,'L+1');assert.equal(q.region,'windstars.base.site.meadow')
 assert.equal(q.stable,proof.stable);assert.equal(q.rewards,proof.rewards)
 assert.deepEqual(q.stars,['windstars.base.star.030']);assert.deepEqual(q.visits,['windstars.base.trail.wind'])
 assert.deepEqual(q.unlocked,proof.unlocked);assert(q.quality===2&&!q.adaptive)
}
function exported(){
 const files=fs.readdirSync(download)
 assert(files.length===1 && /^WindStars-save-[a-f0-9]{32}\.json$/.test(files[0]))
 const f=path.join(download,files[0]),stat=fs.lstatSync(f)
 assert(stat.isFile()&&!stat.isSymbolicLink()&&stat.size<=1048576)
 const b=fs.readFileSync(f),e=JSON.parse(b)
 assert.equal(e.kind,'windstars-save');assert.equal(sha(e.payload),e.sha256)
 assert.deepEqual(Object.keys(e).sort(),['kind','payload','sha256'])
 assert(b.equals(Buffer.from(J(e))))
 const main=brief(e.payload);earned(main)
 return {file:f,report:{...fingerprint(b),nameSHA:sha(files[0]),main}}
}
const source=src?null:exported()
const input=[],writes=[],tickets=[],frames=[],downloads=[]
let opened,page,ctx,cdp,active=false,nav=0,picks=0,doc=0,latest
const prior=step=>fs.readFileSync(path.join(root,step+'.jsonl'),'utf8').trim().split('\n').map(x=>JSON.parse(x))
const wait=async(pred,msg,deadline=60000)=>{
 const t=Date.now()
 while(!pred()){
  if(opened?.errors.length||Date.now()-t>deadline)throw Error('wait '+msg)
  await delay(40)
 }
}
async function books(name){
 const a=await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys)
 const q={main:brief(a[0]),mirror:fingerprint(a[1]),backup:brief(a[2]),pre2:fingerprint(a[3])}
 emit('books',{name,...q})
 assert(q.main&&q.pre2===null)
 if(a[1])assert.deepEqual(JSON.parse(a[1]),{open:[0],found:q.main.stars.length?[29]:[]})
 return q
}
function monitor(){
 const $=s=>document.querySelector(s),c=$('#world')
 for(const type of ['pointerdown','pointerup','pointercancel','click','change']){
  document.addEventListener(type,e=>{
   const b=e.target.closest('button,input,summary,#stick')||e.target
   const hit=type==='change'||b.contains(document.elementFromPoint(e.clientX,e.clientY))
   const key=b.dataset.action||b.id||b.tagName
   console.log('WS_T '+JSON.stringify({type,key,hit,trusted:e.isTrusted,device:e.pointerType,x:e.clientX,y:e.clientY,bytes:b.files?.[0]?.size}))
  },{capture:true,passive:true})
 }
 let n=-1
 function track(){
  const a=c.__p0SealedRead(),h=c.c03ReadOnly
  if(a.steps!==n){
   n=a.steps
   console.log('WS_F '+JSON.stringify({n,p:h.p,anim:h.anim,busy:h.busy,ground:h.grounded,hp:parseFloat($('#hp').style.width),cap:c.dataset.m02AvatarCollider==='true',
    phase:c.dataset.m02RidePhase,axis:$('#stick').firstElementChild.style.transform,dialog:!!$('dialog[open]'),
    count:$('#count').textContent,level:$('#en').textContent,high:$('#quality').selectedIndex===2&&!$('#adaptive').checked,
    buffers:a.buffers,bones:h.bones,clips:h.clips.length}))
  }
  requestAnimationFrame(track)
 }
 track()
 return {ready:document.body.dataset.ready,gl:!!c.getContext('webgl2'),touch:navigator.maxTouchPoints,visible:document.visibilityState,size:[c.width,c.height]}
}
function listen(){
 page.on('console',m=>{
  const t=m.text()
  if(t.startsWith('WS_T ')){const q=JSON.parse(t.slice(5));input.push(q);emit('input',{doc,...q})}
  if(t.startsWith('WS_F ')){latest=JSON.parse(t.slice(5));frames.push(latest);emit('frame',{doc,...latest})}
 })
 page.on('framenavigated',f=>{if(f===page.mainFrame()){nav++;latest=null;emit('navigation',{nav,valid:f.url()===entry})}})
 page.on('filechooser',()=>picks++)
 page.on('response',r=>{
  const req=r.request(),name=req.headers()['x-windstars-save']
  if(!name)return
  const result=r.headers()['x-windstars-save']||'-',ticket=/^WindStars-save-[a-f0-9]{32}\.json$/.test(result)
  const q={status:r.status(),method:req.method(),noBody:req.postDataBuffer()===null,code:ticket?'ticket':result,nameSHA:sha(ticket?result:name)}
  tickets.push(q);emit('ticket',q)
 })
 page.on('download',d=>{
  const q={local:d.url().startsWith('blob:https://appassets.androidplatform.net/'),nameSHA:sha(d.suggestedFilename())}
  downloads.push(q);emit('download',q)
 })
}
async function storage(){
 cdp=await ctx.newCDPSession(page)
 for(const kind of ['domStorageItemUpdated','domStorageItemAdded','domStorageItemRemoved']){
  cdp.on('DOMStorage.'+kind,e=>{
   const i=keys.indexOf(e.key)
   if(i<0||!e.storageId.isLocalStorage||e.storageId.securityOrigin!==new URL(entry).origin)return
   const info={role:labels[i],kind,before:fingerprint(e.oldValue),after:fingerprint(e.newValue)}
   writes.push(info);emit('write',info)
  })
 }
 await cdp.send('DOMStorage.enable')
}
const feet=f=>f&&f.ground&&f.cap&&!f.busy&&f.anim==='idle'&&!f.axis&&!f.dialog&&f.hp===100&&f.high
async function ready(){
 doc++;latest=null
 const q=await page.evaluate(monitor)
 emit('ready',{doc,...q})
 assert(q.ready==='1'&&q.gl&&q.touch>0&&q.visible==='visible'&&page.url()===entry)
 await wait(()=>feet(latest)&&latest.n>=18,'settle',115000)
 const f=latest
 emit('settled',{doc,...f})
 assert(f.bones===65&&f.clips===28)
 if(!fresh||doc===2){
  assert.equal(f.count.trim(),'1');assert(f.level.startsWith('L+1'))
  assert(xzDist(pos(f),proof.sourceXZ)<.08)
 }else assert.equal(f.count.trim(),'0')
 return f
}
async function tap(selector,label=''){
 const el=page.locator(selector)
 await el.waitFor({state:'visible'})
 await el.scrollIntoViewIfNeeded()
 const target=await el.evaluate(b=>{
  const r=b.getBoundingClientRect()
  for(const [a,d] of [[.5,.5],[.3,.4],[.7,.7],[.5,.1],[.5,.9]]){
   const x=Math.round(r.left+r.width*a),y=Math.round(r.top+r.height*d)
   if(b.contains(document.elementFromPoint(x,y)))return {x,y,name:b.textContent.trim().slice(0,32),enabled:!b.disabled}
  }
  return null
 })
 emit('target',{selector,target});assert(target&&target.enabled&&target.name.includes(label),selector)
 const index=input.length
 await page.touchscreen.tap(target.x,target.y)
 await wait(()=>input.length>=index+3,'touch '+selector,17000)
 const list=input.slice(index,index+3)
 assert.deepEqual(list.map(e=>e.type),['pointerdown','pointerup','click'])
 assert(list.every(e=>e.trusted&&e.hit&&e.device==='touch'))
}
async function gear(){
 await tap('#settings')
 await page.locator('dialog[open] #options').waitFor({state:'visible'})
 await tap('#content > summary','世界扩展与存档')
 await page.locator('#content[open]').waitFor({state:'visible'})
}
async function sendFile(){
 await gear()
 const before=await books('source-menu');earned(before.main)
 assert(before.mirror.sha===proof.sourceMirror&&!before.backup&&!fs.existsSync(download))
 await tap('#exportSave','导出存档')
 await page.waitForFunction(()=>/已保存|未完成/.test(document.querySelector('#packStatus').textContent))
 const status=await page.locator('#packStatus').innerText()
 emit('export-status',{status})
 assert(status.includes('存档已保存'))
 const receipt=exported().report
 emit('export-file',receipt)
 const after=await books('source-exported')
 assert.deepEqual(after.main,receipt.main)
 assert.equal(after.mirror.sha,proof.sourceMirror)
 assert.equal(after.backup,null)
 assert.deepEqual(downloads,[{local:true,nameSHA:receipt.nameSHA}])
 assert.deepEqual(tickets.map(r=>r.code),['ticket','written'])
 assert(tickets.every(r=>r.nameSHA===receipt.nameSHA&&r.status===204&&r.noBody&&r.method==='GET'))
}
async function receive(){
 await gear()
 const before=await books('new-menu')
 assert(!before.backup&&before.main.stars.length===0&&before.main.visits.length===0)
 const start=writes.length
 const [fc]=await Promise.all([page.waitForEvent('filechooser'),tap('#importSave','导入存档')])
 assert.equal(await fc.element().getAttribute('id'),'saveFile')
 assert(!fc.isMultiple())
 await fc.setFiles(source.file)
 const yes='#previewPack [data-action="confirm"]'
 await page.locator(yes).waitFor({state:'visible'})
 const text=await page.locator('#previewPack p').innerText()
 emit('preview',{text,picks,selectedRealFile:true,systemDialogManual:false,writes:writes.length-start})
 assert.equal(text,'导入存档 · 1 个观景点 / 1 枚星光。当前进度将先备份。')
 assert.equal(picks,1);assert(input.some(e=>e.key==='saveFile'&&e.type==='change'&&e.trusted&&e.bytes===source.report.bytes))
 assert.deepEqual(await books('preview'),before)
 assert.equal(writes.length,start)
 await Promise.all([page.waitForEvent('domcontentloaded',{timeout:120000}),tap(yes,'恢复并重启')])
 await page.waitForFunction(()=>document.body?.dataset.ready==='1'||document.querySelector('#loading')?.textContent?.includes('失败'),null,{timeout:200000})
 assert.equal(nav,1)
 const f=await ready()
 const after=await books('after-confirm')
 earned(after.main)
 assert.equal(after.mirror?.sha,proof.sourceMirror)
 const list=writes.slice(start)
 const put=list.findIndex(x=>x.role==='backup')
 const exact=list.findIndex(x=>x.role==='main'&&x.after?.sha===source.report.main.sha)
 emit('confirmed',{put,exact,roles:list.map(x=>x.role),backupMatchesPreview:before.main.sha===after.backup?.sha,restoredXZ:xzDist(pos(f),source.report.main.xz)})
 assert(put>=0&&exact===put+1&&list[put].after.sha===after.backup?.sha&&list[exact].before.sha===after.backup.sha)
 assert.deepEqual(after.backup,before.main)
}
async function walk(f){
 const pt=await page.locator('#stick').evaluate(el=>{
  const b=el.getBoundingClientRect(),x=b.left+b.width*.5,y=b.top+b.height*.34
  return {x,y,id:52,hit:el.contains(document.elementFromPoint(x,y))}
 })
 assert(pt.hit);delete pt.hit
 const at=input.length,first=frames.length
 const gap=()=>xzDist(pos(f),pos(latest))
 try{
  active=true;await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt]})
  await wait(()=>gap()>=.70||latest.n-f.n>=85||!latest.ground,'walk',105000)
 }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});active=false}
 const released=latest
 await wait(()=>feet(latest)&&latest.n>=released.n+18,'brake',90000)
 const end=latest
 const rows=frames.slice(first),controls=input.slice(at)
 emit('step',{start:f.n,released:released.n,stop:end.n,from:f.p,to:end.p,moved:gap(),lost:rows.filter(x=>!x.ground).map(x=>x.n),observed:rows.length})
 assert(gap()>.5&&gap()<3&&end.p[2]<f.p[2]&&rows.every(x=>x.ground&&x.cap&&x.high&&!x.dialog&&x.hp===100))
 assert(controls.some(e=>e.type==='pointerdown')&&controls.some(e=>e.type==='pointerup')&&controls.every(e=>e.key==='stick'&&e.trusted))
}
async function run(){
 if(src)assert.equal(fileSHA(path.join(dir,'Profile/Default/Local Storage/leveldb/000003.log')),proof.oldDisk)
 else assert.equal(source.report.sha,prior('export').find(q=>q.event==='export-file').sha)
 emit('opening',{stage,fresh,expected,boot:fileSHA(boot),high:true})
 opened=await openWorld({high:true,test});ctx=opened.ctx;page=opened.page
 assert(page.url()===entry&&ctx.pages().length===1&&opened.fresh===fresh&&opened.seen.has('liora.glb'))
 assert.deepEqual(fs.readdirSync(path.dirname(dir)),[path.basename(dir)])
 page.setDefaultTimeout(95000)
 emit('opened',{stage,version:ctx.browser().version(),fresh:opened.fresh,offline:true,files:opened.seen.size})
 listen();await storage()
 const f=await ready(),initial=await books('opened')
 if(src||cold){
  earned(initial.main)
  assert.equal(initial.mirror?.sha,proof.sourceMirror)
  emit('position',{fromInitialJournal:xzDist(proof.sourceXZ,pos(f)),fromDisk:xzDist(initial.main.xz,pos(f)),fromExport:src?null:xzDist(source.report.main.xz,pos(f))})
 }
 if(src)await sendFile()
 if(fresh)await receive()
 if(cold){
  const restored=prior('import').find(e=>e.event==='books'&&e.name==='after-confirm')
  assert.deepEqual(initial.backup,restored.backup)
  await walk(latest)
  const moved=await books('after-step')
  earned(moved.main)
  assert.equal(moved.mirror.sha,proof.sourceMirror);assert.deepEqual(moved.backup,restored.backup)
 }
 if(!src)assert.deepEqual(exported().report,source.report)
 assert(opened.errors.length===0&&nav===Number(fresh)&&picks===Number(fresh)&&downloads.length===Number(src))
 emit('complete',{stage,nav,picks,downloads:downloads.length,errors:opened.errors.length,inputs:input.length})
}
try{await run()}catch(e){
 emit('failure',{name:e.name,reason:String(e.message||e).split('\n')[0].replace(/[/][^ ]+/g,'[private]').slice(0,125),at:String(e.stack).match(/transfer\.mjs:\d+:\d+/)?.[0]})
 process.exitCode=1
}finally{
 if(ctx){
  const br=ctx.browser()
  try{
   if(active)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   if(!page.isClosed()){
    const done=page.waitForEvent('close',{timeout:40000})
    await page.close({runBeforeUnload:true});await done
   }
  }finally{await ctx.close();emit('closed',{stage,closed:page.isClosed(),disconnected:!br.isConnected(),errors:opened.errors.length})}
 }
 fs.closeSync(fd)
}
