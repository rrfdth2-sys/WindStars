"""Verify full private SSR records before writing anonymous, aggregate evidence."""
import json,sys,hashlib,math
from pathlib import Path
from run import sha,j
assert __debug__
def digest(x):
 return sha(json.dumps(x,sort_keys=True,separators=(',',':')).encode())
def stats(us):
 a=sorted(us)
 return [round(x/1000,3) for x in (a[math.ceil(len(a)*.50)-1],a[math.ceil(len(a)*.95)-1],sum(a)/len(a))]
def summary(rows):
 # [sim CPU, wall, World.step CPU, wall, UI CPU, wall, sim scene, direct, builds, UI scene, direct, builds, roster, dormant]
 return dict(n=len(rows),sim=stats([r[0] for r in rows]),simWall=stats([r[1] for r in rows]),
             worldStep=stats([r[2] for r in rows]),UI=stats([r[4] for r in rows]),UIwall=stats([r[5] for r in rows]),
             simPlusUI=stats([r[0]+r[4] for r in rows]),work=[sum(a) for a in list(zip(*rows))[6:12]],
             masked=[min(r[13] for r in rows),max(r[13] for r in rows)])
def load(d):
 meta=j(d/'meta.json');raw=j(d/'complete.local.json');clock=j(d/'clock123.json');perf=j(d/'perf127.json')
 assert not meta['code'] and meta['source']==raw['source'] and meta['driver']==sha((d/'yard.mjs').read_bytes())
 assert sha((d/'host.ts').read_bytes())=='ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef'
 assert sha((d/'input.json').read_bytes())=='490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6'
 assert raw['probe']['quality']==2 and raw['probe']['rig']==65 and raw['probe']['clips']==28
 assert raw['bootstrap']['authority']=='native-services-only' and not raw['bootstrap']['publicRoute']
 assert raw['bootstrap']['closedPort']=='m02.ridge-link.run.end' and not raw['contacts']
 data=b''.join(p.read_bytes() for p in sorted(d.glob('steps-*.local.jsonl')))
 steps=list(map(json.loads,data.splitlines()))
 assert len(steps)==raw['ticks']==len(perf['rows']) and clock['simulated']==len(steps)/60
 for i,row in enumerate(steps,1):
  assert row['steps']==row['n']==row['solves']==row['tide']['n']==i
  assert row['vehicles']==5 and row['lifts']==2 and row['active']==106 and row['buffers']==[True,True]
  assert not row['fallback'] and not row['guardFallbacks'] and not row['perf']['cabin']['failure']
  assert row['legacyCount']==8
 sealed,local,guard,solver,dock=perf['stats']
 assert sealed['steps']==local['steps']==solver['steps']==len(steps) and not sealed['fallback'] and not guard['fallbacks']
 assert solver['restored']==len(steps) and not solver['bypass']
 assert len(clock['clocks'])==sealed['fullIndexes']-1==local['stepBuilds']+local['explicit']
 result=dict(lane=d.name,source=meta['source'],driver=meta['driver'],reference=meta['reference'],quality=raw['probe']['quality'],
     stock=clock['inventory'],protected=[sealed['active'],sealed['total']],buffers=sealed['buffers'],inputs=digest([r['input'] for r in steps]),
     rawHash=sha(data),flags=meta['flags'],queries=sealed['queries'],direct=perf['narrow'],builds=len(clock['clocks']),
     cause=[local['stepBuilds'],local['explicit'],local['demand'],local['deferred']],indexCPU=stats([c[2] for c in clock['clocks']]),
     indexWall=stats([c[1] for c in clock['clocks']]),indexCpuTotalMs=sum(c[2] for c in clock['clocks'])/1000,
     durationS=round(meta['end']-meta['start'],3),start=meta['start'],end=meta['end'])
 return result,steps,raw,perf['rows']
def short(d):
 out,steps,raw,perf=load(d)
 res=j(d/'result121.json');guard=j(d/'barriers.json');support=j(d/'support.json')
 assert raw['state']=='BARRIERS_REQUIRED' and not res['trace'] and res['source']==out['source']
 kinematic=out['flags'].get('VITE_WS_PRIVATE_P0_TIDE_127K')=='1'
 forge=out['flags'].get('VITE_WS_PRIVATE_P0_FORGE_128')=='1'
 assert out['protected']==[106,5069 if forge else 7784]
 builds=572 if kinematic else 777
 assert len(steps)==len(res['rows'])==433 and out['builds']==builds
 assert raw['reads']['clicks']==[[48,'call',False],[48,'call',False],[48,'call',True]]
 rows=[];still=set();body=set();phase=[]
 for i,(r,row,p) in enumerate(zip(res['rows'],steps,perf,strict=True),1):
  assert r['n']==i and not row['perf']['motion']['run'] and not row['perf']['motion']['revokes'] and not row['perf']['motion']['refused']
  assert row['ground']==(i>=4) and row['enabled'] and row['air']==(i<4) and not row['climb'] and not row['wall']
  t=row['tide'];call=t['call']
  assert not t['mounted'] and not t['busy'] and t['capsule']
  if call:
   assert call['live'] and call['id']=='m02.ridge-tide.loaded' and call['body']==r['id']
   body.add(call['body'])
  if i==312:assert call['block']=='lower' and t['z']['real']['locked']=='west' and r['v']==1.15 and t['calling']
  if i>=313:
   assert r['v']==0 and r['fault']=='m02.visible.obstruction' and r['s']==res['rows'][311]['s'] and not t['calling']
   assert call['reason']=='OBSTACLE' and call['arm']=='brake'
   still.add(tuple(call['position'].values()))
  if i==433:assert not t['window']
  time=row.pop('time');row.pop('fullIndexes')
  assert [round(x*1000) for x in time]==[r['wallUs'],r['threadUs'],r['solveUs']]
  rows.append([r['threadUs'],r['wallUs'],r['solveCpuUs'],r['solveUs'],*p])
  phase.append([r['phase'],r['s'],r['v'],r.get('arm'),r.get('fault'),t['calling'],t['mounted']])
 assert len(body)==len(still)==1
 assert [b-a for a,b in zip(res['head'],res['tail'])]==[builds,out['queries'],out['cause'][0],out['cause'][2],out['cause'][1],out['cause'][3],433]
 change,before,after=guard['extra']
 assert not change['changedCount'] and not change['changedMethod'] and change['pre']==change['post']
 assert before['direct'] and not before['hit'] and after['direct'] and after['hit']==guard['oldTarget']
 assert [before['pre'][0],after['pre'][0]]==[builds-3,builds-2]
 assert guard['before']['direct'] and not guard['before']['hit'] and not guard['canStand'] and guard['after']['hit']==guard['oldTarget'] and guard['restored']
 assert [guard['before']['counts'][0],guard['after']['counts'][0]]==[builds+1,builds+2]
 f=support['foot']
 assert not support['seat'] and support['active']==106 and f['canStand'] and f['dry'] and f['normal']['y']==1 and f['gap']<.02 and not f['capObstruction']
 assert f['support']['enabled'] and not f['support']['sensor']
 out.update(states=digest(steps),phaseHash=digest(phase),support=digest(support),actions=raw['reads']['clicks'],braking=[312,1.15,313,0,r['s'],120],
            oldSetterCaught=[builds-2,builds+2],all=summary(rows),dispatch=summary(rows[48:312]),hold=summary(rows[313:]))
 return out,rows
def export(dest,dirs):
 a=[short(d) for d in dirs]
 first=a[0][0]
 for i,(o,rows) in enumerate(a):
  if i:assert a[i-1][0]['end']<=o['start']
  for k in ['inputs','states','phaseHash','support','actions','braking','quality','buffers','reference']:assert first[k]==o[k],k
 variants={}
 for o,rows in a:variants.setdefault(o['source']+('/off' if not o['flags'] and o['source']!=first['source'] else ''),[]).append((o,rows))
 result={}
 for k,v in variants.items():
  assert all((o['driver'],o['stock'],o['queries'],o['direct'],o['builds'])==(v[0][0]['driver'],v[0][0]['stock'],v[0][0]['queries'],v[0][0]['direct'],v[0][0]['builds']) for o,_ in v)
  result[k]={label:summary([r for _,rows in v for r in rows[i:t]]) for label,i,t in [('all',0,433),('dispatch',48,312),('hold',313,433)]}
  print([o['lane'] for o,_ in v],k[:7],{label:[x['sim'],x['simPlusUI']] for label,x in result[k].items()})
 dest.write_text(json.dumps(dict(units='ms. P50 P95 arithmetic mean. Nearest rank. Work = sim scene/direct/index then UI scene/direct/index.',runs=[o for o,_ in a],pooled=result),indent=1)+'\n')
if __name__=='__main__':export(Path(sys.argv[1]),list(map(Path,sys.argv[2:])))
