"""Serial route bracket. Each run starts a fresh Linux process and an empty in-memory profile."""
from pathlib import Path
import json,os,subprocess,sys
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
mobile,inp,prior,records,out=[Path(k).resolve()for k in sys.argv[1:6]]
assert json.loads((out/'guard/guard.json').read_bytes())['passed']
jobs=[f'r{i}{role}'for i in range(1,4)for role in ('A','B','C')]+['unit']
for name in jobs:
 dest=out/name
 phase='unit' if name=='unit'else 'B'if name.endswith('B')else'A'
 report=dest/('unit.json' if name=='unit' else 'raw.json')
 if not dest.exists():
  with (out/(name+'.log')).open('x')as f:
   res=subprocess.run(['nice','-n','13','taskset','-c','1,2',sys.executable,'-B',here/'prepare.py',mobile,inp,prior,records,dest,phase],stdout=f,stderr=subprocess.STDOUT)
  if res.returncode:
   print((out/(name+'.log')).read_text()[-1200:],flush=True)
   res.check_returncode()
 data=json.loads(report.read_bytes())
 if name=='unit':
  assert len(data)==11 and all(len(q['groups'])==10 for q in data)
 else:
  assert data['mode']==phase and len(data['frames'])==182 and data['solved']==600
  assert data['inputs']=='2291ab3f967a40d1577eef041bd3b3ce5528b892611971a0f02a47eb4de2482b'
  assert sum(q['direct']for q in data['frames'])==(126 if phase=='B'else 0)
 print('Verified',name,phase,flush=True)
