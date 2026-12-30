"""Keep numeric native measurements, field-only hashes and guards. No spatial keys or source slices."""
import sys,re,csv,json,hashlib,math,shutil
from pathlib import Path
assert __debug__
p,out=map(lambda x:Path(x).resolve(),sys.argv[1:])
out.mkdir(parents=True,exist_ok=True)
assert p!=out
def load(n):return json.loads((p/n).read_bytes())
def sha(n):return hashlib.sha256((p/n).read_bytes()).hexdigest()
def put(n,val):(out/n).write_text(json.dumps(val,indent=2)+'\n')
def table(n,rows):
 with (out/n).open('w',newline='')as file:
  wr=csv.DictWriter(file,fieldnames=list(rows[0]),lineterminator='\n')
  wr.writeheader();wr.writerows(rows)
def nearest(v):
 a=sorted(v)
 return [a[math.ceil(q*len(a))-1]for q in [.5,.95,1]]
def events(arm):
 out=[];current=None;seen=[]
 for line in (p/(arm+'.log')).read_text().splitlines():
  if line.startswith('@@enter '):
   assert current is None
   current=int(line.split()[1]);seen.append(current)
  elif line.startswith('@@leave '):
   assert current==int(line.split()[1]);current=None
  elif current is not None and ' gc='in line:
   x=dict(re.findall(r'\b([a-z_]+)=([^ ]+)',line))
   out.append(dict(arm=arm,tick=current,collector=x['gc'],pauseMs=float(x['pause']),allocated=int(x['allocated']),
     heap0=int(x['start_object_size']),heap1=int(x['end_object_size']),committed0=int(x['start_memory_size']),committed1=int(x['end_memory_size'])))
 assert current is None and seen==list(range(16,23))
 return out
bake=load('bake.json');check=load('check.json')
assert bake['n']==check['exactRecords']==60
assert (p/'pin').read_bytes().hex()==bake['pin']
assert sha('check.json')=='0ff526fc090e1cba8398265344da56fc04cd27a9802307c6b5f65bf4a956224e'
shutil.copyfile(p/'check.json',out/'check.json')
cells=bake.pop('rows')
table('cells.csv',cells)
ctx=load('private.json')
receipt=dict(base=ctx['profile']['commit'],source=ctx['profile']['source'],flags=ctx['profile']['flags'],assets=ctx['profile']['assetsPin'],
   bake=bake,packDigest=sha('roots.bin'),originalWindow=ctx['frames'],arms={},
   realWeb='NOT RUN',device='NOT RUN',fullWorld='NOT RUN',production='OFF',forcedGC=False)
measure=[];mem=[];gc=[];tiles=[];stats=[];perArm={}
for k in ['A1','B1','B2','A2']:
 assert (p/(k+'.exit')).read_text()=='0\n'
 v=load(k+'.json');assert v['stage']==k and v['proof']==bake['proof']
 assert not v['forcedGC']and v['watch']==check['watch']and not v['misses']
 assert len(v['tiles'])==68 and len(v['frames'])==7 and v['compact']==k.startswith('B')
 assert v['hits']==68*v['compact'] and v['openings']==int(v['compact'])
 logs=events(k);gc+=logs
 group=[]
 for i,f in enumerate(v['frames']):
  t=f['tick'];assert t==16+i
  start=f.pop('start');end=f.pop('end')
  for label,item in [('before',start),('after',end)]:mem.append(dict(arm=k,tick=t,point=label,**item))
  g=[r for r in logs if r['tick']==t]
  allocEstimate=end['heap']-start['heap']+sum(r['heap0']-r['heap1']for r in g)
  peak=max([f['heapObserved']]+[s[z]for z in ['heap0','heap1']for s in g])
  f.update(gc=len(g),gcPauseMs=round(sum(r['pauseMs']for r in g),3),heapEstimate=allocEstimate,heapPeakSeen=peak)
  group.append(f);measure.append(dict(arm=k,**f))
  if i<6:
   ref=ctx['frames'][i];assert f['sorted']==ref['sorted']and f['bytesInScene']==int(ref['gbytes'])and f['triangles']==int(ref['gtriangles'])
 for i,s in enumerate(v['tiles']):tiles.append(dict(arm=k,ordinal=i,**s))
 for label,ids in [('arrival',[16]),('cross',[18,20]),('five',[22]),('route',list(range(16,22)))]:
  values=[s for s in v['tiles']if s['tick']in ids]
  batches=[s for s in group if s['tick']in ids]
  r=dict(arm=k,scope=label,n=len(values))
  for col in ['cpu','wall']:
   r[col+'Us']=round(sum(v[col]for v in batches),3)
   for suffix,val in zip(['50','95','Max'],nearest([s[col]for s in values])):r[col+suffix+'Us']=val
  r['readBytes']=sum(s['bytes']for s in batches)
  r['heapPeakSeen']=max(s['heapPeakSeen']for s in batches)
  r['heapEstimate']=sum(s['heapEstimate']for s in batches)
  r['gcPauseMs']=round(sum(s['gcPauseMs']for s in batches),3)
  stats.append(r)
 for label in ['endRoute','end']:mem.append(dict(arm=k,tick=-1,point=label,**v[label]))
 entry={c:v[c]for c in ['compact','hits','misses','io','bytes','openings','closeCpu','closeWall','watch']}
 entry.update(sha=sha(k+'.json'),gcLog=sha(k+'.log'),calCalls=len(v['cal']),
   clockCpuUs=nearest([r[0]for r in v['cal']]),clockWallUs=nearest([r[1]for r in v['cal']]),
   start=(p/(k+'.start')).read_text().strip(),end=(p/(k+'.end')).read_text().strip(),
   load1m=[float(q.split()[0])for q in (p/(k+'.load')).read_text().splitlines()])
 receipt['arms'][k]=entry;perArm[k]=v
comparisons=[]
for j in ('1','2'):
 a,b=[perArm[q+j]for q in 'AB']
 for x,y in zip(a['tiles'],b['tiles']):
  assert all(x[z]==y[z]for z in ['tick','id','vertices'])
 for x,y in zip(a['frames'],b['frames']):
  assert all(x[z]==y[z]for z in ['tick','made','sorted','bytesInScene','triangles'])
 for scope,source in [('arrival',[16]),('cross',[18,20]),('five',[22]),('route',list(range(16,22)))]:
  x,y=[next(r for r in stats if r['arm']==q+j and r['scope']==scope)for q in 'AB']
  line=dict(pair=j,scope=scope,n=x['n'])
  for key in ['cpu','wall']:
   pairs=[(s,h)for s,h in zip(a['tiles'],b['tiles'])if s['tick']in source]
   line[key+'Wins']=sum(v[key]<u[key] for u,v in pairs)
   for term in ['Us','50Us','95Us','MaxUs']:
    line[key+term+'ChangePct']=round(100*(y[key+term]/x[key+term]-1),5)
  comparisons.append(line)
for file,rows in [('batches.csv',measure),('memory.csv',mem),('gc.csv',gc),('tiles.csv',tiles),('statistics.csv',stats),('pairs.csv',comparisons)]:
 table(file,rows)
put('evidence.json',receipt)
print('Verified',len(measure),'calls',len(tiles),'tile timings',len(gc),'natural GC events. Coordinate-free evidence extracted.')
