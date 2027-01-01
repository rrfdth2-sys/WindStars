// Optional common A/B observer. No CDP breakpoint, automation, screenshot, telemetry upload or gameplay writes.
import {prepare} from './terrain.mjs'
import {openSync,closeSync,writeFileSync,realpathSync} from 'node:fs'
import {dirname,join,relative,resolve,isAbsolute,sep} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const tag='WS876-TILE-QA '
export function collect(prefix){
 if(top!==self)return
 const $=x=>document.getElementById(x),now=()=>performance.now()
 const types=globalThis.PerformanceObserver?.supportedEntryTypes??[]
 const send=(kind,v={})=>console.debug(prefix+JSON.stringify({kind,at:now(),...v}))
 const quality=()=>$('quality')?.selectedIndex??null
 const heap=()=>performance.memory?.usedJSHeapSize??null
 const info=()=>({loading:!!$('loading'),quality:quality(),heap:heap()})
 let ready=false,configured=false,high=false,key=false,open=false,chosen=false,stop=Infinity
 send('navigation',{types})
 const born=new MutationObserver(()=>{
  if(!$('loading'))return
  send('loading',info());born.disconnect()
 })
 born.observe(document,{childList:true,subtree:true})
 document.addEventListener('DOMContentLoaded',()=>{born.disconnect();send('dom',info())},{once:true})
 for(const type of ['paint','longtask','long-animation-frame'])if(types.includes(type)){
  try{
   let max=0
   const o=new PerformanceObserver(list=>{
    for(const v of list.getEntries()){
     if(now()>stop){o.disconnect();break}
     if(type!=='paint'&&(v.duration<=max||v.startTime>stop))continue
     max=v.duration
     send(type,{name:v.name,start:v.startTime,ms:v.duration,blocking:v.blockingDuration})
    }
   })
   o.observe({type,buffered:true})
  }catch{send('unavailable',{type})}
 }
 // Read at startup and after selecting the one landmark only. No continuous sampling.
 function sample(landmark=false){
  let tries=0
  const one=()=>{
   const c=$('world'),a=c?.c03ReadOnly,step=c?.__p0SealedRead?.()?.steps
   const qualityOk=quality()===2&&$('adaptive')?.checked===false
   const target=a?.p&&Math.hypot(a.p[0]-107,a.p[2]-34.974)<.55
   const valid=step>0&&a?.p&&a.grounded&&a.renderer?.calls>0&&qualityOk&&!$('loading')&&
     !document.querySelector('dialog[open]')&&(landmark?target:Math.hypot(a.p[0],a.p[2]-115)<.4)
   if(valid){
    if(!landmark)high=true
    send(landmark?'landmark':'highOpportunity',{...info(),step,p:a.p,grounded:a.grounded,level:$('en')?.textContent,
     size:[c.width,c.height],dpr:devicePixelRatio,adaptive:$('adaptive')?.checked,draws:a.renderer.calls,triangles:a.renderer.triangles})
   }else if(++tries<90&&now()<stop)requestAnimationFrame(one)
   else send('sampleUnavailable',{landmark})
  }
  requestAnimationFrame(()=>requestAnimationFrame(one))
 }
 const watch=new MutationObserver(()=>{
  if(!ready&&document.body?.dataset.ready==='1'){
   ready=true;stop=now()+120000;send('ready',info())
  }
  if(ready&&key&&!open&&document.querySelector('dialog[open]')&&$('title')?.textContent.startsWith('自由传送')){
   open=true;send('mapOpened')
   requestAnimationFrame(()=>requestAnimationFrame(()=>send('mapOpportunity',{stillOpen:!!document.querySelector('dialog[open]')})))
  }
 })
 watch.observe(document,{attributes:true,attributeFilter:['open','data-ready'],subtree:true})
 // The original desktop launcher changes quality after the game declares ready.
 document.addEventListener('change',e=>{
  if(ready&&!configured&&e.target===$('quality')&&!e.isTrusted&&quality()===2){
   configured=true;send('launcherHigh',info());sample()
  }
 },{capture:true,passive:true})
 function action(e){
  if(!ready||!e.isTrusted||now()>stop)return
  const id=e.target?.closest?.('button,#map')?.id
  if(!key&&((e.type==='keydown'&&e.code==='KeyM'&&!e.repeat)||(e.type==='click'&&id==='map'))){
   key=true;send('mapAction',{eventAt:e.timeStamp,method:e.type,high})
  }else if(open&&!chosen&&id==='site-6'&&e.type==='click'){
   chosen=true;send('chooseRavine',{eventAt:e.timeStamp});sample(true)
  }
 }
 for(const type of ['keydown','click'])document.addEventListener(type,action,{capture:true,passive:true})
}
export function derive(rows){
 const event=k=>rows.find(x=>x.kind===k)
 const ready=event('ready'),configured=event('launcherHigh'),high=event('highOpportunity'),key=event('mapAction'),dialog=event('mapOpened')
 const surface=event('mapOpportunity'),chosen=event('chooseRavine'),land=event('landmark')
 const span=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&b>=a?+(b-a).toFixed(3):null
 const peak=k=>{
  const v=rows.filter(x=>x.kind===k&&x.start<=ready?.at)
  return v.length?Math.max(...v.map(x=>x.ms)):null
 }
 const single=rows.filter(x=>x.kind==='navigation').length===1
 const ok=single&&ready&&!ready.loading&&configured?.at>=ready.at&&high&&high.quality===2&&high.adaptive===false&&
  high.p&&high.level?.startsWith('L0')&&Math.hypot(high.p[0],high.p[2]-115)<.4&&high.at>=configured.at
 const valid=ok&&key?.high&&key.at>=high.at&&dialog?.at>=key.at
 return {readyMs:ready?.at??null,launcherHighMs:configured?.at??null,highOpportunityMs:ok?high.at:null,firstMapActionMs:key?.at??null,
  mapOpenMs:valid?dialog.at:null,mapDispatchToOpenMs:valid?span(key.at,dialog.at):null,
  mapEventToOpenMs:valid?span(key.eventAt,dialog.at):null,
  mapEventToTwoRafsMs:valid&&surface?.stillOpen?span(key.eventAt,surface.at):null,
  landmarkAfterClickMs:valid&&land?.level?.startsWith('L0')&&land?.quality===2&&land?.adaptive===false&&chosen?.at>=dialog?.at?
    span(chosen.eventAt,land.at):null,
  maxTaskStartedByReadyMs:peak('longtask'),maxLoafStartedByReadyMs:peak('long-animation-frame'),
  jsHeapAtReadyBytes:ready?.heap??null,jsHeapAtHighBytes:high?.heap??null}
}
export function distinct(app,out){
 const r=relative(realpathSync(app),realpathSync(out))
 assert(r==='..'||r.startsWith('..'+sep)||isAbsolute(r),'Unzip the QA folder outside the game directory')
}
async function main(){
 const [app,op,delta,...rest]=process.argv.slice(2),on=op==='--terrain'
 assert(app&&['--stock','--terrain'].includes(op)&&!rest.length&&(on?!!delta:!delta))
 const folder=dirname(fileURLToPath(import.meta.url))
 distinct(app,folder)
 const q=await prepare(app,delta,on)
 const output=join(folder,'Run-'+(on?'B':'A')+'-'+new Date().toISOString().replace(/\D/g,'')+'.json')
 const fd=openSync(output,'wx',0o600)
 const events=[],result={schema:1,mode:q.summary.mode,pins:q.summary,node:process.version,events,opened:false,closed:false,dropped:0}
 let game
 try{
  game=await q.launch(null,async(ctx,page)=>{
   page.on('console',message=>{
    const txt=message.text()
    if(!txt.startsWith(tag))return
    if(events.length>=180||txt.length>3072){result.dropped++;return}
    try{events.push(JSON.parse(txt.slice(tag.length)))}catch{result.dropped++}
   })
   await page.addInitScript(collect,tag)
  })
  result.opened=true
  result.browser=game.ctx.browser()?.version()??null
  console.log('Verified',q.summary.mode,q.summary.served,'/ Press M, then choose the L0 ravine.')
  if(!game.page.isClosed())await game.page.waitForEvent('close',{timeout:0})
 }finally{
  if(game){
   result.closed=game.page.isClosed()
   await game.ctx.close().catch(()=>{})
   result.requested=game.seen.size
   result.errors=game.errors.length
   result.fresh=game.fresh
  }
  result.summary=derive(events)
  writeFileSync(fd,JSON.stringify(result,null,1)+'\n')
  closeSync(fd)
  console.log('Local QA report:',output)
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await main()
