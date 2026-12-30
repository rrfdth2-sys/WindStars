"""Remove paths and coordinates. Keep all timed samples, including cold runs and outliers."""
import csv,hashlib,json,math,sys,shutil
from pathlib import Path
assert __debug__
p,out=map(Path,sys.argv[1:])
def get(name):return json.loads((p/(name+'.json')).read_bytes())
def save(name,x):
 (out/(name+'.json')).write_text(json.dumps(x,indent=2)+'\n')
def table(name,t):
 with (out/(name+'.csv')).open('w',newline='')as stream:
  w=csv.DictWriter(stream,fieldnames=list(t[0]),lineterminator='\n')
  w.writeheader();w.writerows(t)
def stats(v):
 a=sorted(v)
 return dict(n=len(a),p50=a[(len(a)-1)//2],p95=a[math.ceil(.95*len(a))-1],maximum=a[-1],total=sum(a))
check=get('check')
assert hashlib.sha256((p/'check.json').read_bytes()).hexdigest()=='975a0c547d57d733c3dccd8df0c9907de72b39106db506e198e1bc85a1638865'
for file in ['check.json','bake.json','profile.json','state.json']:shutil.copyfile(p/file,out/file)
layout=get('layout-private')
save('selection',dict(stencilMetres=1,counts=layout['checks'],bankCells=layout['bankCells'],sampleKeysPublished=False))
a=get('bake')
names=[r['name']for r in a['rows']]
geo={r['name']:r['geometry']for r in a['rows']}
attr={r['name']:r['attributes']for r in a['rows']}
methods=['original','raw','gzip','br']
sequence=[m+'-1'for m in methods]+[m+'-2'for m in reversed(methods)]
items=[];groups=[];memory=[];clocks=[];runs=[]
def pref(meta,r):return {**meta,**r}
def f(s,k):return [r[k]for r in s]
def maximum(s,k):return max(f(s,k))
for runId in sequence:
 r=get(runId)
 meta=dict(method=r['mode'],run=r['run'])
 assert not r['forcedGC'] and r['misses']==0 and r['hits']==(0 if r['mode']=='original'else 50)
 assert len(r['rows'])==50 and len(r['rounds'])==10 and len(r['memory'])==22 and len(r['latency'])==101
 for e in r['rows']:
  tag=e['name']
  if tag=='bank' and e['condition']=='bank':tag='bankMasked'
  geo.setdefault(tag,e['sha']);attr.setdefault(tag,e['vertices']*28)
  assert e['sha']==geo[tag]and e['vertices']*28==attr[tag]
  row=dict(**meta,turn=e['turn'],condition=e['condition'],repeat=e['repeat'],cell=e['name'],geometry=tag,vertices=e['vertices'])
  for k in ['cpu','wall','ioCpu','ioWall','decodeCpu','decodeWall','attachCpu','attachWall']:row[k]=e.get(k,'')
  for m,u in [('Cpu','cpu'),('Wall','wall')]:
   if row['method']!='original':assert abs(sum(row[k+m]for k in ('io','decode','attach'))-row[u])<=2
  items.append(row)
 groups.extend(pref(meta,s)for s in r['rounds'])
 memory.extend(pref(meta,s)for s in r['memory'])
 clocks.extend(dict(**meta,i=i,cpu=v[0],wall=v[1])for i,v in enumerate(r['latency']))
 mem=r['memory'];head=mem[0];tail=mem[-1]
 record=dict(**meta,version=r['node'],hits=r['hits'],misses=r['misses'],load1=r['load'][0],indexCpu=r['catalogCpu'],indexWall=r['catalogWall'])
 for k in ['rss','hwm','heap','external','arrays']:
  record[k+'Start']=head[k];record[k+'Peak']=maximum(mem,k);record[k+'Delta']=maximum(mem,k)-head[k]
 for k in ['switches','major','minor']:record[k]=tail[k]-head[k]
 record.update(gcEvents=sum(f(r['rounds'],'gcEvents')),gcOverlap=sum(f(r['rounds'],'gcWall')))
 runs.append(record)
assert len(items)==400 and len(groups)==80 and len(memory)==176
for name,records in [('samples',items),('rounds',groups),('memory',memory),('clocks',clocks),('processes',runs)]:table(name,records)
metrics=[]
def pair(x):return (x['run'],x['turn'])
base={pair(v):v for v in groups if v['method']=='original'}
paired={}
for m in methods:
 rows=[v for v in items if v['method']==m]
 seq=[v for v in groups if v['method']==m]
 for r in seq:
  x=[a for a in rows if pair(a)==pair(r)]
  assert sorted(f(x,'cell'))==sorted(names)
  assert sum(f(x,'vertices'))*28==r['bytes']
  assert all(e['condition']==r['condition']and e['repeat']==r['repeat']for e in x)
  assert base[pair(r)]['bytes']==r['bytes']
 warm=[r for r in seq if r['repeat']>0]
 paired[m]=dict(n=len(warm),cpuWins=sum(r['cpu']<base[pair(r)]['cpu']for r in warm),wallWins=sum(r['wall']<base[pair(r)]['wall']for r in warm))
 for target,s in [('five',seq),('cell',rows),('bankOnly',[x for x in rows if x['geometry']=='bankMasked'])]:
  for label,pred in [('first',lambda r:r['turn']==0),('firstPerCondition',lambda r:r['repeat']==0),('warm',lambda r:r['repeat']>0),
                     ('warmPlain',lambda r:r['repeat']>0 and r['condition']=='plain'),('warmWithBank',lambda r:r['repeat']>0 and r['condition']=='bank')]:
   selected=list(filter(pred,s))
   if not selected:continue
   fields=['cpu','wall']
   if target=='five':fields+=['disposeCpu','disposeWall']
   elif m!='original':fields+=['ioCpu','ioWall','decodeCpu','decodeWall','attachCpu','attachWall']
   for k in fields:
    metrics.append(dict(method=m,scope=target,cohort=label,ns=k,**stats(f(selected,k))))
table('metrics',metrics)
result=dict(order=sequence,rows=len(items),rounds=len(groups),clockPairs=len(clocks),sourceHashes=geo,linkBytes=attr,pairedWarm=paired,
 mode='Linux local field-only procedure. One main thread clock, wall clock and memory snapshots. No explicit GC, no cache flush.',
 status='HOLD full-map, five-cell feasibility only',candidateOff=True,android=False,web=False,apkProduced=False,coreChanged=False)
save('decision',result)
print('sizes',len(items),len(groups),'paired',paired)
for m in methods:
 for scope in ['five','cell','bankOnly']:
  print(m,scope,[(r['ns'],*[round(r[k]/1e6,3)for k in ('p50','p95','maximum')])for r in metrics if r['method']==m and r['scope']==scope and r['cohort']=='warm'and r['ns']in ('cpu','wall')])
