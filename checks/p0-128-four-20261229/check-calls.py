"""Keep access-site accounting separate from timed traces."""
from pathlib import Path
from collections import Counter
import json,re,sys,hashlib
assert __debug__
def trace(root,arm,step):
 path=root/('deep'+arm)/'origins.json'
 record=Counter()
 for n,kind,frames,count,places in json.loads(path.read_bytes()):
  assert kind=='castRay'
  if int(n)!=step:continue
  if 'm02-shaft-turnout.ts' not in frames:
   record['yard' if 'm02-transfer' in frames else 'other']+=count
   continue
  assert places==6 and count%6==0 and frames.startswith('cartography/m02-s43-carrier.ts:')
  view="rail-cart.ts:"+{'A':'167','E':'172'}[arm]+">"
  if view in frames:
   if 'rail-hold.ts:' in frames: key='viewDriver'
   elif 'm02-shaft-host.ts:' in frames:key='viewDryOrLayer'
   else:key='viewOther'
  elif 'rail-cart.ts:' in frames:key='stepOrSweep'
  else:key='direct'
  record[key]+=count
 record['tide']=sum(v for k,v in record.items() if k not in ('yard','other'))
 return dict(record)
def audit(root):
 out={}
 for step in [47,48,311,407,491,549]:
  a,e=[trace(root,t,step)for t in ['A','E']]
  for k in ['direct','stepOrSweep','viewDriver','other','yard']:
   assert a.get(k)==e.get(k),(step,k,a,e)
  assert e.get('viewDryOrLayer',0)==0 and a['tide']>e['tide']>0
  out[step]=dict(A=a,E=e,removed=a['tide']-e['tide'])
 return dict(units='Rays at the named native tick. Includes any button press or fixture observation before the next tick.',
  note='Stack labels refer to the original Vite SSR build. Every observed call site on the locked Tide switch emitted six surface origins.',
  sourceChecksums={t:hashlib.sha256((root/('deep'+t)/'origins.json').read_bytes()).hexdigest()for t in ('A','E')},
  bySample=out)
if __name__=='__main__':print(json.dumps(audit(Path(sys.argv[1])),indent=2))
