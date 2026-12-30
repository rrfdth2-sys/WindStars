"""Audit trusted mobile-layout browser events independently of CPU data. Never merges step counts."""
import json,math,re
from pathlib import Path
assert __debug__
root=Path(__file__).resolve().parent
def read(name):return json.loads((root/name).read_bytes())
w=read('web.json');src=read('platform-summary.json')
def events(k):return [e for e in w['events']if e['name']==k]
def exactly(k):
 a=events(k);assert len(a)==1,k
 return a[0]
def point(doc,key):
 t=[e for e in w['touch']if e['doc']==doc and e['key']==key]
 assert [e['event']for e in t]==['pointerdown','pointerup','click'],key
 assert all(e['trusted']and e.get('pointer')=='touch'and not e.get('off')for e in t)
 assert all(0<=e['x']<800 and 0<=e['y']<400 for e in t)
 return t[-1]['n']
assert w['apk']=='6a990be8405edff03d64217997953863407b9178d3220b8c54fb6941e0e1f723'
assert w['webManifest']=='9c8b28240bb5d6fd607b879f7bce1aa63c57dcf2f8ad8165c42999d607e255ff'
assert w['platformHash']==src['sha']and src['position']==read('initial.json')['platform']['p']
assert w['viewport']==[800,400]and not w['errors']and not w['missing']
assert len(w['loads'])==len(set(w['loads']))>0 and all(re.fullmatch('[0-9a-f]{64}',s)for s in w['loads'])
birth=exactly('fresh')
assert birth['prefix'] and birth['lockedOut']==0 and not birth['visits'] and not birth['quests']and birth['ground']
assert math.dist(birth['p'][::2],[0,115])<.10 and birth['unlocked']==['windstars.base.site.meadow']
assert [e['doc']for e in events('page')]==[1,2]and all(e['entry']for e in events('page'))
assert len(events('ready'))==2
for r in events('ready'):
 assert r['ready']=='1'and r['q']==2 and not r['auto'] and r['coarse']and r['multi']>=1 and not r['glLost']
for k in ('settings','SUMMARY','importSave','confirm'):point(1,k)
assert any(e['doc']==1 and e.get('key')=='saveFile'and e['event']=='change'and e['trusted'] for e in w['touch'])
preview=exactly('preview')['preview']
assert all(s in preview for s in ['1 个观景点','0 枚星光','恢复并重启'])
start=exactly('waiting')
def check(v):
 assert v['active']=='m02.ridge-tide'and v['tide']['live']and v['tide']['id']=='m02.ridge-tide.loaded'
 assert v['n']==v['solve']==v['restore']and not v['bypass'] and v['guard']==[5,2]
 assert v['sealed']and v['receiver']==[True]*6 and len(v['buffers'])==2 and all(v['buffers'])
 assert v['phase']=='walk'and v['ground']and v['cap'] and not (v['busy']or v.get('rider')or v['dialog']or v['fallback'])
 assert v['high']and math.dist(v['p'],src['position'])<.30
 assert v['tide']['body']==start['tide']['body']and v['tide']['body'] is not None
def action(v,k):return any(b[0]==k and not b[1]for b in v['buttons'])
check(start)
assert abs(start['stock'][1]-1.80)<.001 and not start['stock'][2] and not start['tide']['calling']and action(start,'call')
moving=exactly('moving');braked=exactly('braked');held=exactly('held')
for state in (moving,braked,held):check(state)
call=point(2,'call');stop=point(2,'stop-tide')
assert start['n']<=call<moving['n']<=stop<braked['n']<held['n']
assert moving['grant']and moving['tide']['calling']and moving['stock'][2]>0
assert action(moving,'stop-tide')and not action(moving,'board')
assert start['stock'][1]<moving['stock'][1]<=braked['stock'][1]==held['stock'][1]
for state in (braked,held):
 assert not state['stock'][2]and not state['tide']['calling']and state['tide']['fault']=='user-stop'
assert held['tide']['arm']=='brake' and not w.get('hold')
assert exactly('end')['stationarySteps']==held['n']-braked['n']>=24
print(json.dumps(dict(only='Web touch call and emergency stop',call=call,stop=stop,body=start['tide']['body'],initial=start['stock'][1],stopped=held['stock'][1],distanceM=round(held['stock'][1]-start['stock'][1],6),standSteps=held['n']-braked['n'],uniqueLoads=len(w['loads']))))
