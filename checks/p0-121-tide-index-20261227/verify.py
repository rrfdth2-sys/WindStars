"""Validate both native traces, all 1,550 builds and the offline reconciliation."""
from pathlib import Path
from collections import Counter,defaultdict
import json,math,hashlib,sys
if not __debug__:raise RuntimeError('run without -O')
here=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
def load(n):return json.loads((here/(n+'.json')).read_bytes())
def collect():
 data={k:load(k) for k in ['phases','reconciliation','runs','barriers','geometry','rig','exit']}
 for k in 'AB':
  data[k]=load(k+'-events')
  data[k]['rows']=sum([load(k+'-steps-'+str(n)) for n in [1,2,3]],[])
 return data
def source(d):
 ph=d['phases'];rec=d['reconciliation']
 assert ph['sourceCommit']=='54946666744e73fb7a04f08e4ecc4f8946621537'
 assert ph['webCommit']=='b25f2767f50e8663a9e01b09d70d26a47baa1f9c'
 assert ph['pin']['files']==[854,101,120]
 for k,n,total in [('native',10448,30866),('positive',1806,31096),('estop',433,6990)]:
  f=rec[k];p=ph[k]
  assert n==f['samples']==p['samples']-1
  assert not f['residuals'] and f['modeled']==f['observed']==total==sum(f['totals'].values())==p['trees']==p['last'][1]-p['first'][1]
  assert sum(g['samples'] for g in f['groups'])==n
  acc=Counter()
  for g in f['groups']:
   assert g['unresolved']==0 and g['actual']==sum(g['model'].values())
   acc.update(g['model'])
  assert acc==f['totals']
 g=d['geometry']
 assert len(g['changes'])==21 and g['stepsChecked']==10271 and g['maxPlanarDifferenceM']<8e-6
 assert sum(t['added']==0 and t['dropped']==0 for t in g['changes'])==5
 assert (g['seated']['shared'],g['seated']['changedEachWay'])==(6,3)
 assert g['seated']['cartCell']==[-4,-7] and g['seated']['seatCell']==[-3,-7]
 e=d['exit']['cases']
 assert [y['afterFoot'][1]-y['before'][1] for y in e]==[1,0]
 assert all(y['released'][2]==y['afterFoot'][2]+1 for y in e)
 r=d['rig'];assert r['hz']==60 and len(r['trials'])==7
 t,w,*others=r['trials'];s=t['stats']
 assert (t['lane'],t['side'],t['moving'],t['y'])==('through','high',3019,58.43519482333088)
 assert not any(x['movingWithPin'] for x in r['trials'])
 assert t['stages'][-1][0]==rec['liftStepsMatched']==3129
 for n,phase,opened,closed,pin,clear,clamp,free,permit,moving in t['stages']:
  if moving:assert clear and clamp and not free and not any(pin) and all(closed) and not any(opened)
  if permit:assert n==3129 and opened[1] and pin[1] and free
 for k in ('dock/rest','transfer/rest'):
  f=s[k];assert not f['changed'] and f['steps']==f['index']['lift']==f['zeroPose']==f['writes']/12
 for k in ('transfer/moving','landing/moving'):
  f=s[k];assert f['changed']=={'chock':4*f['steps'],'platform':51*f['steps']} and f['index']['shell']==f['steps']
 assert sum(s[k]['steps'] for k in ('securing/rest','landing/rest'))==107
 assert w['lane']=='withdraw' and w['brake']==69 and w['phase']=='fault' and w['v']==0
 assert abs(w['y']-w['decline']['y']-.68575)<1e-10
 assert [x['lane'] for x in others]==['bar','pin','chock','identity','missing-low-pin']
 for t in others[:-1]:
  assert t['steps']==t['decline']['at']==160 and t['phase']=='fault' and t['v']==0 and t['y']==t['decline']['y']
 assert others[-1]['moving']==0 and others[-1]['side']=='low' and not others[-1]['stages'][0][8]
def boundaries(b):
 assert b['steps']==337
 a,x,y=b['extra'];target=b['oldTarget']
 assert [a['stage'],x['stage'],y['stage']]==['dryRail','before','after']
 assert a['pre']==a['post'] and a['pre'][0]==774 and a['pre'][-1]==0
 assert a['changedCount'] is False and a['changedMethod'] is False
 assert x['direct'] and y['direct'] and x['hit'] is None and y['hit']==target
 for key in ['xyz','delta','half']:assert x[key]==y[key]
 for z in [x,y]:
  assert [b-a for a,b in zip(z['pre'],z['post'])]==[0,1,0,0,0,0,0,0]
 assert y['pre'][0]==x['post'][0]+1==775
 assert not b['clear']['direct'] and b['clear']['hit'] is None
 assert b['before']['direct'] and b['before']['hit'] is None and b['canStand'] is False
 assert b['after']['direct'] and b['after']['hit']==target and b['restored'] is True
 assert b['after']['counts'][0]==b['before']['after'][0]+1==777
 assert b['after']['counts'][3]==b['before']['after'][3]+1
def classify(p,s):
 scope=p['scope']
 if 'm02-lift-through.ts' in s:
  assert p['writes']=={'coSetTranslation':12} and len(set(p['ids']))==12 and not p['changed']
  assert p['request']==[False,False,0] and not p['movers']
  return 'stationaryLift'
 if 'Physics.canStand' in s:
  assert 'waiting (' in s and p['demand']==['intersectionsWithShape',False,False] and p['movers']==['actor']
  return 'stand'
 if 'syncShell' in s:
  assert p['writes']=={'coSetTranslation':1,'coSetRotation':1} and p['changed']==p['ids'] and len(p['changed'])==1
  return 'initialShell' if scope=='pose' else 'movingShell'
 if 'Physics.stream' in s:return 'terrain'
 if p['request'][0]:
  assert len(p['movers'])==257 and p['movers'][0]=='actor' and 'w.step (' in s
  return 'wide'
 if 'm02-s43-carrier' in s:
  assert p['conflict'] in p['movers'] and p['demand']==['intersectionWithShape',False,True]
  return 'pin'
 if 'feet (' in s:
  assert p['demand']==['castRayAndGetNormal',False,False]
  return 'observer'
 assert scope in ('request','intervene') and 'yard.mjs' in s
 return 'fixture'
def metric(rows,calls,a,b):
 rr=rows[a-1:b];size=len(rr);assert size==b-a+1
 counter=[sum(t) for t in zip(*(x['counts'] for x in rr))]
 def rate(n):return round(n*60/size,4)
 def p95(k):return sorted(x[k] for x in rr)[math.ceil(size*.95)-1]/1000
 cpu=sum(x['threadUs'] for x in rr)/1000
 query=rr[-1]['query']-(rows[a-2]['query'] if a>1 else 0)
 kinds=Counter(k for n in range(a,b+1) for k in calls[n])
 assert kinds.total()==counter[0]
 return dict(first=a,last=b,steps=size,simSeconds=round(size/60,6),counts=counter,byTrigger=kinds,
  treesPerSimSec=rate(counter[0]),queriesPerSimSec=rate(counter[1]),railQueries=query,railQueriesPerSimSec=rate(query),
  threadMsPerSimSec=rate(cpu),threadMsPerStep=round(cpu/size,4),threadP95ms=p95('threadUs'),wallP95ms=p95('wallUs'),worldStepP95ms=p95('solveUs'))
def trace(d,k):
 x=d[k];run=d['runs'][k];checks=run['checks'];rows=x['rows']
 assert x['trace'] and x['source']==run['source']==d['phases']['pin']['source'] and run['test']==x['driver']
 assert run['state']==('SHORT_REMOTE_BLOCKED' if k=='A' else 'BARRIERS_REQUIRED')
 assert checks['low']==checks['high']==106 and checks['firstFallback'] is None and not checks['guardReasons']
 assert checks['bufferFailures']==checks['fullTicks']==0 and checks['legacy']==8
 assert checks['clicks']==[[48,'call',False],[48,'call',False],[48,'call',True]]
 assert len(rows)==337==checks['checked']==run['ticks']
 assert x['head']==[1,0,0,0,0,0,0] and x['tail']==[776,414928+2*(k=='B'),48,239+(k=='B'),727,289,337]
 assert len(x['events'])==775
 actions=x['actions'];assert [v[0] for v in actions]==[48,312,313,337]
 assert actions[0][3]==2 and actions[1][5]==d['barriers']['oldTarget']
 assert actions[1][4]==1.15 and actions[1][3]==actions[2][3]==actions[3][3]
 assert actions[2][4]==actions[3][4]==0 and actions[2][5:]==actions[3][5:]
 assert actions[2][5]['reason']=='OBSTACLE' and actions[2][5]['live'] and not actions[2][5]['calling']
 tally=x['head'].copy();byStep=defaultdict(list);events=defaultdict(list);lift=set()
 for idx,(n,serial,j) in enumerate(x['events'],2):
  assert serial==idx and 0<=j<len(x['patterns'])
  p=x['patterns'][j];stack=x['stacks'][p['site']]
  assert 'query.update (src/world/sealed-cells.ts' in stack
  kind=classify(p,stack)
  if kind=='stationaryLift':lift.add(tuple(p['ids']))
  if kind=='movingShell':assert p['ids']==[actions[2][5]['body']]
  if p['scope'] in ['request','intervene']:
   assert n in [48,312]
   n+=1
  byStep[n].append(kind);events[n].append(p)
 assert len(lift)==1
 last=0
 for i,v in enumerate(rows,1):
  assert v['n']==i and v['active']==106 and len(v['proof'])==64
  assert all(v[key]>0 for key in ['threadUs','wallUs','solveUs'])
  assert v['query']>=last;last=v['query']
  if i>=49:assert v['id']==actions[2][5]['body']
  if i>=313:assert v['s']==actions[1][3] and v['v']==0 and v['fault']=='m02.visible.obstruction' and v['arm']=='brake'
  q=v['counts']
  assert all(type(z) is int and z>=0 for z in q)
  assert len(q)==7 and q[0]==len(byStep[i])==q[2]+q[4] and q[5]+q[2]==q[6]==1
  assert q[2]==sum(p['request'][0] for p in events[i]) and q[3]==sum(bool(p['demand']) for p in events[i])
  if 56<=i<=199 or 252<=i<=312:assert byStep[i]==['stand','stationaryLift','movingShell']
  if 203<=i<=250:assert byStep[i]==['stationaryLift','wide']
  if i==202:assert byStep[i]==['stand','stationaryLift','pin']
  if i==251:assert byStep[i]==['stationaryLift']+['terrain']*5
  if i==313:assert byStep[i]==['fixture' if k=='A' else 'stand','stationaryLift','terrain']
  tally=[a+b for a,b in zip(tally,q)]
 assert tally==x['tail']
 ranges={'all':(1,337),'withObserver':(1,24),'station':(25,48),'callAndDrive':(49,312),'requestAndStart':(49,55),'signalMotion':(56,199),'signalBrake':(200,200),'points':(201,250),'wideOnly':(203,250),'proveLow':(251,251),'lowMotion':(252,312),'intervention':(313,313),'faultWait':(314,337)}
 return {key:metric(rows,byStep,*rng) for key,rng in ranges.items()}
def verify(d):
 source(d);boundaries(d['barriers'])
 assert d['runs']['excluded']['ticks']==1 and d['runs']['excluded']['state']=='HOLD'
 for key in ('host','input','source','main'):assert d['runs']['A'][key]==d['runs']['B'][key]
 results={k:trace(d,k) for k in 'AB'}
 for i,(a,b) in enumerate(zip(d['A']['rows'],d['B']['rows']),1):
  for key in set(a)|set(b):
   if key not in ('threadUs','wallUs','solveUs','counts'):assert a.get(key)==b.get(key),(i,key)
  diff=[y-x for x,y in zip(a['counts'],b['counts'])]
  assert diff==([0,2,0,1,0,0,0] if i==313 else [0]*7)
 return dict(decision='HOLD',timing='Shared CPU. Instrumentation in timed simulation. Diagnostic only, no speedup or runtime change.',hz=60,
  counts=['fullIndexes','sealedQueries','stepBuilds','demand','explicitIncludingDemand','deferred','controllers'],
  pairedSteps=337,stateDigest=sha(''.join(r['proof'] for r in d['A']['rows']).encode()),traces=results)
def integrity():
 lines=(here/'SHA256SUMS').read_text().splitlines()
 names=set()
 for line in lines:
  h,n=line.split('  ')
  assert Path(n).name==n and n not in names and sha((here/n).read_bytes())==h,n
  names.add(n)
 assert names=={p.name for p in here.iterdir() if p.is_file() and p.name!='SHA256SUMS'}
 return len(names)
if __name__=='__main__':
 report=verify(collect())
 if sys.argv[1:]==['--report']:print(json.dumps(report,indent=2))
 else:
  assert len(sys.argv)==1 and report==load('measurements')
  print('OK',integrity(),'digests, 1550 tree events, 337 paired states, 7 mechanism cases, 12687 original intervals. HOLD')

