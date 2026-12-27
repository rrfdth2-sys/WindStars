"""Offline verification of a recorded 69 Web touch run. Read only the whitelisted files."""
from pathlib import Path
from collections import Counter
import json,math,hashlib,sys,os
if not __debug__: raise SystemExit("assertions required")
os.umask(0o077)
d=Path(sys.argv[1])
target=Path(sys.argv[2]) if len(sys.argv)==3 else None
def sha(p):return hashlib.sha256((d/p).read_bytes()).hexdigest()
w=json.loads((d/'web.json').read_bytes())
rows=json.loads((d/'samples.local.json').read_bytes())
assert w['web']=='4056bc3b7dd841edbe46e3c5bf16a7adb9cea1ab195468c9de1fcfcef7634069'
assert w['launcher']=='fd7df2aba0a151cf6eec99a76c5775e3deb85143d10b5b3f32e0b7a977b137d2'
en=w['environment']
assert w['fresh'] and not w['errors'] and en['offline'] and en['sliderCount']==1
assert en['authority']=='native-services-only' and en['noPublic'] and not en['routable']
assert en['rig']==65 and en['clips']==28 and en['closed']=='m02.ridge-link.run.end'
assert w['restoreError']<.25 and w['before']['preserved']==6 and w['before']['candidateKeys']==2
assert w['images'].keys()=={'low','middle','high','stopped','reverse'}
for name,x in w['images'].items():
    file=name+'.png'
    assert sha(file)==x['sha256'] and (d/file).stat().st_size==x['bytes']
    assert (d/file).read_bytes()[:8]==b'\x89PNG\r\n\x1a\n'
events={q['name']:q for q in w['events']}
required='platform seated low-set low-rising low-steady coast mid-set mid-steady high-set high-steady braking stopped held refused-off-platform restart reverse-brake reverse-under-cap back-stopped low-before-auto picker'.split()
assert list(events)[:len(required)]==required
assert all(a['step']<b['step'] for a,b in zip(w['events'],w['events'][1:]))
i=w['inputs']
assert all(e[3] for e in i)
drags=[e for e in i if e[1]=='pointermove' and e[2]=='speed']
assert len(drags)==16 and all(e[4]=='touch' for e in drags)
changes=[e[5] for e in i if e[1]=='change' and e[2]=='speed']
assert changes==[.5,1.8,3.1,.5]
assert len([e for e in i if e[1]=='input' and e[2]=='speed'])==16
assert all(e[4]=='touch' for e in i if e[1]=='pointerdown')
assert set(['board','forward','back','exit','auto','brake'])<={e[2] for e in i if e[1]=='pointerdown'}
assert rows and rows[0]['phase']=='walk' and rows[0]['collider']
manual=[q for q in rows if q['step']<=events['picker']['step']]
assert manual[-1]['step']==events['picker']['step']
gaps=[]
for a,b in zip(rows,rows[1:]):
    assert b['serial']==a['serial']+1
    if b['step']!=a['step']+b['fixed']:
        gaps.append([a['serial'],a['step'],b['serial'],b['step'],b['fixed']])
        assert b['step']>events['picker']['step'] and w['status']=='HOLD'
    assert abs(b['s']-a['s'])<=3.1*b['fixed']/60+.0001
for q in rows+w['events']:
    assert q['pins'] and q['fixed']==q['steps']==q['solves'] and q['guard']==q['step']+1
    assert q['owner']=='m02.silver-foothills' and q['other']==rows[0]['other'] and len(q['other'])==2
    assert q['buffers']==[True,True] and q['vehicles']==5 and q['lifts']==2 and q['owned']==7784
    assert q['hp']==100 and q['bones']==65 and q['bodies']==1414 and q['colliders']>20000
    assert not(q['full'] or q['fallback'] or q['lost'] or q['block'])
    if q['phase']=='ride':
        assert q['seatError']<.00004 and q['busy'] and not q['collider']
    if q['enabled']:
        assert q['phase']=='ride' and q['trip']=='off' and q.get('mode')!='AUTO'
        assert not q['interventions'] and q['effective']==min(q['value'],q['limit'])
        if q['command']=='DRIVE':
            assert abs(q['v'])<=q['effective']+.00001
    if q['phase'] in ('board','exit','walk') or q.get('mode')=='AUTO': assert not q['enabled']
def window(a,b):return [q for q in rows if events[a]['step']<=q['step']<=events[b]['step']]
assert all(q['v']==0 and q['s']==events['seated']['s'] for q in window('seated','low-set'))
assert events['coast']['command']=='COAST' and events['coast']['v']>events['mid-set']['v']>0
assert events['braking']['v']>0 and events['braking']['arm']=='brake' and events['stopped']['v']==0
assert all(q['s']==events['stopped']['s'] and not q['v'] for q in window('stopped','refused-off-platform'))
assert '停稳再下车' in events['refused-off-platform']['text'] and not events['stopped']['station']
assert events['restart']['s']>events['stopped']['s'] and events['restart']['v']>.8
assert events['reverse-brake']['command']=='REVERSAL_BRAKE'
assert any(q.get('command')=='DWELL' and q['v']==0 for q in window('reverse-brake','reverse-under-cap'))
assert events['reverse-under-cap']['gear']==-1 and events['reverse-under-cap']['limit']==1.25
assert not events['picker']['enabled'] and events['low-before-auto']['value']==.5
levels={}
for name,k,v in [('low','low-steady',.5),('middle','mid-steady',1.8),('high','high-steady',3.1),('reverse','reverse-under-cap',3.1)]:
    q=events[k]
    assert q['value']==v and q['effective']-.03<=abs(q['v'])<=q['effective']+.00001
    im=w['images'][name]
    group=[a for a in rows if im['from']<=a['step']<=im['to']]
    assert len(group)>=2 and all(a['value']==v and a['enabled'] and a['command']=='DRIVE' for a in group)
    speeds=[abs(a['v']) for a in group]
    levels[name]=dict(target=v,cap=q['limit'],effective=q['effective'],measured=q['v'],step=q['step'],
                      shotFrames=len(group),shotSpeedAbsRange=[min(speeds),max(speeds)])
assert events['high-steady']['limit']==2.6
complete=w['status']=='PASS'
if complete:
    assert w['before']==w['after'] and len(rows)==w['frames']
    assert events['auto-takeover']['mode']=='AUTO' and events['auto-takeover']['v']<-.8
    assert events['auto-home']['station']==events['platform']['station'] and events['auto-home']['v']==0
    end=events['on-foot']
    assert end['revision']==2 and end['phase']=='walk' and end['foot'] and end['collider'] and not end['busy']
auto=[q for q in rows if q.get('mode')=='AUTO']
def stats(key):
    values=sorted(q[key] for q in rows)
    return [round(values[math.ceil(len(values)*n)-1],4) for n in (.5,.95,1)]
ride=[q for q in rows if q['phase']=='ride']
summary=dict(manual='PASS',manualFrames=len(manual),manualSteps=sum(q['fixed'] for q in manual),manualSolves=sum(q['solves'] for q in manual),manualLastStep=manual[-1]['step'],postManualGaps=gaps,failedAt=w.get('failure'),diagnosticImage=sha('failure.png') if (d/'failure.png').exists() else None,overall=w['status'],launcher=w['launcher'],web=w['web'],run=sha('web.json'),raw=sha('samples.local.json'),
  renderer=en['render'],version=w['version'],viewport=w['viewport'],quality=en['quality'],renderSize=en['size'],
  environment=en,assetsSeen=w['assets'],restoreError=w['restoreError'],before=w['before'],after=w.get('after'),
  levels=levels,frames=len(rows),serial=[rows[0]['serial'],rows[-1]['serial']],step=[rows[0]['step'],rows[-1]['step']],
  measuredStepDelta=rows[-1]['step']-rows[0]['step'],fixed=sum(q['fixed'] for q in rows),solves=sum(q['solves'] for q in rows),
  querySteps=sum(q['queryStep'] for q in rows),frameP50P95MaxMs={k:stats(k) for k in ['frameMs','rafMs','renderMs']},
  phases=Counter(q['phase'] for q in rows),rideMaxSeatRadiusError=max(q['seatError'] for q in ride),
  activeRange=[min(q['active'] for q in rows),max(q['active'] for q in rows)],guards=[rows[0]['guard'],rows[-1]['guard']],
  autoFrames=len(auto),autoMaxAbs=max([abs(q['v']) for q in auto],default=None),
  enabledFrames=sum(q['enabled'] for q in rows),driveFrames=sum(q['enabled'] and q.get('command')=='DRIVE' for q in rows),
  stopHeldSteps=events['held']['step']-events['stopped']['step'],images=w['images'],android=w['android'],deviceFPS=w['deviceFPS'])
def brief(q):
    keys='name serial step s v phase station revision trip mode target enabled value text'.split()
    if q['enabled']:keys+='limit effective command gear arm dwell railTick'.split()
    return {k:q[k] for k in keys if k in q}
data=dict(events=[brief(q) for q in w['events']],inputColumns=['step','event','control','trusted','pointer','value','x'],inputs=i)
if target:
    target.mkdir(exist_ok=False)
    for name,x in [('metrics',summary),('touch',data)]:
        (target/(name+'.json')).write_text(json.dumps(x,ensure_ascii=False,indent=2,allow_nan=False)+'\n')
print(json.dumps({k:summary[k] for k in ['manual','overall','levels','frames','step','solves','frameP50P95MaxMs','phases','autoFrames','autoMaxAbs']},indent=2))
