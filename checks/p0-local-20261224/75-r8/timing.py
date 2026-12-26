"""Run on exported microsecond CSV files. Windows are separated by input, never by cost."""
from pathlib import Path
from datetime import datetime
from statistics import mean
import csv,math,json
assert __debug__
here=Path(__file__).resolve().parent
def read(file):return json.loads((here/file).read_bytes())
labels={'warm':(1,30),'Q':(31,78),'recover':(79,144),'walk':(145,174),'release':(175,186),'east':(187,286),'pooled':(31,286)}
items=['A1','B1','B2','A2']
def load():
 data={}
 for k in items:
  with (here/(k+'.csv')).open() as f:
   data[k]=[{n:v if n in ('action','ground') else int(v) for n,v in row.items()} for row in csv.DictReader(f)]
 return data
def stats(values):
 v=sorted(values);n=len(v)
 return dict(n=n,mean=round(mean(v)/1000,4),p50=v[math.ceil(.5*n)-1]/1000,p95=v[math.ceil(.95*n)-1]/1000,peak=v[-1]/1000)
def evaluate(raw,d,g,order):
 assert list(d)==items and len(order)==4
 end=None
 for i,key in enumerate(items):
  begin,k,finish=order[i].split();assert k==key
  begin,finish=map(datetime.fromisoformat,[begin,finish])
  assert (not end or begin>=end) and finish>begin;end=finish
  a=key[0];r=d[key];samples=raw[key];expected=1182 if a=='A' else 394
  assert r['source']==g[a]['source'] and r['main']==g[a]['main'] and r['throws']==g[a]['eastTrace']
  assert r['ticks']==r['path']['worldSteps']==len(samples)==286 and r['path']['noRescueWarp']
  assert r['buffers']==[True,True] and r['guard']['vehicles']==5 and r['guard']['lifts']==2 and r['guard']['owned']==7784
  assert r['guard']['bodies']==232+expected and r['guard']['dynamics']==18
  assert r['initialCount']==g[a]['initialCount'] and r['nonForge']==g[a]['nonForge']
  assert r['solver']['restored']==r['solver']['steps']==286 and r['solver']['bypass']==0 and r['solver']['indexed']==9580
  assert r['motion']==g[a]['movement'] and r['dock62']['initial']==expected
  assert r['far']['normal'][1]>.92 and 99<r['far']['timeOfImpact']<100.1
  assert abs(r['far']['surfaceY']-r['far']['originY']+r['far']['timeOfImpact'])<1e-10
  assert r['peakRSSKiB']>0 and r['test']==d[a+'1']['test']
  for n,row in enumerate(samples,1):
   assert row['step']==n and row['solves']==1 and row['health']==100 and row['active']<7784
   assert row['revoked']==(0 if n<187 else (426 if a=='A' else 142))
   assert all(row[k]>0 for k in ['cpu_us','sim_us','rail_us','world_us','solve_us'])
   for k in ['step','reads','active','masked','solves','health','ground','action']:
    assert row[k]==raw['A1'][n-1][k],(key,n,k)
  assert samples[30]['action']=='lunge' and samples[173]['ground']=='True'
  assert samples[-1]['full']==117 and samples[-1]['reused']==r['dock62']['reused']
  for k in ['actor','props','gameplay','storage','path','motion','main','throws']:assert r[k]==d['A1'][k],(key,k)
 assert d['A1']['far']==d['A2']['far'] and d['B1']['far']==d['B2']['far']
 assert d['A1']['far']['normal']==d['B1']['far']['normal']
 delta=abs(d['A1']['far']['surfaceY']-d['B1']['far']['surfaceY'])*1000
 assert delta<.5
 def region(name,key):
  lo,hi=labels[name];groups=[(k,raw[k][lo-1:hi]) for k in items if k.startswith(key)]
  table={}
  for term in ['cpu','sim','solve','rail','world','index','pre']:
   seq=[(x[term+'_us'],k,x['step']) for k,rows in groups for x in rows]
   peak=max(seq);table[term]=dict(**stats([x[0] for x in seq]),source=peak[1],at=peak[2])
  if name!='pooled':
   for term in ['cpu','sim']:
    frames=[sum(r[term+'_us'] for r in seq[j:j+6]) for k,seq in groups for j in range(0,len(seq)-5,6)]
    table[term+'6']=stats(frames)
  return table
 table={label:{k:region(label,k) for k in ['A','B',*items]} for label in labels}
 risks=[]
 for label in ['Q','walk','east','pooled']:
  for metric in ['cpu','sim']:
   for value in ['p95','peak']:
    x,y=(table[label][side][metric][value] for side in 'AB')
    if y>x:risks.append([label,metric,value,x,y])
 return dict(unit='ms',quantile='nearest rank',stages=labels,totalSteps=1144,scoredSteps=1024,
   farSurfaceDeltaMM=delta,maxRssMiB={k:round(d[k]['peakRSSKiB']/1024,2) for k in items},
   slower=risks,decision='HOLD' if risks else 'review',timing=table)
def run():return evaluate(load(),read('native.json'),read('geometry.json'),(here/'order.txt').read_text().splitlines())
if __name__=='__main__':print(json.dumps(run(),indent=1))
