"""Pair adjacent opposite orientations within each ABBA block; include elapsed thread-time samples."""
import json,sys,statistics
from pathlib import Path
assert __debug__ and len(sys.argv)==3,'python3 submit-check.py SUBMIT.json NEW_OUTPUT.json'
raw=json.loads(Path(sys.argv[1]).read_bytes())
assert raw['web']=='21ca3067338376477ff5ee986e548487e6e620011e3cdf1595ff860c894b91a2' and not raw['errors'] and 'SwiftShader' in raw['state']['webgl']
samples=raw['samples'];assert len(samples)==36 and raw['state']['view']==[1280,720]
def med(values):return round(statistics.median(values),4)
paired={}
for phase in ['idle','turn']:
 rows=[s for s in samples if s['phase']==phase];diff=[]
 for i in range(0,len(rows),2):
  a,b=sorted(rows[i:i+2],key=lambda x:x['flag'])
  assert a['flag']=='A' and b['flag']=='B' and a['k']==b['k'] and a['turn']==b['turn']
  assert a['tri']==b['tri'] and a['calls']-b['calls']==1022 and b['cpu']>0 and a['cpu']>0
  diff.append((a,b))
 v=paired[phase]={'pairs':len(diff)}
 for key in ['cpu','submit']:
  A=[a[key] for a,b in diff];B=[b[key] for a,b in diff]
  D=[a-b for a,b in zip(A,B)]
  v[key]=dict(medianA=med(A),medianB=med(B),medianSaved=med(D),positive=sum(d>0 for d in D),p50DifferencePct=round((med(A)-med(B))*100/med(A),2))
  v[key]['byOrder']={k:med([d for d,i in zip(D,range(len(D))) if rows[2*i]['flag']==k]) for k in ('A','B')}
print(json.dumps(paired,indent=1))
raw['paired']=paired
for key in ('hero','pos','angle'):raw['state'].pop(key,None)
with Path(sys.argv[2]).open('x') as f:json.dump(raw,f,indent=1);f.write('\n')
