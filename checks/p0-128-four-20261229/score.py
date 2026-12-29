"""Compare complete native courses. Timing is diagnostic and never presented as FPS."""
import sys,json,statistics,hashlib,math
from pathlib import Path
assert __debug__
modes=('walk','rider','tide')
def filehash(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def digest(o):return hashlib.sha256(json.dumps(o,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def pair(x):return [round(statistics.median(x),4),round(sorted(x)[math.ceil(len(x)*.95)-1],4)]
def mean(x):return round(statistics.mean(x),4)
def load(root,arm,mode,n,control=None):
 p=root/('n'+arm+'-'+mode+str(n))/'samples.json'
 r=json.loads(p.read_bytes());rows=r['measurements']
 assert r['which']==mode and len(rows)==r['n']=={'walk':144,'rider':352,'tide':576}[mode]
 assert r['n']/60==r['simSeconds'] and r['marks'][0]['n']==48 and r['marks'][-1]['n']==r['n']
 assert all(a[0]==i and a[10]==a[12]and a[14]==106 for i,a in enumerate(rows,1))
 for m in r['marks']:
  assert m['oldKeys']==8 and m['owned']==7784 and m['active']==106 and m['buffers']==[True,True]
  assert m['vehicles']==5 and m['lifts']==2 and m['unobserved']==0 and m['held'] and m['retired']==0
  assert m['bodies']==627
 assert r['marks'][0]['full']-sum(x[12]for x in rows[:48])==1
 assert r['marks'][-1]['full']-sum(x[12]for x in rows)==(1 if mode=='walk'else 4)
 if control is None:control={'walk':0,'tide':168,'rider':72}[mode]
 assert r['marks'][-1]['queries']-sum(x[11]for x in rows)==control
 r['sha']=filehash(p)
 return r
def public(r):
 return dict(fullRouteDigest=r['course'],inputs=r['actions'],solves=r['n'],queries=sum(q[11]for q in r['measurements']),
  updates=sum(q[10]for q in r['measurements']),rebuilds=sum(q[12]for q in r['measurements']),simSeconds=round(r['simSeconds'],6),
  queriesWithControlAndChecks=r['marks'][-1]['queries'],fullIndexesAtEnd=r['marks'][-1]['full'],oldKeys=8,vehicles=5,lifts=2,heldBuffers=2,activeForge=106,ownedForge=7784)
def rowsummary(rows):
 return dict(n=len(rows),solveMs=pair([x[5]for x in rows]),worldStepMs=pair([x[9]for x in rows]),
  tickMs=pair([x[3]for x in rows]),solverCpuMeanMs=mean([x[4]/1000 for x in rows]),
  buildCpuPerTickMs=mean([x[6]/1000 for x in rows]),tickCpuMeanMs=mean([x[2]/1000 for x in rows]),
  tickCpuTotalMs=round(sum(x[2]for x in rows)/1000,3),updates=sum(x[10]for x in rows),queries=sum(x[11]for x in rows))
def rsum(r):
 m=r['marks'][0]
 return dict(privateTraceHash=r['sha'],elapsedSeconds=round(r['elapsed']/1000,4),simPerWall=round(1000*r['simSeconds']/r['elapsed'],5),
    processPeakMiB=round(r['highWaterKiB']/1024,3),rssAtReadyMiB=round(m['resident']/1048576,3),postSettle=rowsummary(r['measurements'][48:]))
def counts(r):
 return [dict(label=m['label'],n=m['n'],total=m['total'],enabled=m['enabled'],solverMasked=m['masked'],forgeActive=m['active'],
   meshes=m['meshes'],triangles=m['triangles']) for m in r['marks']]
def audit(root,arms=('A','D'),runs=(4,5)):
 result=dict(base='63de75b59f15aaf1cebbc80daa60313360e010ab',native='Rapier 0.17.3 via production modules, headless DOM adapter, no WebGL',
  timing='Each pair is median and nearest-rank P95 of wall durations. CPU fields are thread time. No frame rate.',
  setup='One solve per 1/60 s of simulation. Elapsed includes audit marks, excludes loading. Timed samples exclude first 48 solves.',
  courses={})
 for mode in modes:
  runsByArm={t:[load(root,t,mode,i)for i in runs]for t in arms}
  first=runsByArm['A'][0];expected=public(first)
  result['courses'][mode]=dict(shared=expected)
  for arm,rr in runsByArm.items():
   for r in rr:
    assert public(r)==expected
    assert all(a[0:2]==b[0:2]and a[10:13]==b[10:13]and a[14]==b[14]for a,b in zip(r['measurements'],first['measurements']))
    for a,b in zip(r['marks'],first['marks']):
     for k in ('n','label','pos','call','lock','buffers','oldKeys','full','queries','triangles','unobserved','local'):
      assert a.get(k)==b.get(k),(mode,k,a.get(k),b.get(k))
     assert a['total']-b['total']==a['enabled']-b['enabled']==(-1862 if arm=='D'else 0)
    assert counts(r)==counts(rr[0])
   pooled=sum((r['measurements'][48:] for r in rr),[])
   result['courses'][mode][arm]=dict(counts=counts(rr[0]),runs=[rsum(r)for r in rr],pooled=rowsummary(pooled),
     phases={k:rowsummary([x for x in pooled if x[1]==k])for k in sorted({x[1]for x in pooled})})
 return result
if __name__=='__main__':print(json.dumps(audit(Path(sys.argv[1])),indent=2))
