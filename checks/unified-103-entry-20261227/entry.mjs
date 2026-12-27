// One fresh offline launch. Observer reads only the DOM and shipped read-only probes.
// Inputs go through the browser. The synchronous A/B block only changes a temporary style.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,mkdirSync,existsSync,renameSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
process.umask(0o077)
const [root,out]=process.argv.slice(2).map(x=>resolve(x)),now=Date.now()
const hash=data=>createHash('sha256').update(data).digest('hex')
const boot=join(root,'play.mjs'),raw=JSON.parse(read(join(root,'web.receipt.json')))
const css=read(new URL('./walk.css',import.meta.url),'utf8')
assert(!existsSync(out)&&process.env.CHROMIUM_BIN)
assert.equal(hash(read(boot)),raw.launcher)
assert.equal(raw.launcher,'1518cf34d25f0d1db6e9bcf5dd319145723e844348251a3c3d5e44ad02d9de5e')
assert.equal(raw.web.sha256,'8f4c748acd67bd7522f91d62f39583c7ceb607a872567e5d756787d5d4c99712')
assert.equal(hash(read(join(root,'web.manifest.json'))),raw.web.sha256)
const game=await import(pathToFileURL(boot))
const viewport={width:576,height:336}
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
mkdirSync(out)
const {page,ctx,fresh,errors,seen}=await game.openWorld({high:true,test:{directory:out,browser:process.env.CHROMIUM_BIN,viewport,args}})
const result={status:'HOLD',source:raw.source,web:raw.web.sha256,launcher:raw.launcher,entry:page.url(),
  fresh,seeded:false,viewport,version:ctx.browser().version(),assets:seen.size,css:hash(css),
  samples:[],actions:[],menus:[],layouts:[],frames:[],errors,problems:[],hardware:'NOT TESTED'}
const save=()=>{write(join(out,'next.json'),JSON.stringify(result,null,2)+'\n');renameSync(join(out,'next.json'),join(out,'result.json'))}
const note=(...a)=>{console.log(Math.round((Date.now()-now)/1000),...a);save()}
const held=new Set()
async function keyset(want){
 for(const k of [...held])if(!want.includes(k)){await page.keyboard.up(k);held.delete(k)}
 for(const k of want)if(!held.has(k)){await page.keyboard.down(k);held.add(k)}
}
async function collect(){
 const rows=await page.evaluate(()=>({actions:window.watchEntry.actions,frames:window.watchEntry.frames}))
 result.frames=rows.frames;result.actions=rows.actions
}
async function mark(label){
 const x=await page.evaluate(()=>{
  const q=k=>document.querySelector(k),c=q('#world'),d=c.dataset,p=c.__p0SealedRead(),g=c.__p0Guard53(),h=c.c03ReadOnly
  const gl=c.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info'),s=JSON.parse(d.m02TideShaft),owner=JSON.parse(d.m02Unified)
  return {step:p.steps,active:p.active,ground:h.grounded,busy:h.busy,pose:h.p,bones:h.bones,clips:h.clips.length,phase:d.m02RidePhase,
   level:q('#quality').selectedIndex,quality:q('#quality').selectedOptions[0].text,adaptive:q('#adaptive').checked,
   viewport:[innerWidth,innerHeight],canvas:[c.width,c.height],offline:!navigator.onLine&&!navigator.serviceWorker?.controller,
   render:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),lost:gl.isContextLost(),
   buffers:p.buffers,guard:g.fallbacks,fallback:p.fallback,vehicles:g.vehicles,lifts:g.lifts,
   authority:owner.authority,noPublic:s.noPublicRouting,closed:s.closedPort,routable:JSON.parse(d.m02RecoveredForge).routable,
   sliders:document.querySelectorAll('[data-m02="speed"]').length,region:q('#name').textContent,layer:q('#en').textContent,
   route:q('#route').textContent,dialog:q('dialog').open,track:q('#route').classList.contains('chart-tracking'),
   motion:c.__p0Motion83().revokes||c.__p0Motion83().refused,cabin:c.__p0Cabin85().failure,
   originalKeys:['windstars.save.2','wind-stars-v1','windstars.backup.pre2','windstars.backup.import',
    'windstars.u01-g-copy-v2.windstars.save.2','windstars.m02-through.windstars.save.2'].filter(k=>localStorage.getItem(k)!==null).length,
   candidateKeys:Object.keys(localStorage).filter(k=>k.startsWith('windstars.u01-g-m02-unified-copy-v2.')).length}
 })
 result.samples.push({label,...x});await collect();note(label,x.step,x.route,x.pose,x.quality,x.canvas)
 return x
}
const details=page.locator('dialog[open] details[data-m04-tour="m04-six-walks"]')
const summary=details.locator('summary')
async function menu(label){
 await page.keyboard.press('m')
 await details.waitFor({state:'attached',timeout:55000})
 const take=()=>details.evaluate(d=>({open:d.open,map:document.querySelector('dialog').open,
   title:document.querySelector('#title').textContent,summary:d.querySelector('summary').textContent,
   atlas:!!document.querySelector('#atlas')?.getClientRects().length,choices:d.open?[...d.querySelectorAll('button')].map(b=>b.textContent):[],
   notes:d.open?[...d.querySelectorAll(':scope > small')].map(b=>b.textContent):[]}))
 const before=await take()
 assert(before.map&&before.atlas&&before.title.includes('星图导航')&&before.summary.includes('六境游记'))
 if(!before.open)await summary.click()
 const opened=await take()
 assert(opened.open)
 const entry={label,before,opened}
 result.menus.push(entry)
 if(label==='first'){
   await summary.click()
   entry.closed=await take()
   assert(!entry.closed.open&&entry.closed.map)
   await summary.click()
   entry.reopened=await take()
   assert(entry.reopened.open)
 }
 await collect();note('atlas',label,opened.summary,opened.notes)
 return opened
}
async function layout(label,keep=false){
 const m=await page.evaluate(({label,css,keep})=>{
   const q=s=>document.querySelector(s),panel=q('#ws-full-perf')
   const a=q('#ws-full-perf-run'),b=q('#ws-full-perf-copy')
   if(!panel||!a||!b||q('dialog').open)throw Error('walk HUD not present')
   function box(r){return [r.left,r.top,r.right,r.bottom].map(n=>Math.round(n*100)/100)}
   const overlap=(a,b)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]))
   function button(e){
      const r=e.getBoundingClientRect(),range=document.createRange()
      range.selectNodeContents(e)
      const text=box(range.getBoundingClientRect()),bounds=box(r)
      const points=[[.5,.5],[.2,.25],[.2,.75],[.8,.25],[.8,.75]]
      const visible=!!e.getClientRects().length&&getComputedStyle(e).visibility==='visible'
      return {hidden:e.hidden,display:getComputedStyle(e).display,visible,name:e.textContent,bounds,text,
          lines:range.getClientRects().length,
          overflow:visible&&(text[0]<bounds[0]-1||text[1]<bounds[1]-1||text[2]>bounds[2]+1||text[3]>bounds[3]+1),
          hits:visible?points.filter(([u,v])=>e.contains(document.elementFromPoint(r.x+u*r.width,r.y+v*r.height))).length:0,
          inView:visible&&r.left>=0&&r.top>=0&&r.bottom<=innerHeight&&r.right<=innerWidth}
   }
   function measure(){
     const run=button(a),copy=button(b),foreign=[]
     for(const k of ['#map','#clock','#settings','#photo','#skills button','#touch button','#stick','#route','#name']){
       for(const e of document.querySelectorAll(k)){
         if(!e.getClientRects().length)continue
         const r=box(e.getBoundingClientRect())
         if([run,copy].some(t=>t.visible&&(overlap(r,t.bounds)>0||overlap(r,t.text)>0)))foreign.push(e.id||k)
       }
     }
     return {run,copy,foreign,textArea:overlap(run.text,copy.text),intrusion:overlap(run.text,copy.bounds)+overlap(copy.text,run.bounds)}
   }
   const rail=[...document.querySelectorAll('body > :is(#m02-rail-controls,#m02-unified-yard-controls):not([hidden])')].length
   const record={label,size:[innerWidth,innerHeight],step:q('#world').__p0SealedRead().steps,rail,
      phase:q('#world').dataset.m02RidePhase,ready:!q('#ws-full-perf-summary').hidden,before:measure()}
   const problem=record.before.copy.hidden&&record.before.copy.visible||record.before.run.overflow||record.before.intrusion>0
   if((problem||label==='report')&&rail===0){
      const style=document.createElement('style')
      style.textContent=css
      document.head.append(style);record.after=measure()
      style.remove();record.undo=measure()
      document.head.append(style);record.redo=measure()
      if(!keep)style.remove()
   }
   return record
 },{label,css,keep})
 result.layouts.push(m)
 note('layout',label,m.size,m.before.run.overflow,m.before.copy.visible,m.before.intrusion,'=>',m.after?.run.overflow,m.after?.copy.visible,m.after?.foreign)
 return m
}
const waitHint=hint=>page.waitForFunction(t=>!document.querySelector('dialog').open&&document.querySelector('#route').textContent.includes(t),hint,{timeout:60000})
const frame=async step=>page.evaluate(step=>new Promise(done=>{
 const check=()=>{const q=window.watchEntry.frames.at(-1);if(q&&q.step>step)done(q);else requestAnimationFrame(check)}
 check()
}),step)
async function walk(){
 const path=[[.25,118.5],[-5,117.8],[-10.5,119.5],[-15.6,122],[-19,123.5],[-22.6,124.45]]
 let i=0,q=await frame(-1),start=q.step,lastStep=start
 const dist=(p,t)=>Math.hypot(p[0]-t[0],p[2]-t[1])
 result.path=[]
 try{
   for(let count=0;count<120&&i<path.length;count++){
     if(q.step-start>800||Date.now()-now>455000||q.step-lastStep>160)break
     const t=path[i],x=t[0]-q.p[0],z=t[1]-q.p[2],r=Math.hypot(x,z)
     if(r<.86||i===5&&q.route.includes('风梳双岩')&&r<1.05){
       result.path.push({waypoint:i+1,step:q.step,p:q.p,r,route:q.route})
       note('path',i+1,q.step,q.p,q.route)
       i++;lastStep=q.step;continue
     }
     const keys=[]
     if(Math.abs(x)>.49||Math.abs(x)>Math.abs(z))keys.push(x<0?'a':'d')
     if(Math.abs(z)>.59||Math.abs(z)>Math.abs(x))keys.push(z<0?'w':'s')
     await keyset(keys)
     q=await frame(q.step)
     if(count%8===0){await collect();note('walk',q.step,q.p,q.route)}
   }
 } finally {await keyset([])}
 q=await frame(q.step)
 await mark('walk')
 if(i!==6||dist(q.p,path[5])>1.21)throw Error('first viewpoint was not reached on foot')
 const dx=Math.round(Math.atan2(-29.75-q.p[0],q.p[2]-124.70)/.005)
 const drag=async(dx,dy)=>{
   const [x,y]=await page.evaluate(([dx,dy])=>{
     const c=document.querySelector('#world')
     for(const v of [.48,.53,.55,.6,.64,.4,.71,.75,.33])
       for(let x=innerWidth-34;x>Math.max(-dx+8,100);x-=12){
         const y=Math.round(innerHeight*v)
         if(document.elementFromPoint(x,y)===c&&x+dx>5&&x+dx<innerWidth-5&&y+dy>4&&y+dy<innerHeight-4)return [x,y]
       }
     throw Error('no unobstructed drag point')
   },[dx,dy])
   await page.mouse.move(x,y)
   await page.mouse.down({button:'right'})
   try{await page.mouse.move(x+dx,y+dy)}finally{await page.mouse.up({button:'right'})}
   note('camera',dx,dy,x,y)
 }
 await drag(dx,0)
 let corrections=0
 for(let n=0;n<18;n++){
   q=await frame(q.step)
   if(q.route.includes('绕到花湾'))break
   if(n>1&&corrections<2&&q.route.includes('向上看')){await drag(0,-35);corrections++}
   else if(n>1&&corrections<2&&q.route.includes('向下看')){await drag(0,35);corrections++}
   else if(n>2&&corrections<2&&q.route.includes('转身看向')){await drag(q.route.includes('←')?-85:85,0);corrections++}
   if(n%4===1){await collect();note('watch',q.step,q.route)}
 }
 const witnessed=await mark('view')
 return witnessed.route.includes('绕到花湾')
}
async function safely(stage,fn){
 try{return await fn()}catch(e){
   const problem=[stage,String(e.message).split('\n')[0].slice(0,155)]
   result.problems.push(problem);note('interrupted',...problem);return false
 }
}
try{
 page.setDefaultTimeout(50000)
 assert(fresh&&page.url()===game.entry&&['index.html','liora.glb','scenery.glb'].every(k=>seen.has(k)))
 await page.evaluate(()=>{
   const c=document.querySelector('#world'),actions=[],frames=[]
   const step=()=>c.__p0SealedRead().steps
   for(const type of ['keydown','keyup','click','pointerdown','pointerup','pointermove']){
      document.addEventListener(type,e=>{
        if(type==='pointermove'&&!e.buttons)return
        const target=e.target.closest?.('summary,button,canvas')
        const label=e.code||target?.id||target?.textContent?.slice(0,24)
        if(label)actions.push([step(),e.type,label,e.isTrusted,e.clientX??null,e.clientY??null,e.button??null])
      },true)
   }
   function sample(){
     const s=step()
     if(s!==frames.at(-1)?.step){
        const h=c.c03ReadOnly,p=c.__p0SealedRead(),g=c.__p0Guard53()
        frames.push({step:s,p:h.p,ground:h.grounded,busy:h.busy,active:p.active,buffers:p.buffers,vehicles:g.vehicles,lifts:g.lifts,
         guard:g.fallbacks,fallback:p.fallback,motion:c.__p0Motion83().revokes||c.__p0Motion83().refused,cabin:c.__p0Cabin85().failure,
         level:document.querySelector('#quality').selectedIndex,phase:c.dataset.m02RidePhase,
         route:document.querySelector('#route').textContent})
     }
     requestAnimationFrame(sample)
   }
   Object.defineProperty(window,'watchEntry',{value:{actions,frames}})
   sample()
 })
 const init=await mark('spawn')
 assert(init.ground&&!init.busy&&init.quality==='高'&&init.offline&&init.render.includes('SwiftShader'))
 await safely('layout-narrow',()=>layout('spawn'))
 const picked=await safely('choose',async()=>{
   await menu('first')
   const first=details.locator('button').filter({hasText:'风梳双岩'})
   assert.equal(await first.count(),1)
   await first.click()
   await waitHint('沿草坡往双岩')
   await mark('picked')
   return true
 })
 if(picked)result.observed=await safely('meadow',walk)
 else await safely('shortWalk',async()=>{
    if(await page.locator('dialog[open]').count())await page.keyboard.press('Escape')
    const q=await frame(-1)
    await keyset(['s'])
    try{let s=q;while(s.step-q.step<24)s=await frame(s.step)}finally{await keyset([])}
    await mark('shortWalk')
 })
 if(picked)await safely('confirm',async()=>{
   const end=await menu('revisit')
   result.visit=end.summary.includes('已访 1/6')&&end.notes.includes('风梳双岩')
   await details.locator('button').filter({hasText:'结束指引'}).click()
   await page.waitForFunction(()=>!document.querySelector('dialog').open&&!/沿草坡往双岩|风梳双岩|绕到花湾/.test(document.querySelector('#route').textContent),null,{timeout:55000})
   await mark('ended')
 })
 if(await page.locator('dialog[open]').count())await page.keyboard.press('Escape')
 await safely('layout-after-walk',()=>layout('foot'))
 await safely('layout-wide',async()=>{
    await page.setViewportSize({width:844,height:390})
    const q=await frame(-1)
    await frame(q.step)
    const m=await layout('wide')
    if(!m.after||m.after.run.hits!==5||m.after.run.overflow||m.after.copy.visible)return
    await mark('wide')
    const go=await page.evaluate(()=>{
      const e=document.querySelector('#ws-full-perf-run'),r=e.getBoundingClientRect()
      if(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)!==e)return null
      return [r.x+r.width/2,r.y+r.height/2]
    })
    if(go&&Date.now()-now<500000){
      await page.mouse.click(...go)
      await page.waitForFunction(()=>!document.querySelector('#ws-full-perf-copy').hidden,null,{timeout:65000})
      await layout('report')
      await mark('report')
    }
 })
 await collect()
 result.assets=seen.size
 result.status=result.visit&&result.observed&&result.samples.some(v=>v.label==='ended'&&!v.dialog)&&result.menus.length===2&&
    result.actions.length&&result.actions.every(x=>x[3])&&!errors.length?'ENTRY_COMPLETE':'HOLD'
 note(result.status,result.frames.length,result.actions.length,result.problems)
}finally{
 await keyset([]).catch(()=>{})
 await collect().catch(()=>{})
 await ctx.close()
 result.elapsedMs=Date.now()-now
 result.closed=true;save()
}
