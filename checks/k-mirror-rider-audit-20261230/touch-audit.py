"""Offline verification of the isolated map/transport touch session. No browser or game launch."""
from pathlib import Path
import hashlib,json,math,re,sys
assert __debug__
root=Path(__file__).resolve().parent
private=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else None
def sha(b):return hashlib.sha256(b).hexdigest()
def read(p,h=None):
 raw=p.read_bytes()
 assert not h or sha(raw)==h,p.name
 return json.loads(raw)
original=read(root/'land-build.json','2e7b0fc9dfab0d8e594481f7a23ab07a5dfa11f571edb204332628d702ff0d40')
pending=read(root/'land-status.json','8b1eba59986119d49b11f43a059b47bf2626a1d4d95224e9efc8662b6a7984de')
assert not pending['started'] and pending['exit']==73
assert sha((root/'land-web.py').read_bytes())=='41128363a25fc55c5258507b5809fbb8b428f1684ee6167c318b8600bb4116dc'
assert sha((root/'land-touch.mjs').read_bytes())=='94999c2fc49d6b660ca9f44b65749f8f9bcbab3100b354ecb3b0ddce4049b8f5'
status=read(private/'status.json' if private else root/'touch-status.json','bb2ab316285ac864bdbb85093d7124a8f032f992373fd76c47755fc4c7d36494')
web=read(private/'touch/touch.json' if private else root/'touch-live.json','a276ac2571f18cd1b030741cd85816f9fd72b083537580d95cd20c0f84167398')
assert status['script']==pending['script'] and status['singleAttempt'] and status['started']
assert original['web']==status['manifest']==web['webManifest']==pending['manifest']
assert original['candidate']==web['candidate'] and not original['signed']
assert web['viewport']==[800,400] and web['version']=='158.0.8127.0'
assert web['errors']==web['missing']==[] and original['index'] in web['loads']
assert len(set(web['loads']))==len(web['loads'])
if private:
 manifest=read(private/'web1/manifest.json',original['manifestFile'])
 assert len(manifest)==101 and set(web['loads'])<={m['sha256']for m in manifest}
 assert sha((private/'test.mjs').read_bytes())==pending['script']
 for m in manifest:
  x=(private/'web1/runner/web'/m['name']).read_bytes()
  assert len(x)==m['bytes'] and sha(x)==m['sha256']
def all_events(k):return [x for x in web['events'] if x['name']==k]
def one(k):
 rows=all_events(k)
 assert len(rows)==1,k
 return rows[0]
assert one('page')==dict(name='page',doc=1,entry=True)
ready=one('ready')
assert ready['ready']=='1' and ready['q']==2 and not ready['auto'] and ready['coarse'] and not ready['glLost'] and ready['multi']>0
fresh=one('fresh');assert fresh['prefix'] and not fresh['lockedOut'] and not fresh['busy'] and fresh['ground'] and math.hypot(fresh['p'][0],fresh['p'][2]-115)<.13
def xz(a,b):return math.dist(a['p'][::2],b['p'][::2])
def available(a,k):return any(b[0]==k and not b[1] for b in a['buttons'])
def inputs(k):return [e for e in web['touch'] if e['key']==k]
def clicks(k):return [e for e in inputs(k) if e['event']=='click']
def selection(label,l,target):
 rows=[r for r in all_events('preview') if r['label']==label and not r['disabled']]
 assert len(rows)==1
 r=rows[0];view=r['box'];u,v=r['pixel']
 assert r['l']==l and r['target']==target and view['width']>180
 match=re.fullmatch(r'传送至 (L-\d) · X (-?[\d.]+) / Z (-?[\d.]+)',r['preview'])
 assert match and match[1]==l
 preview=list(map(float,match.groups()[1:]))
 assert math.dist(preview,target)<.85
 x=-118+((u-view['x'])/view['width']-.5)*510/r['zoom']
 z=(-170 if l=='L-2' else -96)+((v-view['y'])/view['height']-.5)*510/r['zoom']
 assert math.dist(preview,[x,z])<.26
 assert any(math.hypot(e['x']-u,e['y']-v)<1.5 for e in clicks('atlas'))
 n=web['events'].index(r)
 button=web['events'][n+1]
 assert button['name']=='tap #ws-land' and button['txt']==r['preview'] and not button['disabled']
 result=one('selected '+label)
 assert web['events'][n+2]==result
 return result
def guard(v):
 assert v['n']==v['solve']==v['restore'] and not v['bypass'] and not v['fallback'] and v['high'] and not v['dialog']
 assert v['guard']==[5,2] and v['buffers']==[True,True] and v['stock'][0]=='m02.ridge-tide'
 assert abs(v['stock'][1]-1.8)<.001 and v['stock'][2]==0
def stop(v):
 guard(v)
 assert v['station']=='m02.tide-ledge.b' and v['active']=='m02.ridge-tide' and not available(v,'lift')
 assert v['tide']['live'] and not v['tide']['calling'] and v['tide']['arm']=='brake' and not v['tide']['fault']
 assert v['sealed'] and v['receiver']==[True]*6
def platform(v):
 stop(v)
 assert v['ground'] and v['cap'] and not v['busy'] and v['phase']=='walk'
 assert available(v,'board') and not available(v,'exit')
def trusted(keys):
 for key in keys:
  seq=inputs(key);assert seq,key
  assert all(e['doc']==1 and e['trusted'] and e.get('pointer')=='touch' and not e.get('off') for e in seq),key
  if key=='stick':
   assert any(e['event']=='pointermove'for e in seq)
   assert sum(e['event']=='pointerdown'for e in seq)==sum(e['event']=='pointerup'for e in seq)
  else:
   assert [e['event']for e in seq if e['event']!='pointermove']==['pointerdown','pointerup','click']*len(clicks(key)) and clicks(key),key
trusted(['map','chartIn','atlas','ws-land','stick','board','exit'])
assert fresh['visits']==fresh['quests']==0 and fresh['unlocked']==['windstars.base.site.meadow']
low=selection('low','L-2',[-90.1,-198.3])
assert not low['dialog'] and not low['busy']
spot=[-90.02,-25.574,-198.24]
a=one('platform');b=one('platform stable');move=one('platform walk');c=one('after walk')
for v in (a,b,c):platform(v)
assert low['steps']+32<=a['n']<=b['n']-22 and math.dist(a['p'],spot)<.75 and math.dist(a['p'],b['p'])<.13
assert b['n']==move['began']<move['steps']<=c['n'] and move['ground'] and not move['busy']
assert xz(move,b)>.11 and move['p'][0]<b['p'][0] and math.isclose(xz(move,b),move['distance'])
ride=one('seated');held=one('still seated');out=one('disembarked')
for v in (ride,held):
 stop(v)
 assert v['phase']=='ride' and v['busy'] and not v['cap'] and v['rider'] and available(v,'exit') and not available(v,'board')
 assert v['pins']==v['gate']==[True,False]
 assert v['side']=='low'
denied=selection('seated','L-2',[-90.1,-198.3])
assert denied['dialog'] and denied['busy'] and '下车' in denied['note'] and math.dist(denied['p'],ride['p'])<.06 and math.dist(held['p'],ride['p'])<.06
assert len(clicks('board'))==len(clicks('exit'))==1
assert c['n']<=clicks('board')[0]['n']<ride['n']<=denied['steps']<=held['n']<=clicks('exit')[0]['n']<out['n']
platform(out)
assert out['release']['cap'] and out['release']['id']==a['station'] and math.dist(out['p'],spot)<.2
assert len({v['tide']['body']for v in (a,b,c,ride,held,out)})==1
summary=one('low complete')
assert summary['body']==out['tide']['body'] and math.isclose(summary['walked'],xz(move,b))
wrong=selection('wrong','L-2',[-70,-126])
assert wrong['dialog'] and not wrong['busy'] and '干地' in wrong['note'] and math.dist(wrong['p'],out['p'])<.13
upper=selection('upper','L-1',[-144,-98])
u=one('upper');walk=one('upper walk');end=one('upper stable')
assert not upper['dialog'] and upper['steps']+28<=u['n'] and math.dist(u['p'],[-144,-9.688,-98])<.8
for v in (u,end):
 guard(v)
 assert v['ground'] and not v['busy'] and abs(v['p'][1]+9.7)<.5
assert walk['ground'] and not walk['busy'] and xz(walk,u)>.45 and math.isclose(walk['distance'],xz(walk,u))
assert u['n']==walk['began']<walk['steps']<=end['n']==one('complete')['n']
assert one('complete')['notEndToEnd'] and one('complete')['entry'] and one('complete')['documents']==1 and not one('complete')['apk']
assert not web.get('hold') and status['exit']==0
assert len(web['touch'])==78 and len(web['loads'])==89 and len(web['events'])==47
assert all(e['trusted'] and e.get('pointer')=='touch' and e['doc']==1 and not e.get('off') for e in web['touch'])
assert [e['n'] for e in web['touch']]==sorted(e['n'] for e in web['touch'])
assert [e['key'] for e in web['touch'] if e['event']=='click']==[
 'map','BUTTON','chartIn','chartIn','atlas','ws-land','board',
 'map','chartIn','chartIn','atlas','ws-land','close','exit',
 'map','atlas','ws-land','close','map','BUTTON','chartIn','chartIn','atlas','ws-land']
assert [r['txt'].split()[0]for r in web['events']if r['name'].startswith('tap button[data-layer=')]==['L-2','L-1']
assert all(r['layers']==5 for r in all_events('available L-2')+all_events('available L-1'))
assert [e['n']for e in clicks('ws-land')]==[234,488,611,639]
assert [e['pixel']for e in all_events('preview')]==[[398,85],[398,85],[366,322],[131,216]]
assert [e['event']for e in inputs('stick')]==['pointerdown','pointermove','pointerup']*2
for i,(start,finish) in enumerate(((b,move),(u,walk))):
 down,drag,release=inputs('stick')[3*i:3*i+3]
 assert start['n']<=down['n']<drag['n']<release['n']<=finish['steps']
 assert drag['x']<down['x'] and finish['p'][0]<start['p'][0]
assert all(t['saved']['layer']=='L-2' and t['saved']['sameRegion'] for t in [a,b,c,ride,held,out])
assert [t['saved']['layer']for t in [u,end]]==['L-1','L-1']
assert held['saved']==ride['saved'] and a['tide']['body']==803158892473
assert all(t['foreign']==1 for t in [a,b,c,ride,held,out,u,end])
assert all(t['tide']['body']==a['tide']['body'] for t in [u,end])
assert web['events'][-1]==one('complete')
assert all(not x['busy'] and x['ground'] for x in [low,move,upper,walk])
# Only names in the synthetic test profile, never values. Preserve the build and receipt.
if private:
 names=set()
 for f in (private/'touch/profile/Default/Local Storage/leveldb').glob('*.log'):
  names.update(k.decode() for k in re.findall(rb'_https://appassets\.androidplatform\.net\x00\x01(windstars[.a-zA-Z0-9_-]+)',f.read_bytes()))
 prefix='windstars.mirror-perf.127k.'
 assert sorted(k for k in names if not k.startswith(prefix))==['windstars.u01-g-copy-v2.wayfinding.1']
 assert len(names)==3 and any(k.startswith(prefix) and k.endswith('.windstars.save.2')for k in names)
assert all(t['tide']['arm']=='brake' and t['tide']['dir']==1 for t in (a,b,c,ride,held,out,u,end))
assert all(t['ground'] for t in (a,b,c,ride,held,out,u,end))
assert out['rider'] and not out['busy'] and not upper['busy']
assert abs(a['p'][1]-b['p'][1])<.001 and abs(b['p'][1]-c['p'][1])<.05
assert [ev['name']for ev in web['events'] if 'solve'in ev]==['platform','platform stable','after walk','seated','still seated','disembarked','upper','upper stable']
print('Web landing touch verified',end['n'],'steps, body',summary['body'],'walk XZ',round(xz(move,b),4),round(xz(walk,u),4),'• handset NOT RUN')
