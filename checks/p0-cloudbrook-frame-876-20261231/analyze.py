"""Recalculate from the archived blank-profile report and launch, alignment and timing receipts."""
import math,hashlib,json
from pathlib import Path
assert __debug__
here=Path(__file__).resolve().parent
def read(name):return json.loads((here/name).read_bytes())
def q(x,f):
 y=sorted(x)
 return y[math.ceil(len(y)*f)-1]if y else None
def stats(x):return {k:round(y,3)for k,y in zip(('sum','p50','p95','max'),(sum(x),q(x,.5),q(x,.95),max(x)))}
report=read('native-cpu-only.json')
raw=(here/'native-cpu-only.json').read_bytes().rstrip(b'\n')
facts=read('measurements.json')
runs=facts['runs']
check=read('checks.json')
assert [x['run']for x in runs]==['A1','B','A2']
assert len({x['state']for x in runs})==len({x['assetSet']for x in runs})==1
assert all(not x['missing']and x['probes']==1 for x in runs)
assert hashlib.sha256(raw).hexdigest()==runs[1]['json']['sha256']==check['io']['sha256']
assert report['status']=='complete' and report['elapsedMs']>=9999.999 and not check['validated']['review']
assert check['lease']['attempts']==1 and not check['lease']['entered']
assert not any(not v for v in check['io']['checks'].values())
assert read('private-readback.json')['verified']['pins']==facts['builds'][2]
frames=report['frames']
game=[f for f in frames if f['phase']=='game']
assert all(f['quality']==2 and not f['adaptive'] and f['resolutionScale']==1 and [f['width'],f['height']]==[844,390]for f in frames)
assert all(f['meterComplete']and f['fixed']==f['steps']==f['railCalls']==f['solverCalls']==f['sweepCalls']==f['planCalls']==6
 and f['buffersOk']and not f['guardFallback']and f['draws']==f['triangles']==0 and f['gpuMs']is None for f in game)
assert all(not f['fixed']and f['draws']is None for f in frames if f['phase']=='atlas')
assert [(r[0],r[2])for r in runs[1]['json']['aligned']]==[(f['i'],f['ownerSteps'])for f in game]
assert sum(x['fixed']for x in frames)==report['stats']['fixed']
assert len(frames)>=38
for f,r in zip(frames[:38],runs[1]['rows'][6:]):
 assert f['i']+7==r[0]
 assert abs(f['xyz'][0]-r[10])<.006 and abs(f['xyz'][1]-r[11])<.006 and abs(f['xyz'][2]-r[12])<.006
 if f['phase']=='game':
  assert [f[k]for k in ('ownerSteps','sceneQueriesTotal','fullIndexesTotal','active','colliders')]==r[3:8]
assert frames[17]['afterTravel']==0 and frames[17]['layer']=='L-1' and report['jumps'][0]['ownerSteps']==127
assert all(not f['input'] for f in frames)
ref=[[i,*state]for i,c,w,*state in runs[0]['rows']]
arms={}
for run in runs:
 assert len(run['rows'])==44 and [[i,*state]for i,c,w,*state in run['rows']]==ref
 assert all(v[13:15]==[1,1]and v[16:]==[100,0,0,0]for v in run['rows'])
 r=run['rows'][6:]
 assert run['jump']['before']==126 and run['jump']['after']==127 and r[-1][3]==253
 arms[run['run']]={'threadMs':stats([x[1]/1000 for x in r]),'callbackWallMs':stats([x[2]/1000 for x in r]),
   'stepMsSumIncludingMapUi':round((sum(x[2]for x in r)+run['jump']['wallUs'])/1000,3),
   'landingCallbackMs':r[17][2]/1000,'peakRssMiB':round(run['peakKiB']/1024,2),'load1m':run['load0'][0]}
stages={k:stats([r[k]for r in game])for k in ('callbackMs','simMs','railMs','worldStepMs','solverMs','sweepMs','planMs','queryMs','renderMs')}
s=check['replay'];series=s['trials'][s['summary']['warmup']:]
delta=[(b['micro']-.5*(a['micro']+c['micro']))/s['summary']['repeats']for a,b,c in series]
assert s['summary']['addedUsP50']==q(delta,.5)and s['summary']['addedUsP95']==q(delta,.95)
result={'decision':'Diagnostic only. No gameplay change or hardware performance claim.',
 'sameStateAndAssets':True,'comparedRows':38,'comparedSteps':216,'atlasPauses':2,'additionalTravelWorldSteps':1,
 'arms':arms,'BWallSumVsA2Percent':round(100*(arms['B']['callbackWallMs']['sum']/arms['A2']['callbackWallMs']['sum']-1),3),
 'BThreadSumVsA2Percent':round(100*(arms['B']['threadMs']['sum']/arms['A2']['threadMs']['sum']-1),3),
 'sampleElapsedMs':report['elapsedMs'],'phaseCounts':{'game':len(game),'atlas':len(frames)-len(game)},
 'sampleSimulatedSeconds':report['stats']['simulatedSeconds'],'simPerWall':round(1000*report['stats']['simulatedSeconds']/report['elapsedMs'],6),
 'frameInput':'Explicit callback timestamps. Browser isTrusted controls not exercised.',
 'stagesCpuOnlyWallMs':stages,'sampleOperations':{k:sum(x[k]for x in game)for k in ('railCalls','planCalls','sweepCalls','solverCalls','queryCount','stepRefreshes','otherRefreshes')},
 'nativeGCEvents':sum(e['type']=='gc'for e in report['events']),'inputReplayCostUsPerRow':stats(delta),
 'mockChecks':len(check['core']['checked']),'filesystemChecks':len(check['io']['checks'])}
print(json.dumps(result,ensure_ascii=False,indent=1))
