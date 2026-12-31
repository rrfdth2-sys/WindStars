"""Replay the after-download launch, or seal its allowlisted receipt with --seal DIR."""
import os,sys,math,json,re
from pathlib import Path
from smoke import driver
from rebuild import prior,read,h,sha
assert __debug__
home=Path(__file__).resolve().parent
parent=home.parent/prior
assert h(parent/'SHA256SUMS')=='de1be8005e01cfc6ff1ffb8ef5333328ff7067e80d363db0ff10ac0a5333441e'
assert h(parent/'collect.py')=='6852fa000345d968501b8dcf2c08c20beb002bd15b1af62a24699f9d4fc0fae1'
assert h(parent/'audit.py')=='9c45ee84478178afa494e9c519c0bef653fabeb3ea5df475ccbe57512392ee86'
sys.path.insert(0,str(parent))
from collect import block,put,dump
from audit import trace,xz,id16
d=home/'touch'
if sys.argv[1:]:
 assert sys.argv[1]=='--seal'and len(sys.argv)==3
 src=Path(sys.argv[2]).resolve()
 lease=read(src/'lease.json')
 assert 'exit' in lease
 d.mkdir(exist_ok=True)
 put(d/'lease.json',(src/'lease.json').read_bytes())
 if (src/'receipt.json').exists():
  b=(src/'receipt.json').read_bytes()
  v=json.loads(b)
  for y in v['stores']:
   assert all(set(e)<=set('key size sha256'.split())for e in y['keys'].values())
   assert all(re.fullmatch(r'[0-9a-f]{64}',e)for e in y['info']['fields'].values())
  part=block(d,'receipt.json.xz',b)
  dump(d/'streams.json',dict(part=part,sha256=sha(b),bytes=len(b),counts={k:len(v[k])for k in ['touch','frames','events','stores','changes']}))
ticket=read(d/'lease.json')
assert ticket['archive']==read(home/'archive.json')['sha256']
assert ticket['driver']==sha(driver())
if not ticket['started']:
 if ticket['exit']==73:
  assert not ticket['exclusive'] and ticket['attempts']==1 and ticket['result']=='Renderer busy. NOT RUN.'
  assert ticket['openedAtRoot'] and ticket['playerFiles']==120 and not (d/'streams.json').exists()
  assert not (home/'release-touch.json').exists() and not (d/'receipt.json.xz').exists()
  assert ticket['launcher']==read(parent/'candidate/build.json')['isolatedLauncher']
  assert ticket['web']==read(home/'archive.json')['manifest'] and ticket['source']==read(home/'archive.json')['source']
 else:assert ticket['exit'] in (72,74)
 print(ticket['result']);sys.exit(0)
assert ticket['lockReleased'] and ticket['unchanged'] and ticket['openedAtRoot'] and ticket['playerFiles']==120
app=read(parent/'inputs.json')
build=read(parent/'candidate/build.json')
cpu=read(home/'extra.json')
assert build['source']==cpu['source']
bundle=read(d/'streams.json')
raw=trace(d,bundle['part'])
assert sha(raw)==bundle['sha256'] and len(raw)==bundle['bytes']
r=json.loads(raw)
assert all(len(r[k])==n for k,n in bundle['counts'].items())
assert ticket['exclusive'] and ticket['attempts']==1 and ticket['started']
assert ticket['source']==r['source']==build['source'] and ticket['web']==r['web']==build['manifest']
assert ticket['chromium']==app['chromium'] and ticket['launcher']==build['isolatedLauncher']==r['boot']
assert ticket['driver']==r['driver']==sha(driver())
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
m=read(home/'run/catalog.json')
tabs=[x for x in events if x['name']=='tab']
assert [x['layer'] for x in tabs]==['L-1']
for t in tabs:
 l=t['layer']
 assert t['on']==[l] and t['mode']=='true' and t['atlas'] and t['previewOff'] and not t['note']
 assert [x[0]for x in t['layers']]==list(m) and [x[1]for x in t['layers']]==m[l]['tabs']
 assert [x[0]for x in t['list']]==[b['id']for b in m[l]['buttons']]
 assert all(x[2] for x in t['list'])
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
assert xz([0,0,115],fresh['p'])<.10
touch=r['touch']
assert all(x['trusted'] and x['pointer']=='touch' and x['doc']==1 for x in touch)
down=[x for x in touch if x['kind']=='pointerdown']
click=[x for x in touch if x['kind']=='click']
targets=['prism']
prefix='windstars.base.network.'
order=[item for j in targets for item in ['map','L-1',prefix+j,'stick']]
assert [x['key']for x in down]==order and all(x['key']==x['under'] and not x['off']for x in down)
assert [x['key']for x in click]==[k for k in order if k!='stick']
assert all(x['key']==x['under'] for x in click)
assert [x['key']for x in touch if x['kind']=='pointerup']==order
sticks=[x for x in touch if x['key']=='stick']
assert len(sticks)==5
spots=[]
for i,t in enumerate(targets):
 v=landing(t,'L-1')
 w=grounded('stopped-'+t,'L-1')
 c=next(a for a in cpu['byPoint'] if a['id']==prefix+t)
 assert c['status']=='PASS' and math.dist(c['settledXYZ'],v['p'])<.3
 assert event(t+'-foot')['ok'] and event(t+'-foot')['foot']
 a=event('walked-'+t)
 assert a['foot'] and a['from']==v['p'] and a['to']==w['p']
 assert v['p'][2]-w['p'][2]>.20*.8 and abs(a['dxz']-xz(v['p'],w['p']))<1e-5 and a['dxz']<2
 walk=[x for x in frames if v['n']<=x['n']<=w['n']]
 assert all(x['ground'] and x['level'].startswith('L-1 ')for x in walk)
 assert any(x['anim']=='walk' and x['axis']for x in walk)
 stick=sticks[5*i:5*i+5]
 assert [x['kind']for x in stick]==['pointerdown','gotpointercapture','pointermove','pointerup','lostpointercapture']
 assert len(set(x['id']for x in stick))==1 and stick[2]['y']<stick[0]['y'] and stick[2]['captured']
 assert down[i*4+2]['n']<=event(t)['n']<v['n']<=stick[0]['n']<stick[-1]['n']<=w['n']
 spots.append(dict(name=c['name'],id=prefix+t,firstGroundSample=event(t)['n'],steady=v['n'],p=v['p'],cpuGapM=math.dist(c['settledXYZ'],v['p']),afterWalk=w['p'],afterRelease=w['n'],dxz=a['dxz'],walkSamples=len(walk)))
stores=r['stores']
assert [x['name']for x in stores]==['fresh','arrived','done']
pref='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
slots={'slot':pref+'windstars.save.2','mirror':pref+'wind-stars-v1','other':'windstars.u01-g-copy-v2.wayfinding.1'}
keys={k:sha(v.encode())for k,v in slots.items()}
way=sha(b'{"target":null,"signs":true}')
for i,s in enumerate(stores):
 info=s['info'];t=s['keys']
 assert s['session']==0 and len(t)==s['count']==(2 if i<1 else 3) and 'slot'in t and 'mirror'in t
 assert all(keys[k]==v['key']for k,v in t.items())
 if i>=1:assert t['other']['key']==keys['other']
 assert info['schema']==2 and info['quality']==2 and not info['adaptive'] and info['level']==('L-1' if i else 'L0')
 assert info['counts']==dict(stars=0,unlocked=1,quests=0,items=0,enabled=0,visits=int(i>0))
 assert info['visited']==([id16(prefix+'prism')] if i>0 else [])
 for k in ['quests','stars','items','unlocked','enabled','prefs']:
  assert info['fields'][k]==stores[0]['info']['fields'][k]
 assert t['mirror']==stores[0]['keys']['mirror']
assert len(stores)==3
assert all(x['local'] and x['role']in ('slot','other') and x['key']==keys[x['role']] and x['kind']in ('domStorageItemUpdated','domStorageItemAdded') for x in r['changes'])
updates=[x for x in r['changes']if x['role']=='slot']
assert updates and all(x['kind']=='domStorageItemUpdated'for x in updates)
def sig(s):return {k:s['keys']['slot'][k]for k in ('size','sha256')}
sig0=sig(stores[0])
for v in updates:
 assert v['before']==sig0
 sig0=v['after']
assert sig0==sig(stores[-1])
assert sig(stores[1]) in [w['after']for w in updates]
assert all(s['info']['regionHash']==sha(c['region'].encode()) for s in stores[1:])
a,b=[s['info']['fields']for s in (stores[0],stores[-1])]
changed=sorted(k for k in a if a[k]!=b[k])
assert a.keys()==b.keys() and set(changed)=={'position','clock','visits'}
extras=[x for x in r['changes'] if x['role']=='other']
assert len(extras)==1 and not extras[0]['before'] and extras[0]['after']==dict(size=28,sha256=way)
report=dict(scope='Chromium, fresh extraction of the downloaded ZIP and trusted touch on one new test profile, SwiftShader, no device claim',
 status='PASS for listed checks only',source=r['source'],manifest=r['web'],browser=r['runs'][0]['version'],loaded=r['runs'][0]['files'],seconds=ticket['elapsedS'],
 samples=len(frames),range=[frames[0]['n'],frames[-1]['n']],airSamples=[x['n'] for x in frames if not x['ground']],touchRecords=len(touch),fingerDowns=len(down),trustedClicks=len(click),
 high=True,adaptive=False,viewport=r['viewport'],initial=fresh['p'],spots=spots,scopedProgress=stores[-1]['info']['counts'],settingsIntact=True,unscopedGameKeys=0,mirrorStable=True,
 notRun='41 other candidate Web landings across both browser sessions, full return walks in browser, dive collection, restart, Android, Windows, hardware performance')
report.update(archive=ticket['archive'],clickOrder=order,changed=changed,slotWrites=len(updates),record='windstars.base.network.prism',body=sha(raw))
dump(home/'release-touch.json',report)
print(json.dumps(report,ensure_ascii=False))
