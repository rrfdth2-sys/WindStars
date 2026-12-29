"""Independent timing cuts of the *same* ordered run, with original UI and interlock observations."""
from pathlib import Path
from collections import Counter,defaultdict
from contextlib import redirect_stdout
from io import StringIO
import sys,runpy,json,math
if not __debug__: raise RuntimeError('assertions required')
with redirect_stdout(StringIO()):
 a=runpy.run_path(str(Path(__file__).with_name('audit.py')))
r=a['report'];ts=a['ts'];frames=a['frames'];dispatch=a['dispatch'];inputs=a['inp']
assert r['samePageCoachToDispatch'] and r['tide']['callClicks']==[dispatch]
assert not r['timing']['gapList'] and not r['timing']['unmatchedSamples']
assert not r['timing']['all']['solverCountsDiffer']
assert all(t['diag'] and t['ground'] for t in ts if t['n']<=dispatch)
assert all(t['coach']['id']=='m02.ridge-tide.exchange.car.passenger' for t in a['coach'])
assert len(r['tide']['railBody'])==1
assert all(t['railBody']==r['tide']['railBody'][0] for t in ts)
assert all(not t.get('fault') for t in ts)
assert all(t['buffers']==[1,1] for t in frames)
def rng(seq):return [seq[0]['n'],seq[-1]['n'],len(seq)] if seq else None
def stages(seq,key):
 return [v for v in a['stages'](seq,key) if v[0]]
def dist(key,rows):return a['dist']([v[key] for v in rows])
def rr(k):return [q for q in ts if k(q)]
def has(q,b):return [b,1] in q['rail']
start=next(t for t in ts if t['n']==dispatch)
assert has(start,'call') and start['railText']=='召唤潮汐矿车' and start['ground']
assert start['v']==0 and start['dir']==1 and not start['busy'] and start['cap']
before=rr(lambda t:t['n']<=dispatch)
cue=[t for t in before if '站台中部' in str(t['guide'])]
inhibit=[t for t in before if not has(t,'call') and t['n']>cue[-1]['n']]
ready=[t for t in before if has(t,'call')]
assert all(t['railText']=='等候站稳' and ['call',0] in t['rail'] for t in cue+inhibit)
assert all(t['railText']=='召唤潮汐矿车' for t in ready)
assert cue+inhibit+ready==before
assert not any(t.get('call') or t['busy'] or not t['cap'] for t in before)
assert sum(e.get('button')=='rail/call' and e['event']=='pointerdown' for e in inputs)==1
call=rr(lambda t:t.get('call'))
assert all(has(t,'stop-tide') and not has(t,'call') and not has(t,'board') and not t['busy'] and t['cap'] and t['ground'] for t in call)
assert all(t['grant'] for t in call)
assert all(q['n']>dispatch for q in call)
assert all(not t['yard'] and t['coach']['v']==0 and not t['coach']['door'] for t in ts)
body=r['tide']['railBody'][0]
result=dict(phase=sys.argv[1],trace=r['trace'],unit='[first step, last step, rows] or [p50,p95] by nearest rank, elapsed ms or counts',
 sameBody=body,guideInhibit=rng(cue),stillMoving=rng(inhibit),callReady=rng(ready),uiDispatcher=rng(call),
 emergencyAvailableThroughout=True,grantDuringCall=True,
 stationaryPlayerMaxDelta=round(max(math.dist(t['p'],start['p']) for t in call),7),
 callPoints=stages(call,lambda t:'moving' if t['points']['moving'] else t['points']['locked']),
 physicalIntervals=stages(ts,lambda t:('loaded' if t['phase']=='ride' else 'empty') if t.get('dy') else None),
 blockedBoardRows=sum(bool(t.get('call') or t.get('v') or t.get('dy')) for t in ts),
 observeOnly='No new timers. queryOther is outside World.step and can fall inside any measured frame interval. It is not additive to frame, sim or reads.')
assert all(not has(t,'board') for t in ts if t.get('call') or t.get('v') or t.get('dy'))
if r.get('samePageCoachToLowerDismount'):
 landed=r['tide']['groundedLow']
 after=rr(lambda t:t['n']>=landed)
 assert all(t['ground'] and t['cap'] and not t['busy'] and not t.get('call') and t['v']==0 and t['phase']=='walk' and has(t,'board') for t in after)
 assert all(t['station']=='m02.tide-ledge.b' and t['dir']==-1 and t['arm']=='brake' and t['points']['proved'] and t['points']['seated']==t['points']['locked']=='main' for t in after)
 result.update(afterExit=rng(after),landingDrift=round(max(math.dist(t['p'],after[0]['p'])for t in after),6))
def label(x):
 if not x['active']:return None
 if x['n']<=dispatch:
  if x['anim']=='idle' and has(x,'call') and math.dist(x['p'],start['p'])<.002:return 'waiting-at-call'
  return None
 if x.get('dy'):return 'rise' if x['dy']>0 else 'fall'
 if x.get('call'):
  return 'call-'+x['section']
 if x['phase']=='ride':
  if x['v']<0 and x['side'] in ('high','low'):return 'occupied-'+x['side']
  return 'occupied-rest'
 if x.get('station')=='m02.tide-ledge.b' and not x['busy']:return 'lower-walk'
 return 'boarding-zone'
groups=defaultdict(list)
for left,q in zip(frames,frames[1:]):
 kind=label(q)
 if not kind:continue
 p=q['perf'];other=p['queryOther'];step=p['queryStep']
 assert other>=0 and step>=0 and p['queryOtherCalls']>=0
 assert p['fixed']==p['steps']==p['solverCalls'] and p['pins']
 delta=p['fullIndexes']-left['perf']['fullIndexes']
 assert delta>=0 and other<=p['frame']+.01
 groups[kind].append(dict(p,n=q['n'],simOutsideStep=p['sim']-p['rapier'],
    betweenSimAndRender=p['frame']-p['sim']-p['render'],indexDelta=delta,
    mainOutsideStepAndRender=p['frame']-p['rapier']-p['render']))
def describe(t):
 sums={k:round(sum(z[k] for z in t),4) for k in ('frame','sim','rapier','render','solver','simOutsideStep','betweenSimAndRender','queryStep',
   'queryOther','queryOtherCalls','queryStepCalls','indexDelta','fixed','solverCalls','reads','readMs')}
 metrics=('raf','frame','sim','rapier','solver','simOutsideStep','betweenSimAndRender','mainOutsideStepAndRender','render','queryOther','queryOtherCalls',
   'queryStep','queryStepCalls','indexDelta','reads','readMs','draw','tri','colliders','active','fixed')
 return dict(samples=rng(t),p50p95={k:dist(k,t) for k in metrics},totals=sums,
  queryOtherPctOfFrame=round(100*sums['queryOther']/sums['frame'],3),
  queryOtherCallsPerStep=round(sums['queryOtherCalls']/sums['fixed'],5),
  timesTwoFixed=sum(z['queryOtherCalls']==2*z['fixed'] for z in t),
  deltaEqualsBothCounters=sum(z['indexDelta']==z['queryStepCalls']+z['queryOtherCalls']for z in t),
  observedCalls=dict(sorted(Counter(z['queryOtherCalls'] for z in t).items())),
  sixFixed=sum(z['fixed']==6 for z in t),cameraMoveRows=sum(z['cameraMoves']!=0 or z['cameraHeld']for z in t))
result['intervals']={k:describe(v)for k,v in groups.items()}
result['allSteps']=r['timing']['all']['totals']['fixed']
result['allSolverCalls']=r['timing']['all']['totals']['solverCalls']
print(json.dumps(result,indent=2,ensure_ascii=False,allow_nan=False))
