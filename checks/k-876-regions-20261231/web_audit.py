"""Replay the published browser receipt. Does not access any real profile or run the game."""
from audit import read,root,trace,sha,id16,xz,existing
import json,re,math
assert __debug__
app=read(root/'inputs.json')
d=root/'web'
ticket=read(d/'lease.json')
bundle=read(d/'streams.json')
raw=trace(d,bundle['part'])
assert sha(raw)==bundle['sha256'] and len(raw)==bundle['bytes']
r=json.loads(raw)
assert all(len(r[k])==n for k,n in bundle['counts'].items())
assert ticket['exclusive'] and ticket['attempts']==1 and ticket['started']
assert ticket['source']==r['source']==app['source'] and ticket['web']==r['web']==app['web']
assert ticket['chromium']==app['chromium'] and ticket['launcher']==app['launcher']==r['boot']
assert ticket['driver']==r['driver']==sha((root/'touch.mjs').read_bytes())
assert ticket['exit']==0 and r['outcome']=='COMPLETE' and r['documents']==1 and not r['errors']
assert len(r['runs'])==1 and r['runs'][0]['fresh'] and r['runs'][0]['clean']
assert r['viewport']==dict(width=800,height=400)
events=r['events']
def event(k):
 q=[v for v in events if v['name']==k]
 assert len(q)==1,k
 return q[0]
ready=event('ready')
assert ready['entry'] and ready['coarse'] and ready['multi']>0 and ready['q']==2 and not ready['adaptive'] and not ready['reload']
assert event('open-request')['empty'] and event('complete')['boots']==1
m=read(root/'cpu/catalog.json')
tabs=[x for x in events if x['name']=='tab']
assert [x['layer'] for x in tabs]==['L0','L-1','L-2','L+1','L+2','L0','L-2']
for t in tabs:
 l=t['layer']
 assert t['on']==[l] and t['mode']=='true' and t['atlas'] and t['previewOff'] and not t['note']
 assert [x[0]for x in t['layers']]==list(m) and [x[1]for x in t['layers']]==m[l]['tabs']
 assert [x[0]for x in t['list']]==[b['id']for b in m[l]['buttons']]
 assert all(x[2] for x in t['list'])
a=event('catalog')
assert a['n']==a['unique']==sum(len(x['buttons'])for x in m.values())==44 and a['available']
frames=r['frames'];points={x['n']:x for x in frames}
assert len(frames)==len(points) and list(points)==sorted(points)
for x in frames:
 assert x['doc']==1 and x['high'] and x['screen']==[800,400] and x['guard']==[7784,5,2] and x['buffers']==[True,True]
 assert x['solver']==[x['n'],x['n'],0] and all(x['closed']) and len(x['closed'])==6 and not x['unsafe']
 assert x['phase']=='walk' and x['cap'] and not x['busy'] and not x['driving']
 assert x['car']==frames[0]['car'] and x['peers']==frames[0]['peers']
def grounded(name,layer):
 e=event(name);v=points[e['n']]
 assert v['p']==e['p'] and v['level'].startswith(layer+' ') and v['ground'] and not v['dialog'] and v['anim']=='idle' and not v['axis']
 assert v['stick']['hit'] and not v['stick']['disabled'] and v['attack']['hit']
 return v
def landing(k,l):
 a=event(k);b=grounded(k+'-stable',l)
 assert points[a['n']]['ground'] and b['n']>=a['n']+18 and math.dist(a['p'],b['p'])<.20
 return b
fresh=grounded('settled','L0')
court=landing('court','L+2');stop=grounded('stopped-orrery','L+2')
home=landing('meadow','L0');after=grounded('control-return','L0')
assert xz([0,0,115],fresh['p'])<.10 and math.dist(court['p'],[130,100,-230])<.20
assert math.dist(home['p'],fresh['p'])<.25 and math.dist(after['p'],home['p'])<.25
dxz=xz(court['p'],stop['p'])
assert court['p'][0]-stop['p'][0]>.26 and abs(dxz-event('walked')['dxz'])<1e-6
walk=[x for x in frames if court['n']<=x['n']<=stop['n']]
assert all(x['ground'] and x['level'].startswith('L+2 ')for x in walk)
assert any(x['anim']=='walk' and x['axis']for x in walk)
touch=r['touch']
assert all(x['trusted'] and x['pointer']=='touch' and x['doc']==1 for x in touch)
down=[x for x in touch if x['kind']=='pointerdown']
click=[x for x in touch if x['kind']=='click']
order=['map','L0','L-1','L-2','L+1','L+2','toCourt','stick','map','L0','site-0','map','L-2','atlas','ws-land','close']
assert [x['key']for x in down]==order and all(x['key']==x['under'] and not x['off']for x in down)
assert [x['key']for x in click]==[k for k in order if k!='stick']
assert all(x['key']==x['under'] for x in click)
assert [x['key']for x in touch if x['kind']=='pointerup']==order
stick=[x for x in touch if x['key']=='stick']
assert [x['kind']for x in stick]==['pointerdown','gotpointercapture','pointermove','pointerup','lostpointercapture']
assert len(set(x['id'] for x in stick))==1 and stick[2]['x']<stick[0]['x'] and stick[2]['captured']
assert court['n']<=stick[0]['n']<stick[-1]['n']<=stop['n']
stores=r['stores']
assert [x['name']for x in stores]==['fresh','browse','court','returned','selected','denied','after-close']
pref='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
slots={'slot':pref+'windstars.save.2','mirror':pref+'wind-stars-v1','other':'windstars.u01-g-copy-v2.wayfinding.1'}
keys={k:sha(v.encode())for k,v in slots.items()}
way=sha(b'{"target":null,"signs":true}')
for i,s in enumerate(stores):
 info=s['info'];t=s['keys']
 assert s['session']==0 and len(t)==s['count']==(2 if i<2 else 3) and 'slot'in t and 'mirror'in t
 assert all(keys[k]==v['key']for k,v in t.items())
 if i>=2:assert t['other']['key']==keys['other']
 assert info['schema']==2 and info['quality']==2 and not info['adaptive'] and info['level']==('L+2' if i==2 else 'L0')
 assert info['counts']==dict(stars=0,unlocked=1,quests=0,items=0,enabled=0,visits=int(i>=2))
 assert info['visited']==([id16('windstars.base.trail.orrery')]if i>=2 else [])
 for k in ['quests','stars','items','unlocked','enabled','prefs']:
  assert info['fields'][k]==stores[0]['info']['fields'][k]
 assert t['mirror']==stores[0]['keys']['mirror']
assert stores[0]['keys']==stores[1]['keys'] and stores[4]['keys']==stores[5]['keys']
for x in r['changes']:
 assert x['local'] and x['key']==keys[x['role']] and x['kind']in ('domStorageItemUpdated','domStorageItemAdded')
 assert x['role'] in ('slot','other')
extras=[x for x in r['changes'] if x['role']=='other']
assert len(extras)==1 and not extras[0]['before'] and extras[0]['after']==dict(size=28,sha256=way)
blank=event('blank')
refusal=event('denied')
before=refusal['pre'];denied=refusal['denied']
assert before['open'] and denied['open'] and before['n']==denied['n'] and before['p']==denied['p']
assert not before['notice'] and '没有本层可站立的干地' in denied['notice'] and refusal['mainSame'] and refusal['mirrorSame']
assert denied['n']<after['n'] and blank['preview'].startswith('传送至 L-2')
assert [x['n'] for x in click if x['key'] in ('ws-land','atlas')]==[denied['n']]*2
report=dict(scope='Chromium, offline launcher and trusted touch on one new test profile, SwiftShader, no device claim',
 status='PASS for listed checks only',source=r['source'],manifest=r['web'],browser=r['runs'][0]['version'],loaded=r['runs'][0]['files'],seconds=ticket['elapsedS'],
 samples=len(frames),range=[frames[0]['n'],frames[-1]['n']],airSamples=[x['n'] for x in frames if not x['ground']],touchRecords=len(touch),fingerDowns=len(down),trustedClicks=len(click),
 high=True,adaptive=False,viewport=r['viewport'],initial=fresh['p'],menu={k:len(t['buttons'])for k,t in m.items()},cpuAndBrowserIDsMatch=True,
 carriedOut={'L+2':{'toCourt':dict(firstGroundSample=event('court')['n'],steady=court['n'],xyz=court['p'],afterWalk=stop['p'],shortWalkXZ=dxz,walkSamples=len(walk))},
             'L0':{'site-0':dict(steady=home['n'],xzDelta=xz(home['p'],fresh['p']),controlReturn=after['n'])}},
 blank=blank['preview'],unchangedAtRefusal=denied['n'],notice=denied['notice'],settingsIntact=True,progressCounter=stores[-1]['info']['counts'],visit='windstars.base.trail.orrery',
 menuOnlyNoWrite=True,rejectedNoWrite=True,mirrorStable=True,unscopedGameKeys=0,preferenceAddition=dict(label=slots['other'],digest=way,bytes=28),
 notRun='42 other named touch landings, free blank success here, Android, hardware frame rate, long trips, restart and import in this session')
existing('touch.json',report)
print(json.dumps(report,ensure_ascii=False))
