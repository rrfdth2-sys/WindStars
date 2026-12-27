"""Adapt the 103 copy of M02-56. Only touch the real GUI in a new, offline, synthetic profile."""
from integrate import *
folder=Path(__file__).resolve().parent
def once(s,x,y):
    assert s.count(x)==1,x
    return s.replace(x,y)
def make(a,hist,private):
    i=a/'checks/unified-101-stop55-20261227';orig=a/'private/drivers';dst=private/'drivers'
    assert not dst.exists()
    old=j(i/'build.json');pins=j(i/'drivers.json')
    fresh=j(private/'candidate/result.json')
    assert fresh==j(folder/'build.json') and fresh['verified']=='OK 101 '+fresh['web']
    assert fresh['contentChanges']==['assets/m02-dual-entry.js'] and fresh['uiBytes']==435
    source=lambda name:pin(orig/name,pins[name]).decode()
    driver=source('again.mjs')
    for k in ['source','web','launcher','reference']:driver=once(driver,old[k],fresh[k])
    driver=once(driver,'Math.round(e.clientY)||0]', 'Math.round(e.clientY)||0,performance.now()]')
    driver=once(driver,"const state=()=>{",r"""const measure=(ui)=>{
    const label=ui?.querySelector(':scope > output'),msg=label?.textContent
    if(!msg||!/试停|建议制动|检查左侧干地|跨栏|停稳再下车|暂不可下车|后退/.test(msg))return
    const box=b=>[b.left,b.top,b.right,b.bottom]
    const inside=(r,b)=>r.width>0&&r.height>0&&r.left>=b.left-1&&r.top>=b.top-1&&r.right<=b.right+1&&r.bottom<=b.bottom+1
    const view={left:0,top:0,right:innerWidth,bottom:innerHeight}
    const row=label.getBoundingClientRect(),range=document.createRange()
    range.selectNodeContents(label)
    const rect=range.getBoundingClientRect(),style=getComputedStyle(label)
    const controls={}
    for(const key of ['brake','exit','board']){
      const el=ui.querySelector('[data-m02="'+key+'"]')
      if(!el||!el.getClientRects().length)continue
      const b=el.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2
      controls[key]={rect:box(b),center:[x,y],hit:!el.disabled&&el.contains(document.elementFromPoint(x,y)),visible:inside(b,view)}
    }
    const clear=label.checkVisibility({opacityProperty:true,visibilityProperty:true})&&inside(row,view)&&inside(rect,row)&&!ui.hidden
    return {visible:clear,rect:box(row),ink:box(rect),lines:range.getClientRects().length,controls,
      color:style.color,background:style.backgroundColor,font:style.fontSize}
   }
   const state=()=>{""")
    driver=once(driver,'return {motion83Fault:',r"""return {hud:measure(ui),now:performance.now(),motion83Fault:""")
    driver=once(driver,"if(!urgent||q.s<74&&name==='north-approach')","if(!urgent||!q.hud&&name==='north-approach')")
    driver=once(driver,'const initial=await wait',r"""const css=await page.evaluate(()=>[...document.head.querySelectorAll('style')].map(s=>s.textContent).filter(s=>s.includes('#ws-full-perf > button:not([hidden])')))
 assert.equal(css.length,1);assert.equal(sha(css[0]),build.uiCSS)
 info.uiCSS=sha(css[0])
 const initial=await wait""")
    driver=once(driver,"near=await wait('north-approach',q=>q.s>=75.43&&q.command==='DRIVE'&&q.v>1,2400,true)",
      """near=await wait('north-approach',q=>q.hud?.visible&&q.text.includes('建议制动 · 停稳再查')&&q.hud.controls.brake?.hit,2150,true)""")
    driver=once(driver," await tap('brake')\n await mark('north-approach',near)",r""" // Use the button center measured on the visible cue frame. No odometer target.
 const [x,y]=near.hud.controls.brake.center
 await Promise.all([touch('touchStart',{x,y}),up()])
 await mark('north-approach',near)""")
    driver=once(driver," assert(!stage.station)",r""" assert(!stage.station)
 const parked=await wait('stopped0',q=>q.hud?.visible&&q.hud.controls.exit?.hit&&q.text==='已停稳 · 点下车检查左侧干地',50)
 assert(parked.train[1]>=78.32&&parked.train[1]<80.76)
 await shot('stopped')""")
    # Do not waste game time waiting on the browser on a failure.
    driver=once(driver,"if(q.block||q.step-first>limit||Date.now()-begin>1230000)", "if(q.block||q.step-first>limit||Date.now()-begin>540000)")
    land=source('land-again.mjs')
    land=once(land,'q.train[1]>=80.76&&q.train[1]<=81.04','q.train[1]>=78.32&&q.train[1]<80.76')
    land=land[:land.index(' async function trim(')]+r""" assert(inRange(stop))
 const stable=await wait('stable0',q=>parked(q)&&q.step>=stop.step+18&&q.train[1]===stop.train[1],95)
 assert(stable.trip==='off'&&!stable.board&&stable.weather!==2&&stable.revision===1)
 assert(stable.hud?.visible&&stable.hud.controls.exit?.hit&&stable.text==='已停稳 · 点下车检查左侧干地')
 info.atStop=await checkStorage()
 assert.deepEqual(await anchor(),saved)
 await tap('exit')
 const launch=await wait('decision0',q=>q.revision===2&&q.phase==='exit'||
    q.phase==='ride'&&q.revision===1&&/停稳再下车|暂不可下车/.test(q.text)&&q.step>=stable.step+24,125)
 """+land[land.index('assert(launch&&'):]
    walk=once(source('walk.mjs'),'miss(q)>=2.49','miss(q)>=2.625')
    walk=once(walk," await picture('away')",r""" info.walkHUD=await page.evaluate(()=>{
   const a=document.querySelector('#ws-full-perf-run'),b=document.querySelector('#ws-full-perf-copy')
   const rect=a.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(a)
   const t=range.getBoundingClientRect()
   return {step:document.querySelector('#world').__p0SealedRead().steps,
    rail:[...document.querySelectorAll('body > :is(#m02-rail-controls,#m02-unified-yard-controls):not([hidden])')].length,
    runLines:range.getClientRects().length,runBox:[rect.left,rect.top,rect.right,rect.bottom],runInk:[t.left,t.top,t.right,t.bottom],
    hits:[[.5,.5],[.2,.25],[.2,.75],[.8,.25],[.8,.75]].filter(([u,v])=>a.contains(document.elementFromPoint(rect.x+u*rect.width,rect.y+v*rect.height))).length,
    copyHidden:b.hidden,copyDisplay:getComputedStyle(b).display,copyBoxes:b.getClientRects().length}
 })
 save()
 await picture('away')""")
    walk=once(walk,"try{moving=await wait('drive-again',q=>q.train[1]<car-.39&&q.v<-.15&&q.command==='DRIVE'&&q.gear===-1,245,true)}finally{await up()}",r"""// Pass the recommendation in reverse. Hold a further 1.2 game seconds
   // after the normal reverse label returns, then brake and ask to exit.
   let cue=false,plain=null
   try{
     moving=await wait('drive-again',q=>{
       if(q.hud?.visible&&q.text.includes('建议制动'))cue=true
       if(cue&&q.hud?.visible&&q.text.endsWith('后退'))plain??=q.step
       return plain!==null&&q.step-plain>=72
     },510,true)
   }finally{await up()}""")
    walk=once(walk,"&&q.s<80.76,210)",",210)\n   assert(last.train[1]<78.32&&last.train[1]>77&&!last.station)")
    walk=once(walk,"   await picture('refused')","   await picture('refused')\n   assert(info.walkHUD.rail===0&&info.walkHUD.runLines===1&&info.walkHUD.copyHidden&&info.walkHUD.copyBoxes===0&&info.walkHUD.copyDisplay==='none')")
    legacy=once(source('legacy.py'),old['web'],fresh['web'])
    guard=pin(hist/'run.py','2c625f6e63df1882d9041f2e3d5e01af0281713b6325c9e39fb5044a53d93965').decode()
    guard=once(guard,'deadline=time.monotonic()+1140','deadline=time.monotonic()+1040')
    guard=once(guard,'deadline-100','deadline-525')
    guard=once(guard,'peers()>2 or time.monotonic()>=deadline','peers()>1 or time.monotonic()>=min(deadline,began+625)')
    guard=once(guard,"log('idle-start',width=width)","began=time.monotonic();log('idle-start',width=width)")
    guard=once(guard,"assert width in ('576','844') and not dest.exists()","assert width=='844' and not dest.exists() and not (dest.parent/(dest.name+'.log')).exists()")
    data={'again.mjs':driver,'land-again.mjs':land,'walk.mjs':walk,'legacy.py':legacy,'guard.py':guard}
    for k,s in data.items():
        put(dst/k,s.encode())
        if k.endswith('.mjs'):subprocess.run(['node','--check',dst/k],check=True)
        else:compile(s,k,'exec')
    save(private/'drivers.json',{k:h(dst/k) for k in data})
    print('Verified driver sources and candidate hashes',fresh['web'])
if __name__=='__main__':make(*(Path(x).resolve() for x in sys.argv[1:]))
