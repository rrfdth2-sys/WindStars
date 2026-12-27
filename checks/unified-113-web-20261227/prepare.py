"""Build a fresh read-only observer from the pinned UI automation template. No archived frame data."""
from pathlib import Path
from hashlib import sha256
import os,sys,json
a,n,d=map(Path,sys.argv[1:])
def pin(p,h):
    b=p.read_bytes()
    assert sha256(b).hexdigest()==h
    return b.decode()
def swap(s,x,y):
    assert s.count(x)==1,(x,s.count(x))
    return s.replace(x,y)
src=n/'private/drivers'
s=pin(src/'touch.mjs','4c166fcfd0791374130827e34b4d4590a6d401f67cc94282347ee74b210cf588')
land=pin(src/'land-again.mjs','485afa7d472f47b76ec6be3f0fdfd3bba0dc2aaaf8092080697ee26d1ac95c10')
ls=pin(src/'legacy.py','f0b636b7a3af9ee2be28892b518c00152d789dc4406b80c6dda3cce87cb138a5')
base=json.loads(pin(a/'private/candidate/result.json','e36bd6dc86102e45b3c6e249bb5a8660492b67268c521f4c5b2bbae24088fe7d'))
old=json.loads((n/'private/candidate/result.json').read_bytes())
for k in ['reference','source','web','launcher']:s=swap(s,old[k],base[k])
s=swap(s,'build.changedSource[','build.sourceDiff[')
s=swap(s,'const {chromium}=createRequire',"""assert.equal(sha(read(join(candidate,'result.json'))),'e36bd6dc86102e45b3c6e249bb5a8660492b67268c521f4c5b2bbae24088fe7d')
assert.equal(sha(read(process.env.CHROMIUM_BIN)),'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
const wayFile=join(candidate,'../drivers/before.json')
assert.equal(sha(read(wayFile)),'c021fe75251b03f8d97a6098705a2d8a1ec341260c4bce076b4adfd0c481af00')
const {id:destination,path:waypoints,platform,sourceStop}=json(wayFile)
assert(waypoints.length===4&&destination==='m02.mirror-lake.north-bank')
const {chromium}=createRequire""")
s=swap(s,'const inputs=[]',"""const inputs=[]
   // Read whole-document visibility, including inactive service panels, after DOM updates.
   const audit={cycles:0,dual:0,paired:0,multiple:0,call:0,trial:0,reads:0,oldMismatch:0,hiddenExit:0,observations:0}
   const shown=k=>Array.from(document.querySelectorAll('[data-m02="'+k+'"]')).filter(e=>!e.closest('[hidden]')&&e.getClientRects().length)
   const auditUi=()=>{
     const t=shown('trial'),b=shown('call')
     audit.cycles++
     if(t.length&&b.length)audit.paired++
     if(t.some(e=>!e.disabled)&&b.some(e=>!e.disabled))audit.dual++
     if(t.length>1||b.length>1)audit.multiple++
     if(t.length)audit.trial++
     if(b.length)audit.call++
   }
   Object.defineProperty(window,'observeAudit',{value:()=>({...audit})})
   Object.defineProperty(window,'observeOld',{value:()=>{
      audit.observations++
      for(const [k,v] of Object.entries(legacy)){
        audit.reads++
        if(localStorage.getItem(k)!==v)audit.oldMismatch++
      }
      return audit.oldMismatch
   }})
   new MutationObserver(changes=>{
     if(changes.some(m=>m.target.closest?.('.m02-transport-panel')))auditUi()
   }).observe(document,{subtree:true,attributes:true,attributeFilter:['id','hidden','disabled']})
""")
s=swap(s,'if(!b)return','if(!b)return\n     auditUi()')
s=swap(s,"const info={layouts:{}", """const info={base:'c839ce7573c7f95a285bddc040c40ddb97ad263b',source:build.source,checkpoint:clean.slot,
 witness:sha(read(wayFile)),startUTC:new Date().toISOString(),layouts:{}""")
s=swap(s,"if(!msg||!ui.querySelector('[data-m02=\"trial\"]:not([hidden])')&&!/试停|建议制动|可下车探索|跨栏|停稳再下车|暂不可下车|后退/.test(msg))return","if(!msg||ui.hidden)return")
s=swap(s,"['trial','brake','exit','board','forward','back','auto','speed']","['call','trial','brake','exit','board','forward','back','auto','speed']")
s=swap(s,"controls[key]={hits,rect:box(b)","controls[key]={hits,disabled:el.disabled,rect:box(b)")
s=swap(s,"return {hud:measure(ui),now:performance.now(),", """const active=document.querySelectorAll('section.m02-transport-panel:not([hidden])')
    const orig=document.querySelector('[data-m02="call"]'),trial=document.querySelector('[data-m02="trial"]')
    const isVisible=e=>!!e&&!!e.getClientRects().length&&!e.closest('[hidden]')
    const buttons=e=>[isVisible(e),!!e?.disabled,e?.textContent]
    const m83=c.__p0Motion83(),c85=c.__p0Cabin85()
    return {hud:measure(ui),now:performance.now(),oldErrors:window.observeOld(),panels:active.length,
     call:buttons(orig),trial:buttons(trial),callMotion:JSON.parse(orig?.dataset.motion??'null'),
     picker:isVisible(ui?.querySelector('[data-m02-picker]')),cart:car,globalIndexes:p.fullIndexes,stepOwner:f?.ownerSteps,
     dead:m83.reason||m83.revoked||m83.run||c85.live||null,sim:f?.sim,solver:f?.solver,rapier:f?.rapier,reads:f?.reads,readMs:f?.readMs,tri:f?.tri,
     bufferCount:p.buffers.length,stationaries:document.querySelectorAll('[data-m02="call"]').length,
     viewportExtra:[window.visualViewport.width,window.visualViewport.height,window.visualViewport.scale],
     """)
s=swap(s,"inputs:window.observed52}),frames.length)","inputs:window.observed52,audit:window.observeAudit()}),frames.length)\n   info.audit=r.audit")
s=swap(s,"info.inputs=r.inputs;frames.push(...r.samples)","""info.inputs=r.inputs;frames.push(...r.samples)
   if(r.samples.length&&Math.floor(frames.length/40)!==Math.floor((frames.length-r.samples.length)/40)){
    const q=frames.at(-1);console.log('sample',frames.length,q.step,q.train[1],q.train[2],q.phase,q.text)
   }""")
s=swap(s,"if(!urgent||!q.hud&&name==='north-approach'){","if(!urgent||name==='north-approach'&&q.train[1]<69){")
s=swap(s,"const api={page,cdp,info,save","const api={destination,waypoints,platform,sourceStop,page,cdp,info,save")
s=swap(s,"await tap('board')","await shot('origin');await tap('board')")
s=swap(s,"q=>q.hud?.visible&&q.controls.includes('辅助试停')","q=>q.train[1]>=71.85&&q.hud?.visible&&q.controls.includes('辅助试停')")
s=swap(s,"q=>q.step>=near.step+42","q=>q.step>=near.step+6")
s=swap(s,"await (await import('./land-again.mjs')).run(api)","await (await import('./ground.mjs')).run(api)")
i=s.index(" assert(info.inputs.every")
j=s.index(" assert(frames.every(q=>!q.motion",i)
s=s[:i]+""" assert(!info.audit.dual&&!info.audit.paired&&!info.audit.multiple&&!info.audit.oldMismatch)
 assert(info.inputs.every(e=>e[3]&&e[1]!=='pointercancel'))
 for(const type of ['pointerdown','pointerup','click']){
    const ev=info.inputs.filter(e=>e[1]===type&&e[2]!=='stick')
    assert(ev.every(e=>e[4]==='touch'))
    const actions=ev.map(e=>e[2])
    assert.deepEqual(actions.filter(k=>!['forward','speed','brake','auto'].includes(k)),['board','trial','exit','call','board','exit'])
 }
 assert(!info.inputs.some(e=>e[2]?.startsWith('ws-full-perf')))
 assert(frames.every(q=>!q.oldErrors&&q.panels<=1&&!(q.call[0]&&q.trial[0])&&q.fixed===q.solves))
 assert.deepEqual(errors,[])
"""+s[j:]
s=swap(s,'info.status=\'PASS\';info.frames=frames.length;save()',"""info.status='PASS';info.frames=frames.length;save()""")
s=swap(s,'info.failure=String(e);','info.status="HOLD";info.failure=String(e);')
s=swap(s,"console.error('last',await page.evaluate","await collect();console.error('last',await page.evaluate")
land=swap(land,"await (await import('./walk.mjs'))","await (await import('./route.mjs'))")
ls=swap(ls,old['web'],base['web'])
for name,t in [('drive.mjs',s),('ground.mjs',land),('closed.py',ls)]:
    with (d/name).open('x') as f:f.write(t)

