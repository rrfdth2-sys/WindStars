"""Export only instrumented readings and integrity anchors, never the stage or game."""
from pathlib import Path
import json,hashlib,sys,re
if not __debug__:raise RuntimeError('do not use -O')
L,C=map(Path,sys.argv[1:])
digest=lambda b:hashlib.sha256(b).hexdigest()
get=lambda f:json.loads(f.read_bytes())
def save(k,x):
 raw=json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n'
 assert not re.search(r'/(?:workspace|home|tmp)/|https?://|Bearer\s|gh[pousr]_|\\Users\\',raw)
 (C/(k+'.json')).write_text(raw,encoding='utf8')
logs={}
for k,p in [('excluded','trace'),('A','baseline'),('B','boundary')]:
 d=L/p
 full=get(d/'complete.local.json')
 y=(d/'yard.mjs').read_bytes();h=(d/'host.ts').read_bytes()
 assert digest(y+h)==full['test']
 log={i:full[i] for i in ('ticks','state','source','test','main')}
 log.update(yard=digest(y),host=digest(h),input=digest((d/'input.json').read_bytes()),receipt=digest((d/'complete.local.json').read_bytes()))
 logs[k]=log
 if k=='excluded':
  assert full['error']=='car is not defined' and full['ticks']==1
  log['error']=full['error'];continue
 log['checks']={i:full['reads'][i] for i in ('checked','low','high','firstFallback','fullTicks','bufferFailures','legacy','clicks','guardReasons')}
 r=get(d/'result121.json')
 assert set(r)==set('source driver trace rows events head tail stacks patterns actions'.split())
 log['raw']=digest((d/'result121.json').read_bytes())
 rows=r.pop('rows')
 save(k+'-events',r)
 for i in range(3):save(k+'-steps-'+str(i+1),rows[120*i:120*(i+1)])
save('runs',logs)
save('barriers',get(L/'boundary'/'barriers.json'))

