// QA desktop entry. No routing, storage writes, game input hooks or clock changes.
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
process.umask(0o077)
const [work,browser]=process.argv.slice(2).map(v=>path.resolve(v))
const ident=JSON.parse(fs.readFileSync(path.join(work,'identity.json')))
const entry='https://appassets.androidplatform.net/index.html'
const h=b=>createHash('sha256').update(b).digest('hex'),sum=b=>b==null?null:{bytes:Buffer.byteLength(b),sha256:h(b)}
const fileHash=f=>h(fs.readFileSync(f))
assert.equal(fileHash(browser),ident.binary)
assert.equal(fileHash(path.join(work,'identity.json')),fileHash(new URL('identity.json',import.meta.url)))
const base=Date.now(),ms=()=>Date.now()-base
const trace=path.join(work,'transfer.jsonl')
const fd=fs.openSync(trace,'wx',0o600)
let app,ctx,page,cdp,side,doc=0,boot=0,navs=0,last,ready=false,respond=()=>{},lastLabel=''
const safe=e=>String(e?.message||e).split('\n')[0].replace(/(?:file:|https?:|[/]workspace[/]|[/]home[/]|[/]tmp[/])\S+/g,'[local]').slice(0,150)
function log(tag,data={},silent=false){
 const row={tag,ms:ms(),side,boot,doc,...data}
 fs.writeSync(fd,JSON.stringify(row)+'\n')
 if(!silent){console.log(row.ms,boot,doc,tag,JSON.stringify(data).slice(0,148));lastLabel=tag}
}
const xz=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])
const dist=(a,b)=>Math.hypot(...a.map((u,i)=>u-b[i]))
const star=[.55*(-9)+3*Math.sin(-9*.15),0,106]
const root='windstars.mirror-perf.127k.',prefix=root+'windstars.u01-g-m02-unified-copy-v2.'
const roles={main:prefix+'windstars.save.2',mirror:prefix+'wind-stars-v1',backup:prefix+'windstars.backup.import',pre2:prefix+'windstars.backup.pre2'}
const byKey=key=>Object.keys(roles).find(w=>roles[w]===key)??(key.startsWith(root)?'otherQA':'outside')
const summarize=raw=>{
 if(!raw)return null
 const d=JSON.parse(raw),fields=Object.fromEntries(Object.entries(d).map(([k,v])=>[k,h(JSON.stringify(v))]))
 return {...sum(raw),fields,p:d.position?.xyz,region:d.position&&h(d.position.region),layer:d.position?.layer,
  stars:d.stars.length,unlocked:d.unlocked.length,quests:d.quests.length,items:d.items.length,visits:d.visits.length,
  quality:d.prefs.quality,adaptive:d.prefs.adaptive,flow:d.clock.flow,schema:d.saveSchemaVersion}
}
const expected=(s,n,unlocked=1)=>{
 assert(s.main.schema===2&&s.main.quality===2&&!s.main.adaptive&&s.main.layer==='L0')
 assert.equal(s.main.stars,n);assert.equal(s.stars,n);assert.equal(s.main.unlocked,unlocked)
 assert.equal(s.main.fields.stars,h(JSON.stringify(n?['windstars.base.star.001']:[])))
 assert.equal(s.main.fields.unlocked,h(JSON.stringify(unlocked===1?['windstars.base.site.meadow']:['windstars.base.site.meadow','windstars.base.site.quay'])))
 assert.deepEqual(s.mirror,sum(JSON.stringify({open:unlocked===1?[0]:[0,5],found:n?[0]:[]})))
 assert(!s.pre2&&s.outside===0)
}
const state=async(label,stars,unlocked=1)=>{
 const {pairs,n,p,hud,outside,more}=await page.evaluate(roles=>{
  const w=document.querySelector('#world')
  const keys=Object.keys(localStorage)
  return {pairs:Object.fromEntries(Object.entries(roles).map(([k,v])=>[k,localStorage.getItem(v)])),
   outside:keys.filter(k=>!k.startsWith('windstars.mirror-perf.127k.')).length,
   more:keys.filter(k=>!Object.values(roles).includes(k)).length,
   n:w.__p0SealedRead().steps,p:w.c03ReadOnly.p,hud:Number(document.querySelector('#count').textContent)}
 },roles)
 const s={label,n,p,stars:hud,main:summarize(pairs.main),backup:summarize(pairs.backup),mirror:sum(pairs.mirror),pre2:sum(pairs.pre2),outside,more}
 log('store',s)
 expected(s,stars,unlocked)
 return s
}
function watch(){
 const $=s=>document.querySelector(s),c=$('#world'),tick=()=>c.__p0SealedRead().steps
 const emit=(t,x)=>console.log('WSmigrate '+JSON.stringify({t,n:tick(),at:performance.now(),...x}))
 const key=e=>{const el=e.closest?.('button,#stick,summary,input');return el?.dataset?.action||el?.id||el?.tagName||e.id||e.tagName}
 for(const kind of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','click','change','keydown','keyup']){
  document.addEventListener(kind,e=>{
   const actor=c.c03ReadOnly
   emit('ui',{kind,key:key(e.target),type:e.pointerType||e.code,trusted:e.isTrusted,x:e.clientX,y:e.clientY,p:actor.p,
    active:navigator.userActivation.isActive,inputTime:e.timeStamp})
  },{capture:true,passive:true})
 }
 const status=()=>emit('hud',{stars:Number($('#count').textContent),message:$('#toast').textContent.trim().slice(0,68),
   panel:$('#packStatus').textContent.trim().slice(0,96),preview:$('#previewPack p')?.textContent?.trim().slice(0,100)})
 const obs=new MutationObserver(status)
 for(const q of ['#toast','#count','#packStatus','#previewPack'])obs.observe($(q),{childList:true,characterData:true,subtree:true})
 status()
 let prior=-1
 const loop=()=>{
  const a=c.__p0SealedRead()
  if(prior!==a.steps){
   prior=a.steps
   const sp=$('#stick').getBoundingClientRect(),x=Math.round(sp.x+sp.width/2),y=Math.round(sp.y+sp.height/2)
   const g=c.__p0Guard53(),solver=c.__p0SolverRead(),yard=JSON.parse(c.dataset.m02UnifiedYard),b=yard.receiver,v=c.c03ReadOnly
   emit('frame',{p:v.p,anim:v.anim,ground:v.grounded,busy:v.busy,stars:Number($('#count').textContent),
    cap:c.dataset.m02AvatarCollider==='true',phase:c.dataset.m02RidePhase,modal:$('dialog').open,
    stick:[x,y,sp.width,$('#stick').contains(document.elementFromPoint(x,y))],axis:$('#stick').firstElementChild.style.transform,
    high:$('#quality').selectedIndex===2&&!$('#adaptive').checked,screen:[c.width,c.height],
    guards:[a.buffers.length===2&&a.buffers.every(Boolean),b.closed,b.bufferEnabled,b.bufferSolid,!b.authority,!yard.routeGrant,!b.donorMounted,!a.fallback&&!g.fallbacks],
    solver:[solver.steps,solver.restored,solver.bypass],owned:[g.owned,g.vehicles,g.lifts]})
  }
  requestAnimationFrame(loop)
 }
 loop()
 return {ready:document.body.dataset.ready,viewport:[innerWidth,innerHeight],canvas:[c.width,c.height],coarse:matchMedia('(pointer:coarse)').matches,
  stars:Number($('#count').textContent),countVisible:$('#count').checkVisibility({opacityProperty:true,visibilityProperty:true}),
  webgl2:!!window.WebGL2RenderingContext,renderCalls:c.dataset.p0Draws,quality:$('#quality').selectedIndex,adaptive:$('#adaptive').checked}
}
const atRest=q=>q.ground&&!q.modal&&q.cap&&!q.axis&&q.anim==='idle'&&!q.busy&&q.stick[3]&&q.phase==='walk'
const waitFor=(label,ok,max=135000)=>new Promise((resolve,reject)=>{
 const timer=setTimeout(()=>{respond=()=>{};reject(Error('timeout '+label))},max)
 respond=()=>{
  if(!last||!ok(last))return
  clearTimeout(timer);respond=()=>{}
  log(label,{n:last.n,p:last.p,stars:last.stars,ground:last.ground,anim:last.anim})
  resolve(last)
 }
 respond()
})
const openDoc=async()=>{
 doc++;last=null;ready=true
 assert.equal(page.url(),entry)
 const r=await page.evaluate(watch)
 log('document',{...r,navs})
 assert(r.ready==='1'&&r.quality===2&&!r.adaptive&&r.webgl2&&r.coarse&&r.countVisible)
 return await waitFor('stable',q=>q.n>=24&&atRest(q))
}
const start=async(who,fresh)=>{
 side=who;boot++
 const mod=path.join(work,who,'save-qa.mjs'),id=ident.builds[who]
 assert.equal(fileHash(mod),id.launcher)
 const api=await import(pathToFileURL(mod))
 const directory=path.join(work,'empty-'+who)
 assert.equal(!fs.existsSync(path.join(directory,'Profile','Default')),fresh)
 if(fresh)fs.mkdirSync(directory,{mode:0o700})
 const test={directory,browser,viewport:{width:800,height:400},touch:true,args:[
  '--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
  '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run']}
 log('launch',{who,fresh,web:api.expected,launcher:id.launcher})
 assert.equal(api.expected,id.web)
 app=await api.openWorld({high:true,test});ctx=app.ctx;page=app.page
 assert(app.fresh===fresh&&page.url()===entry)
 page.setDefaultTimeout(110000)
 log('opened',{fresh:app.fresh,version:ctx.browser().version(),files:app.seen.size,errorCount:app.errors.length})
 page.on('console',m=>{
  const line=m.text()
  if(!ready||!line.startsWith('WSmigrate '))return
  const {t,...v}=JSON.parse(line.slice(10))
  log(t,v,true)
  if(t==='frame'){last=v;respond()}
 })
 page.on('request',r=>{
  const v=r.headers()['x-windstars-save']
  if(v)log('ticket',{kind:v==='WindStars-save.json'?'save':v==='WindStars-previous.json'?'previous':'receipt',valid:r.method()==='GET'&&r.postDataBuffer()===null&&r.url()===new URL('/__windstars_installed_build.json',entry).href})
 })
 page.on('download',d=>log('download',{source:d.url().startsWith('blob:'+new URL(entry).origin+'/'),correctName:/^WindStars-(save|previous)-[0-9a-f]{32}\.json$/.test(d.suggestedFilename())}))
 page.on('framenavigated',f=>{if(f===page.mainFrame()){ready=false;navs++;log('navigation',{navs,valid:f.url()===entry})}})
 cdp=await ctx.newCDPSession(page)
 await cdp.send('DOMStorage.enable')
 for(const k of ['domStorageItemUpdated','domStorageItemAdded','domStorageItemRemoved','domStorageItemsCleared']){
  cdp.on('DOMStorage.'+k,z=>{
   if(!z.storageId.isLocalStorage)return
   const role=byKey(z.key||'')
   const pair=role in roles?{before:sum(z.oldValue),after:sum(z.newValue)}:{}
   log('write',{role,change:k,n:last?.n,...pair},true)
  })
 }
 const gl=await page.evaluate(()=>{const c=document.querySelector('#world'),g=c.getContext('webgl2')
   if(!g||g.isContextLost())return null
   const ext=g.getExtension('WEBGL_debug_renderer_info')
   return {version:g.getParameter(g.VERSION),renderer:ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER),
    size:[g.drawingBufferWidth,g.drawingBufferHeight]}})
 log('gl',{...gl})
 assert(gl?.size.every(v=>v>0))
 return await openDoc()
}
const close=async()=>{
 if(!ctx)return
 const c=ctx;ctx=null;ready=false;respond=()=>{}
 await c.close()
 const r={files:app.seen.size,errors:app.errors.map(safe),closed:page.isClosed(),disconnected:!c.browser()?.isConnected()}
 log('closed',r);assert(r.closed&&r.disconnected&&!r.errors.length)
}
const tap=async selector=>{
 const el=page.locator(selector)
 await el.waitFor({state:'visible'})
 const hit=()=>el.evaluate(n=>{
  const r=n.getBoundingClientRect()
  for(const fy of [.5,.3,.75,.15,.9])for(const fx of [.5,.32,.7]){
   const x=Math.round(r.x+fx*r.width),y=Math.round(r.y+fy*r.height)
   if(n.contains(document.elementFromPoint(x,y)))return {x,y,enabled:!n.disabled,text:n.innerText.trim().slice(0,65)}
  }
 })
 let target=await hit()
 if(!target){await el.scrollIntoViewIfNeeded();target=await hit()}
 assert(target?.enabled,'unavailable '+selector)
 log('tap',{selector,...target})
 await page.touchscreen.tap(target.x,target.y)
}
const gear=async()=>{
 await tap('#settings')
 await page.locator('dialog[open] #content > summary').waitFor({state:'visible'})
 await tap('#content > summary')
 await page.locator('#content[open] #exportSave').waitFor({state:'visible'})
}
const walk=async(label,dx,dz,len,stop,limit,max)=>{
 const a=last
 assert(atRest(a))
 const [x,y]=a.stick,id=boot+6,f=len/Math.hypot(dx,dz)
 const pt={id,x:x+Math.round(dx*f),y:y+Math.round(dz*f)}
 const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
 log('intent',{label,x,y,pt,p:a.p,n:a.n})
 await touch('touchStart',{id,x,y})
 try{
  await touch('touchMove',pt)
  await waitFor('release-'+label,v=>stop(v,a)||v.n-a.n>=limit,max)
 }finally{await touch('touchEnd')}
 const up=last.n
 const b=await waitFor('rest-'+label,v=>v.n>=up+18&&atRest(v))
 log('walk',{label,first:a.n,last:b.n,from:a.p,to:b.p,net:xz(b.p,a.p),near:xz(b.p,star)})
 return b
}
const loadFile=f=>{
 const b=fs.readFileSync(f),envelope=JSON.parse(b)
 assert.equal(envelope.kind,'windstars-save');assert.equal(h(envelope.payload),envelope.sha256)
 return {file:sum(b),main:summarize(envelope.payload)}
}
const choose=async(f,label)=>{
 const pending=page.waitForEvent('filechooser')
 await tap('#importSave')
 const chooser=await pending;assert(!chooser.isMultiple())
 log('choose',{label,file:sum(fs.readFileSync(f))})
 await chooser.setFiles(f)
}
const preview=async(f,label)=>{
 await choose(f,label)
 const yes=page.locator('#previewPack [data-action="confirm"]')
 await yes.waitFor({state:'visible'})
 const message=await page.locator('#previewPack p').innerText(),action=await yes.innerText()
 log('preview',{label,message,action})
 assert.equal(message,'导入存档 · 1 个观景点 / 1 枚星光。当前进度将先备份。')
 assert.equal(action,'恢复并重启')
}
const status=async text=>{
 await page.waitForFunction(s=>document.querySelector('#packStatus').textContent.includes(s),text,{timeout:90000,polling:350})
 const q=await page.locator('#packStatus').innerText()
 log('feedback',{q})
 return q
}
const stableFields=(x,y)=>Object.keys(x.fields).filter(k=>x.fields[k]!==y.fields[k])
let anchor;const compare=(label,s,x)=>{
 const changed=stableFields(s.main,x.main)
 const shift=dist(s.p,anchor),slotShift=dist(s.main.p,x.main.p)
 log('compare',{label,changed,shift,slotShift,nearStar:xz(s.p,star)})
 assert(changed.every(k=>['position','clock'].includes(k)))
 assert.equal(s.main.region,x.main.region);assert.equal(s.main.layer,x.main.layer)
 assert(shift<.28&&slotShift<.28)
}
async function quay(again){
 // #site-5 has only had CPU landing coverage. This checks the live discovery
 // count, the next clue and a saved visit on the transferred test profile.
 log('optional-start',{n:last.n})
 await tap('#close')
 await page.waitForFunction(()=>!document.querySelector('dialog').open)
 await waitFor('leave-settings',q=>atRest(q))
 const card=async label=>{
  await tap('#map')
  await page.locator('#wayFast[aria-pressed="true"]').waitFor({state:'visible'})
  const text=await page.locator('#trailCard').innerText()
  const location=await page.evaluate(()=>({location:document.querySelector('#name').textContent,route:document.querySelector('#route').textContent,
    wings:document.querySelector('#wings').style.width,coarse:matchMedia('(pointer:coarse)').matches}))
  log('card',{label,text,...location});return text
 }
 const text=await card('before-quay')
 assert(text.includes('0 / 7')&&text.includes('流灯茶棚'))
 await tap('#site-5')
 const arrived=await waitFor('quay-land',q=>q.ground&&!q.modal&&xz(q.p,[38,0,86])<1)
 await waitFor('quay-stable',q=>q.n>=arrived.n+12&&atRest(q))
 const record=await state('quay-earned',1,2)
 const check=s=>{
  assert.equal(s.main.fields.visits,h(JSON.stringify(['windstars.base.trail.quay'])))
  assert(s.main.items===0&&s.main.quests===0&&s.main.visits===1)
  assert.deepEqual(s.backup,again.backup)
 }
 check(record)
 const after=await card('after-quay')
 assert(after.includes('1 / 7')&&after.includes('银月门'))
 await close()
 await start('DryBank',false)
 const visit=await state('quay-restarted',1,2)
 check(visit)
 const reopened=await card('restarted-quay')
 assert(reopened.includes('1 / 7')&&reopened.includes('银月门'))
 const shift=dist(record.p,visit.p)
 assert(shift<.3&&visit.main.region===record.main.region)
 log('optional-pass',{shift,permanentVisits:visit.main.visits,unlocked:visit.main.unlocked,items:visit.main.items})
}
async function execute(){
 const firstPass=fs.readFileSync(path.join(work,'journal.jsonl'))
 const trail=firstPass.toString('utf8').trimEnd().split('\n').map(q=>JSON.parse(q))
 const oldRows=t=>trail.filter(q=>q.tag===t)
 const slot=name=>oldRows('store').find(q=>q.label===name)
 const old=slot('old-empty'),picked=slot('old-earned'),source=slot('old-saved')
 assert(!fs.existsSync(path.join(work,'empty-DryBank')))
 assert(trail.every(t=>t.boot<=1&&t.doc<=1))
 assert.equal(oldRows('document').length,1)
 const fin=trail.at(-1)
 assert(fin.tag==='closed'&&fin.closed&&fin.disconnected&&!fin.errors.length)
 assert.equal(oldRows('source-file').length,1)
 assert(oldRows('export-result').at(-1).result.includes('存档已保存'))
 assert(oldRows('ui').some(i=>i.trusted&&i.kind==='click'&&i.key==='exportSave'))
 assert(oldRows('ui').some(i=>i.trusted&&i.kind==='pointerup'&&i.key==='stick'))
 assert(oldRows('hud').some(i=>i.message.includes('星光  +1')))
 assert(oldRows('frame').some(i=>i.stars===1&&i.ground&&xz(i.p,star)<1.8))
 assert(!old.backup&&!source.backup&&!picked.backup&&xz(picked.p,old.p)>9)
 expected(old,0);expected(picked,1);expected(source,1)
 const dir=path.join(work,'empty-Seat','Downloads','WindStars','Save-QA-20270101')
 const files=fs.readdirSync(dir)
 assert.equal(files.length,1);assert(/^WindStars-save-[0-9a-f]{32}\.json$/.test(files[0]))
 const f=path.join(dir,files[0]),out=loadFile(f)
 assert.deepEqual(source.main,out.main)
 assert.deepEqual(oldRows('source-file')[0].file,out.file)
 assert(source.main.region===old.main.region&&old.main.region===h('windstars.base.site.meadow'))
 // world.locate stores coordinates relative to a site. Compare the difference
 // between poses in both frames and the horizontal meadow origin at 0/115.
 const displacement=source.p.map((x,i)=>x-old.p[i])
 const savedDisplacement=source.main.p.map((x,i)=>x-old.main.p[i])
 const localError=dist(displacement,savedDisplacement)
 assert(localError<.12&&Math.hypot(source.p[0]-source.main.p[0],source.p[2]-source.main.p[2]-115)<.12)
 boot=1;doc=1;side='Seat'
 log('survived-old-close',{prior:h(firstPass),file:out.file,world:source.p,offset:source.main.p,localError})
 anchor=source.p
 await start('DryBank',true)
 await gear()
 const initial=await state('new-before',0)
 assert(!initial.backup&&xz(initial.p,source.p)>9)
 const bad=path.join(work,'invalid-no-payload.json')
 fs.writeFileSync(bad,'{"kind":"windstars-save"}',{flag:'wx',mode:0o600})
 await choose(bad,'missing-payload')
 await status('存档校验失败')
 const yes='#previewPack [data-action="confirm"]'
 assert(!(await page.locator(yes).isVisible()))
 const invalid=await state('new-rejected',0)
 const intact=s=>{assert.deepEqual(s.main,initial.main);assert.deepEqual(s.mirror,initial.mirror);assert(!s.backup&&!s.pre2)}
 intact(invalid)
 await preview(f,'cancel-control')
 await tap('#previewPack [data-action="cancel"]')
 await status('未变更')
 intact(await state('new-cancelled',0))
 assert(!(await page.locator(yes).isVisible()))
 assert.deepEqual(loadFile(f),out)
 await preview(f,'restore')
 intact(await state('new-preview',0))
 const reboot=page.waitForEvent('domcontentloaded',{timeout:175000})
 await tap(yes)
 await reboot
 assert.equal(navs,1)
 await page.waitForFunction(()=>document.body?.dataset.ready==='1'||document.querySelector('#loading')?.textContent?.includes('失败'),null,{timeout:330000})
 if(await page.locator('#loading').count())throw Error(await page.locator('#loading').innerText())
 await openDoc()
 const restored=await state('new-reloaded',1)
 assert(restored.backup&&restored.backup.stars===0&&restored.backup.unlocked===1)
 assert(stableFields(initial.main,restored.backup).every(k=>['position','clock'].includes(k)))
 assert(dist(restored.backup.p,initial.main.p)<.27)
 compare('document-reload',restored,out)
 await close()
 assert.deepEqual(loadFile(f),out)
 log('all-closed',{file:out.file})
 await start('DryBank',false)
 const again=await state('new-restarted',1)
 compare('fresh-process',again,out)
 assert.deepEqual(again.backup,restored.backup)
 const first=last
 const d=xz(first.p,star)
 // Re-enter the actual collection radius. If already inside, move clear first.
 if(d<=2.18){
  const dx=first.p[0]-star[0],dz=first.p[2]-star[2]
  await walk('out',d<.3?1:dx,d<.3?1:dz,28,v=>xz(v.p,star)>2.28,125,200000)
 }
 assert(xz(last.p,star)>1.8)
 const approach=await walk('revisit',star[0]-last.p[0],star[2]-last.p[2],24,v=>xz(v.p,star)<1.1,165,245000)
 assert(approach.stars===1&&xz(approach.p,star)<1.8)
 const end=await state('new-revisited',1)
 assert.deepEqual(end.backup,again.backup)
 await gear()
 const beforeFile=await state('before-previous',1)
 assert.deepEqual(beforeFile.backup,again.backup)
 await tap('#exportPrevious')
 await page.waitForFunction(()=>/存档已保存|操作未完成/.test(document.querySelector('#packStatus').textContent),null,{timeout:130000,polling:400})
 const backed=await page.locator('#packStatus').innerText()
 log('previous-result',{backed})
 assert(backed.includes('存档已保存'))
 const backupDir=path.join(work,'empty-DryBank','Downloads','WindStars','Save-QA-20270101')
 const backups=fs.readdirSync(backupDir)
 assert(backups.length===1&&/^WindStars-previous-[0-9a-f]{32}\.json$/.test(backups[0]))
 const backupPath=path.join(backupDir,backups[0]),previous=loadFile(backupPath)
 assert.deepEqual(previous.main,again.backup);log('previous-file',previous)
 assert(boot===3&&doc===4&&navs===1)
 log('core-passed',{boot,doc,navs})
 if(ms()<1050000){
  try{await quay(again)}catch(e){log('optional-hold',{at:lastLabel,reason:safe(e),location:String(e.stack||'').match(/transfer\.mjs:\d+:\d+/)?.[0]})}
 }else log('optional-not-run',{reason:'time limit'})
 await close()
 assert.deepEqual(loadFile(f),out);assert.deepEqual(loadFile(backupPath),previous)
 log('complete',{boot,doc,navs})
}
try{
 log('driver',{sha:fileHash(new URL(import.meta.url)),input:fileHash(path.join(work,'identity.json'))})
 await execute()
}catch(e){
 log('hold',{at:lastLabel,reason:safe(e),location:String(e.stack||'').match(/transfer\.mjs:\d+:\d+/)?.[0]})
 process.exitCode=1
}finally{
 try{await close()}catch(e){log('close-error',{reason:safe(e)});process.exitCode=1}
 fs.closeSync(fd)
}
