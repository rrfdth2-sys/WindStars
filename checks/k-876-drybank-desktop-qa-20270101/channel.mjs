// QA-only local receipt endpoint for the existing WindStars save protocol.
// This module never receives a save through an HTTP request or a native channel.
import {randomBytes,createHash} from 'node:crypto'
import {lstatSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {performance} from 'node:perf_hooks'
const origin='https://appassets.androidplatform.net'
const entry=origin+'/index.html',endpoint=origin+'/__windstars_installed_build.json'
const sourceName=/^WindStars-(save|previous)\.json$/
const hash=v=>createHash('sha256').update(v).digest('hex')
const code=v=>({status:204,headers:{'X-WindStars-Save':v,'Cache-Control':'no-store'}})
function destination(home){
  let d=home
  for(const part of ['Downloads','WindStars','Save-QA-20270101']){
    d=join(d,part)
    try{mkdirSync(d,{mode:0o700})}catch(err){if(err.code!=='EEXIST')throw err}
    const st=lstatSync(d)
    if(!st.isDirectory()||st.isSymbolicLink())throw Error()
  }
  return d
}
export function installSavePort(page,home){
  let pending,gate,generation=0
  const revoke=()=>{
    generation++
    gate=undefined
    if(pending){pending.finish('unavailable');pending=undefined}
  }
  page.on('close',revoke)
  page.on('framenavigated',f=>{if(f===page.mainFrame())revoke()})
  page.on('domcontentloaded',()=>{
    if(page.url()!==entry)return
    // A passive, document-local latch. No global method, DOM edit or game state change.
    gate=page.evaluateHandle(exact=>{
      if(location.href!==exact||!isSecureContext||top!==window)return null
      let signal
      const valid=el=>el&&el.isConnected&&!el.disabled&&!el.hidden&&
        document.body?.dataset.ready==='1'&&document.visibilityState==='visible'&&
        el.closest('details#content')?.open&&el.closest('dialog')?.open&&
        el.getClientRects().length>0&&getComputedStyle(el).visibility==='visible'&&
        navigator.userActivation?.isActive===true
      document.addEventListener('click',event=>{
        const el=event.target
        signal=undefined
        if(!event.isTrusted||!(el instanceof HTMLButtonElement)||!valid(el))return
        if(['exportSave','exportPrevious'].includes(el.id)&&el===document.getElementById(el.id))
          signal={id:el.id,at:performance.now()}
      },{capture:true,passive:true})
      return name=>{
        const s=signal
        signal=undefined
        const id=name==='WindStars-save.json'?'exportSave':'exportPrevious'
        return !!s&&s.id===id&&location.href===exact&&performance.now()-s.at<4500&&
          !!valid(document.getElementById(id))
      }
    },entry).catch(()=>null)
  })
  page.on('download',async file=>{
    const p=pending
    if(!p||p.started||p.done||!p.valid()||file.page()!==page||
       file.suggestedFilename()!==p.name||!file.url().startsWith('blob:'+origin+'/'))return
    p.started=true
    try{
      const temporary=await file.path()
      if(!temporary||!p.valid())throw Error()
      const st=lstatSync(temporary)
      if(!st.isFile()||st.isSymbolicLink()||st.size<1||st.size>1048576)throw Error()
      const bytes=readFileSync(temporary)
      if(bytes.length!==st.size)throw Error()
      const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes)
      const e=JSON.parse(text)
      if(e.kind!=='windstars-save'||typeof e.payload!=='string'||hash(e.payload)!==e.sha256||
        Object.keys(e).sort().join(',')!=='kind,payload,sha256'||JSON.stringify(e)!==text)throw Error()
      const body=JSON.parse(e.payload)
      if(body.worldId!=='windstars'||body.saveSchemaVersion!==2||!Array.isArray(body.stars))throw Error()
      if(!p.valid())throw Error()
      const output=join(destination(home),p.name)
      writeFileSync(output,bytes,{flag:'wx',mode:0o600,flush:true})
      if(!readFileSync(output).equals(bytes))throw Error()
      p.finish('written')
      console.log('已保存 Downloads/WindStars/Save-QA-20270101/'+p.name)
    }catch{p.finish('unavailable')}
  })
  return async req=>{
    const value=req.headers()['x-windstars-save']
    if(!value)return null
    if(req.url()!==endpoint||req.method()!=='GET'||req.isNavigationRequest()||
       req.resourceType()!=='fetch'||req.frame()!==page.mainFrame()||page.url()!==entry||
       req.postDataBuffer()!==null)return code('unavailable')
    if(sourceName.test(value)){
      if(pending)return code('busy')
      const epoch=generation
      const handle=await gate
      const allowed=handle&&await handle.evaluate((consume,name)=>typeof consume==='function'&&consume(name),value).catch(()=>false)
      if(!allowed||epoch!==generation||pending||page.url()!==entry)return code('unavailable')
      const name=value.slice(0,-5)+'-'+randomBytes(16).toString('hex')+'.json'
      const until=performance.now()+12000
      const p={name,started:false,claimed:false,done:false}
      p.valid=()=>pending===p&&!p.done&&generation===epoch&&performance.now()<until&&page.url()===entry
      p.result=new Promise(resolve=>{
        p.finish=status=>{if(!p.done){p.done=true;resolve(status)}}
      })
      p.timer=setTimeout(()=>{p.finish('unavailable');if(pending===p)pending=undefined},12000)
      p.timer.unref()
      pending=p
      return code(name)
    }
    const p=pending
    if(!p||p.name!==value||p.claimed)return code('unavailable')
    p.claimed=true
    const status=await p.result
    clearTimeout(p.timer)
    const valid=pending===p&&page.url()===entry
    if(pending===p)pending=undefined
    return code(valid?status:'unavailable')
  }
}
