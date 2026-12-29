"""Check the exact stopping point separately from the launcher's overall HOLD."""
from pathlib import Path
from contextlib import redirect_stdout
from io import StringIO
import sys,hashlib,json,runpy
if not __debug__:raise RuntimeError('enable asserts')
here=Path(__file__).resolve().parent
def data(n):return json.loads((here/n).read_bytes())
def digest(n):return hashlib.sha256((here/n).read_bytes()).hexdigest()
limit=data('limit.json')
diag=data('observer-stop.json')
assert diag['status']=='HOLD' and diag['exit']==1 and diag['intentionalLimit'] and not diag['normalClose']
assert digest('limit.py')==diag['scriptSha256'] and digest('limit.json')==diag['limitSha256']
assert "code: 'EACCES'," in diag['logLines'] and diag['at']=='pilot.mjs:78:47'
assert 'append(' in (here/'pilot.mjs').read_text().splitlines()[77]
sys.argv[1:]=['final']
with redirect_stdout(StringIO()):a=runpy.run_path(str(here/'audit.py'))
rs=a['report'];s=a['r'];event=a['ev'][-1]
assert s['status']==diag['status'] and s['exit']==diag['exit'] and s['afterExitIntact']
assert not rs['closed'] and rs['notSameBuildEndToEnd'] and not rs['samePageCoachToUpperBerth']
assert not a['by']('complete') and not a['by']('closed') and event['k']=='prefix'
assert rs['trace']==limit['trace']==event['hash']==s['raw']['frames.jsonl'] and limit['events']==s['raw']['events.jsonl']
assert limit['step']==rs['current']==event['n'] and event['num']==limit['rows']==rs['samples']
assert rs['allOffline'] and not rs['network']['failed'] and rs['network']['responses']==rs['network']['requests']
assert not rs['driverStops'] and not rs['timing']['gapList'] and not rs['timing']['unmatchedSamples']
assert not rs['timing']['all']['solverCountsDiffer']
assert not any(a['hits']('rail/'+k)for k in ('board','lift','exit','auto','stop-tide'))
assert [g['step'] for g in a['by']('go')][-1]==['wait','high',11300]
assert a['by']('storage')[-1]['label']=='empty-rising'
assert all(not x['busy'] and x['ground'] and x['cap'] and x['phase']=='walk' for x in a['ts'] if x['n']>=a['dispatch'])
ts=[x for x in a['ts'] if x.get('call')]
pick=lambda f:next(x for x in ts if f(x))
secure=pick(lambda x:x['lift']=='securing' and x['v']==0 and not any(x['gate']) and x['pins'][0])
cleared=pick(lambda x:x['n']>=secure['n']and not any(x['pins']) and not any(x['gate']))
rise=pick(lambda x:x['dy']>0)
land=pick(lambda x:x['lift']=='landing' and x['aligned'][1] and not x['dy'])
pins=pick(lambda x:x['pins'][1]); gate=pick(lambda x:x['gate'][1])
dock=pick(lambda x:x['lift']=='dock' and x['side']=='high' and x['permit'])
forward=pick(lambda x:x['side']=='high' and x['v']>0)
path=[secure,cleared,rise,land,pins,gate,dock,forward,ts[-1]]
assert all(l['n']<q['n']for l,q in zip(path,path[1:]))
assert all(q['v']==0 and q['arm']==q['brake']=='brake' and abs(q['s']-dock['s'])<.0001 for q in ts if secure['n']<=q['n']<=dock['n'])
assert all(not q['permit']for q in ts if secure['n']<=q['n']<dock['n'])
assert all(q['aligned'][1] and q['gate'][1] and q['pins'][1] and q['permit'] for q in ts if q['n']>=dock['n'])
assert all(a['visible'](q,'stop-tide','rail') and q['grant'] and not a['visible'](q,'board','rail') for q in ts)
assert all(b['s']>=x['s']-.00001 and b['height']>=x['height']-.00001 for x,b in zip(ts,ts[1:]))
assert ts[-1]['s']==limit['s'] and ts[-1]['v']==limit['v'] and not limit['atBerth'] and ts[-1]['section']=='upper'
assert ts[-1]['v']>0 and ts[-1]['s']<131.1 and not ts[-1]['busy']
out=dict(stoppingPoint='upper lift release, still approaching station',launcher=s['status'],notSameBuildEndToEnd=True,
 stages=[{k:t[k]for k in ('n','s','v','height','dy','brake','arm','lift','side','gate','pins','aligned','permit','section','owner')} for t in path],
 fromLowToDeck=round(dock['s']-ts[0]['s'],6),liftHeight=round(dock['height']-secure['height'],6),
 upperTravel=round(ts[-1]['s']-dock['s'],6),stationStillAhead=round(131.100346-ts[-1]['s'],6),
 railSinceDispatch=round(ts[-1]['s']-ts[0]['s'],6),
 simulatedSecondsToRelease=round((dock['n']-a['dispatch'])/60,5),
 extraStepsForPrefix=limit['step']-dock['n'],storeCheckedThrough=a['by']('storage')[-1]['n'])
print(json.dumps(out,indent=2,allow_nan=False))
