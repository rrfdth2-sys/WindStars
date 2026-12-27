"""Look up an instrumented build or the smallest recorded historical interval.
Historical attribution is an unordered multiset. The files cannot supply
per-build call order or leaf IDs within a historical interval.
"""
import json,io,sys,runpy,contextlib
from pathlib import Path
from collections import Counter
from hashlib import sha256
if not __debug__:raise RuntimeError('run without -O')
base=Path(__file__).resolve().parent
load=lambda k:json.loads((base/(k+'.json')).read_bytes())
def build(native,web):
 sys.argv=['reconcile.py',native,web]
 out=io.StringIO()
 with contextlib.redirect_stdout(out):env=runpy.run_path(str(base/'reconcile.py'))
 assert json.loads(out.getvalue())==load('reconciliation')
 data={}
 for k in ('native','positive','estop'):
  rows=env['native']() if k=='native' else env['web'](k)
  groups=[];step,ordinal=env['phase'][k]['first']
  for n,phase,count,causes in rows:
   assert count==sum(causes.values()) and n-step==(1 if k=='native' else 6)
   if groups and groups[-1][3:]==[phase,dict(causes)]:groups[-1][1]=n
   else:groups.append([step,n,ordinal,phase,dict(causes)])
   step=n;ordinal+=count
  data[k]=groups
 return data
def unpack(key,groups):
 p=load('phases')[key];stride=1 if key=='native' else 6
 step,ordinal=p['first'];allrows=[]
 for start,end,head,phase,causes in groups:
  assert (step,ordinal)==(start,head) and end>start and (end-start)%stride==0
  assert all(isinstance(n,int) and n>0 for n in causes.values())
  count=sum(causes.values())
  while step<end:
   row=dict(after=step,through=step+stride,priorIndex=ordinal,lastIndex=ordinal+count,phase=phase,model=causes)
   step+=stride;ordinal+=count;allrows.append([step,count,causes])
   yield row
 assert [step,ordinal]==p['last'] and len(allrows)==p['samples']-1
 assert sha256(json.dumps(allrows,sort_keys=True,separators=(',',':')).encode()).hexdigest()==load('reconciliation')[key]['digest']
def verify(data):
 return {k:len(list(unpack(k,data[k]))) for k in ('native','positive','estop')}
def find(k,index):
 if k in ('A','B'):
  a=load(k+'-events')
  for n,i,j in a['events']:
   if i==index:
    p=a['patterns'][j]
    return dict(measured=True,scope=p['scope'],eventTick=n,tree=i,pattern=p,stack=a['stacks'][p['site']].split('|'))
 else:
  data=load('intervals');verify(data)
  for row in unpack(k,data[k]):
   if row['priorIndex']<index<=row['lastIndex']:
    return dict(measured='index delta only',order='unavailable within interval',**row)
 raise ValueError('Index outside observed increments')
if __name__=='__main__':
 if len(sys.argv)==4 and sys.argv[1]=='--build':
  data=build(*sys.argv[2:]);verify(data)
  print(json.dumps(data,separators=(',',':')))
 elif len(sys.argv)==3:
  print(json.dumps(find(sys.argv[1],int(sys.argv[2])),indent=2))
 else:print(verify(load('intervals')))
