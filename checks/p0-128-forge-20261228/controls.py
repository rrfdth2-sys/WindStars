"""Mechanism and parity only. Never use overlapping diagnostic runs as speed evidence."""
import sys,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'p0-127-motion-20261228'))
from verify import short,j,sha,digest
assert __debug__
def check(d):
 out,rows=short(d)
 rr=j(d/'result121.json')['rows']
 slices={}
 for name,a,b in [('input',1,48),('signal',56,199),('switch',201,250),('low',252,312),('fault',313,313),('held',314,433)]:
  seq=rr[a-1:b]
  indexes=sum(r['counts'][0] for r in seq)
  slices[name]=[a,b,indexes]
  if name in ('signal','low'):
   assert indexes==(2 if 'VITE_WS_PRIVATE_P0_TIDE_127K'in out['flags'] else 3)*len(seq)
 g=j(d/'barriers.json')
 for row in ['before','after']:assert g[row]['direct']
 return {k:out[k]for k in ['lane','source','driver','reference','quality','stock','protected','buffers','inputs','states','actions','braking','oldSetterCaught','phaseHash','support','queries','direct','builds','cause','flags','rawHash']}|{'slices':slices}
def report(dest,*args):
 runs=[check(p)for p in args]
 for r in runs[1:]:
  for k in ['quality','inputs','states','phaseHash','support','braking','actions','buffers','reference']:assert r[k]==runs[0][k],k
  if r['flags']=={}:
   for k in ['queries','direct','stock','builds','cause','slices']:assert r[k]==runs[0][k]
 print([r['lane']for r in runs],runs[0]['states'])
 dest.write_text(json.dumps(dict(note='Function/counter checks only. All steps. Timings excluded.',runs=runs),indent=1)+'\n')
if __name__=='__main__':report(*map(Path,sys.argv[1:]))
