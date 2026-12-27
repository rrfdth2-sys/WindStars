"""Document the retired first observer without using it in any mileage or drawing."""
import json,hashlib,sys
from pathlib import Path
assert __debug__
def openjson(p):return json.loads(p.read_bytes())
def sha(b):return hashlib.sha256(b).hexdigest()
src,out=map(Path,sys.argv[1:3])
m=openjson(src/'complete.local.json');p=openjson(src/'pins.json')
assert m['ticks']==7135 and 'c.receiver' in m['error']
h=hashlib.sha256();n=0
for j,f in enumerate(sorted(src.glob('steps-*.local.jsonl')),1):
 assert f.name==f'steps-{j:03}.local.jsonl'
 b=f.read_bytes();h.update(b)
 for line in b.splitlines():
  n+=1;last=json.loads(line);assert last['n']==last['solves']==n and last['link']['live']
assert n==7134 and last['coach']['receiver'] and last['tide']['button'][:2]==[False,False]
a,b=m['tape'][-2:];assert a['k']=='ready' and b['k']=='requested' and b['calling'] and a['n']==b['n']==n
data=dict(session=m['session67']['id'],started=m['started'],source=m['source'],driver=p['observer']['yard.mjs'],readbackSHA256=sha((src/'complete.local.json').read_bytes()),
  state='OBSERVER_HOLD',includedInJourney=False,rows=n,reported=m['ticks'],rawSha256=h.hexdigest(),lastXYZ=last['p'],beforeRequest=last['tide']['button'],
  action=m['session67']['actions'][-1],accepted=b['calling'],lastComplete=last['n'],failedAfterSolve=m['ticks'],assertion=m['error'].splitlines()[-1].strip(),
  reason='The coach receiver predicate includes !host.busy(). The original Tide call withdraws coach permission. The observer incorrectly required permission to remain available.',
  correction='Keep the original permission reading. Independently check the real receiver crossbar plus both protected physical buffers every step, alongside the docked, closed, unoccupied coach.')
out.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
print(n,h.hexdigest())
