"""Offline reconstruction of fixed-only adjacency and measured command counts. No private assets."""
import csv,json,hashlib,itertools,math
from pathlib import Path
assert __debug__
p=Path(__file__).resolve().parent
def get(f):return json.loads((p/f).read_bytes())
def csvrows(f):return list(csv.DictReader((p/f).read_text().splitlines()))
pins=get('pins.json');lease=get('lease.json')
assert pins['decision']=='HOLD / OFF' and pins['GL']=='NOT RUN' and pins['guard']['disposed']
assert lease['attempts']==1 and not lease['exclusive'] and not lease['started'] and lease['exit']==73
for k,v in lease['drivers'].items():assert hashlib.sha256((p/k).read_bytes()).hexdigest()==v
assert lease['web']==pins['build']['raw'] and lease['source']==pins['build']['source']
views=csvrows('stations.csv');per=csvrows('passes.csv')
assert [v['view'] for v in views]==['meadow','edge','east','south','west','return','crystal','pine']
assert all(int(v['grounded'])==int(v['buffers'])==int(v['scale'])==1 and int(v['quality'])==2 for v in views)
assert [int(v['steps'])for v in views]==sorted({int(v['steps'])for v in views})
orders={(a,b):r for a,b,r in get('source-order.json')}
def block(i):
 b=0 if i<294 else 1 if i<546 else 2
 return [b,((i-[0,294,546][b])//[49,42,40][b])%3]
def runs(order):
 # An outside command, a non-fixed slot, section/material change or full packet breaks a run.
 result=[];last=-2;cur=[];key=None
 assert len({s for _,s in order})==len(order)
 for i,s in order+[[10**9,993]]:
  k=block(s) if s<786 else None
  if i!=last+1 or not k or k!=key or len(cur)==16:
   if len(cur)>1:result.append(key+cur)
   cur=[]
  if k:cur.append(s)
  last=i;key=k
 return result
data=get('same-frame.json');same={(r['label'],r['pass']):r for r in data}
assert len(same)==len(data)
def pct(x,f):return sorted(x)[math.ceil(len(x)*f)-1]
def quant(x):return [pct(x,.5),pct(x,.95)]
fault=get('contracts.json')
assert len(fault['cases'])==23 and all(x['off'] for x in fault['cases'])
assert [x['name'] for x in fault['cases'] if x.get('correct')==False]==fault['bad']==['emissiveNoVersion','fogNoVersion']
times={};summary=[]
for view in views:
 name=view['view'];q=[i for i in per if i['view']==name]
 assert len(q)==4
 for k in ['A','B','triangles']:assert sum(int(i[k]) for i in q)==int(view[k])
 shadow=next(v for v in q if v['pass']=='shadow')
 assert int(shadow['root993'])==0
 for v in q:
  phase=v['pass'];order=orders.get((name,phase),[])
  assert len(order)==int(v['root993']) and sum(s<786 for i,s in order)==int(v['static786'])
  expected=runs(order)
  assert len(expected)==int(v['batches']) and sum(len(l)-3 for l in expected)==int(v['saved'])==int(v['A'])-int(v['B'])
  if phase=='shadow':continue
  if (name,phase) not in same:
   assert not int(v['A']);continue
  w=same[name,phase]
  assert [g[1:3]+g[4:] for g in w['runs']]==expected
  a,b,c=w['triplet']
  assert a['label']=='A1' and b['label']=='B' and c['label']=='A2'
  assert a['actual']==b['actual']==c['actual']==w['source'] and a['draw']==c['draw']
  assert a['draw'][1:]==b['draw'][1:] and a['draw'][0]-b['draw'][0]==int(v['saved'])
  sh=int(shadow['A']) if phase=='main' else 0
  assert a['draw'][0]==int(v['A'])+sh and b['draw'][0]==int(v['B'])+sh
  assert a['draw'][1]==int(v['triangles'])+(int(shadow['triangles']) if phase=='main'else 0)
  assert a['counts']==c['counts']==[0]*7
  n=sum(len(g)-2 for g in expected)
  assert b['counts']==[int(v['static786']),n,len(expected),int(v['saved']),sum(2 if len(g)==4 else 16 for g in expected),0,0]
  assert w['scalars']==n*41 and w['f32'][0]==w['f32'][1]
  if w['bench']:
   ts=w['bench'];assert len(ts)==9
   cpu=[[x[0]for x in trip]for trip in ts];wall=[[x[1]for x in trip]for trip in ts]
   def report(v):
    return dict(slower=sum(b>(a+c)/2 for a,b,c in v),A1=quant([x[0]for x in v]),B=quant([x[1]for x in v]),A2=quant([x[2]for x in v]),pairedDelta=quant([b-(a+c)/2 for a,b,c in v]))
   times[name+'.'+phase]=dict(cpuUs=report(cpu),wallUs=report(wall))
 summary.append([name,int(view['A']),int(view['B']),int(view['triangles'])])
assert set(orders)=={(name,phase)for name in ['east','edge']for phase in ['main','mirror']}
assert 0<sum(x[1]<786 for x in orders['edge','main'])<786
assert all(sum(x[1]<786 for x in orders['east',k])==786 for k in ['main','mirror'])
print(json.dumps(dict(status='HOLD / no WebGL or device result',failedMaterialGuards=fault['bad'],summary=summary,
  commands=sum(x['n']for x in data),f32=sum(x['scalars']for x in data),dispatchOnly=times),indent=1))
