"""Project local run telemetry to timings, integrity hashes and bounded functional facts.
No source map, world coordinates, live save data or raw handles are exported.
"""
from pathlib import Path
import math,json,sys,hashlib
assert __debug__
def sha(b):return hashlib.sha256(b).hexdigest()
def digest(rows):return sha(''.join(json.dumps(r,sort_keys=True,separators=(',',':'))+'\n' for r in rows).encode())
def read(p):return json.loads(p.read_bytes())
def sample(d):
 meta=read(d/'meta.json');raw=read(d/'complete.local.json');res=read(d/'result121.json')
 clock=read(d/'clock123.json');guard=read(d/'barriers.json')
 assert not meta['code'] and not res['trace'] and raw['state']=='BARRIERS_REQUIRED'
 assert meta['driver']==sha((d/'yard.mjs').read_bytes()) and meta['source']==raw['source']==res['source']
 assert sha((d/'host.ts').read_bytes())=='ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef'
 assert sha((d/'input.json').read_bytes())=='490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6'
 assert raw['probe']['quality']==2 and raw['probe']['rig']==65 and raw['probe']['clips']==28
 assert raw['reads']['clicks']==[[48,'call',False],[48,'call',False],[48,'call',True]]
 assert raw['bootstrap']['authority']=='native-services-only' and not raw['bootstrap']['publicRoute']
 assert raw['bootstrap']['closedPort']=='m02.ridge-link.run.end' and not raw['contacts']
 stock=clock['inventory'];frames=[];body=set();k=0
 data=b''.join(p.read_bytes() for p in sorted(d.glob('steps-*.local.jsonl')))
 steps=list(map(json.loads,data.splitlines()))
 assert len(res['rows'])==len(steps)==337 and clock['simulated']==337/60
 for i,(r,row) in enumerate(zip(res['rows'],steps,strict=True),1):
  assert r['n']==row['steps']==row['n']==row['solves']==row['tide']['n']==i
  assert row['vehicles']==5 and row['lifts']==2 and row['active']==106 and row['buffers']==[True,True]
  assert not row['fallback'] and not row['guardFallbacks'] and not row['perf']['motion']['run']
  assert row['ground']==(i>=4) and row['enabled'] and row['legacyCount']==8
  assert row['air']==(i<4) and not row['climb'] and not row['wall']
  t=row['tide'];call=t['call']
  if call:
   assert call['live'] and call['id']=='m02.ridge-tide.loaded' and call['body']==r['id']
   body.add(call.pop('body'))
  if i==312:assert call['block']=='lower' and t['z']['real']['locked']=='west' and r['v']==1.15 and t['calling']
  if i>=313:assert r['v']==0 and r['fault']=='m02.visible.obstruction' and r['s']==res['rows'][311]['s'] and not t['calling']
  if i==337:assert not t['window']
  time=row.pop('time')
  assert [round(t*1000) for t in time]==[r['wallUs'],r['threadUs'],r['solveUs']]
  n=r['counts'][0]
  cc=clock['clocks'][k:k+n];k+=n
  assert len(cc)==n and all(a in [i-1,i] and b>=0 and c>=0 for a,b,c in cc)
  frames.append([r['wallUs'],r['threadUs'],r['solveUs'],*r['counts'],[[b,c]for _,b,c in cc]])
 assert len(body)==1 and k==len(clock['clocks'])==775
 assert [b-a for a,b in zip(res['head'],res['tail'])]==[775,414930,48,240,727,289,337]
 change,before,after=guard['extra']
 assert not change['changedCount'] and not change['changedMethod'] and change['pre']==change['post']
 assert before['direct'] and not before['hit'] and after['direct'] and after['hit']==guard['oldTarget']
 assert [before['pre'][0],after['pre'][0]]==[774,775]
 assert guard['before']['direct'] and not guard['before']['hit'] and not guard['canStand'] and guard['after']['hit']==guard['oldTarget'] and guard['restored']
 assert [guard['before']['counts'][0],guard['after']['counts'][0]]==[776,777]
 return dict(lane=d.name,on=meta['on'],source=meta['source'],driver=meta['driver'],rawHash=sha(data),stock=stock,quality=raw['probe']['quality'],inputs=digest([row['input']for row in steps]),states=digest(steps),actions=raw['reads']['clicks'],bodyStable=len(body)==1,blocking=[312,1.15,313,0,res['rows'][312]['fault'],res['rows'][312]['s']],guards=[774,775,776,777],load=[meta['loadStart'][0],meta['loadEnd'][0]],frames=frames)
if __name__=='__main__':
 root=Path(sys.argv[1]);tmp=Path(sys.argv[2])
 rows=[sample(root/k) for k in ['A3','B3','B4','A4']]
 assert len({x['states'] for x in rows})==len({x['inputs'] for x in rows})==1
 for x in rows:
  (tmp/(x['lane']+'.json')).write_text(json.dumps(x,separators=(',',':'))+'\n')
