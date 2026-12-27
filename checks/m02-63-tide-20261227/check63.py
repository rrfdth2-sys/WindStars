"""Independent offline verification of the sanitized projection (Python 3.10+).
python3 -B check63.py [raw-directory] [--complete] [--mutations]
"""
from pathlib import Path
import sys,json,math,hashlib,copy
if not __debug__:raise SystemExit("This verifier requires asserts.")
here=Path(__file__).resolve().parent
args=[x for x in sys.argv[1:] if not x.startswith('--')]
root=Path(args[0]) if args else here/'raw'
def get(path):return json.loads(path.read_bytes())
def read(k):return get(root/(k+'.json'))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def lines(prefix,suffix,count):
 paths=sorted(root.glob(prefix+'-*.'+suffix))
 assert [p.name for p in paths]==[f'{prefix}-{i:03}.{suffix}' for i in range(1,count+1)]
 for p in paths:
  yield from p.read_text().splitlines()
def near(x,y,t=1e-8):
 assert math.isfinite(x) and abs(x-y)<=t,(x,y,t)
def pos(t):return [t[k] for k in ('bodyX','bodyY','bodyZ')]
def player(t):return [t[k] for k in ('playerX','playerY','playerZ')]
def coord(q):return [q[k] for k in 'xyz']
run=read('run');st=run['station']['st'];home=st['home'];seam=st['deck'];rise=st['rise'];wagon=st['id']
highName='m02.silver-ridge.a';high=dict(st['stop'])[highName]
center=run['station']['high']['platform']['center']
off=[False,False];both=[True,True];lowPin=[True,False];highPin=[False,True]
assert [home,st['signal'],seam,rise,high]==[1.8000000000000007,2.55,36.083307585810985,58.43519482333088,131.10034580084422]
assert st['noPublicRouting'] and st['closedPort']=='m02.ridge-link.run.end' and wagon=='m02.ridge-tide.loaded'
assert not st['oldTideWestInService'] and run['fixedSeconds']==1/60
b=get(here/'build.json');u=get(here/'reverse.json');o=b['observed']
assert b['source']==run['source']=='c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513'
assert b['web']==run['inputs']['manifest']=='84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb'
assert b['patch']==u['patch']==sha(here/'tide.patch') and b['static']==70 and b['sourceFiles']==854 and len(b['sourceDiff'])==9
assert b['model']==u['model']==run['inputs']['model'] and b['uiCSS']==u['uiCSS']
assert o==u['observed'] and len(o['flags'])==38 and len(o['effective'])==55 and o['storageTests']==30 and o['rejectedBeforeRead']==6
assert u['reverse'] and not u['webDiff'] and not u['sourceDiff'] and u['unchanged']==120
assert u['source']==b['baseSource']=='dae404fb46332d5bc6025a53b8fa8ed04de2668ab01f07e32246f91724aa2e0f'
assert u['current120']==b['baseline120']=='94770dcd7beec06868b780f40d9bdff1ba25b5bb0d2cf2a08d838d9212f9998d'
assert u['web']=='a82849a4eb75cba38844d927b3016443fd21ef51ba24597cb2a134079646041b'
assert len(read('ledger'))==run['parts']
if 'rawHash' in run['reads']:assert run['reads']['rawHash']==run['ledgerSha256']
one=read('first');w=read('web');pre=read('preflight')
assert one['state']=='HOLD' and one['ticks']==48 and 'rawshape_cuboid' in one['error']
assert run['legacyInput']==one['legacyInput']==w['checkpoint']=='aefb32a4f6eceb5d4a1c2602a654a16ec7e77aed68d774a9258c15e665ae70dc'
assert w['web']==b['web'] and w['source']==b['source'] and w['environment']['offline'] and w['environment']['coarse'] and w['fresh']
assert not w['touches'] and w['status']=='HOLD' and not w['errorCount'] and pre['webObserverSha256']==sha(here/'web63.mjs')
wf=w['events'][0];assert wf['good'] and wf['call'] and not wf['board'] and wf['stock'][1]==home and wf['active']==106 and wf['fleet']==[5,2,both,7784,0]
assert pre['actualS']==home and pre['trustedTouches']==0 and pre['webMovement']=='UNTESTED'
pins=get(here/'pins.json')
assert pins['unchanged']==845 and pins['changed']==9 and pins['runtimeFiles']==120
assert pins['css']==b['uiCSS'] and pins['noRailAssetChanges'] and pins['loader']==w['launcher']
assert len(pins['selected'])==36 and not set(pins['selected']).intersection(b['sourceDiff'])
assert pins['reversedRuntime']==u['current120']
rev=get(here/'revoke.json')
assert rev['source']==b['sourceDiff']['src/cartography/m02-world-ride.ts'][1]
expected={'leave':'platform','weather-or-stock':'stock-or-weather','other-service':'stock-or-weather','stop-control':'stock-or-weather',
          'occupied':'interlock','pin-proof':'interlock','pending':'interlock','wrong-direction':'stock-or-weather','user-stop':'user-stop'}
assert len(rev['checks'])==27 and {(n,k) for n,stage,k,*_ in rev['checks']}=={(n,k)for n in (960,2880,5280)for k in expected}
for n,stage,k,cause,command,holds in rev['checks']:
 assert stage=={960:'lower',2880:'lift',5280:'upper'}[n] and expected[k]==cause and holds
 assert command==('park' if stage=='lift' else 'emergency')
fault=get(here/'controller.json')
assert fault['source']==b['sourceDiff']['src/cartography/rail-lift.ts'][1]
assert [len(set(fault[k])) for k in ('rejected','retained','arrest')]==[20,5,13]
assert {x['lost'] for x in fault['braking']}=={'authority','power'}
for x in fault['braking']:
 y,v=x['from'];assert v==1.2
 for i,(tick,ny,nv,dy,phase) in enumerate(x['records']):
  assert tick==149+i and 0<=nv<v and ny>y
  near(nv,max(0,v-1.05/60));near(ny-y,dy);near(dy,(v+nv)/120)
  assert phase==('emergencyBrake' if nv else 'fault')
  y,v=ny,nv
 assert v==0 and len(x['records'])==69 and y<rise
marks=read('clicks')
assert [q['k'] for q in marks[:4]]==['ready','stale-weather-refused','obstacle-refused','requested']
assert run['reads']['clicks'][:3]==[[48,'call',False],[48,'call',False],[48,'call',True]]
assert [q['calling']for q in marks[:4]]==[False,False,False,True]
ready=marks[0];body=ready['call']['body']
assert ready['button']==[False,False,'召唤潮汐矿车'] and ready['feet']['dry'] and ready['feet']['canStand'] and ready['feet']['capObstruction'] is None
assert wf['tide']['id']==wagon and wf['tide']['live'] and wf['tide']['position']==ready['call']['position']
assert math.dist(wf['xyz'],center)<1.36 and math.dist(wf['xyz'],ready['p'])<.001
for x in marks[:4]:
 assert x['n']==48 and x['call']['position']==ready['call']['position'] and x['train'][:2]==[home,0] and not x['mounted']
assert marks[1]['hit'] is None and math.dist(marks[2]['hit']['at'],[-92.19,-25.08,-196.22])<.002
assert len(marks[2]['messages'])==2 and all('未获许可' in s[1]for s in marks[2]['messages'])
states=[json.loads(l)for l in lines('states','jsonl',run['stateParts'])]
assert len(states)==run['states']
records=[];transitions=[];vals=[]
for row in lines('steps','tsv',run['stepsParts']):
 fields=row.split('\t');assert len(fields)==len(run['columns'])
 vals=[vals[i] if v=='=' else json.loads(v) for i,v in enumerate(fields)]
 t=dict(zip(run['columns'],vals))
 assert t['n']==len(records)+1 and 0<=t['state']<len(states)
 if not transitions or t['state']!=transitions[-1][1]:transitions.append([t['n'],t['state']])
 records.append(t)
assert len(records)==run['samples'] and transitions==read('transitions')
assert pos(records[47])==coord(ready['call']['position'])
for line in lines('events','jsonl',run['eventParts']):
 e=json.loads(line);t=records[e['n']-1];q=states[t['state']]
 assert e['train'][0:2]==[t['s'],t['speed']] and e['p']==player(t) and e['calling']==q['calling']
 if e['call']:assert pos(t)==coord(e['call']['position'])
 if e['l']:assert t['liftY']==e['l']['y'] and t['liftDy']==e['l']['dy'] and q['lift']['phase']==e['l']['phase']
def validate(t,q,p):
 n=t['n'];l=q['lift'];z=q['switch'];c=q['call'];s=t['s'];v=t['speed']
 assert q['safety']==dict(active=106,legacyCount=8,vehicles=5,lifts=2,guardFallbacks=0,fallback='',buffers=both)
 assert not any(q['motion'].values()) and not q['cabinFailure'] and q['rig']==[False,False,False,True,True]
 if n<=48:
  assert not q['calling'] and not q['mounted'] and s==home and v==0
  return
 assert c['id']==wagon and c['body']==body and c['live'] and not c['fault'] and not q['block']
 assert c['direction']==1 and home<=s<=high and 0<=v<=1.15
 assert q['calling']==c['calling']
 if q['calling']:
  assert q['ground'] and q['capsule'] and not (q['busy'] or q['mounted'] or q['canBoard'] or q['air'])
  assert q['role']=='m02.ridge-tide' and q['phase']=='walk' and q['layer']=='L0' and math.dist(player(t),center)<=1.36
  assert l['emptyGrant'] and not l['rider'] and l['ports']==both
 assert l['id']==wagon and not l['movingWithPin'] and not z['denied']
 assert not all(l['pins']) and not all(l['gate'])
 for idx in range(2):
  if l['gate'][idx]:assert l['align'][idx] and l['pins'][idx] and not l['gate'][1-idx]
 if l['permit']:assert l['phase']=='dock' and l['pins']==l['gate']==l['align'] and any(l['pins'])
 ds=s-p['s'];dy=t['liftDy'];y=t['liftY'];py=p['liftY'] or 0
 assert 0<=ds<=1.15/60+1e-8 and 0<=dy<=1.2/60+1e-9 and not (ds and dy)
 near(t['travel'],s-home);near(y-py,dy);assert 0<=y<=rise
 assert math.dist(pos(t),pos(p))<.035
 if z['real']['moving'] or z['pending']:
  assert s==2.55 and ds==v==0 and c['arm']=='brake' and not z['real']['occupied'] and not z['authorized']
 if ds>0 or v>0:
  assert l['permit'] and l['custody']=='rail' and l['phase']=='dock' and not l['clamped'] and l['free']
  side='low' if s<=seam else 'high';pins=lowPin if s<=seam else highPin
  assert l['side']==side and l['pins']==l['align']==l['gate']==pins and l['closed']==pins[::-1]
  path='main' if s<=2.55 else 'west';r=z['real']
  assert z['authorized'] and not z['pending'] and not r['moving'] and r['proved'] and z['selected']==r['locked']==r['seated']==path
 if dy>0:
  assert q['calling'] and l['owner']==wagon and l['empty'] and l['deckFit'] and not l['rider'] and l['emptyGrant']
  assert s==seam and v==0 and c['arm']==l['brake']=='brake' and l['phase'] in ('transfer','landing')
  assert l['closed']==both and l['gate']==l['pins']==off and l['boltsClear'] and l['clamped'] and not l['free']
  assert not l['permit'] and l['custody']=='deck' and c['block']=='lift' and z['selected']=='west'
  assert t['liftSteps']==p['liftSteps']+1
  near(t['bodyY'],st['center'][1]+y+.63,.00001);near(t['bodyX'],st['center'][0],.00001);near(t['bodyZ'],st['center'][2],.00001)
 if s>seam:assert y==rise and l['side']=='high' and l['permit']
 if s<high:assert q['calling'] and not q['canBoard'] and not l['rider']
def state(t):return states[t['state']]
def first(pred):return next((t['n']for t in records if pred(t,state(t))),None)
for i,t in enumerate(records):
 try:validate(t,state(t),records[i-1] if i else None)
 except (AssertionError,KeyError,TypeError):
  print('failed at',t,state(t));raise
active=[t for t in records if state(t)['calling']]
moving=[t for t in records if t['liftDy']]
occ=[t['n']for t in active if state(t)['switch']['real']['occupied']]
assert active and moving and occ and active[0]['n']==49
if run['samples']>=5243:
 assert moving[-1]['n']==5181 and len(moving)==3019
 assert first(lambda t,q:q['lift'].get('pins')==highPin)==5198
 assert first(lambda t,q:q['lift'].get('gate')==highPin)==5227
 assert first(lambda t,q:t['n']>5181 and q['lift'].get('free'))==5242
 assert first(lambda t,q:q['lift'].get('side')=='high' and q['lift'].get('permit'))==5243
 assert all(state(t)['lift']['custody']=='deck' and not state(t)['lift']['permit'] for t in records[2114:5242])
 assert all(state(t)['call']['arm']=='brake' and t['speed']==0 and t['s']==seam for t in records[2114:5243])
assert [first(lambda t,q:q['switch'] and q['switch']['stage']==stage)for stage in ('unlock','move','lock')]==[201,203,250]
assert first(lambda t,q:q['switch'] and q['switch']['authorized'] and q['switch']['selected']=='west')==251
assert occ==list(range(344,747))
assert moving[0]['n']==2163 and len(moving)==moving[-1]['liftSteps']
assert all(t['n']==2163+i for i,t in enumerate(moving))
assert [first(lambda t,q:q['lift'].get(k))for k in ['clamped','boltsClear']]==[2130,2161]
near(math.fsum(t['liftDy'] for t in moving),moving[-1]['liftY'])
mutated=[]
if '--mutations' in sys.argv:
 for name,t,target,k,value in [
  ('pin',moving[1],'lift','pins',highPin),('gate',moving[1],'lift','closed',lowPin),
  ('grant',moving[1],'lift','emptyGrant',False),('clamp',moving[1],'lift','clamped',False),
  ('authority',moving[1],'lift','permit',True),('seating',moving[1],'lift','rider',True),
  ('stock',moving[1],'call','body',body+1),('jump',moving[1],None,'bodyY',-2),
  ('buffer',active[5],'safety','buffers',lowPin),('points',records[479],'switch','authorized',False),
  ('retention',moving[1],'lift','owner',None),('earlyBoard',records[150],None,'canBoard',True)
 ]:
  neq=copy.deepcopy(state(t));nt=t.copy()
  if target:neq[target][k]=value
  elif k in t:nt[k]=value
  else:neq[k]=value
  try:validate(nt,neq,records[t['n']-2])
  except AssertionError:mutated.append(name);continue
  raise AssertionError('Verifier failed to detect '+name)
stop=first(lambda t,q:t['n']>48 and not q['calling'])
if '--complete' in sys.argv:
 assert run['completedCapture'] and run['state']=='EMPTY_UP_BOARD_EXIT'
 assert run['ticks']==run['samples']==run['reads']['checked']==run['end']['steps'] and run['reads']['rawHash']==run['ledgerSha256']
 assert stop and records[stop-1]['s']==high and state(records[stop-1])['canBoard']
 assert moving[-1]['liftY']==rise and math.isclose(records[-1]['travel'],high-home,abs_tol=1e-8)
 assert [e['k']for e in marks[4:]]==['stopped','high','boarded','exit']
 a,h,m,x=marks[4:]
 assert not a['calling'] and not a['window'] and a['station']==highName and a['n']==stop
 assert h['canBoard'] and not h['mounted'] and h['l']['pins']==highPin and h['l']['gate']==highPin and h['l']['permit']
 assert m['mounted'] and m['busy'] and m['l']['rider'] and not m['capsule'] and m['n']>stop
 assert x['ground'] and x['capsule'] and not x['busy'] and not x['mounted'] and x['canBoard'] and x['feet']['dry'] and x['feet']['canStand']
 assert all(t['s']==high and t['speed']==0 for t in records[stop-1:])
 assert all(state(t)['ground'] and state(t)['capsule'] and not state(t)['mounted'] for t in records[-48:])
assert run['reads']['low']==run['reads']['high']==106 and run['reads']['legacy']==8 and not run['reads']['firstFallback']
print(json.dumps(dict(status=run['state'],ticks=len(records),requestedAt=48,firstMove=first(lambda t,q:t['s']>home),
 westLock=251,occupied=[occ[0],occ[-1]],seam=first(lambda t,q:t['s']==seam),vertical=[moving[0]['n'],moving[-1]['n'],len(moving)],
 firstHighPermit=first(lambda t,q:q['lift'].get('side')=='high' and q['lift'].get('permit')),stop=stop,travel=records[-1]['travel'],rise=moving[-1]['liftY'],
 lastS=records[-1]['s'],body=body,maxBodyStepM=max(math.dist(pos(p),pos(t))for p,t in zip(records[47:],records[48:])),
 maxDistanceToPlatformM=max(math.dist(player(t),center)for t in active),maxEmptySpeed=max(t['speed']for t in active),
 maxLiftSpeed=max(t['liftV']for t in moving),negativeMutationsDetected=len(mutated),browser='READY_ONLY_NO_TOUCH'),ensure_ascii=False))
