"""Compare an actual 67 walk / coach / transfer / Tide round trip against 63.
Handle values belong to their world. Report and check those separately."""
import hashlib,math,json,sys,collections
from pathlib import Path
from verify import digest,sha,j,summary,load
from seat_delta import roof
assert __debug__
PIN='efeb5d2de179620147aad88c5cc8ebc640d020252eaa8d7d4ea6114817f75fba'
REF='c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513'
def stream(d):
 for p in sorted(d.glob('steps-*.local.jsonl')):
  with p.open('rb') as f:
   for line in f:yield json.loads(line)
def check(row):
 f=row['link'];t=row['tide']
 assert row['n']==row['steps']==row['solves']==t['n']==t['solves']
 assert f['live'] and f['crossbar'] and f['dry'] and row['extra']['health']==100
 assert t['active']==row['active']==106 and t['keys']==row['legacyCount']==8 and row['buffers']==[True,True]
 assert not(row['climb']or row['wall']or row['fallback']or row['guardFallbacks']or row['perf']['motion']['revokes']or row['perf']['motion']['refused']or row['perf']['cabin']['failure'])
 assert row['vehicles']==5 and row['lifts']==2 and row['enabled']==t['capsule']
 if row.get('coach'):
  c=row['coach'];assert c['same'] and not c['donor'] and c['shaft'] is None
  if c['phase']in ['outbound','inbound']:assert c['lock'] and c['seat']=='seated' and not c['door'] and not row['enabled']
 if t['mounted']:assert row['busy']and not row['enabled']
 if t['calling']:assert not t['canBoard'] and not t['mounted']
 if t['call']:assert not t['call']['fault'] and t['call']['live']
 if t['l']:
  l=t['l'];assert not l['movingWithPin']
  if abs(l['dy'])>1e-9:assert not any(l['gate']+l['pins']) and l['owner']=='m02.ridge-tide.loaded'
def signature(r):
 # Only anonymous movement, player input, gameplay and occupied service results.
 return [r[k]for k in ('n','input','label','p','ground','computed','climb','air','wall','anim','vel','enabled','busy','steps','solves','active','fallback','buffers','coach','legacyCount')]+[
    r['link']['stage'],r['link']['layer'],r['link']['dry'],r['link']['crossbar'],r['link']['time'],
    {k:r['link'][k]for k in ['gap','found','stand']},
    {k:v for k,v in r['tide'].items() if k not in ['call','foot']},
    {k:v for k,v in (r['tide']['call']or{}).items() if k not in ['position','body']}]
def verify(dest,reference,candidate):
 a=j(reference/'complete.local.json');o,s,b,p=load(candidate)
 assert sha((reference/'yard.mjs').read_bytes())==o['reference']==PIN and a['source']==REF
 assert b['downSHA']==a['downSHA']==sha((candidate/'down65.mjs').read_bytes())=='e69c9ed081473e81f15b064866d0d1803be71b04d0a8fc86e59d85b8654930e8'
 assert a['state']==b['state']=='EMPTY_UP_LOADED_DOWN_EXIT' and len(s)==a['ticks']==b['ticks']==27983
 assert a['reads']['clicks']==b['reads']['clicks'] and len(b['reads']['clicks'])==18 and not b['pauses']and not b['session67']['pauses']
 assert a['session67']['actions']==b['session67']['actions'] and all(x['offered']and x['callback']and not(x['hidden']or x['disabled'])for x in b['session67']['actions'])
 assert [q['n']for q in b['marks']]==[17455,22553,22555,25684,25694,27677,27689,27739,27740,27741,27891,27903,27935,27983]
 assert a['operations']==b['operations']and a['trips']==b['trips']and b['trips']['lockedTicks']==2194 and b['trips']['same']and b['trips']['unchangedMine']
 assert a['walk']['sections']==b['walk']['sections'] and len(b['walk']['sections'])==21
 assert a['end']['saves']==b['end']['saves']==5 and b['end']['writes']==5
 assert a['end']['airTicks']==b['end']['airTicks']==1 and not (b['end']['climbTicks']or b['reads']['bufferFailures']or b['walk']['assist'])
 assert b['walk']['firstFailure']['tick']==6581 and b['walk']['firstFailure']['label']=='Lip2'
 assert b['reads']['checked']==27983 and b['reads']['legacy']==8 and b['reads']['low']==b['reads']['high']==106
 post=(candidate/'post.local.jsonl').read_bytes()
 assert post==(reference/'post.local.jsonl').read_bytes()
 poses=list(map(json.loads,post.splitlines()))
 assert len(poses)==10528 and all(x['live']and x['n']==i for i,x in enumerate(poses,17456))
 error=max(x['seatError']for x in poses if x['seatError']is not None);assert error<.0001
 edges=[];rays=[];seatMoved=0;pending=None;last=None
 data=[];diff=collections.Counter();parts=collections.Counter();changes=collections.Counter()
 pulse=hashlib.sha256();tide=set();coaches=set();up=down=0;air=[];body=[];mount=collections.Counter();walk=0;floor={};inverse={}
 for n,(r,h,row)in enumerate(zip(stream(reference),s,p,strict=True),1):
  assert n==h['n'];check(r);check(h)
  for k in r:
   if r[k]!=h[k]:diff[k]+=1
  f=h['link'];t=h['tide'];parts[f['stage']]+=1
  for tag in ['link','tide','perf','extra']:
   for k in r[tag]:
    if r[tag][k]!=h[tag][k]:changes[tag+'.'+k]+=1
  # The combined host shares the mounted flag between coach and Tide.
  # Pin both intervals in both records, including all transitions.
  assert r['tide']['mounted']==t['mounted']==(1559<=n<=3812 or 17449<=n<=27903)
  oldFloor,newFloor=r['link']['floor'],f['floor']
  assert (oldFloor is None)==(newFloor is None)
  assert floor.setdefault(oldFloor,newFloor)==newFloor and inverse.setdefault(newFloor,oldFloor)==oldFloor
  if f['coach']:
   assert r['link']['coach'] is not None
   assert {k:v for k,v in f['coach'].items()if k!='handles'}=={k:v for k,v in r['link']['coach'].items()if k!='handles'}
   coaches.add(tuple(f['coach']['handles']))
  else:assert r['link']['coach'] is None
  if f['tideBody'] is not None:tide.add(f['tideBody'])
  if h['enabled'] and not h['ground']:air.append(n)
  if f['stage']=='walk' and n>1:walk+=math.dist(s[n-2]['p'],h['p'])
  if t['l']:
   up+=t['l']['dy']>1e-9;down+=t['l']['dy']<-1e-9
  if t['mounted']:
   mount[f['stage']]+=1
   if n>=17456:
    body.append(f['shellXYZ']==poses[n-17456]['body'])
  if pending:
   assert r['tide']['z']==pending[0] and r['link']['shellXYZ']==pending[1]
   pending=None
  left=r['tide']
  if left['mounted']and n>=17456:
   old=poses[max(n-17457,0)];current=poses[n-17456]
   prev,now=r['link']['shellXYZ'],h['link']['shellXYZ']
   assert t['mounted']and prev==old['body']and now==current['body']
   assert prev==list(left['call']['position'].values())and now==list(t['call']['position'].values())
   seatMoved+=prev!=now
   if left['foot']!=t['foot']:
    assert not h['enabled']and not r['enabled']and prev!=now
    rays.extend([roof(old,left['p'],left['foot']),roof(current,t['p'],t['foot'])])
   if left['z']!=t['z']:
    assert n in (27131,27534) and last==left['z'] and t['train'][1]<-1
    for v,occupied in [(left,n==27534),(t,n==27131)]:
     assert v['z']==dict(selected='west',pending=None,authorized=True,stage='dock',denied=0,
       real=dict(moving=False,locked='west',seated='west',occupied=occupied,proved=True))
    edges.append(n)
    pending=(t['z'],now)
    # Normalize only the already proved one-step pre-draw occupancy edge.
    left['z']=t['z']
   last=t['z']
  else:
   assert left['foot']==t['foot']and r['link']['shellXYZ']==h['link']['shellXYZ'],(n,'nonseated observations')
  value=signature(h)
  if signature(r)!=value:
   raise AssertionError((n,'movement or input difference',[k for k in r if r[k]!=h[k]]))
  pulse.update((json.dumps(value,sort_keys=True,separators=(',',':'))+'\n').encode())
  wall,cpu,solve=(round(v*1000)for v in h['time'])
  data.append([cpu,wall,row[10],solve,*row[:10]])
 print('actual',parts,diff,changes,'seat exact',sum(body),len(body),'ungrounded',air[:8],'same coaches',len(coaches),'shell',len(tide),'up/down',up,down)
 assert up==down==3019 and mount=={'coach':2254,'tide-rider':10455} and air==[6581] and len(tide)==1 and len(coaches)==1
 assert edges==[27131,27534]and not pending and seatMoved==10222 and len(rays)==14648 and all(body)
 assert all(x['ground']and not x['busy']and x['enabled']and x['tide']['canBoard'] for x in s[-49:])
 o.update(mountedByStage=mount,mountedIntervals=[[1559,3812],[17449,27903]],floorHandlePairs=sum(x is not None for x in floor),floorHandleChanges=sum(x!=y for x,y in floor.items()),
   base=REF,referenceSteps=a['reads']['rawHash'],referencePost=sha(post),steps=len(s),state=b['state'],stages=parts,
   differences=diff,fields=changes,matchedGameplay=pulse.hexdigest(),clicks=b['reads']['clicks'],operations=digest(b['operations']),
   saves=b['end']['saves'],writes=b['end']['writes'],liftSteps=[up,down],postSeatErrorMaxM=error,postRows=len(poses),
   preDrawSwitchEdges=edges,occupiedTopChecks=len(rays),occupiedTopResidualM=max(z[0]for z in rays),shellChanges=seatMoved,
   preMatchingPost=[sum(body),len(body)],unchangedHandles=[len(coaches),len(tide)],trips=b['trips'],transferWalkM=walk,
   paths=b['walk']['sections'],offGround=air,lipGapM=s[6580]['link']['gap'],lipVerticalDeltaM=s[6580]['p'][1]-s[6579]['p'][1])
 for label,start,end in [('all',1,27983),('toCoach',1,666),('coach',667,4138),('transfer',4139,7134),('summon',7135,17405),('TideBack',17456,27983)]:
  o[label]=summary(data[start-1:end])
 dest.write_text(json.dumps(o,indent=1,ensure_ascii=False)+'\n')
if __name__=='__main__':verify(*map(Path,sys.argv[1:]))

