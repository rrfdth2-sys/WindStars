"""Replay assertions on the original, unopened JSON/PNG captures. Exports no profiles or save contents."""
from pathlib import Path
import json,sys,hashlib,statistics,math,os
if not __debug__: raise SystemExit("assertions required")
os.umask(0o077)
d=Path(sys.argv[1])
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):return json.loads(p.read_bytes())
w=read(d/'web.json')
rows=read(d/'samples.local.json')
assert w['fresh'] and w['entry']=='https://appassets.androidplatform.net/index.html'
assert w['environment']['offline'] and not w['errors'] and w['assets']>=88
assert w['environment']['authority']=='native-services-only'
assert w['environment']['noPublic'] and not w['environment']['routable']
assert w['environment']['rig']==65 and w['environment']['clips']==28 and w['environment']['sliderCount']==1
assert w['before']==w['after'] and w['before']['preserved']==6 and w['before']['candidateKeys']==2
assert w['restoreError']<.25
home='m02.silver-foothills.foot'
north='m02.north-ring.pine'
original=w['web']=='4056bc3b7dd841edbe46e3c5bf16a7adb9cea1ab195468c9de1fcfcef7634069'
assert w['status']==('REPRODUCED' if original else 'PASS')
assert len(rows)==w['frames'] and len(rows)>5
for name,img in w['images'].items():
    p=d/(name+'.png')
    assert sha(p)==img['sha256'] and p.stat().st_size==img['bytes']
    assert p.read_bytes()[:8]==b'\x89PNG\r\n\x1a\n'
rides=[r for r in rows if r['phase']=='ride']
auto=[r for r in rides if r.get('mode')=='AUTO']
reverse=[r for r in auto if r.get('target')==home]
trip=[r for r in auto if r.get('target')==north]
paused=[r for r in rides if r.get('trip')=='pause']
legacy=w['before']
gaps=[]
# While the settings dialog is open the game freezes and clears m02DualActive.
# The generic HUD now reads the first idle service. Keep these samples separate
# and require a stationary, grounded walk after a real, post-landing gear tap.
gear=[x[0] for x in w['inputs'] if x[1:5]==['click','settings',True,'touch']]
modal=[]
if not original:assert w['web']=='70b745f2b2eba2585522f627b307183d5fc98a9eb9adb89a76a8b76af300f5d4'
for i,r in enumerate(rows):
    assert r['hp']==100 and r['bones']==65
    if not r['owner']:
        assert w.get('gearOpenedAndClosed') and gear==[r['step']] and r['step']==rows[i-1]['step']
        assert r['step']>next(e['step'] for e in w['events'] if e['name']=='on-foot')
        assert r['phase']=='walk' and r['foot'] and r['collider'] and not r['busy'] and not r['board']
        assert r['v']==r['fixed']==r['steps']==r['solves']==0 and not r['visible']
        assert r['s']==round(r['other'][0][1],5) and r['station']=='m02.jade-west-return.bank'
        modal.append(r['serial'])
    else:assert not modal and r['owner']=='m02.silver-foothills'
    assert r['buffers']==[True,True] and r['vehicles']==5 and r['lifts']==2 and r['owned']==7784
    assert not r['full'] and not r['fallback'] and not r['lost'] and not r['block']
    assert r['bodies']==1414 and r['colliders']>20000 and len(r['other'])==2 and r['other']==rows[0]['other']
    assert r['solves']==r['steps']==r['fixed'] and r['pins']
    assert -1.25001<=r['v']<=3.10001
    assert float(r['motion'].split(',')[1])<=3.1/60+.00001
    if r['phase']=='ride':
        assert not r['collider'] and r['busy'] and r['seatError']<.00004
        if r['enabled']:assert abs(r['v'])<=r['limit']+.00001
        if r.get('mode')=='AUTO' or r['trip']!='off':
            assert r['disabled'] and r['panelHidden'] and not r['enabled'] and not r['visible'] and r['value']==.5
    if i:
        a=rows[i-1]
        steps=r['step']-a['step']
        if r['serial']-a['serial']!=1 or steps!=r['fixed']:
            gaps.append([a['serial'],r['serial'],a['step'],r['step'],r['fixed']])
        assert steps>=0
        if r['owner']==a['owner']:assert abs(r['s']-a['s'])<=3.1*steps/60+.00005
events={e['name']:e for e in w['events']}
inputs=w['inputs']
def touches(name,kind='pointerdown'):
    return [v for v in inputs if v[1]==kind and v[2]==name and v[3] and v[4]=='touch']
for k in ['board','speed','forward','brake','auto']:assert touches(k),k
assert touches('speed','pointermove') and any(v[1]=='input' and v[2]=='speed' and v[3] for v in inputs)
for e in inputs:
    if e[2] in ['settings','close'] and not e[3]:continue
    assert e[3],e
    if e[1]=='pointerdown':assert e[4]=='touch'
assert events['short-manual']['command']=='DRIVE' and events['short-manual']['v']>0
assert events['stopped']['v']==0 and events['stopped']['arm']=='brake' and not events['stopped']['station']
layouts={}
for key,obj in w['layouts'].items():
    buttons={x['id']:x for x in obj['list']}
    main=['settings','ws-full-perf-run','ws-full-perf-copy','label','speed','board','auto','编辑巡航',home,'终点 北环望湖站','确认巡航','暂停巡航','取消巡航']
    chosen={k:{field:x[field] for field in ['box','center','hidden','disabled','display','top','count','centerHit','stack'] if field in x} for k,x in buttons.items() if k in main}
    walk={k:x['count'] for k,x in buttons.items() if k in ['settings','map','jump','run','stick','attack','F','E','Q','R','dodge','board']}
    layouts[key]={**{k:obj[k] for k in ('step','viewport','railZ','perfZ')},'items':chosen,'hitsOfFive':walk}
if original:
    pick=layouts['picker']['items']
    assert pick[home]['top']=='ws-full-perf-run' and home in pick[home]['stack']
    assert pick['label']['hidden'] and pick['label']['display']=='flex' and pick['speed']['disabled']
    assert touches('ws-full-perf-run') and not touches(home) and not auto
    assert events['diagnostic-intercept']['s']==events['stopped']['s']
else:
    for key,layout in layouts.items():
        hits=layout['hitsOfFive']
        assert hits['settings']==5
        if key in ('platform','landed','narrow-landed','diagnostic-ready','diagnostic-finished'):
            assert len(hits)==12 and min(hits.values())==5
    assert w['ridePass'] and reverse and min(r['v'] for r in reverse)<-.55
    assert touches(home,'click') and touches('exit')
    assert events['exit-refused']['phase']=='ride' and not events['exit-refused']['station']
    assert events['on-foot']['board'] and events['on-foot']['collider'] and events['on-foot']['foot']
    assert events['on-foot']['revision']==2 and events['on-foot']['station']==home
    assert w['landing']['savedError']<.09 and math.hypot(*w['landing']['offset'])<.09
    narrow=w['viewport']['width']==576
    for k in (['manual','cancel'] if narrow else ['manual']):
        pick=layouts[k+'-picker']['items']
        assert pick[home]['top']==home and pick[home]['count']==5 and pick['settings']['centerHit']
        assert pick['label']['display']=='none' and pick['speed']['box'][2:]==[0,0]
        assert events[k+'-arrived']['v']==0 and abs(events[k+'-arrived']['s']-3.6)<=.04
        assert events[k+'-arrived']['enabled'] and events[k+'-arrived']['value']==.5
    if narrow:
        assert events['diagnostic-finish']['diag']=='再测 10秒'
        assert layouts['diagnostic-finished']['items']['ws-full-perf-copy']['centerHit']
        assert len(touches(home))==len(touches(home,'click'))==2
        assert w['gearOpenedAndClosed'] and touches('settings') and touches('close')
        assert len(touches('ws-full-perf-run'))==1 and touches('ws-full-perf-run')[0][0]>events['on-foot']['step']
        assert trip and paused and max(r['v'] for r in trip)>.72
        assert touches('编辑巡航') and touches('终点 北环望湖站') and len(touches('确认巡航','click'))==2 and touches('取消巡航','click')
        assert events['paused']['s']==events['pause-holds']['s'] and events['paused']['v']==events['pause-holds']['v']==0
        assert events['resumed']['s']>events['paused']['s'] and events['cancelled']['trip']=='off' and events['cancelled']['v']==0
        assert layouts['manual-picker']['viewport']==[576,336] and layouts['cancel-picker']['viewport']==[844,390]
    else:
        assert not modal and not gear and w['finalSettings']==w['cold']
        assert w['cold']['adaptive'] and w['cold']['flow'] and all(i[3] for i in inputs)
    assert all(e.get('diag')=='性能记录 10秒' for e in rides)
def limits(seq,key):return [min(r[key] for r in seq),max(r[key] for r in seq)] if seq else None
groups={}
for size in sorted({tuple(r.get('viewport',[576,336])) for r in rows}):
    subset=[r for r in rows if tuple(r.get('viewport',[576,336]))==size]
    groups['x'.join(map(str,size))]=dict(observed=len(subset),fixed=sum(r['fixed'] for r in subset),
        auto=sum(r.get('mode')=='AUTO' for r in subset),render=sorted({tuple(r.get('renderSize',w['environment']['size'])) for r in subset}))
metrics=dict(status=w['status'],web=w['web'],launcher=w['launcher'],version=w['version'],environment=w['environment'],
    settingsAtStart=w['cold'],settingsAtEnd=w.get('finalSettings'),fresh=w['fresh'],assets=w['assets'],approach=w['walk'],
    restoreError=w['restoreError'],frames=len(rows),rides=len(rides),auto=len(auto),homeAuto=len(reverse),northAuto=len(trip),
    paused=len(paused),fixed=sum(r['fixed'] for r in rows),solves=sum(r['solves'] for r in rows),gaps=gaps,byViewport=groups,
    speed=limits(rides,'v'),homeV=limits(reverse,'v'),northV=limits(trip,'v'),travel=limits(rides,'s'),seatErrorMax=max(r['seatError'] for r in rides),
    maxRailStep=max(float(r['motion'].split(',')[1]) for r in rides),queries=limits(rows,'queries'),active=limits(rows,'active'),objects=7784,
    unchangedOtherServices=2,vehicles=5,lifts=2,retainedBuffers=2,blockers=0,fullFallbacks=0,lost=0,unchangedLegacy=legacy,
    landing={k:v for k,v in w.get('landing',{}).items() if k not in ['world','reported','platform']},
    captures=w['images'],rawWebSha256=sha(d/'web.json'),rawRowsSha256=sha(d/'samples.local.json'))
if modal:metrics['settingsFreezeSerials']=modal
fields='name serial step viewport renderSize s v phase revision station board foot collider busy hp arm command gear limit effective value disabled visible panelHidden enabled trip mode target text diag queries motion'.split()
export={'metrics':metrics,'events':[{k:e[k] for k in fields if k in e} for e in w['events']],
    'inputFields':['step','event','id','trusted','pointer','range','x','y'],'inputs':w['inputs'],'layouts':layouts}
out=Path(sys.argv[2])
with out.open('x') as f:json.dump(export,f,ensure_ascii=False,indent=1);f.write('\n')
print(json.dumps(metrics,ensure_ascii=False))
