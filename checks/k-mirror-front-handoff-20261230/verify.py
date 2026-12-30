"""Offline verification of a fresh production Web session. No browser or private data needed."""
import hashlib,lzma,math,json,itertools,sys
from pathlib import Path
assert __debug__
d=Path(__file__).resolve().parent
up=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else d.parent/'k-mirror-three-front-20261230'
def sha(b):return hashlib.sha256(b).hexdigest()
def read(file,digest):
 data=file.read_bytes()
 if file.suffix=='.xz':data=lzma.decompress(data)
 assert sha(data)==digest,file.name
 return json.loads(data)
b=read(up/'build.json','b492f86a342057fe74322161f7562b42c873fb1e97d8bb07e7a66b65d0857f5d')
catalog=read(up/'manifest.json.xz',b['manifestFile'])
assert sha(json.dumps(catalog,separators=(',',':'),ensure_ascii=False).encode())==b['manifest']
assert b['manifest']=='534901f6afc0e6538972a02b05fb947496c3819838c35da4fef7bb969942d10c'
assert len(catalog)==101 and b['assetsLinked']==70 and b['pins']==96 and not b['release']
o=read(d/'once.json','d48843615aed7ed9c47983116789f4f73af3c31a62cc2819168c1304fa1ac066')
assert sha((d/'once.py').read_bytes())=='7824075367542e9850095b2cee7fad11e05a32b1123c503f1f39b002a397351f'
assert o['input']==b['manifest'] and o['attempts']==1 and o['exclusive'] and o['started']
assert sha((d/'station.mjs').read_bytes())==o['driver']=='82b4156dde76fc8144e135317eadd61376585f6c5b4d2a664a81f6390aa6d310'
p=read(d/'receipt.json.xz','6e4c9a510a797d1e1d80bc2fed9a54f2351aede2038f255898865f060898d8eb')
assert p['manifest']==b['manifest'] and p['launcher']==b['launcher'] and p['source']==b['source']
assert p['fresh'] and p['documents']==1 and not p['missing'] and not p['errors']
assert set(p['asked'])<={x['sha256']for x in catalog} and b['index'] in p['asked']
marks={x['name']:x for x in p['events']};frames=p['frames'];touch=p['touch']
rows={x['n']:x for x in frames}
def state(k):return rows[marks[k]['n']]
def edges(key,kind):return [e for e in touch if e['key']==key and e['kind']==kind]
def edge(key,kind):
 values=edges(key,kind);assert len(values)==1,(key,kind)
 return values[0]
def center(v):return v and v['hit'] and not v['disabled'] and v['w']>=30 and v['h']>=32
def foot(x):
 assert not x['dialog'] and x['ground'] and not x['busy'] and x['cap'] and x['phase']=='walk' and not x['driving']
 assert center(x['stick']) and center(x['attack']) and set(x['keys']).isdisjoint({'forward','back','exit'})
def d2(a,b):
 return math.hypot(a['p'][0]-b['p'][0],a['p'][2]-b['p'][2])
def berth(x):
 assert x['service']=='m02.ridge-tide' and x['station']=='m02.tide-ledge.b'
 assert x['car'][2]==0 and abs(x['car'][1]-1.8)<=.04 and x['tide'][4]=='brake'
 assert not x['block'] and not x['tide'][6] and not x['tide'][7]
assert marks['document']['production']
ready=marks['ready']
assert ready['ready']=='1' and ready['coarse'] and ready['multi']>0 and ready['res']==[800,400,800,400]
assert ready['q']==2 and not ready['adaptive'] and p['viewport']==[800,400]
assert len(frames)==len(rows) and all(x['n']<y['n'] for x,y in zip(frames,frames[1:]))
for x in frames:
 assert x['solver']==[x['n'],x['n'],0] and x['guard']==[7784,5,2] and x['closed']==[True]*6
 assert x['buffers']==[True,True] and not x['unsafe'] and x['high'] and x['screen']==[800,400]
print('Web |',len(p['asked']),'files,',len(frames),'changing-step frame samples,',len(touch),'observed events')
assert marks['empty']['slot'] and marks['empty']['visits']==marks['empty']['quests']==0 and marks['empty']['unlocked']==1
born=state('meadow');foot(born)
assert math.hypot(born['p'][0],born['p'][2]-115)<.14
assert marks['layer']['blank'] and marks['layer']['all'] and marks['layer']['layers']==5
assert len(marks['layer']['controls'])==6 and not any(row[1]for row in marks['layer']['controls'])
assert '传送至 L-2' in marks['pick']['preview']
assert [v['key'] for v in touch if v['kind']=='click'][:6]==['map','L-2','chartIn','chartIn','atlas','ws-land']
assert all(v['trusted'] and v['pointer']=='touch' and not v['off'] for v in touch)
assert all(v['received']>=v['at']-.25 for v in touch if v['kind'].startswith('pointer'))
arrive=state('platform');ready=state('stable')
foot(ready);berth(ready)
assert ready['n']-arrive['n']>=12 and d2(arrive,ready)<.10 and 'L-2' in ready['level']
assert math.dist(ready['p'],[-90.02,-25.574,-198.24])<.55 and center(ready['keys']['board'])
stable=ready['tide'][1]
for x in frames:
 if x['n']<ready['n']:continue
 assert x['tide'][0]=='m02.ridge-tide.loaded' and x['tide'][1]==stable and x['tide'][2] and not x['tide'][6] and not x['tide'][7]
 assert x['car'][0]=='m02.ridge-tide' and x['peers']==born['peers'] and not x['block'] and not x['vista']
 assert x['busy']==x['driving'] and x['busy']!=x['cap'] and not x['dialog']
 if x['phase']=='ride':
  assert not x['stick'] and not x['attack'] and 'board' not in x['keys']
  assert all(center(x['keys'][k]) for k in ('forward','back','exit'))
 else:assert set(x['keys']).isdisjoint({'forward','back','exit'})
 if x['phase']=='walk':foot(x)
 if x['phase'] in ['board','exit']:assert x['busy'] and not x['stick'] and not x['attack']
print('Platform',ready['n'],ready['p'],'body',stable,'controls',list(ready['keys']))
waiting=state('stopped');foot(waiting);berth(waiting)
assert waiting['p'][0]<ready['p'][0]-.11 and not waiting['axis'] and waiting['anim']=='idle'
assert all(x['ground'] and not x['busy'] for x in frames if ready['n']<=x['n']<=waiting['n'])
walk=state('walking')
assert walk['axis'] and walk['p'][0]<ready['p'][0]-.13 and not walk['driving']
assert center(waiting['keys']['board']) and not waiting['keys'].get('forward')
board=edge('board','click')
assert board['phase']=='walk' and not board['busy'] and board['cap'] and board['station']=='m02.tide-ledge.b' and board['car'][2]==0 and not board['axis']
on=state('seated');berth(on)
assert on['phase']=='ride' and on['n']>board['n'] and on['busy'] and on['driving'] and not on['cap'] and on['rider']
assert on['side']=='low' and on['lift']=='dock' and on['pins']==on['gate']==[True,False]
assert any(board['n']<v['n']<on['n'] and v['phase']=='board' for v in frames)
for x in frames:
 if on['n']<=x['n']:
  assert x['pins']==x['gate']==[True,False] and x['side']=='low' and x['lift']=='dock'
print('Board',board['n'],on['n'],'walk m',round(d2(ready,waiting),4))
assert marks['budget']['run']
ahead=state('outbound');returning=state('returning')
home=state('home-stop');parked=state('braked')
assert ahead['car'][1]>1.83 and ahead['car'][2]>0 and not ahead['station']
assert returning['car'][2]<0 and returning['tide'][3]==-1
assert home['station']=='m02.tide-ledge.b' and home['car'][2]==0
berth(parked)
assert parked['tide'][3]==-1 and parked['n']>=home['n']+12
legs=[x for x in frames if on['n']<=x['n']<=parked['n']]
def move(k,start):
 u=edge(k,'pointerdown');v=edge(k,'pointerup');last=edge(k,'lostpointercapture')
 assert u['phase']==v['phase']=='ride' and u['id']==v['id']==last['id']
 assert u['n']>=start['n'] and u['n']<v['n'] and u['under']==v['under']==k
 assert u['busy'] and v['busy'] and not u['cap'] and not v['cap']
 return u,v
go,stop=move('forward',on);rev,letgo=move('back',ahead)
assert stop['n']<=rev['n']<returning['n']<=letgo['n'] and letgo['car'][2]==0
assert any(v['tide'][4]=='brake' and v['car'][2]>=0 for v in legs if rev['n']<v['n']<returning['n'])
s=[v['car'][1] for v in legs];v=[v['car'][2] for v in legs]
assert min(s)>=1.8-1e-8 and max(s)-1.8<2 and max(v)<=1.15+1e-8 and -min(v)<=1.15+1e-8
print('Observed rail range',min(s),max(s),'peak sampled speeds',max(v),min(v),'arc from successive samples',sum(abs(x-y)for x,y in zip(s,s[1:])))
exit=edge('exit','click')
assert exit['n']>parked['n'] and exit['station']=='m02.tide-ledge.b' and exit['car'][2]==0 and exit['phase']=='ride' and exit['busy'] and not exit['cap']
assert all(v['car'][1:3]==[ready['car'][1],0] and v['tide'][4]=='brake' for v in frames if v['n']>=parked['n'])
ashore=state('ashore');restored=state('restored')
assert marks['handoff']['overlap'] and state('transfer')['phase']=='exit'
old=edge('world','pointerdown');drag=edge('world','pointermove');lift=edge('world','pointerup');lost=edge('world','lostpointercapture')
assert old['id']==drag['id']==lift['id']==lost['id'] and old['phase']=='exit' and old['busy'] and not old['cap']
assert old['under']=='world' and old['n']<ashore['n']<=drag['n']<lift['n']<restored['n']
assert [old[k]for k in ('x','y')]==[ashore['stick'][k] for k in ('x','y')]
for e in [drag,lift]:
 assert e['phase']=='walk' and e['under']=='stick' and e['key']=='world' and e['captured'] and not e['axis'] and not e['busy']
assert not edges('world','click') and not lost['captured']
for v in [ashore,restored]:
 foot(v);berth(v)
 assert v['release']==['m02.tide-ledge.b',True] and center(v['keys']['board'])
 assert math.dist(v['p'],[-90.02,-25.574,-198.24])<.04
for v in frames:
 if ashore['n']<=v['n']<=restored['n']:
  assert d2(v,ashore)<.001 and not v['axis'] and v['anim']=='idle'
print('Old contact',old['id'],'exit',exit['n'],'down / walking / drag / release',old['n'],ashore['n'],drag['n'],lift['n'])
assert o['exit']==0 and p['complete'] and not p.get('hold') and marks['complete']['entry']
assert marks['complete']['run'] and marks['complete']['overlap']
assert len(p['asked'])==89 and len(frames)==111 and len(touch)==71
assert sum(v['kind']=='pointerdown' for v in touch)==14
assert [k for k,_ in itertools.groupby(x['phase']for x in frames)]==['walk','board','ride','exit','walk']
assert [x['n'] for x in frames if not x['ground']]==[110]
assert all(x['ground'] for x in frames if x['n']>=116)
for i in range(2,16):
 events=[v for v in touch if v['id']==i]
 assert events[0]['kind']=='pointerdown' and sum(v['kind']=='pointerup' for v in events)==1
 assert sum(v['kind']=='lostpointercapture' for v in events)==sum(v['kind']=='gotpointercapture' for v in events)==1
 assert not any(v['kind']=='pointercancel' for v in events)
assert rows[332]['car'][2]==0 and not rows[332]['station'] and rows[332]['tide'][3:5]==[1,'brake']
assert rows[338]['car'][2]==0 and rows[338]['tide'][3]==-1 and rows[344]['car'][2]<0
assert rows[458]['car'][2]==rows[476]['car'][2]==0 and rows[476]['tide'][4]=='power'
assert rows[482]['tide'][4]=='brake' and rows[482]['station']=='m02.tide-ledge.b'
berth(rows[500]);assert rows[500]['busy'] and rows[500]['phase']=='ride'
assert abs(sum(abs(x-y)for x,y in zip(s,s[1:]))-.91125)<.0001
assert [x['id'] for x in edges('stick','pointerdown')]==[8,14]
assert [x['id'] for x in edges('stick','pointermove')]==[8,14]
assert [x['id'] for x in edges('stick','pointerup')]==[8,14]
assert all(x['anim']=='idle' and not x['axis'] and d2(x,ashore)<.001 for x in frames if ashore['n']<=x['n']<=584)
new=state('new-walk');stop=state('new-stop')
assert new['axis'] and new['anim']=='walk' and new['ground'] and new['p'][0]<restored['p'][0]-.055
assert d2(stop,restored)>.24 and not stop['axis'] and stop['anim']=='idle'
strike=edge('attack','pointerdown');upEvent=edge('attack','pointerup')
assert strike['id']==upEvent['id']==15 and strike['n']==upEvent['n']==644 and strike['n']>stop['n']
assert [x['n'] for x in frames if x['anim'].startswith('slash')]==[650,656,662,668]
assert all(x['anim'] in ('air','idle','start','walk','slash1') for x in frames)
assert all(x['anim']=='idle' and not x['axis'] for x in frames if board['n']<=x['n']<=restored['n'])
assert all(x['anim']=='idle' for x in frames if x['n']>=674)
done=state('idle')
foot(done);berth(done)
assert done['n']==686 and done['rider'] and done['cap'] and not done['busy']
assert d2(stop,done)<.001 and center(done['keys']['board'])
delay=[x['received']-x['at']for x in touch if x['kind'] in ('pointerdown','pointermove','pointerup')]
print('New input | walk m',round(d2(stop,restored),4),'attack',strike['n'],'terminal idle',done['n'])
print('Event timestamp to observer ms',round(min(delay),2),round(max(delay),2),'SwiftShader only')
print('Scope | parked boarding, brief drive and return, ground handoff. No Android, hardware or long route claim.')
