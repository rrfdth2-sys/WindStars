"""Replay the published browser receipt. Does not access any real profile or run the game."""
from audit import read,root,trace,sha,id16,xz,existing
import json,re,math
assert __debug__
app=read(root/'inputs.json')
build=read(root/'candidate/build.json')
cpu=read(root/'candidate.json')
assert build['source']==cpu['source']==read(root/'candidate/identity.json')['source']
assert build['base']==app['source'] and build['manifest']!=app['web']
assert build['sourceFiles']==876 and build['pins']==102 and build['effective']==57
assert build['cmd']==app['cmd'] and build['sameObserver'] and build['profileIsolated']
assert build['typecheck'] and build['testBuildOnly'] and not build['flagsAdded']
assert build['entries']==101 and build['identicalAssets']==70 and (build['storage'],build['rejected'])==(30,6)
d=root/'dive-touch'
ticket=read(d/'lease.json')
bundle=read(d/'streams.json')
raw=trace(d,bundle['part'])
assert sha(raw)==bundle['sha256'] and len(raw)==bundle['bytes']
r=json.loads(raw)
assert all(len(r[k])==n for k,n in bundle['counts'].items())
assert ticket['exclusive'] and ticket['attempts']==1 and ticket['started']
assert ticket['source']==r['source']==build['source'] and ticket['web']==r['web']==build['manifest']
assert ticket['chromium']==app['chromium'] and ticket['launcher']==build['isolatedLauncher']==r['boot']
assert ticket['driver']==r['driver']==sha((root/'touch-dive.mjs').read_bytes())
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
assert [x['layer'] for x in tabs]==['L-2','L-2']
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
targets=['night-recess','east-channel']
prefix='windstars.base.water.'
order=[item for j in targets for item in ['map','L-2',prefix+j,'stick']]
assert [x['key']for x in down]==order and all(x['key']==x['under'] and not x['off']for x in down)
assert [x['key']for x in click]==[k for k in order if k!='stick']
assert all(x['key']==x['under'] for x in click)
assert [x['key']for x in touch if x['kind']=='pointerup']==order
sticks=[x for x in touch if x['key']=='stick']
assert len(sticks)==10
spots=[]
for i,t in enumerate(targets):
 v=landing(t,'L-2')
 w=grounded('stopped-'+t,'L-2')
 c=next(a for a in cpu['byPoint'] if a['id']==prefix+t)
 assert c['status']=='PASS' and math.dist(c['settledXYZ'],v['p'])<.3
 assert event(t+'-foot')['ok'] and event(t+'-foot')['foot']
 a=event('walked-'+t)
 assert a['foot'] and a['from']==v['p'] and a['to']==w['p']
 assert v['p'][2]-w['p'][2]>.14*.8 and abs(a['dxz']-xz(v['p'],w['p']))<1e-5 and a['dxz']<2
 walk=[x for x in frames if v['n']<=x['n']<=w['n']]
 assert all(x['ground'] and x['level'].startswith('L-2 ')for x in walk)
 assert any(x['anim']=='walk' and x['axis']for x in walk)
 stick=sticks[5*i:5*i+5]
 assert [x['kind']for x in stick]==['pointerdown','gotpointercapture','pointermove','pointerup','lostpointercapture']
 assert len(set(x['id']for x in stick))==1 and stick[2]['y']<stick[0]['y'] and stick[2]['captured']
 assert down[i*4+2]['n']<=event(t)['n']<v['n']<=stick[0]['n']<stick[-1]['n']<=w['n']
 spots.append(dict(name=c['name'],id=prefix+t,firstGroundSample=event(t)['n'],steady=v['n'],p=v['p'],cpuGapM=math.dist(c['settledXYZ'],v['p']),afterWalk=w['p'],afterRelease=w['n'],dxz=a['dxz'],walkSamples=len(walk)))
stores=r['stores']
assert [x['name']for x in stores]==['fresh','arrived-night-recess','arrived-east-channel','done']
pref='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
slots={'slot':pref+'windstars.save.2','mirror':pref+'wind-stars-v1','other':'windstars.u01-g-copy-v2.wayfinding.1'}
keys={k:sha(v.encode())for k,v in slots.items()}
way=sha(b'{"target":null,"signs":true}')
for i,s in enumerate(stores):
 info=s['info'];t=s['keys']
 assert s['session']==0 and len(t)==s['count']==(2 if i<1 else 3) and 'slot'in t and 'mirror'in t
 assert all(keys[k]==v['key']for k,v in t.items())
 if i>=1:assert t['other']['key']==keys['other']
 assert info['schema']==2 and info['quality']==2 and not info['adaptive'] and info['level']==('L-2' if i else 'L0')
 assert info['counts']==dict(stars=0,unlocked=1,quests=0,items=0,enabled=0,visits=0)
 assert info['visited']==[]
 for k in ['quests','stars','items','unlocked','enabled','visits','prefs']:
  assert info['fields'][k]==stores[0]['info']['fields'][k]
 assert t['mirror']==stores[0]['keys']['mirror']
assert len(stores)==4
assert stores[-2]['keys']==stores[-1]['keys']
updates=[x for x in r['changes'] if x['role']=='slot']
assert len(updates)==2
for i,entry in enumerate(updates):
 a,b=stores[i:i+2]
 assert entry['kind']=='domStorageItemUpdated'
 for op,h in [('before',a),('after',b)]:
  assert entry[op]=={k:h['keys']['slot'][k]for k in ['size','sha256']}
 pos=next(v for v in cpu['byPoint'] if v['id']==spots[i]['id'])
 assert sha(pos['region'].encode())==b['info']['regionHash']
 old,new=a['info']['fields'],b['info']['fields']
 assert old.keys()==new.keys() and {k for k in new if old[k]!=new[k]}=={'position','clock'}
assert len(r['changes'])==3
for x in r['changes']:
 assert x['local'] and x['key']==keys[x['role']] and x['kind']in ('domStorageItemUpdated','domStorageItemAdded')
 assert x['role'] in ('slot','other')
extras=[x for x in r['changes'] if x['role']=='other']
assert len(extras)==1 and not extras[0]['before'] and extras[0]['after']==dict(size=28,sha256=way)
report=dict(scope='Chromium, isolated patched launcher and trusted touch on one new test profile, SwiftShader, no device claim',
 status='PASS for listed checks only',source=r['source'],manifest=r['web'],browser=r['runs'][0]['version'],loaded=r['runs'][0]['files'],seconds=ticket['elapsedS'],
 samples=len(frames),range=[frames[0]['n'],frames[-1]['n']],airSamples=[x['n'] for x in frames if not x['ground']],touchRecords=len(touch),fingerDowns=len(down),trustedClicks=len(click),
 high=True,adaptive=False,viewport=r['viewport'],initial=fresh['p'],spots=spots,scopedProgress=stores[-1]['info']['counts'],settingsIntact=True,unscopedGameKeys=0,mirrorStable=True,
 notRun='remaining 42 Web landings on candidate, full return walks in browser, dive collection, restart, Android, Windows, hardware performance')
existing('dive-web.json',report)
print(json.dumps(report,ensure_ascii=False))
