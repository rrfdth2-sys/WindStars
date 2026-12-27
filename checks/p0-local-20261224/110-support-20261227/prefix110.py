"""Matched runs before injection. Use the actual observations, never insert synthetic measurements."""
from audit110 import read,reread,timing,emit,H
from pathlib import Path
import sys
L=Path(sys.argv[1])
out={}
for name in sys.argv[2:]:
 A,x,aa=reread(L,name+'-A');B,y,bb=reread(L,name+'-B')
 assert x['fault110']['tick']==y['fault110']['tick'] and x['details110']==y['details110']
 n=x['fault110']['tick']-1
 a,b=A[:n],B[:n]
 assert len(a)==len(b)==n
 assert all(all(row[k]==base[k] for k in row if k not in ('reads','ms','qp','support','h110')) for row,base in zip(a,b))
 inside=[i for i,(rx,ry) in enumerate(zip(a,b)) if rx['h110'][0]!=ry['h110'][0]]
 assert all(a[i]['h110']==[12,2,0,12,0,0] and b[i]['h110']==[0,2,0,0,0,0] for i in inside)
 assert all(a[i]['h110']==b[i]['h110'] for i in set(range(n))-set(inside))
 assert len(inside)==y['fault110']['priorOmitted']//12
 window=[a[i]['label'] for i in inside]
 data={'order':'BA','beforeTick':n+1,'excludesIncident':True,'sameInputsBodyAndWheels':True,'byLeg':{k:window.count(k) for k in sorted(set(window))}}
 for v,rows,r in [('A',a,aa),('B',b,bb)]:
  data[v]={'observations':r['readings'],'all':timing(rows),'window':timing([rows[i] for i in inside])}
  print(name,v,n,len(inside),[data[v][k][f]['p95'] for k in ('all','window') for f in ('total','solver','readMs')])
 assert data['A']['all']['queries']-data['B']['all']['queries']==len(inside)*11-1
 assert data['A']['window']['queries']-data['B']['window']['queries']==len(inside)*11
 assert data['A']['all']['bodies']==data['B']['all']['bodies']
 out[name]=data
emit('before-events',out)

