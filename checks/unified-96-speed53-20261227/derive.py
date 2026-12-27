"""Only adapt the pinned test drivers. No injected game state after first navigation."""
from integrate import *
CANDIDATE='f9a8542d362e46d64a28b9d1697fc024514d508d6a348353eda0964a1748e525'
SOURCE='265dac881320994b94d4ee63484d23b1f5891347cb941bd4da7ba024052cb0a8'
def sub(buf,x,y):
    assert buf.count(x)==1,x
    return buf.replace(x,y)
def derive(c53,c52,built,dest):
    dest.mkdir()
    audit=j(built/'result.json')
    assert audit['source']==SOURCE and audit['web']==CANDIDATE and audit['reference']==W96
    js=pin(c53/'web.mjs','4320f440381e64a62520447a8ea2c3d1cac51395b3782ff0776e27f042ebb0af').decode()
    js=sub(js,"'4056bc3b7dd841edbe46e3c5bf16a7adb9cea1ab195468c9de1fcfcef7634069'","'"+W96+"'")
    js=sub(js,"['assets/index.css']","['assets/index.css','assets/m02-dual-entry.js']")
    js=sub(js,"assert.equal(build.status,'PASS')",f"""assert.equal(build.status,'PASS')
assert.equal(build.web,'{CANDIDATE}')
assert.equal(build.source,'{SOURCE}')
assert.equal(build.launcher,'{audit['launcher']}')
assert.equal(build.observed.effective.VITE_WS_M02_UNIFIED_RIDER_SPEED,'1')
assert.equal(build.effective,54)
assert.equal(sha(read(join(walk,'walk.json'))),'f7458fa84418c806fb7b0bc393b8a1d9317866da9cb685cd9fd9692ccea9a550')
assert.equal(sha(read(join(walk,'position.local.json'))),'b83eb6e5e868ab7639b2cb5e344d0fe87546df46ca2badcba5d32232e5f4a771')""")
    js=sub(js,'query:!!c.__p0Query56','''query:!!c.__p0Query56,
    motion83:typeof c.__p0Motion83==='function',cabin85:typeof c.__p0Cabin85==='function',
    speed:[...document.querySelectorAll('[data-m02="speed"]')].map(e=>[e.min,e.max,e.step,e.getAttribute('aria-label')])''')
    js=sub(js,' info.environment=environment;',""" assert(environment.motion83&&environment.cabin85)
 assert.deepEqual(environment.speed,[['0.5','3.1','.1','目标车速（米每秒）']])
 info.environment=environment;""")
    js=sub(js,'return {serial:f?.serial,step:p.steps,',"""return {motion83Fault:c.__p0Motion83().revokes||c.__p0Motion83().refused,cabin85Fault:c.__p0Cabin85().failure,
     serial:f?.serial,step:p.steps,""")
    js=sub(js,'return {viewport:[innerWidth,innerHeight],step:window.read52().step,',"""return {previousCenter:document.elementsFromPoint(273,89).map(identify),viewport:[innerWidth,innerHeight],step:window.read52().step,""")
    start=js.index(" const manual=await slide('manual-set'")
    end=js.index(" await tap('exit')",start)
    js=js[:start]+""" const low=await slide('low-set',0,v=>v===.5)
 assert(low.s===seat.s&&low.v===0)
 const manualLayout=await layout('low-manual')
 assert(manualLayout.speed.centerHit&&manualLayout.brake.centerHit&&manualLayout.forward.centerHit)
 const drive=async(name,target,offset,caption)=>{
   await hold('forward')
   try{
     const ready=await wait(name,q=>q.command==='DRIVE'&&q.enabled&&q.value===target.value&&q.s>target.s+offset&&
        q.v>=q.effective-.028&&q.v<=q.effective+.00001&&q.v>0,360)
     assert(Math.abs(ready.effective-Math.min(ready.value,ready.limit))<.00001)
     if(!large&&caption)await shot(caption)
   }finally{await up()}
 }
 await drive('low-steady',low,.18,'low')
 await wait('coast',q=>q.command==='COAST'&&q.v>0,90)
 const mid=await slide('mid-set',.5,v=>v===1.8)
 await drive('short-manual',mid,.85,'middle')
 const high=await slide('high-set',1,v=>v===3.1)
 await drive('high-steady',high,1.35,'high')
 await tap('brake')
 await wait('braking',q=>q.arm==='brake'&&q.v>0,95)
 const stop=await wait('stopped',q=>q.v===0&&q.arm==='brake'&&!q.station,240)
 await wait('held',q=>q.step>=stop.step+24&&q.s===stop.s&&q.v===0,110)
"""+js[end:]
    js=sub(js,'q.s<start.s,1250','q.s<start.s,2150')
    js=sub(js,"await toHome('cancel',wide)","""await toHome('cancel',wide)
   await page.setViewportSize(viewport)
   await wait('narrow-ready-exit',q=>q.viewport[0]===576&&q.renderSize[0]===495&&q.phase==='ride'&&q.station===home&&q.v===0&&q.enabled,145)""")
    js=sub(js,'   await page.setViewportSize(viewport)\n   await wait(\'narrow-on-foot\'','   await wait(\'narrow-on-foot\'')
    put(dest/'web.mjs',js.encode())
    put(dest/'rail.css',pin(c53/'rail.css',audit['delta']))
    old53='70b745f2b2eba2585522f627b307183d5fc98a9eb9adb89a76a8b76af300f5d4'
    verify=pin(c53/'verify.py','3e1d8b73621439306d6a89681c57c55cab7b00319a3d2c65780de2136a973589').decode()
    verify=sub(verify,old53,CANDIDATE)
    verify=sub(verify,"assert w['fresh']",f"assert w['web']=='{CANDIDATE}' and w['launcher']=='{audit['launcher']}'\nassert w['fresh']")
    verify=sub(verify,"assert r['hp']==100","assert not r['motion83Fault'] and not r['cabin85Fault']\n    assert r['hp']==100")
    verify=sub(verify,"out=Path(sys.argv[2])","""assert w['environment']['motion83'] and w['environment']['cabin85']
assert w['environment']['speed']==[['0.5','3.1','.1','目标车速（米每秒）']]
assert events['low-set']['s']==events['seated']['s']==3.6 and events['low-set']['v']==0
assert events['braking']['v']>0 and events['braking']['arm']=='brake'
assert events['held']['v']==0 and events['held']['s']==events['stopped']['s']==events['exit-refused']['s']
assert events['held']['step']>=events['stopped']['step']+24
assert events['coast']['command']=='COAST' and events['coast']['v']>0
assert len(touches('speed'))==4 and len(touches('forward'))==3 and len(touches('exit','click'))==2
assert [v[5] for v in inputs if v[1]=='change' and v[2]=='speed' and v[3]]==[.5,1.8,3.1,.5]
powered=[r for r in rides if r['enabled'] and r['command']=='DRIVE']
assert all(abs(r['v'])<=r['effective']+.00001 for r in powered)
levels=[]
for k,target in [('low-steady',.5),('short-manual',1.8),('high-steady',3.1)]:
    r=events[k];cap=min(r['limit'],target)
    assert r['value']==target and r['command']=='DRIVE' and r['gear']==1
    assert abs(r['effective']-cap)<1e-7 and cap-.028<=r['v']<=cap+.00001
    assert any(a['step']==r['step'] and a['v']==r['v'] for a in powered)
    group=[a for a in powered if a['value']==target and a['v']>=a['effective']-.03]
    levels.append(dict(target=target,limit=r['limit'],actual=r['v'],at=r['step'],nearTargetFrames=len(group)))
assert levels[2]['actual']>2.35 and levels[2]['limit']<3.1
assert not any(e[2].startswith('ws-full-perf') for e in inputs if e[0]<=events['on-foot']['step'] and e[2])
assert events['on-foot']['viewport']==[w['viewport']['width'],w['viewport']['height']]
metrics.update(levels=levels,driveSamples=len(powered),oldCenterStack=w['layouts']['manual-picker']['previousCenter'],
    autoLocks=len(auto),pageErrors=len(w['errors']),motion83OrCabin85Faults=0)
out=Path(sys.argv[2])""")
    put(dest/'verify.py',verify.encode())
    legacy=pin(c53/'legacy.py','26cba3b2596e74b8cac75e65b9534e956bf62a71134f93eb78af9e0c0c54d9b1').decode()
    legacy=sub(legacy,"in ('4056bc3b7dd841edbe46e3c5bf16a7adb9cea1ab195468c9de1fcfcef7634069','"+old53+"')","=='"+CANDIDATE+"'")
    put(dest/'legacy.py',legacy.encode())
    regression=pin(c52/'regression.mjs','156bf487cfd86d5eb1d03fcad7745df19e496f8b9f57174b1058ba0625fa41bb').decode()
    put(dest/'regression.mjs',sub(regression,'../../base/source.manifest.json','../base/source.manifest.json').encode())
    print(json.dumps({k:sha(b) for k,b in sorted(inventory(dest).items())},indent=2))
if __name__=='__main__':derive(*(Path(s).resolve() for s in sys.argv[1:]))

