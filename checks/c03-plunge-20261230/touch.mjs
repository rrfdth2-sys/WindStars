// Read-only test against the original APK Web files, fresh browser storage, no script rewrites.
import {readFileSync,appendFileSync,writeFileSync} from 'node:fs'
import {join,resolve,extname} from 'node:path'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [dir,out,binary,pw]=process.argv.slice(2),req=createRequire(import.meta.url)
const {chromium}=req(resolve(pw)),sha=b=>createHash('sha256').update(b).digest('hex')
const manifest=readFileSync(join(dir,'manifest.json'))
assert.equal(sha(manifest),'9c8b28240bb5d6fd607b879f7bce1aa63c57dcf2f8ad8165c42999d607e255ff')
const files=new Map()
for (const r of JSON.parse(manifest)){
  const b=readFileSync(join(dir,'web',r.name))
  assert.equal(sha(b),r.sha256)
  files.set('/'+r.name,b)
}
const engine=sha(readFileSync(binary))
assert.equal(engine,'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
const origin='https://appassets.androidplatform.net',entry=origin+'/index.html'
const types={'.js':'application/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.wasm':'application/wasm','.json':'application/json','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.png':'image/png','.ktx2':'image/ktx2'}
function observe(){
  const el=id=>document.getElementById(id),canvas=el('world')
  const step=()=>canvas.__p0SealedRead().steps
  const send=o=>console.debug('C03-PLUNGE '+JSON.stringify(o))
  const controls={}
  for(const id of ['jump','attack']){
    const node=el(id),r=node.getBoundingClientRect(),x=Math.round(r.left+r.width/2),y=Math.round(r.top+r.height/2)
    controls[id]={x,y,visible:node.contains(document.elementFromPoint(x,y))}
  }
  const {bones,clips,p,courtSkills,colliders}=canvas.c03ReadOnly
  send({kind:'ready',controls,step:step(),p,bones,clips,courtSkills,colliders})
  for(const type of ['pointerdown','pointerup','pointercancel','lostpointercapture'])
    document.addEventListener(type,e=>{
      const received=performance.now(),key=e.target.closest('button')?.id
      const {anim,action,pose,grounded,p,age}=canvas.c03ReadOnly
      send({kind:'event',step:step(),type,key,id:e.pointerId,primary:e.isPrimary,trusted:e.isTrusted,
        device:e.pointerType,x:e.clientX,y:e.clientY,at:e.timeStamp,received,anim,action,pose,grounded,p,age})
    },{capture:true,passive:true})
  function frame(ts){
    const {anim,action,pose,age,p,grounded,renderer,busy,charge}=canvas.c03ReadOnly
    const seal=canvas.__p0SealedRead(),y=JSON.parse(canvas.dataset.m02UnifiedYard||'null'),r=y?.receiver
    const protectedYard=y?(!y.routeGrant&&r.closed&&r.bufferEnabled&&r.bufferSolid&&!r.authority&&!r.donorMounted):null
    send({kind:'frame',ts,step:seal.steps,read:performance.now(),anim,action,pose,age,p,grounded,
      renderer,busy,charge,pins:seal.buffers,protectedYard,quality:el('quality').selectedIndex,
      adaptive:el('adaptive').checked,size:[canvas.width,canvas.height],hp:parseFloat(el('hp').style.width),
      feedback:el('charge-meter').textContent})
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
let browser,reason='timeout',finish,errors=0,warnings=0,misses=0,frames=0,events=0,stopped=false
const served=new Set(),done=new Promise(r=>finish=r),timer=setTimeout(()=>finish('timeout'),298000)
const log=o=>appendFileSync(join(out,'trace.jsonl'),JSON.stringify(o)+'\n',{mode:0o600})
const abort=e=>{if(stopped)return;errors++;console.error(String(e).slice(0,140));finish('error')}
try{
  browser=await chromium.launch({executablePath:binary,headless:true,timeout:18000,args:[
    '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist',
    '--disable-background-networking','--disable-component-update','--disable-sync','--mute-audio']})
  const ctx=await browser.newContext({viewport:{width:844,height:390},deviceScaleFactor:1,hasTouch:true,
    isMobile:true,serviceWorkers:'block',locale:'zh-CN'})
  await ctx.route('**/*',async route=>{
    const url=new URL(route.request().url()),b=url.origin===origin&&files.get(url.pathname)
    if(!b){misses++;return route.abort()}
    served.add(url.pathname)
    await route.fulfill({status:200,contentType:types[extname(url.pathname)]||'application/octet-stream',body:b})
  })
  const page=await ctx.newPage(),cdp=await ctx.newCDPSession(page)
  let points,jumped=false,attacked=false,jumpStep,attackStep,highest=-Infinity,recovered=0
  function tap(key,at){
    const {x,y}=points[key]
    log({kind:'request',key,after:at})
    const dispatch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints}).catch(abort)
    dispatch('touchStart',[{x,y,id:1}])
    setTimeout(()=>dispatch('touchEnd',[]),65)
  }
  page.on('pageerror',abort);page.on('crash',()=>abort('crash'))
  page.on('console',m=>{
    if(stopped)return
    if(m.type()==='warning')warnings++
    if(m.type()==='error'){abort(m.text());return}
    if(!m.text().startsWith('C03-PLUNGE '))return
    const row=JSON.parse(m.text().slice('C03-PLUNGE '.length))
    log(row)
    if(row.kind==='ready'){
      points=row.controls
      if(!(row.bones===65&&row.clips.length===28&&row.courtSkills&&points.jump.visible&&points.attack.visible&&
           Math.hypot(row.p[0],row.p[2]-115)<.1))finish('entry gate')
      return
    }
    if(row.kind==='event'){
      events++
      if(!row.trusted||row.device!=='touch'||row.type==='pointercancel')finish('input boundary')
      if(row.key==='jump'&&row.type==='pointerdown')jumpStep=row.step
      if(row.key==='attack'&&row.type==='pointerup')attackStep=row.step
      return
    }
    frames++
    console.log(row.step,row.anim,row.pose,row.p[1].toFixed(3),row.grounded)
    if(row.quality!==2||row.adaptive||row.busy||row.hp!==100||row.protectedYard===false||
       row.pins?.length!==2||!row.pins.every(Boolean)){finish('control gate');return}
    if(!jumped&&row.step>=36&&row.anim==='idle'&&row.grounded){
      jumped=true;tap('jump',row.step)
    }
    if(jumpStep!==undefined&&row.step>jumpStep&&!row.grounded){
      if(!attacked&&row.p[1]<highest&&row.step-jumpStep>=47){
        attacked=true;tap('attack',row.step)
      }
      highest=Math.max(highest,row.p[1])
    }
    if(attackStep!==undefined&&row.step>attackStep&&row.grounded&&row.anim==='idle'&&row.pose==='idle'){
      if(++recovered>=2)finish('idle twice')
    }else recovered=0
    if(jumpStep!==undefined&&row.step-jumpStep>165||frames>42)finish('window')
  })
  await page.goto(entry,{waitUntil:'domcontentloaded',timeout:55000})
  await page.waitForFunction(()=>document.body?.dataset.ready==='1',null,{timeout:140000})
  assert.equal(page.url(),entry);assert(served.has('/liora.glb'))
  await page.evaluate(observe)
  reason=await done
}catch(e){abort(e);reason='entry failure'}
finally{
  clearTimeout(timer);stopped=true
  const version=browser?.version()
  if(browser)await browser.close()
  const meta={reason,version,engine,pw:req(join(pw,'package.json')).version,entry,
    manifest:sha(manifest),driver:sha(readFileSync(new URL(import.meta.url))),files:files.size,served:served.size,
    misses,errors,warnings,frames,events,closed:!!browser}
  writeFileSync(join(out,'meta.json'),JSON.stringify(meta,null,2)+'\n',{flag:'wx'})
  console.log(reason,frames,events,errors)
}
