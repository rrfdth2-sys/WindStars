"""Validate the real M02-65 extra dwell and the exact two-owner terrain windows.
The stream wrapper in hold.py checks membership on every actual stream call."""
from pathlib import Path
import sys,json,hashlib,math,collections
import driver
from verify import load,j,digest,sha,summary
assert __debug__
FIRST=10370
LAST=10729
END=21257
def run_one(d):
 out,s,r,perf=load(d)
 y=j(d/'terrain.local.json')
 assert [v['n']for v in r['marks']]==[n+360 for n in (10369,15467,15469,18598,18608,20591,20603,20653,20654,20655,20805,20817,20849,20897)]
 assert len(s)==END and r['state']=='EMPTY_UP_LOADED_DOWN_EXIT' and not r['pauses']
 assert r['reads']['checked']==END and not r['reads']['bufferFailures']
 assert r['end']['saves']==2 and r['end']['climbTicks']==0 and r['end']['airTicks']==3
 assert r['reads']['clicks']==[[48,'call',True],[10331,'board',False],[15829,'lift',False],[20963,'main',False],[21013,'auto',False],[21014,'low',False],[21177,'exit',False]]
 assert r['downSHA']==sha((d/'down65.mjs').read_bytes())=='e69c9ed081473e81f15b064866d0d1803be71b04d0a8fc86e59d85b8654930e8'
 assert y['start']==FIRST-1 and y['finished'][1:]==[None,None,9]
 assert [v[0] for v in y['samples']]==list(range(FIRST,LAST+1))
 new='VITE_WS_PRIVATE_P0_RIDER_131' in out['flags']
 snapshots=y['samples']
 assert all(a[2:]==snapshots[0][2:]for a in snapshots)
 _,_,center,rail,carrier,size,world,hero,body=snapshots[0]
 assert center=='-3,-7' and rail is None
 assert math.floor(hero[0]/32)==-3 and math.floor(hero[2]/32)==-7
 assert [math.floor(body[q]/32)for q in 'xz']==[-4,-7]
 assert carrier==([-4,-7] if new else None) and size==(12 if new else 9)
 events=[e for e in y['changed'] if FIRST-1<=e[0]<LAST]
 assert len(events)==(0 if new else 720)
 if not new:
  assert collections.Counter(v[0]for v in events)==collections.Counter({n:2 for n in range(FIRST-1,LAST)})
  for i,(n,before,after,delta)in enumerate(events):
   assert before[1:]==after[1:]==[None,None,9] and delta==1
   assert [before[0],after[0]]==(['-3,-7','-4,-7']if i%2==0 else ['-4,-7','-3,-7'])
 post=(d/'post.local.jsonl').read_bytes()
 trail=list(map(json.loads,post.splitlines()))
 assert len(trail)==10528 and all(v['n']==n and v['live'] for n,v in enumerate(trail,LAST+1))
 gap=max(v['seatError']or 0 for v in trail)
 assert gap<.0001
 edges=y['switchEdges']
 assert [e[0]for e in edges]==[20403,20404,20405,20406,20407,20806,20807,20808,20809,20810]
 transitions=[]
 for n,before,after,controls in edges:
  assert sorted(controls)==[['main',True,True],['west',True,True]]
  z,p=after
  assert z==dict(selected='west',pending=None,authorized=True,stage='dock',denied=0,
    real=dict(moving=False,locked='west',seated='west',occupied=20405<=n<20808,proved=True))
  assert list(p.values())==trail[n-LAST-1]['body']
  if 'VITE_WS_PRIVATE_P0_TIDE_127K' in out['flags']:assert before==after
  transitions.append([n,before[0]['real']['occupied'],after[0]['real']['occupied']])
 h=hashlib.sha256();data=[];up=down=0;captured=0
 for i,(q,p)in enumerate(zip(s,perf,strict=True),1):
  t=q['tide'];l=t['l']
  assert t['n']==t['solves']==i and t['keys']==8 and t['active']==106
  assert q['ground']==(i>=4) and q['enabled']==t['capsule'] and not(q['climb']or q['wall'])
  if t['call']:assert t['call']['live'] and not t['call']['fault']
  if t['mounted']:
   captured+=1
   assert not q['enabled'] and t['busy']
  if t['calling']:assert not t['mounted'] and not t['canBoard']
  if l:
   assert not l['movingWithPin']
   if abs(l['dy'])>1e-9:
    assert not any(l['pins']+l['gate']) and l['owner']=='m02.ridge-tide.loaded'
    if l['dy']>0:up+=1;assert t['calling']
    else:down+=1;assert t['mounted']
  if FIRST<=i<=LAST:assert t['mounted'] and t['phase']=='ride' and l['rider'] and l['side']=='high' and l['permit'] and t['train'][1]==0
  if i>=END-48:assert t['phase']=='walk' and not t['busy'] and t['canBoard'] and t['train'][1]==0 and q['enabled']
  wall,cpu,solve=(round(m*1000)for m in q.pop('time'))
  q.pop('fullIndexes')
  h.update((json.dumps(q,sort_keys=True,separators=(',',':'))+'\n').encode())
  data.append([cpu,wall,p[10],solve,*p[:10]])
 assert up==down==3019 and captured==10815
 out.update(dwell=dict(first=FIRST,last=LAST,anchor=center,secondary=carrier,terrainChunks=size,world=world,full=sum(x[1]for x in snapshots),
    streamChanges=len(events),streamBuilds=sum(e[3]for e in events),stats=summary(data[FIRST-1:LAST])),
    terrain=dict(final=y['finished'],allChanges=len(y['changed']),allStreamBuilds=sum(a[3]for a in y['changed']),certificate=digest(y)),
    up=up,down=down,seated=captured,steps=END,states=h.hexdigest(),post=sha(post),seatRows=len(trail),maxSeatError=gap,
    edges=transitions,lockedOutControls=2*len(edges),postDrawSwitch=digest([[i,a] for i,b,a,c in edges]),clicks=r['reads']['clicks'],actions=digest(r['operations']),saves=r['end']['saves'],
    all=summary(data),last49=summary(data[-49:]),other=digest([r['other'],r['yardOther']]))
 print(d.name,out['builds'],out['states'][:10],out['post'][:10],out['dwell'],out['terrain'],flush=True)
 return out
def export(dest,*paths):
 runs=[run_one(d)for d in paths]
 for r in runs[1:]:
  for k in ['quality','inputs','steps','actions','states','post','clicks','edges','postDrawSwitch','other','saves','up','down','seated']:
   assert r[k]==runs[0][k],(k,r['lane'])
 assert runs[0]['dwell']['streamChanges']==720 and runs[-1]['dwell']['streamChanges']==0
 dest.write_text(json.dumps(dict(units='ms. P50 P95 arithmetic mean. Instrumented for terrain membership. Timing is diagnostic only.',runs=runs),indent=1)+'\n')
if __name__=='__main__':export(*map(Path,sys.argv[1:]))
