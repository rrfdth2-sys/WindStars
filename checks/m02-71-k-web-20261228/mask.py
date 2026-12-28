"""Offline diagnostic of a strict Web state comparison failure.
Run only against the read-only production source and the archived K67 logs.
The archived native records never supply data to a Web callback.
"""
import hashlib,json,math,sys,struct
from pathlib import Path
from observe import load,sha,hashfile,KROOT
assert __debug__
def ranges(A,K):
 intervals=[]
 for a,k in zip(A,K):
  assert a['n']==k['n']
  pair=[a['masked'],k['masked']]
  if intervals and intervals[-1]['masked']==pair:
   intervals[-1]['through']=k['n']
   intervals[-1]['frames']+=1
  else:intervals.append(dict(start=k['n'],through=k['n'],frames=1,masked=pair))
 return intervals
def archived(checks,history,source):
 f=checks/'p0-128-forge-20261228/journey.json'
 assert hashfile(f)=='8a7e41d714d22cce229f69950641adbd7d8e858c9a287a076b62c42679afab05'
 j=load(f);meta=load(history/'meta.json')
 assert j['source']==meta['source']==KROOT and j['driver']==hashfile(history/'yard.mjs')
 assert [7134,'call',True] in j['clicks']
 assert hashfile(history/'perf127.json')=='e6d8b374b994404d65ac889ce517767252dd39703f6c870f51d0e39092c4dda6'
 perf=load(history/'perf127.json')
 assert len(perf['rows'])==j['steps']==27983
 end=perf['stats'][3];assert end['steps']==end['restored']==27983 and end['bypass']==0
 digest=hashlib.sha256()
 for path in sorted(history.glob('steps-*.local.jsonl')):digest.update(path.read_bytes())
 assert digest.hexdigest()==j['rawHash']
 files={'sealed-cells.ts':'95dcb6f92f88a86e00f3708e7f5439bb0253c1d11c46de6f819c2f8cb73987c5',
        'solver-regions.ts':'9ce5fc0ae30b6f565b2e2e32fcc190301419c47f73e2b0d8b185627d0653b376'}
 for name,h in files.items():assert hashfile(source/'src/world'/name)==h
 src=(source/'src/world/solver-regions.ts').read_text()
 for s in ['Math.floor(n/16)','band.radius+12+speed*(3+dt)','cold.delete(h)','stats.masked=handles.length','while(i>0)set(handles[--i],true)']:assert s in src
 patch=(checks/'p0-127-motion-20261228/kinematic.patch').read_text()
 for s in ['cuboid(1.20,.36,.65),tideBody','kinematicPositionBased()', 'tideBody.setNextKinematicTranslation(c)']:assert s in patch
 hits={}
 for part in ['steps-209.local.jsonl','steps-222.local.jsonl']:
  for row in map(json.loads,(history/part).read_bytes().splitlines()):hits[row['n']]=row
 # Estimate, not an observed per-step Web velocity or collider identity.
 # Native and Web hosts both use this 1.20 m/s nominal steady ascent.
 r=math.hypot(1.20,.36,.65)+12+1.2*(3+1/60)
 probes=[]
 for n,boundary in [(10518,16),(11318,32)]:
  pair=[hits[m]['tide']for m in (n-1,n)]
  previous,now=[perf['rows'][m-1][9]for m in (n-1,n)]
  assert previous-now==2
  assert all(v['l']['v']==1.2 and v['l']['dy']==.02 and v['l']['phase']=='transfer' and v['call']['block']=='lift'for v in pair)
  assert pair[-1]['call']['age']==n-7134
  limits=[v['call']['position']['y']+r for v in pair]
  assert limits[0]<boundary<=limits[1]
  probes.append(dict(nativeStep=n,dispatchAge=n-7134,masked=[previous,now],nominalUpperBounds=limits,tileBoundary=boundary,
    motionStep=pair[-1]['l']['movingSteps'],position=pair[-1]['call']['position']))
 result=dict(native='Archived K67 only. Independent reference, never appended to Web.',source=KROOT,sourceChecks=files,
  archivedTrace=j['rawHash'],archivedPerf=hashfile(history/'perf127.json'),nativeCallAfter=7134,nominalRadius=r,
  route='Empty lift, steady 1.2 m/s. Upper bounds use nominal speed. Individual Web mask handles and body velocity per physics step were not captured.',
  nativeEdges=probes)
 return result
def crosscheck(ref,A,K):
 pairs=ranges(A,K)
 a={x['n']:x for x in A};k={x['n']:x for x in K}
 web=[]
 for p in ref['nativeEdges']:
  n=(p['dispatchAge']+150+5)//6*6
  if n not in k:continue
  prior,now=k[n-6],k[n]
  assert [prior['masked'],now['masked']]==p['masked']
  assert a[n-6]['masked']==a[n]['masked']==5918
  assert prior['lift']['movingSteps']<p['motionStep']<=now['lift']['movingSteps']
  assert prior['tide']['age']<p['dispatchAge']<=now['tide']['age']
  web.append(dict(before=n-6,after=n,age=[prior['tide']['age'],now['tide']['age']],movingSteps=[prior['lift']['movingSteps'],now['lift']['movingSteps']],
     bodyY=[prior['tide']['position']['y'],now['tide']['position']['y']],A=a[n]['masked'],K=now['masked']))
 return dict(reference=ref,webEdges=web,maskIntervals=pairs,differentCallbacks=sum(x['frames']for x in pairs if x['masked'][0]!=x['masked'][1]))
if __name__=='__main__':
 checks,history,source,output=map(Path,sys.argv[1:])
 with output.open('x')as f:json.dump(archived(checks,history,source),f,indent=1);f.write('\n')
