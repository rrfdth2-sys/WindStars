"""Adapt the R8-108 offline touch harness. No game writes or physics overrides."""
from prepare import once,folder
from integrate import *
b,out=map(lambda s:Path(s).resolve(),sys.argv[1:])
src=b/'private/drivers';dst=out/'drivers'
pins=j(b/'checks/unified-103-stop57-20261227/drivers.json')
old=j(b/'checks/unified-103-stop57-20261227/build.json');new=j(folder/'build.json')
assert new==j(out/'candidate/result.json') and new['reference']==old['web']
def get(k):return pin(src/k,pins[k]).decode()
script=get('again.mjs')
for k in ['launcher','source','web','reference']:script=once(script,old[k],new[k])
script=once(script,"build.changedSource['src/cartography/m02-dry-step.ts']","build.changedSource['src/cartography/m02-world-ride.ts']")
script=once(script,'Math.round(e.clientY)||0,performance.now()]',"""Math.round(e.clientY)||0,performance.now(),
       JSON.parse(c?.dataset.m02DualTrains??'[]')[0]?.slice(1,3),b.textContent]""")
script=once(script,'if(!msg||!/试停|建议制动|检查左侧干地|跨栏|停稳再下车|暂不可下车|后退/.test(msg))return',
 """if(!msg||!ui.querySelector('[data-m02="trial"]:not([hidden])')&&!/试停|建议制动|可下车探索|跨栏|停稳再下车|暂不可下车|后退/.test(msg))return""")
script=once(script,"['brake','exit','board']","['trial','brake','exit','board','forward','back','auto','speed']")
script=once(script,"controls[key]={rect:box(b)", """const hits=[[.5,.5],[.15,.25],[.15,.75],[.85,.25],[.85,.75]].filter(([u,v])=>el.contains(document.elementFromPoint(b.x+u*b.width,b.y+v*b.height))).length
      controls[key]={hits,rect:box(b)""")
start=script.index("   near=await wait('north-approach'")
end=script.index(" await (await import('./land-again.mjs'))")
script=script[:start]+"""   near=await wait('north-approach',q=>q.hud?.visible&&q.controls.includes('辅助试停')&&q.hud.controls.trial?.hit,2150,true)
 }finally{await up()}
 await mark('north-approach',near)
 // Wait deliberately after lifting. Drive by visible buttons, not position.
 const visible=await wait('still-offered',q=>q.step>=near.step+42&&q.hud?.controls.trial?.hit&&q.controls.includes('辅助试停'),110,true)
 await tap('trial')
 await mark('still-offered',visible)
 const active=await wait('assisted',q=>q.controls.includes('取消试停')&&q.hud?.controls.trial?.hit&&q.text.includes('试停辅助中'),80)
 assert(!active.controls.includes('下车')&&active.value===seat.value&&!active.target&&!active.mode)
 await shot('assisting')
 const low=await wait('slow',q=>q.v>0&&q.v<=.52&&q.controls.includes('取消试停'),700)
 const braking=await wait('braking',q=>q.arm==='brake'&&q.text.includes('试停制动'),140)
 const parked=await wait('stopped0',q=>q.hud?.visible&&q.hud.controls.exit?.hit&&q.text==='已停稳 · 可下车探索',110)
 assert(parked.v===0&&parked.command==='PARK'&&parked.reason==='BRAKE'&&!parked.station&&!parked.target&&!parked.mode&&parked.value===seat.value)
 assert(Math.abs(parked.train[1]-80.030182)<.02)
 await shot('stopped')
"""+script[end:]
script=once(script,"x[4]==='touch').length>=2)", """x[4]==='touch').length===1)
 assert(info.inputs.filter(x=>x[1]==='click'&&x[2]==='trial'&&x[4]==='touch').length===1)
 assert(!info.inputs.some(x=>['brake','speed','back'].includes(x[2])))""")
land=once(get('land-again.mjs'),'stop.value===.5','stop.value===3.1')
land=once(land,'已停稳 · 点下车检查左侧干地','已停稳 · 可下车探索')
walk=once(get('walk.mjs'),'seat.value===.5','seat.value===3.1')
walk=walk[:walk.index("   await hold('back')")]+walk[walk.index("   assert(info.walkHUD.rail"):]
legacy=once(get('legacy.py'),old['web'],new['web'])
parts={'touch.mjs':script,'land-again.mjs':land,'walk.mjs':walk,'legacy.py':legacy,'guard.py':get('guard.py')}
for k,v in parts.items():
    put(dst/k,v.encode())
    if k.endswith('.mjs'):subprocess.run(['node','--check',dst/k],check=True)
save(out/'drivers.json',{k:h(dst/k) for k in sorted(p.name for p in dst.iterdir())})
print('drivers checked',j(out/'drivers.json'))
