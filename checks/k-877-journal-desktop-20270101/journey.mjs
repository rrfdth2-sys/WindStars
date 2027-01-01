// Actual isolated desktop launcher and Chromium. Only the game writes storage.
// One stage per process, an existing natural test slot and a separate fresh destination.
import {readFileSync as read,writeFileSync,appendFileSync,existsSync,readdirSync,lstatSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {dirname,resolve,join}from 'node:path'
import {homedir}from 'node:os'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
process.umask(0o077)
const [work,browser,app,source]=process.argv.slice(2,6).map(x=>resolve(x))
const stage=process.argv[6]
assert(['export','restore','cold'].includes(stage))
const from=stage==='export',fresh=stage==='restore'
const target=join(work,'target')
assert.notEqual(source,target)
const here=dirname(fileURLToPath(import.meta.url)),sha=b=>createHash('sha256').update(b).digest('hex')
const info=JSON.parse(read(join(here,'launcher.json')))
assert.equal(homedir(),from?source:target)
const log=join(work,stage+'.jsonl'),start=Date.now()
writeFileSync(log,'',{flag:'wx'})
const record=(tag,fields={})=>{
 const obj={ms:Date.now()-start,stage,doc,tag,...fields}
 appendFileSync(log,JSON.stringify(obj)+'\n')
 if(!['frame','input','write'].includes(tag))console.log(JSON.stringify(obj).slice(0,240))
}
const safe=e=>{const s=String(e?.message??e).split('\n')[0];return /^(?:Error|Assertion|Timeout|locator|page|event|waiting|Target |Unexpected |Expected |The expression|no new|no qualifying)/.test(s)&&!/[/@]|WindStars-|[{}]|[A-Za-z0-9]{20}/.test(s)?s.slice(0,100):'See checkpoint and source line in journal'}
const launch=join(app,'play.mjs')
assert.equal(sha(read(launch)),info.launcher)
const {openWorld,entry,root,expected}=await import(pathToFileURL(launch))
assert.equal(root,app);assert.equal(expected,info.web)
assert.equal(sha(read(browser)),info.chromium)
const parent=join(homedir(),'.local','share','WindStars'),directory=join(parent,info.profile)
assert.equal(!existsSync(join(directory,'Profile','Default')),fresh)
if(fresh)assert(!existsSync(parent))
assert.equal(sha(read(join(app,'desktop-save.mjs'))),info.port)
const test={directory,browser,touch:true,viewport:{width:844,height:390},args:[
 '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist',
 '--disable-background-networking','--disable-component-update','--disable-sync','--mute-audio','--disable-dev-shm-usage','--no-first-run']}
let loaded,ctx,page,filePicker=0,download=0,nav=0,doc=0,cdp,active=false
const meta=JSON.parse(read(join(work,'source-check.json')))
assert.equal(meta.oldReceipt,'0f369dd77669450517b1a15ad35c6fdf52c0ab369ab9c79ed4996fa680306d92')
const sourceDir=join(source,'.local','share','WindStars',info.profile)
const exportsAt=join(sourceDir,'Downloads','WindStars','Desktop-DryBank-P1')
const marker='windstars.base.trail.summit',site='windstars.base.site.starfall',meadow='windstars.base.site.meadow'
const receipt=[],writes=[],pickerEvents=[]
const matchWrite=(a,b)=>!!a&&!!b&&a.sha===b.sha&&a.bytes===b.bytes
const sum=v=>v==null?null:{bytes:Buffer.byteLength(v),sha:sha(v)}
const fileName=/^WindStars-save-[0-9a-f]{32}\.json$/
const exactKeys=['worldId','saveSchemaVersion','unlocked','stars','quests','items','visits','enabled','position','clock','prefs'].sort()

const build=JSON.parse(read(join(here,'build.json')))
assert.equal(sha(read(join(app,'web',info.index))),build.indexSHA)
assert.equal(sha(read(join(app,'web',info.css))),build.cssSHA)
const events=[],frames=[]
let held='',notify,observerFailure=false
const guard=f=>f.ground&&f.n>0&&f.health==='100%'&&!f.busy&&!f.unsafe&&f.ready&&f.webgl&&f.quality===2&&!f.adaptive&&
 f.drawn[0]>0&&f.drawn[1]>0&&f.guard.join(',')==='7784,5,2'&&f.actor.join(',')==='65,28'&&f.buffers.join(',')==='true,true'&&
 f.closeBoth&&f.viewport.join(',')==='844,390,844,390,1'&&f.solver.join(',')===[f.n,f.n,0].join(',')
const dist=(a,b)=>Math.hypot(a.p[0]-b.p[0],a.p[2]-b.p[2])
async function wait(test,ms=150000){
 const until=Date.now()+ms
 while(!test(frames.at(-1))){
  const left=Math.min(until-Date.now(),800000+start-Date.now())
  assert(left>0&&!observerFailure,'no qualifying frame before deadline')
  await new Promise((ok,no)=>{const timer=setTimeout(()=>no(Error('no new real frame')),left);notify=()=>{clearTimeout(timer);ok()}})
 }
 return frames.at(-1)
}
function observe(){
 const by=id=>document.getElementById(id),c=by('world'),report=q=>console.log('WSJ877 '+JSON.stringify(q))
 for(const k of ['keydown','keyup','pointerdown','pointerup','pointercancel','click'])document.addEventListener(k,e=>{
  const b=e.target.closest?.('button,summary')
  if(!b&&!e.code)return
  const key=e.code||b?.id||b?.dataset.layer||b?.dataset.action||b?.textContent?.slice(0,20)||e.target.tagName
  const hit=e.code||b?.contains(document.elementFromPoint(e.clientX,e.clientY))||false
  report({event:k,control:key,hit,device:e.pointerType||'keyboard',id:e.pointerId,x:e.clientX,y:e.clientY,trusted:e.isTrusted,time:performance.now()})
 },{capture:true,passive:true})
 document.addEventListener('change',async e=>{
  if(e.target.id!=='saveFile')return
  const file=e.target.files[0],trusted=e.isTrusted
  if(!file)return
  const bytes=new Uint8Array(await file.arrayBuffer())
  const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(v=>v.toString(16).padStart(2,'0')).join('')
  report({selected:true,input:'saveFile',bytes:bytes.length,sha,trusted})
 },{capture:true,passive:true})
 let last=-1,lastOpen=false
 const gl=c.getContext('webgl2'),ext=gl?.getExtension('WEBGL_debug_renderer_info')
 report({config:true,loadedScript:[...document.scripts].find(s=>s.src.includes('/assets/index-'))?.getAttribute('src'),renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,
   coarse:matchMedia('(pointer:coarse)').matches,screen:[innerWidth,innerHeight,devicePixelRatio]})
 function sample(){
  try{
   const m=c.__p0SealedRead(),n=m.steps,open=!!document.querySelector('dialog[open]')
   if(n!==last||open!==lastOpen){
    const h=c.c03ReadOnly,g=c.__p0Guard53(),s=c.__p0SolverRead(),y=JSON.parse(c.dataset.m02UnifiedYard||'null')
    if(n>0&&g&&h&&y){
     last=n;lastOpen=open
     report({n,open,hint:by('route').textContent,p:h.p,ground:h.grounded,busy:h.busy,anim:h.anim,health:by('hp')?.style.width,capsule:c.dataset.m02AvatarCollider,level:by('en').textContent,
      quality:by('quality').selectedIndex,adaptive:by('adaptive').checked,ready:document.body.dataset.ready==='1'&&!by('loading'),webgl:!!gl,
      viewport:[innerWidth,innerHeight,c.width,c.height,devicePixelRatio],actor:[h.bones,h.clips.length],bodies:h.bodies,colliders:h.colliders,
      drawn:[h.renderer.calls,h.renderer.triangles],guard:[g.owned,g.vehicles,g.lifts],active:m.active,buffers:m.buffers,solver:[s.steps,s.restored,s.bypass],
      unsafe:m.fallback||g.fallbacks||false,closeBoth:!!(!y.routeGrant&&y.receiver.closed&&y.receiver.bufferEnabled&&y.receiver.bufferSolid&&!y.receiver.authority&&!y.receiver.donorMounted),time:performance.now()})
    }
   }
   requestAnimationFrame(sample)
  }catch(e){report({observingError:String(e.message).slice(0,112)})}
 }
 sample()
}
async function release(){
 if(held){const k=held;held='';await page.keyboard.up(k);record('keyupSent',{key:k})}
}
const home=[130,78.312,-142],yaw=Math.atan2(-130,-142),watch=[130+5.34*Math.sin(yaw),78.312,-142-5.34*Math.cos(yaw)]
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])
const uid='windstars.base.journal.windward',badge='已收录 · 风写在松梢'
const panel='#wayList [data-m04-windward="pine"]'
const prefix='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
const roles={main:prefix+'windstars.save.2',mirror:prefix+'wind-stars-v1',backup:prefix+'windstars.backup.import',guide:'windstars.u01-g-copy-v2.wayfinding.1'}
const role=k=>Object.keys(roles).find(r=>roles[r]===k)??'unexpected'
const oldVisits=[marker,uid],oldOpens=[meadow,site]
function brief(raw){
 if(raw==null)return null
 const d=JSON.parse(raw)
 assert.deepEqual(Object.keys(d).sort(),exactKeys)
 assert.equal(d.worldId,'windstars');assert.equal(d.saveSchemaVersion,2)
 const {hour,...stableClock}=d.clock
 return {...sum(raw),schema:d.saveSchemaVersion,stars:d.stars,visits:d.visits,unlocked:d.unlocked,items:d.items,quests:d.quests,enabled:d.enabled,
   fields:Object.fromEntries(Object.entries(d).map(([k,v])=>[k,sha(JSON.stringify(v))])),
   stableClock:sha(JSON.stringify(stableClock)),quality:d.prefs.quality,adaptive:d.prefs.adaptive,
   xyz:d.position.xyz,yaw:d.position.yaw,region:d.position.region,layer:d.position.layer}
}
function verify(s,earn){
 assert(s&&s.quality===2&&!s.adaptive&&s.schema===2)
 for(const k of ['stars','items','quests'])assert.deepEqual(s[k],[],k)
 assert.deepEqual(s.visits,earn?oldVisits:[])
 assert.deepEqual(s.unlocked,earn?oldOpens:[meadow])
 assert.equal(s.layer,earn?'L+1':'L0')
 assert.equal(s.region,earn?site:meadow)
 assert(Math.hypot(s.xyz[0],s.xyz[2])<1.35)
 if(earn)assert(Math.abs(s.yaw-yaw)<.01)
}
function compare(a,b,travel=false){
 const diff=exactKeys.filter(k=>a.fields[k]!==b.fields[k])
 const offset=Math.hypot(...a.xyz.map((v,i)=>b.xyz[i]-v))
 assert(diff.every(k=>k==='position'||k==='clock')&&a.stableClock===b.stableClock)
 assert(a.region===b.region&&a.layer===b.layer&&Math.abs(a.yaw-b.yaw)<1e-4)
 assert(offset<(travel?1.2:.28))
 return {diff,offset}
}
async function state(label,earned,hasBackup=false,walking=false){
 const r=await page.evaluate(names=>{
  const w=document.querySelector('#world')
  const store=Object.fromEntries(Object.entries(names).map(([k,name])=>[k,localStorage.getItem(name)]))
  return {store,extra:Object.keys(localStorage).filter(k=>!Object.values(names).includes(k)).length,
   hud:document.querySelector('#count').textContent,quality:document.querySelector('#quality').selectedIndex,
   n:w.__p0SealedRead().steps,p:w.c03ReadOnly.p,ground:w.c03ReadOnly.grounded}
 },roles)
 const {store,...other}=r
 const snap={label,...other,main:brief(store.main),backup:brief(store.backup),guide:sum(store.guide),mirror:sum(store.mirror)}
 record('state',snap)
 assert(!r.extra&&r.ground&&r.hud==='0'&&r.quality===2)
 if(from)assert(snap.guide&&snap.guide.sha===meta.guide)
 else assert.equal(snap.guide,null)
 verify(snap.main,earned)
 if(hasBackup)verify(snap.backup,false)
 else assert.equal(snap.backup,null)
 assert.deepEqual(snap.mirror,sum(JSON.stringify({open:earned?[0,3]:[0],found:[]})))
 if(earned){
  assert.equal(snap.mirror.sha,meta.mirror)
  if(!walking)assert(gap(snap.p,home)<1.2)
 }else assert(gap(snap.p,[0,0,115])<.2)
 return snap
}
function exported(){
 const files=readdirSync(exportsAt)
 assert.equal(files.length,1)
 assert(fileName.test(files[0]))
 const file=join(exportsAt,files[0]),st=lstatSync(file)
 assert(st.isFile()&&!st.isSymbolicLink()&&st.size>0&&st.size<=1048576)
 const bytes=read(file),obj=JSON.parse(bytes)
 assert.equal(obj.kind,'windstars-save')
 assert.deepEqual(Object.keys(obj).sort(),['kind','payload','sha256'])
 assert.equal(sha(obj.payload),obj.sha256)
 assert(bytes.equals(Buffer.from(JSON.stringify(obj))))
 const main=brief(obj.payload)
 verify(main,true)
 return {file,stamp:{...sum(bytes),nameHash:sha(files[0]),main}}
}
function auditFile(label,expected){
 const {file,stamp}=exported()
 record('file',{label,...stamp})
 if(expected)assert.deepEqual(stamp,expected)
 return {file,stamp}
}
function signals(){
 page.on('console',m=>{
  const s=m.text()
  if(!active||!s.startsWith('WSJ877 '))return
  const f=JSON.parse(s.slice(7))
  if(f.event){events.push(f);record('input',f)}
  else if(f.selected){pickerEvents.push(f);record('file-input',f)}
  else if(f.config){record('config',f)}
  else if(f.observingError){observerFailure=true;record('observerFailure',f)}
  else {frames.push(f);record('frame',f)}
  const fn=notify;notify=undefined;fn?.()
 })
 page.on('filechooser',()=>{filePicker++;record('chooser',{filePicker})})
 page.on('download',d=>{
  download++
  record('download',{source:d.url().startsWith('blob:'+new URL(entry).origin+'/'),validName:fileName.test(d.suggestedFilename()),download})
 })
 page.on('framenavigated',f=>{if(f===page.mainFrame()){active=false;nav++;record('navigation',{nav,valid:f.url()===entry})}})
 page.on('request',r=>{
  const ticket=r.headers()['x-windstars-save']
  if(!ticket)return
  const info={kind:ticket==='WindStars-save.json'?'offer':fileName.test(ticket)?'receipt':'unexpected',
  sameOriginGET:r.method()==='GET'&&r.url()===new URL('/__windstars_installed_build.json',entry).href&&r.postDataBuffer()===null}
  receipt.push(info);record('request',info)
 })
}
async function observeWrites(){
 cdp=await ctx.newCDPSession(page)
 await cdp.send('DOMStorage.enable')
 for(const what of ['domStorageItemUpdated','domStorageItemAdded','domStorageItemRemoved','domStorageItemsCleared']){
  cdp.on('DOMStorage.'+what,e=>{
   if(!e.storageId.isLocalStorage)return
   const name=role(e.key)
   const change={what,role:name,before:sum(e.oldValue),after:sum(e.newValue)}
   writes.push(change);record('write',change)
  })
 }
}
async function enter(){
 assert.equal(page.url(),entry)
 assert(!await page.locator('#loading').count())
 assert(await page.locator('body[data-ready="1"]').count())
 doc++;active=true;frames.length=0
 await page.evaluate(observe)
 const ready=await wait(f=>f&&!f.open&&f.n>=18&&f.ground&&f.ready&&f.drawn[0]>0&&f.anim==='idle',180000)
 assert(guard(ready))
 record('ready',{n:ready.n,p:ready.p,hint:ready.hint})
 return ready
}
async function startPlay(){
 record('boot',{existing:!fresh,source:info.source,web:expected,main:build.indexSHA,launcher:info.launcher,port:info.port,profile:info.profile})
 loaded=await openWorld({high:true,test});ctx=loaded.ctx;page=loaded.page
 assert.equal(loaded.fresh,fresh)
 assert(page.url()===entry&&ctx.pages().length===1&&loaded.seen.has(info.index)&&loaded.seen.has(info.css)&&loaded.seen.has('liora.glb'))
 assert.deepEqual(readdirSync(parent),[info.profile])
 page.setDefaultTimeout(140000)
 record('opened',{fresh:loaded.fresh,entry:true,browser:ctx.browser().version(),seen:loaded.seen.size})
 signals()
 await observeWrites()
 return await enter()
}
async function shut(){
 await release()
 if(!ctx)return
 const c=ctx;ctx=null;active=false
 await c.close()
 const status={closed:page.isClosed(),off:!c.browser()?.isConnected(),errors:loaded.errors.length,observerFailure,filePicker,download,nav,actualDirOnly:readdirSync(parent).join('')===info.profile}
 record('closed',status)
 assert(status.closed&&status.off&&!status.errors&&!observerFailure&&status.actualDirOnly)
 assert(!writes.some(e=>e.role==='unexpected'||e.what.includes('Removed')||e.what.includes('Cleared')))
}

async function tap(selector,text=""){
 const loc=text?page.locator(selector).filter({hasText:text}):page.locator(selector)
 await loc.waitFor({state:'attached'})
 const target=await loc.evaluate(b=>{
  function point(){
   const r=b.getBoundingClientRect()
   for(const [u,v] of [[.5,.5],[.3,.3],[.7,.7],[.2,.1],[.2,.86]]){
    const x=Math.round(r.left+u*r.width),y=Math.round(r.top+v*r.height)
    if(x>1&&x<innerWidth-1&&y>1&&y<innerHeight-1&&b.contains(document.elementFromPoint(x,y)))return [x,y]
   }
  }
  let p=point()
  if(!p){b.scrollIntoView({block:'center',inline:'center',behavior:'instant'});p=point()}
  return {label:b.textContent.slice(0,68),disabled:!!b.disabled,p}
 })
 record('target',{selector,...target})
 assert(target.p&&!target.disabled&&target.label.includes(text),text)
 const last=events.length
 await page.touchscreen.tap(...target.p)
 const first=Date.now()
 while(events.length-last<3&&Date.now()-first<35000)await new Promise(done=>setTimeout(done,80))
 const trusted=events.slice(last)
 assert.deepEqual(trusted.map(e=>e.event),['pointerdown','pointerup','click'])
 assert(trusted.every(e=>e.device==='touch'&&e.trusted&&e.hit))
}
async function map(){
 await page.keyboard.press('m')
 await page.locator('dialog[open] #wayFast[aria-pressed="true"]').waitFor({state:'visible'})
}
async function menu(card=false){
 await map()
 if(card){
  await tap('#layerNav [data-layer="L0"]','L0')
  const text=await page.locator('#trailCard').textContent()
  const fields=await page.locator('#count').evaluate(n=>[n.textContent,n.nextElementSibling?.textContent])
  record('pilgrimage',{text,fields})
  assert(text.includes('循星之旅　1 / 7　流灯茶棚')&&fields[0]==='0'&&fields[1].includes('30'))
  await tap('#layerNav [data-layer="L+1"]','L+1')
 }
 await tap('#wayNavigate','步行导航')
 const detail=page.locator(panel)
 await detail.waitFor({state:'attached'})
 const data=await detail.evaluate(p=>({heading:p.querySelector('summary').textContent,expanded:p.open,buttons:[...p.querySelectorAll('button')].map(b=>b.textContent.slice(0,50))}))
 record('panel',data);assert(data.expanded);return data
}
async function walk(k,target){
 const from=frames.at(-1)
 assert(guard(from)&&!from.busy)
 const prior=events.length
 let moving
 try{
  held=k
  await page.keyboard.down(k)
  moving=await wait(f=>f&&!f.open&&f.n>from.n&&(gap(f.p,target)<.77||f.n>from.n+110||dist(f,from)>5.65),250000)
 }finally{await release()}
 const at=frames.at(-1).n
 const stop=await wait(f=>f&&f.n>at&&!f.open&&f.ground&&f.anim==='idle')
 const distance=dist(stop,from),remaining=gap(stop.p,target)
 record('leg',{key:k,from:from.n,to:stop.n,releasedAt:moving.n,distance,remaining,ground:stop.ground})
 const input=events.slice(prior).filter(e=>e.control==='Key'+k.toUpperCase())
 assert.deepEqual(input.map(e=>e.event),['keydown','keyup'])
 assert(input.every(e=>e.trusted))
 assert(guard(stop)&&distance>3.5&&distance<6.4&&remaining<(k==='w'? .96 : 1.08))
 return stop
}

async function gear(wantBackup=false){
 await tap('#settings')
 await page.locator('dialog[open] #content > summary').waitFor({state:'visible'})
 if(!await page.locator('#content').evaluate(d=>d.open))await tap('#content > summary','世界扩展与存档')
 await page.locator('#content[open] #exportSave').waitFor({state:'visible'})
 const form=await page.evaluate(()=>{
  const t=k=>document.getElementById(k)
  return {settings:t('title').textContent,save:t('exportSave').textContent,import:t('importSave').textContent,
   previous:!t('exportPrevious').hidden&&t('exportPrevious').getClientRects().length>0,
   quality:t('quality').selectedIndex,adaptive:t('adaptive').checked}
 })
 record('settings',form)
 assert(form.settings==='世界设置'&&form.save==='导出存档'&&form.import==='导入存档'&&form.quality===2&&!form.adaptive)
 assert.equal(form.previous,wantBackup)
}
function savedBefore(stage,tag){
 const all=read(join(work,stage+'.jsonl'),'utf8').trim().split('\n').map(t=>JSON.parse(t))
 assert.equal(all.at(-1).tag,'complete')
 const hit=all.filter(e=>e.tag===tag)
 assert.equal(hit.length,1)
 return hit[0]
}
function original(){
 const {file,stamp}=auditFile('reopened-input')
 const prev=savedBefore('export','complete')
 assert.deepEqual(stamp,prev.exported)
 return {file,stamp}
}
async function exportOld(){
 assert(!existsSync(exportsAt))
 const boot=await startPlay()
 const loaded=await state('existing-test-home',true)
 assert(gap(boot.p,home)<.25)
 assert(Math.hypot(...loaded.main.xyz.map((v,i)=>v-meta.offset[i]))<.25)
 assert.deepEqual(loaded.main.visits,meta.visits)
 assert.equal(loaded.main.fields.prefs,meta.prefs)
 assert.equal(loaded.main.stableClock,meta.stableClock)
 await gear(false)
 const baseline=await state('before-export',true)
 await tap('#exportSave','导出存档')
 await page.waitForFunction(()=>/存档已保存|操作未完成/.test(document.getElementById('packStatus').textContent),null,{polling:200,timeout:95000})
 const result=await page.locator('#packStatus').innerText()
 record('export-feedback',{confirmed:result==='存档已保存到用户主目录的 Downloads/WindStars 文件夹'})
 assert.equal(result,'存档已保存到用户主目录的 Downloads/WindStars 文件夹')
 assert.equal(download,1)
 assert.deepEqual(receipt,[{kind:'offer',sameOriginGET:true},{kind:'receipt',sameOriginGET:true}])
 const {stamp}=auditFile('written')
 const now=await state('after-export',true)
 assert.deepEqual(now.main,stamp.main)
 const delta=compare(baseline.main,now.main)
 assert.deepEqual(now.mirror,baseline.mirror)
 assert.deepEqual(now.guide,baseline.guide)
 assert(!writes.some(e=>['guide','backup','mirror'].includes(e.role)))
 assert(!nav&&!filePicker)
 await shut()
 auditFile('after-source-close',stamp)
 record('complete',{exported:stamp,unchangedProgress:true,delta})
}
async function chooseFile(file,stamp){
 const pending=page.waitForEvent('filechooser',{timeout:130000})
 const [,fc]=await Promise.all([tap('#importSave','导入存档'),pending])
 assert(fc.page()===page&&!fc.isMultiple())
 const input=await fc.element().evaluate(e=>({id:e.id,type:e.type,accept:e.accept}))
 assert.equal(input.id,'saveFile');assert.equal(input.type,'file')
 record('choose',{input,carrier:'Chromium filechooser, real file path supplied by Playwright',nativeDialog:false})
 await fc.setFiles(file)
 const yes='#previewPack [data-action="confirm"]'
 await page.locator(yes).waitFor({state:'visible'})
 const message=await page.locator('#previewPack p').innerText()
 const accept=await page.locator(yes).innerText(),cancel=await page.locator('#previewPack [data-action="cancel"]').innerText()
 record('preview',{message,accept,cancel})
 assert.equal(message,'导入存档 · 2 个观景点 / 0 枚星光。当前进度将先备份。')
 assert.equal(accept,'恢复并重启');assert.equal(cancel,'取消')
 assert.equal(filePicker,1)
 const t=Date.now()
 while(!pickerEvents.length&&Date.now()-t<15000)await new Promise(resolve=>setTimeout(resolve,50))
 assert(pickerEvents.length===1&&matchWrite(pickerEvents[0],stamp))
 return yes
}
async function restore(){
 const {file,stamp}=original()
 const born=await startPlay()
 assert(born.level.startsWith('L0')&&gap(born.p,[0,0,115])<.2)
 await gear(false)
 const before=await state('before-select',false)
 const yes=await chooseFile(file,stamp)
 const preview=await state('before-accept',false)
 for(const k of ['main','backup','guide','mirror'])assert.deepEqual(before[k],preview[k])
 assert(!nav&&!download&&!receipt.length&&!writes.some(e=>e.role==='backup'))
 const index=writes.length
 record('intact',{priorSHA:before.main.sha,writes:index})
 const afterNav=page.waitForEvent('domcontentloaded',{timeout:265000})
 await Promise.all([tap(yes,'恢复并重启'),afterNav])
 assert.equal(nav,1)
 await page.waitForFunction(()=>document.body?.dataset.ready==='1'||document.querySelector('#loading')?.textContent?.includes('失败'),null,{timeout:375000})
 const restart=await enter()
 assert(restart.level.startsWith('L+1')&&gap(restart.p,home)<.25)
 const restored=await state('restored',true,true)
 const delta=compare(stamp.main,restored.main)
 const backupDelta=compare(before.main,restored.backup)
 const subsequent=writes.slice(index)
 const at=subsequent.findIndex(e=>e.role==='backup')
 assert(at>=0&&subsequent.filter(e=>e.role==='backup').length===1)
 const prior=subsequent[at],next=subsequent.slice(at+1).find(e=>e.role==='main')
 assert(prior.what==='domStorageItemAdded'&&!prior.before&&matchWrite(prior.after,restored.backup))
 assert(next&&matchWrite(next.before,restored.backup)&&matchWrite(next.after,stamp.main))
 const savedOld=subsequent.slice(0,at).filter(e=>e.role==='main').at(-1)?.after||before.main
 assert(matchWrite(prior.after,savedOld))
 assert(subsequent.some(e=>e.role==='mirror'&&matchWrite(e.before,before.mirror)&&matchWrite(e.after,restored.mirror)))
 record('confirmed',{delta,backupDelta,beforeBackup:prior.after.sha,atRestore:next.after.sha,mirrorAfter:restored.mirror.sha})
 await gear(true)
 const visible=await state('backup-offered',true,true)
 assert.deepEqual(visible.backup,restored.backup)
 assert(!download&&filePicker===1&&nav===1&&!receipt.length)
 await shut()
 auditFile('after-restore-close',stamp)
 record('complete',{reloaded:true,backup:restored.backup,mirrored:restored.mirror,restored:restored.main})
}

async function cold(){
 const {stamp}=original()
 const prior=savedBefore('restore','complete')
 const born=await startPlay()
 const old=await state('cold-after-import',true,true)
 const delta=compare(stamp.main,old.main)
 assert.deepEqual(old.backup,prior.backup)
 assert.deepEqual(old.mirror,prior.mirrored)
 assert(born.level.startsWith('L+1')&&gap(born.p,home)<.25)
 record('cold-proof',{delta,backupMatch:true,sourceVisits:old.main.visits,actual:old.p})
 const offer=await menu(true)
 assert.equal(offer.heading,badge)
 assert(offer.buttons.some(x=>x.includes('重访风栖坡')))
 const here=await state('before-revisit',true,true)
 assert.deepEqual(here.backup,prior.backup)
 await tap(panel+' button','重访风栖坡')
 await wait(f=>f&&!f.open&&f.ground&&f.n>born.n)
 const watched=await walk('w',watch)
 const quiz=await wait(f=>f&&f.n>=watched.n&&(f.hint.includes('答题')||f.n>watched.n+126),210000)
 assert(quiz.hint.includes('答题'))
 const question=await menu()
 assert.equal(question.heading,'松梢向哪一簇花偏？')
 await tap(panel+' button','冰蓝星花')
 await wait(f=>f&&!f.open&&f.ground&&f.n>quiz.n)
 const returned=await walk('s',home)
 const match=f=>f&&f.n>quiz.n&&f.hint==='再访 · 风写在松梢'&&guard(f)&&gap(f.p,home)<1.08
 await wait(f=>f&&(frames.some(match)||f.n>returned.n+72))
 const got=frames.find(match)
 assert(got)
 record('revisit',{hint:got.hint,steps:got.n,position:got.p,observed:quiz.n})
 await map()
 const end=await state('revisited',true,true)
 const changed=compare(stamp.main,end.main,true)
 assert.deepEqual(end.backup,prior.backup)
 assert.deepEqual(end.mirror,old.mirror)
 assert(!nav&&!download&&!filePicker&&!receipt.length)
 assert(!writes.some(x=>x.role!=='main'))
 await shut()
 auditFile('after-cold-close',stamp)
 record('complete',{priorBackup:end.backup.sha,confirmedRevisit:true,changed,visits:end.main.visits})
}
try{
 if(from)await exportOld()
 else if(fresh)await restore()
 else await cold()
}catch(e){
 const call=String(e.stack).match(/journey\.mjs:\d+:\d+/)?.[0]
 record('hold',{reason:safe(e),call})
 process.exitCode=2
}finally{
 try{await shut()}catch(e){record('close-issue',{error:safe(e)});process.exitCode=3}
}
