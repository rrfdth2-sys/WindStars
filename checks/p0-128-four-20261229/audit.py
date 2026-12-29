"""Collect only native mounting aggregates. All raw fixture bytes stay private."""
import json,statistics,sys,hashlib
from pathlib import Path
C=Path(__file__).resolve().parent
def gather(p):
 assert __debug__
 read=lambda n:json.loads((p/(n+'.json')).read_bytes())
 builds={k:read('web'+k+'/proof')for k in 'AB'}
 contract=json.loads((C/'install-source.json').read_text())
 assert hashlib.sha256((C/'install.patch').read_bytes()).hexdigest()==contract['patch']
 assert builds['A']['sameWeb']==101 and builds['A']['source']==contract['sourceBefore']
 assert builds['B']['source']==contract['sourceAfter'] and builds['B']['flagsAdded']==[contract['flag']]
 assert all(b['typecheck']and b['storage']==30 and b['rejected']==6 and b['identicalAssets']==70 for b in builds.values())
 fixed=read('mountA0')['fixed']
 assert fixed['failures']==0 and fixed['seams']==29 and fixed['active']==fixed['total']==6439
 rows={};stats={}
 for k in 'AB':
  rr=[read('mount'+k+str(i))for i in range(8)]
  assert all(r['source']==builds[k]['source'] and r['variant']=='stock' and r['fixed']==fixed and r['rapier']=='0.17.3'for r in rr)
  rows[k]=[r['startup']for r in rr]
  assert all(r['updates']==(35 if k=='A' else 1)for r in rows[k])
  stats[k]={}
  for key in rows[k][0]:
   x=[r[key]for r in rows[k]]
   stats[k][key]=[round(statistics.median(x),4),max(x)]
 controls={}
 for v in ['listener','off','intercept']:
  r=read('mountB-'+v)
  assert r['source']==builds['B']['source']and r['variant']==v and r['fixed']==fixed and r['startup']['updates']==35
  controls[v]={'updates':35,'sameAsOriginal':True}
 failure=read('mountB-failure')
 assert failure['partialNeverReturned']and failure['sizes']==[177]
 controls['failure']=failure
 return dict(upstream='63de75b59f15aaf1cebbc80daa60313360e010ab',builds=builds,unit='fresh Node process, no world tick or renderer',
  order='AB [controls] BABAABABBABAAB',fields=['median','p95 nearest rank, maximum at n=8'],
  work='sum of resident collider counts at each query update, not native operations',
  stats=stats,fixed=fixed,controls=controls,rows=rows)
if __name__=='__main__':print(json.dumps(gather(Path(sys.argv[1])),indent=2))
