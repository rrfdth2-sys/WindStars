"""Check the real named-stop button after the neutral-coast input, with both arms."""
from score import *
def verify(root):
 def fetch(k):
  p=root/('dock'+k)/'samples.json'
  r=json.loads(p.read_bytes());r['sha']=filehash(p)
  rows=r['measurements'];d=r['details']
  assert r['n']==len(rows)and d['completed'] and d['autoChosen']and d['roll'][1]>0
  assert d['parked']-d['origin']>.1 and abs(d['returned']-d['origin'])<.05 and r['actions'][-1][1]=='exit'
  assert all(y[0]==i and y[10]==y[12]and y[14]==106 for i,y in enumerate(rows,1))
  for j in r['marks']:
   assert j['oldKeys']==8 and j['vehicles']==5 and j['lifts']==2 and j['active']==106 and j['owned']==7784
   assert j['held']and j['retired']==0 and j['unobserved']==0 and j['buffers']==[True,True]
  return r
 a,e=[fetch(k)for k in ('A','E')]
 for name in ('n','course','actions','details','interlocks'):assert a[name]==e[name],name
 assert len(a['marks'])==len(e['marks'])
 for x,y in zip(a['marks'],e['marks']):
  assert {k:v for k,v in x.items()if k not in ('resident','queries')}=={k:v for k,v in y.items()if k not in ('resident','queries')}
 for x,y in zip(a['measurements'],e['measurements']):
  assert x[:2]==y[:2]and x[10]==y[10]and x[12:]==y[12:]and x[11]>=y[11]
 def summary(r):
  return {**rsum(r),**public(r)}
 return dict(base='63de75b59f15aaf1cebbc80daa60313360e010ab',note='Lower platform. Live named stop, keyboard, UI controls and existing fixed steps in native adapter. Independent of free coasting run at the upper station. No renderer.',details=a['details'],
   marks=[dict(n=q['n'],name=q['label'],speed=q['pos'][-1][2],s=q['pos'][-1][1],phase=q['pos'][6],grounded=q['pos'][3],capsule=q['pos'][9]) for q in a['marks']],
   counts=counts(a),interlocks=a['interlocks'],A=summary(a),E=summary(e))
if __name__=='__main__':print(json.dumps(verify(Path(sys.argv[1])),indent=2))
