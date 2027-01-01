"""Offline verification of the 877 contact capture. No game, profile or network required."""
from pathlib import Path
import sys,json,math,hashlib,lzma,base64
from collections import Counter
if not __debug__:raise SystemExit('assertions required')
d=Path(__file__).resolve().parent
def sha(x):return hashlib.sha256(x).hexdigest()
def de(j):return sha(json.dumps(j,sort_keys=True,separators=(',',':')).encode())
def local(k):return json.loads((d/k).read_bytes())
def unpack(folder,r):
 b=lzma.decompress(base64.b64decode(b''.join((folder/k).read_bytes().strip() for k in r['parts']),validate=True))
 assert len(b)==r['bytes'] and sha(b)==r['SHA256']
 a=json.loads(b)
 if 'sha' in r:assert {k:sha(v.encode())for k,v in a.items()}==r['sha']
 return a
content={k:unpack(d,r)for k,r in local('raw.json').items()}
history=local('history.json')
if '--history' in sys.argv:
 prev=Path(sys.argv[sys.argv.index('--history')+1])
 index=json.loads((prev/'raw.json').read_bytes())
 for k,v in history.items():
  original=unpack(prev,index[k])
  assert index[k]['SHA256']==v['raw'] and all(v[a]==de(original[a])for a in ('frames','actions','steps'))
A={k:json.loads(v)for k,v in content['native'].items()}
logs,disconnected=content['diagnostic'],content['failed-wiring']
if '--extract' in sys.argv:
 dest=Path(sys.argv[sys.argv.index('--extract')+1]);dest.mkdir(mode=0o700)
 for tag,items in content.items():
  for rel,string in items.items():
   p=(dest/tag/rel).resolve()
   assert p.is_relative_to(dest.resolve())
   p.parent.mkdir(exist_ok=True,parents=True)
   with p.open('xb')as stream:stream.write(string.encode())
def old(n):return json.loads(disconnected[n])
I=local('identity.json');S=local('dock-source.json');B=local('dock-build.json');F=local('postflight.json')
stock=local('pins.json')['A'];trial=local('pins-dock.json')['B']
assert I['source']==S['stock']==S['reversed']==F['stock']=='94a55e144e25a955e7b8ee03349955dfe90514923c164a205b6e9fb9b6b83735'
assert F['stockWeb']==I['build']['manifest']==stock['observed']=='aa1a9a9b84ff0e7544be667bb69db53a90ce922565bc8abbad2a937077ad07da'
assert S['candidate']==B['source']==F['candidate']=='60324d9f6141d3f3eec49150504e12092735899e57c7536342d22e2b51e68041'
assert B['manifest']==F['candidateWeb']==trial['observed']=='4599d12e3a3eeb3afeca38e49fab5e29e6da3d33bab5d6d58dc8f2110919608f'
assert S['duplicateRejected'] and S['locked']==[103,105] and S['files']==[877,878]
assert F['untouched']==S['unchanged']==869 and F['rollbackApplicable']
assert F['htmlEqualExceptEntry'] and F['css']==I['build']['cssSHA'] and F['unchangedArt']==70
assert F['commonRuntime']==B['runtime']==I['build']['runtime']
assert F['testVerify']=='OK 101 '+B['manifest'] and F['stockVerify']=='OK 101 '+F['stockWeb']
assert sha((d/'dock.patch').read_bytes())==S['patch']
assert sha((d/'live-footing.ts').read_bytes())==S['changed']['src/world/rail-footing.ts'][1]
assert old('live-source.json')['changed']['src/world/rail-footing.ts']==S['changed']['src/world/rail-footing.ts']
for build in [B,old('build.json'),old('live-build.json')]:
 assert build['typecheck'] and build['entries']==101 and build['identicalAssets']==70
 assert build['storage']==30 and build['rejected']==6 and not build['flagsAdded']
for name,patch in [('source.json','footing.patch'),('live-source.json','live.patch')]:
 assert old(name)['patch']==sha(disconnected[patch].encode())
assert 'Cannot find module' in logs['live/stock-straight.log']
assert 'globalThis.__physical is not a function' in logs['linked/b-straight.log']
assert 'mount true' not in logs['linked/hook.log'] and logs['linked/hook.log'].count('mount false true')==3
summary=dict(stock=F['stock'],candidate=F['candidate'],web=F['candidateWeb'],diff=S['patch'],traces={},nativeChecks={})
total=Counter()
entry={'straight':[101],'approach':[114,116],'hop':[176],'join':[],'ground':[]}
def basic(r,p):
 assert r['pin']==p and r['plan']==p['main'] and r['saveUnchanged'] and r['high']
 assert r['settingsProbes']==1 and r['viewport']==[844,390,1] and math.dist(r['spot'],r['restored'])<.08
 assert all(t[0]==i+1 for i,t in enumerate(r['steps']))
 assert r['frames'][-1][1]==len(r['steps'])
 for f in r['frames']:
  assert f[1]==f[2]==f[13] and f[3:9]==[5,2,[True,True],'L0',100,627] and f[14:]==[False,False]
  assert f[10:12]==[sum(l[i] for l in f[12].values()) for i in (0,1)]
 assert all(x[1]=='approach'and x[2]==['KeyW']and x[7] and not x[8]for x in r['steps'][r['start']:r['last']])
 assert r['steps'][-1][7]


for tag,expected in entry.items():
 a=A['live/'+tag+'.json'];q=A['check/'+tag+'-repair.json'];b=A['dock/'+tag+'-repair.json']
 for r,p in [(a,stock),(q,old('pinsB.json')['B']),(b,trial)]:basic(r,p)
 for k in ['steps','actions','frames']:
  assert a[k]==q[k] and de(a[k])==history[tag+'.json'][k],(tag,k)
 assert not q['attempts'] and q['stalled']==a['stalled']
 assert a['webAfter']==I['build']['index'] and b['webAfter']==F['testIndex']
 assert b['registry']==993 and b['sealHook'] and b['dualHook'] and b['seen']
 start,end=b['start'],b['last'];first=expected[0]if expected else end+1
 assert (a['start'],a['last'])==(start,end)
 assert a['spot']==b['spot'] and a['restored']==b['restored'] and a['landingProbeAfter']==b['landingProbeAfter']
 assert b['actions']==[z for z in a['actions']if z[0]<=end] and b['matched']==len(b['actions'])
 assert all(x[:3]==y[:3]and x[10]==y[10]for x,y in zip(a['steps'][:end],b['steps'][:end]))
 assert a['steps'][:first-1]==b['steps'][:first-1]
 assert [f for f in a['frames']if f[1]<first]==[f for f in b['frames']if f[1]<first]
 part=b['steps'][start:end]
 assert len(b['steps'])==end+12 and all(x[7]and not x[8]for x in b['steps'][start:])
 assert not b['stalled']and b['end'][0]>8 and any(x[4]<4.75 for x in part)
 crossing=next(x for x in part if x[4]>8)
 assert all(x[4]>5.30 for x in b['steps'][crossing[0]-1:])
 assert math.dist(b['steps'][end-60][3],b['steps'][end-1][3])>3
 assert [x['n']for x in b['attempts']]==expected
 assert [x[0]for x in b['samples']]==expected
 original=a['steps'][start:end]
 back=0
 for x in reversed(original):
  if x[3]!=original[-1][3]:break
  back+=1
 trace=dict(originalEnd=a['end'][0],repeatedTail=back,stuck=a['stalled'],walkSteps=len(part),
            matchedActions=b['matched'],start=start,end=end,firstBeyond8=crossing[0],atCross=crossing[3:6],
            endXYZ=part[-1][3],sampledLaneEnd=b['end'][0],stillGrounded=len(part),
            fullFrameEquality=a['frames']==b['frames'],stockSteps=len(a['steps']),candidateSteps=len(b['steps']),
            callbacks=len(b['frames']),colliders=sorted(set(f[9]for f in b['frames'])),retries=[])
 if expected:
  assert a['stalled'] and back==dict(straight=106,approach=92,hop=150)[tag]
  assert 4.97<=a['end'][0]<=5.01
  assert Counter(hit[0]for y in original[-20:]for hit in y[-1])=={'m02.s43.west.-1.0.19.0':400}
  s=a['inspection'][0]
  assert s['n']==first and s['head']=='west.-1.0.19.0' and s['count']==20 and s['ground'] and s['was']
  trace.update(originalHead=s['head'],priorDisplacement=s['delta'],inputDisplacement=s['requested'],actualClearance=s['offset'])
  for attempt in b['attempts']:
   v,dt,req,move=map(attempt.get,['v','dt','request','out'])
   assert dt==1/60 and attempt['grounded'] and attempt['ground'] and len(attempt['hits'])==20
   assert math.hypot(*attempt['d'])<s['offset'] and v[1]<=0
   assert math.isclose(math.hypot(*req),math.hypot(v[0],v[2])*dt,abs_tol=1e-10)
   assert abs(req[0]*v[2]-req[2]*v[0])<1e-9 and math.dist(req,move)<1e-6 and req[1]>0
   st=attempt['state'];sw=st['turnout']
   assert st['arm']=='brake'and st['v']==0 and st['occupied'] is False and sw['locked']==sw['seated']=='main'
   assert sw['railProved']and not sw['moving']and not sw['occupied'] and sw['tick']==0
   assert all(z[1]>=0 for z in attempt['near'])
   assert any(z[1]<=2*s['offset']and z[2]>=s['minFloor']and not z[3]for z in attempt['near'])
   trace['retries'].append(dict(step=attempt['n'],contacts=len(attempt['hits']),rise=move[1],length=math.hypot(*move),closest=min(z[1]for z in attempt['near'])))
  side=[x for x in a['steps']if x[1]=='sidestep'];assert len(side)==12
  trace.update(stockSide=side[0][2],stockAfterSide=a['final'][0])
  if tag=='approach':assert side[0][2]==['KeyA']and a['final'][0]<5.1
  else:assert side[0][2]==['KeyD']and a['final'][0]>8
 else:
  assert not a['stalled']and a['end'][0]>8 and a['frames']==b['frames'] and a['steps']==b['steps']
 if tag in ('ground','join','hop'):
  assert b['spot']==A['live/straight.json']['landingProbeAfter']
 if tag=='hop':
  assert any(x[9]=='jump'and not x[7] for x in b['steps'][:start])
  assert b['steps'][start-1][7] and abs(b['steps'][start-1][4]-2.43)<.01
  trace['afterJump']=b['steps'][start-1][3:7]
 total.update(dict(stock=len(a['steps']),candidate=len(b['steps']),matched=end,approach=end-start,callbacks=len(b['frames']),stockCallbacks=len(a['frames']),retries=len(expected),actions=b['matched']))
 summary['traces'][tag]=trace
assert total['stock']==1263 and total['candidate']==1047 and total['retries']==4
summary['total']=dict(total)


T=summary['nativeChecks'];tests=A['guard.json']['tests']
for k in ('guard','pairs','continue'):
 a=A[k+'.json']
 assert a['manifest']==B['manifest'] and a['helper']==S['changed']['src/world/rail-footing.ts'][1] and a['rapier']=='0.17.3'
assert tests['first']['contacts']>=2 and tests['first']['expected']['y']>0
assert len(tests['exceptions'])==24 and all(tests['exceptions'].values())
assert len(tests['late'])==8 and len(tests['atOriginalPoses'])==7
for v in tests['late'].values():assert v['rejected'] and 0<v['toi']<1
for v in tests['atOriginalPoses'].values():assert 0<v['toi']<1 and v['clearance']>=0
s=tests['liveSwitch']
assert s['occupied']['occupied'] and s['blockedAttempt'] and s['rows']==192 and s['only']=={'unlock':2,'move':47,'lock':1,'dock-west':1}
T.update(negatives=len(tests['exceptions']),late=tests['late'],actual=tests['atOriginalPoses'],phases=s['only'],terrain={},earlierMixed={})
for k,v in tests['terrain'].items():
 assert len(v['points'])==80 and v['a']==v['b'] and v['points'][-1][3]
 T['terrain'][k]=dict(same=True,steps=80,first=v['points'][0],last=v['points'][-1],air=sum(not x[3]for x in v['points']))
assert T['terrain']['drop']['air']>0 and T['terrain']['wall']['last'][0]<-.29 and T['terrain']['step']['last'][1]>1.01 and T['terrain']['slope']['last'][1]>1.18
for k,r in A['continue.json']['tests'].items():
 original={p:v for p,v in r.items()if p!='trail'}
 assert original==A['pairs.json']['tests'][k] and r['previous']==history[k+'.json']['raw']
 assert r['risers']==82 and r['moving']==192 and r['ground'] and len(r['labels'])==2
 if k=='approach-inner':assert set(r['planes'])==set(r['labels'])
 trail=r['trail'];move=math.dist(trail[-1]['p'],r['start'])
 assert len(trail)==12 and all(x['ground'] and all(t[1]>=0 for t in x['near'])for x in trail) and move>.80
 T['earlierMixed'][k]=dict(nativeTypes=len(r['planes']),calls=len(r['contacts']),steps=12,prior=math.hypot(*r['prior'].values()),first=math.hypot(*r['d']),net=move,grounded=12,retries=sum(t['retry']for t in trail),leastGap=min(z[1]for t in trail for z in t['near']))
b=(json.dumps(summary,ensure_ascii=False,indent=1)+'\n').encode()
if '--save' in sys.argv:
 with (d/'metrics.json').open('xb')as f:f.write(b)
else:assert b==(d/'metrics.json').read_bytes()
print('PASS captured native scope',summary['total'])
for k,r in summary['traces'].items():print(k,r['originalEnd'],r['sampledLaneEnd'],r['firstBeyond8'],r['fullFrameEquality'])
print('NOT RUN browser / device / global journeys')
