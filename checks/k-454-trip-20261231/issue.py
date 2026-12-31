"""Submit the next UI action list to an existing live test only after the recorded handoff.
Never read a browser profile. No debugger, game API, saved state or browser control is used here."""
from pathlib import Path
import sys, json, math, os
if not __debug__: raise RuntimeError()
os.umask(0o077)
d=Path(sys.argv[1]).resolve()
index=int(sys.argv[2]);reason=sys.argv[3]
orders=json.loads(sys.argv[4]);assert isinstance(orders,list) and orders
job=d/'touch'
status=json.loads((d/'once.json').read_bytes())
assert status['exclusive'] and status['attempts']==1 and status['exit'] is None
p=json.loads((job/'receipt.json').read_bytes())
assert p['documents']==1 and p['fresh'] and not p['errors'] and not p.get('hold')
log=d/'orders.jsonl';original=log.read_bytes()
assert original.endswith(b'\n')and len(original.splitlines())==index
last=p['events'][-1]
assert last['name']in ('pause','done') and last['index']==index, last['name']
with (job/'frames.jsonl').open('rb')as f:
 f.seek(0,2);f.seek(max(0,f.tell()-24000));r=json.loads(f.read().splitlines()[-1])
assert r['n']>=last['n'] and r['sealed'] and r['high'] and r['hp']==100 and not r['unsafe']
assert all(r['closed']) and all(r['buffers']) and r['guard']==[7784,5,2] and r['solver']==[r['n'],r['n'],0]
def can(k,panel='rail'):return any(a==k and b for a,b,*extra in r[panel])
foot=r['phase']=='walk' and r['ground'] and r['cap'] and not r['busy'] and not r['axis'] and r['stick']
seat=r['phase']=='ride' and r['busy'] and not r['cap'] and not r['stick'] and r['car'][2]==0
c=r['coach']
if reason=='three-legs':
 assert index==1 and last['name']=='pause'and last['why']=='step limit west', last
 assert r['stage']=='docked' and r['seat']=='seated' and not r['cap'] and r['busy']
 assert c['legs']==3 and c['same'] and not c['v'] and c['brake']=='brake' and c['door'] and c['fixed'] and not c['lock']
 assert c['berth']=='platform' and 56.2<c['total']<56.24 and can('stand','yard') and not c['hold'] and not c['blocked']
 assert orders[:11]==json.loads(original.splitlines()[0])[13:]
elif reason=='platform':
 assert foot and c['deck'] and not c['door'] and c['legs']==3
elif reason=='ask':
 assert foot and can('call') and not r['call'] and r['car'][2]==0 and not r['board'] and not r['tide']['fault']
elif reason=='ride':
 assert seat and can('back') and can('forward') and r['tide']['arm']=='brake' and not r['call'] and not r['tide']['fault']
elif reason=='walk':
 assert foot and not r['call'] and r['car'][2]==0 and not r['dialog']
elif reason=='finish':
 assert orders==[['finish']]
elif reason=='paused':
 assert last['name']=='pause'
else:raise ValueError('unexpected boundary')
assert original==log.read_bytes()
with log.open('a')as f:f.write(json.dumps(orders,separators=(',',':'),ensure_ascii=False)+'\n')
print('queued after',reason,'step',r['n'],'index',index+1,'count',len(orders))
