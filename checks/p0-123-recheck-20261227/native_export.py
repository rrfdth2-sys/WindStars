"""Validate the private full records before exporting timings and anonymous checks only."""
from pathlib import Path
import json,hashlib,sys,math
assert __debug__
P,dest=map(Path,sys.argv[1:])
read=lambda f:json.loads(f.read_bytes())
sha=lambda b:hashlib.sha256(b).hexdigest()
digest=lambda rows:sha(''.join(json.dumps(r,sort_keys=True,separators=(',',':'))+'\n' for r in rows).encode())
def project(lane):
 d=P/lane
 meta=read(d/'meta.json');raw=read(d/'complete.local.json');res=read(d/'result121.json')
 clock=read(d/'clock123.json');guard=read(d/'barriers.json');support=read(d/'support.json')
 assert not meta['code'] and not res['trace'] and raw['state']=='BARRIERS_REQUIRED'
 assert meta['driver']==sha((d/'yard.mjs').read_bytes()) and meta['source']==raw['source']==res['source']
 assert sha((d/'host.ts').read_bytes())=='ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef'
 assert sha((d/'input.json').read_bytes())=='490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6'
 assert raw['probe']['quality']==2 and raw['probe']['rig']==65 and raw['probe']['clips']==28
 assert raw['reads']['clicks']==[[48,'call',False],[48,'call',False],[48,'call',True]]
 assert raw['bootstrap']['authority']=='native-services-only' and not raw['bootstrap']['publicRoute']
 assert raw['bootstrap']['closedPort']=='m02.ridge-link.run.end' and not raw['contacts']
 stock=clock['inventory'];frames=[];body=set();k=0;still=set();phase=[]
 data=b''.join(p.read_bytes() for p in sorted(d.glob('steps-*.local.jsonl')))
 steps=list(map(json.loads,data.splitlines()))
 assert len(res['rows'])==len(steps)==433 and clock['simulated']==433/60
 for i,(r,row) in enumerate(zip(res['rows'],steps,strict=True),1):
  assert r['n']==row['steps']==row['n']==row['solves']==row['tide']['n']==i
  assert row['vehicles']==5 and row['lifts']==2 and row['active']==106 and row['buffers']==[True,True]
  assert not row['fallback'] and not row['guardFallbacks'] and not row['perf']['motion']['run']
  assert not row['perf']['motion']['revokes'] and not row['perf']['motion']['refused'] and not row['perf']['cabin']['failure']
  assert row['ground']==(i>=4) and row['enabled'] and row['legacyCount']==8
  assert row['air']==(i<4) and not row['climb'] and not row['wall']
  t=row['tide'];call=t['call']
  assert not t['mounted'] and not t['busy'] and t['capsule']
  if call:
   assert call['live'] and call['id']=='m02.ridge-tide.loaded' and call['body']==r['id']
   body.add(call.pop('body'))
  if i==312:assert call['block']=='lower' and t['z']['real']['locked']=='west' and r['v']==1.15 and t['calling']
  if i>=313:
   assert r['v']==0 and r['fault']=='m02.visible.obstruction' and r['s']==res['rows'][311]['s'] and not t['calling']
   assert call['reason']=='OBSTACLE' and call['arm']=='brake'
   still.add(tuple(call['position'].values()))
  if i==433:assert not t['window']
  time=row.pop('time')
  assert [round(x*1000) for x in time]==[r['wallUs'],r['threadUs'],r['solveUs']]
  n=r['counts'][0]
  cc=clock['clocks'][k:k+n];k+=n
  assert len(cc)==n and all(a in [i-1,i] and b>=0 and c>=0 for a,b,c in cc)
  frames.append([r['wallUs'],r['threadUs'],r['solveUs'],r['solveCpuUs'],*r['counts'],[[b,c]for _,b,c in cc]])
  phase.append([r['phase'],r['s'],r['v'],r.get('arm'),r.get('fault'),t['calling'],t['mounted']])
 assert len(body)==len(still)==1 and k==len(clock['clocks'])==777
 diff=[b-a for a,b in zip(res['head'],res['tail'])]
 assert diff==[777,814530,50,240,727,383,433]
 change,before,after=guard['extra']
 assert not change['changedCount'] and not change['changedMethod'] and change['pre']==change['post']
 assert before['direct'] and not before['hit'] and after['direct'] and after['hit']==guard['oldTarget']
 assert [before['pre'][0],after['pre'][0]]==[774,775]
 assert guard['before']['direct'] and not guard['before']['hit'] and not guard['canStand'] and guard['after']['hit']==guard['oldTarget'] and guard['restored']
 assert [guard['before']['counts'][0],guard['after']['counts'][0]]==[778,779]
 f=support['foot']
 assert not support['seat'] and support['active']==106 and f['canStand'] and f['dry'] and f['normal']['y']==1 and f['gap']<.02 and not f['capObstruction']
 assert f['support']['enabled'] and not f['support']['sensor']
 return dict(lane=lane,on=meta['on'],source=meta['source'],driver=meta['driver'],rawHash=sha(data),stock=stock,quality=raw['probe']['quality'],inputs=digest([r['input'] for r in steps]),states=digest(steps),oldInputs=digest([r['input'] for r in steps[:337]]),oldStates=digest(steps[:337]),actions=raw['reads']['clicks'],bodyStable=len(body)==1,stoppedPositions=len(still),grounded=sum(r['ground'] for r in steps),rig=[65,28],protected=[5,2,106,2,8],phaseHash=digest(phase),counts=diff,blocking=[312,1.15,313,0,res['rows'][312]['fault'],res['rows'][312]['s']],guards=[774,775,778,779],support=[f['gap'],f['normal']['y'],f['dry'],f['canStand']],load=[meta['loadStart'][0],meta['loadEnd'][0]],start=meta['start'],end=meta['end'],frames=frames)
a,b=map(project,['NA','NB'])
assert b['end']<=a['start']
for key in ['inputs','states','oldInputs','oldStates','phaseHash','actions','blocking','guards','support','counts']:assert a[key]==b[key]
for row in [a,b]:(dest/(row['lane']+'.json')).write_text(json.dumps(row,separators=(',',':'))+'\n')
