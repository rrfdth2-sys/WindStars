"""Extract public telemetry and reproduce comparisons from the stock-route counters."""
import sys,math,csv,hashlib,statistics as st,json
from pathlib import Path
assert __debug__
here=Path(__file__).resolve().parent
baseline=here.parent/'p0-mobile-fixed-20261230'
load=lambda p:json.loads(p.read_bytes())
sha=lambda path:hashlib.sha256(path.read_bytes()).hexdigest()
dump=lambda v:json.dumps(v,indent=1)+'\n'
arms=['A1','B1','B2','A2']
fixed='n steps ground hp all forge mask queries railQueries presentReads full plans changes newKeys reuseKeys hits lookups scans preflight visits activated invalidated bypass deferred restored indexN solveN'.split()
clock='cpu wall ready gc rail railWall guard guardWall solve solveWall maskCPU maskWall planWall index indexWall present presentWall swN swWall swCpu swRun swReady swGC swHeap heapClean'.split()
inner='n fast normal reads raw made allZero flat span hit skipped ranges vis dist axMiss ayMiss activations tSingle tTriple observe region inner'.split()
def write(name,fields,data):
 with (here/name).open('w',newline='')as f:
  w=csv.writer(f,lineterminator='\n');w.writerow(fields)
  for row in data:w.writerow([row.get(k,0)for k in fields])
def read(name,fields):
 with (here/name).open(newline='')as f:
  r=csv.DictReader(f)
  assert r.fieldnames==fields
  return [{k:int(v)for k,v in row.items()}for row in r]
def extract(folder):
 prior=load(baseline/'marks.json')['common']
 meta={'traces':{},'sameAsPrevious':{k:prior[k]for k in ['routeHash','coverageHash','frameFile','cells','registered','plans','step','version']}}
 for tag in [*arms,'detail','replay']:
  d=folder/tag
  p=load(d/'profile.json');t=p['ticks']
  assert p['marks']==prior['marks'] and p['actorCounts']==prior['actorCounts']
  assert all(p[k]==v for k,v in meta['sameAsPrevious'].items()if k!='frameFile')
  assert load(d/'menu.json')==prior['menu']
  assert sha(d/'private-input.json')==prior['frameFile']
  if tag=='A1':positions=[r['xyz']for r in t]
  assert [r['xyz']for r in t]==positions
  assert len(t)==203 and [r['phase']for r in t]==['settle']*30+['surfaceStill']*36+['surfaceWalk']*48+['menu']+['landing']*32+['caveWalk']*56
  for i,x in enumerate(t,1):
   assert x['swN']==1 and x['n']==i and x['t']<=x['swT']<=x['swE']<=x['end']
   assert x['swWall']==x['swE']-x['swT'] and x['wall']==x['end']-x['t']
  sysinfo=load(d/'system.json')
  assert sysinfo['affinity']==[8]
  assert sysinfo['arm']==('tape'if tag=='replay'else tag if tag=='detail' else tag[0])
  host=(d/'host.mjs').read_text()
  assert 'P0_MOTION_ADDRESSES' not in host
  on=tag.startswith('B')
  assert ('"VITE_WS_PRIVATE_P0_SWEEP_PARTIAL":"1"'in host)==on
  assert ('if(partialSweep&&xx>rr)continue;' in host)==on
  stats={k:p[k]for k in ['beforeFirstStepMs','routeMs','routeCPU','maxRSSKiB']}
  if tag in arms:
   meta['traces'][tag]=dict(stats,system=sysinfo,partial=on)
   write('steps-'+tag+'.csv',fixed+clock,t)
  if tag=='detail':
   # The temporary totalCells field is zeroed inside the outer timer.
   # Derive the authoritative count from traversals and the separate captured boxes.
   write('detail.csv',inner,[dict(x['detail'],n=x['n']) for x in t])
 meta['coordinateDigest']=hashlib.sha256(json.dumps(positions,separators=(',',':')).encode()).hexdigest()
 assert sha(folder/'replay/private-sweeps.json')==load(here/'partial.json')['tapeHash']
 (here/'session.json').write_text(dump(meta))
def pick(rows):
 return [r for r in rows if r['n']>30 and r['n']!=115]
def agg(rows,key):
 v=sorted(x[key]for x in rows)
 return [round(num/1000,5)for num in (sum(v),st.mean(v),st.median(v),v[math.ceil(.95*len(v))-1])]
def stats(t):
 clean=[x['swHeap']for x in t if x['heapClean']]
 return dict(n=len(t),heapSamples=len(clean),heapMedian=st.median(clean),heapMean=round(st.mean(clean),1),
  **{k:agg(t,k)for k in 'cpu wall swWall swCpu swRun'.split()},
  **{k:sum(x[k]for x in t)for k in 'ready gc swReady swGC'.split()})
def analyze():
 meta=load(here/'session.json')
 prior=load(baseline/'marks.json')['common']
 assert all(prior[k]==v for k,v in meta['sameAsPrevious'].items())
 with (baseline/'ticks-A1.csv').open()as f:reference=list(csv.DictReader(f))
 inside=read('detail.csv',inner)
 assert len(inside)==203 and len(reference)==203
 for i,(x,r)in enumerate(zip(inside,reference),1):
  assert x['n']==i and x['fast']+x['normal']==int(r['scans'])==627
  assert x['normal']==int(r['preflight']) and x['hit']+x['span']==627
  assert x['raw']==x['made']==x['reads'] and x['reads']>=x['fast']+3*x['normal']
  assert x['ranges']+x['skipped']==x['normal'] and x['vis']==527*x['ranges']
  assert not x['activations']and x['axMiss']+x['ayMiss']<=x['dist']<=x['vis']
 ref=load(here/'partial.json');diff=load(here/'patchcheck.json')
 assert ref['target']==diff['candidate']['src/world/sealed-cells.ts']
 assert sha(here/'partial.patch')==diff['diff']
 assert ref['natural']['pairs']==sum(e['vis']for e in inside)
 assert ref['natural']['measuredRanges']==sum(e['ranges'] for e in pick(inside))
 assert ref['extraChecks']==4755 and ref['reentrant']==[1,12,2]
 assert all(row['thread']>0 and len(row['times'])==5 and abs(row['meanThreadUs']-row['thread']/860)<1e-8 for row in ref['blocks'])
 vec=load(here/'micro.json')
 bound=load(here/'vector-check.json')
 assert vec['candidate']==bound['candidate'] and bound['releaseOnFault']==1 and bound['nestedIsolated']
 for b in vec['blocks']:
  q=b['ticks'];clean=[x[1]for x in q if not x[2]]
  assert len(q)==48 and sorted(clean)[len(clean)//2]==b['heapMedian']
  assert st.median(x[0]for x in q)==b['median'] and sorted(x[0]for x in q)[45]==b['p95']
 assert load(here/'fault.json')['modes']==['original','off','on']
 cases=load(here/'fault.json')['cases']
 assert len(cases)==9 and cases['late'][0]['hit']==6.75 and cases['speed'][0]['predicted']==3
 for name,vals in cases.items():
  if name not in ('target','speed','late'):assert vals[0]['reason']==name and vals[0]['ids']==list(range(4))
 out={'units':'time arrays = sum, mean, median, nearest rank P95 ms. Raw sums ready/gc/swReady/swGC in us. Heap in bytes.',
  'counts':{k:sum(r[k]for r in pick(inside))for k in inner[1:-5]},
  'instrumented':{k:agg(pick(inside),k) for k in inner[-5:]},'arms':{},'pairedPct':{}}
 for tag in arms:
  t=read('steps-'+tag+'.csv',fixed+clock)
  assert len(t)==203
  for r,expected in zip(t,reference):
   for k in fixed:assert int(expected[k])==r[k],(tag,k,r['n'])
   assert r['swN']==1 and r['steps']==r['solveN']==r['restored']==1 and r['ground']==int(r['n']not in [1,2,3,116,117,118]) and r['hp']==100
   assert not r['hits'] and not r['reuseKeys'] and r['indexN']==r['full']
  m=meta['traces'][tag]
  x=out['arms'][tag]=dict(solved=203,simS=round(len(t)/60,6),routeS=round(m['routeMs']/1000,6),cpuS=m['routeCPU']/1e6,
   rate=round(len(t)/60/(m['routeMs']/1000),6),peakMiB=round(m['maxRSSKiB']/1024,2))
  for k,v in [('normal',pick(t)),('surface',t[30:114]),('cave',t[147:]),('landing',t[115:147]),('walk',t[66:114]+t[147:])]:
   x[k]=stats(v)
 for an,bn in [('A1','B1'),('A2','B2')]:
  pair=out['pairedPct'][bn+'Vs'+an]={}
  def rel(a,b):return round((b/a-1)*100,4)if a else None
  for key in ['normal','surface','cave','landing','walk']:
   a,b=[out['arms'][tag][key]for tag in [an,bn]]
   item=pair[key]={k:rel(a[k],b[k])for k in ['heapMedian','heapMean']}
   for f in ['cpu','wall','swWall','swCpu','swRun']:
    for j,q in [(0,'Total'),(2,'Median'),(3,'P95')]:item[f+q]=rel(a[f][j],b[f][j])
 return dump(out)
if __name__=='__main__':
 create=len(sys.argv)==3 and sys.argv[1]=='--extract'
 if create:extract(Path(sys.argv[2]))
 else:assert len(sys.argv)==1
 report=analyze()
 if create:(here/'summary.json').write_text(report)
 else:assert report==(here/'summary.json').read_text()
 print('OK: 812 ABBA steps, 203 diagnostic rows, stock counters, patch and fixtures.')
