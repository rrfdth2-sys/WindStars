"""Validate a complete same-session M02-65 return. Aggregate timings only."""
from pathlib import Path
import json,sys,math,hashlib
from verify import load,j,sha,digest,stats,summary
assert __debug__
def ledger(steps,preDraw=True,probe=True):
 h=hashlib.sha256()
 for r in steps:
  v={k:x for k,x in r.items() if k not in ['time','fullIndexes']}
  if not preDraw and r['tide']['mounted'] and r['tide']['call']:
   v['tide']=dict(v['tide']);v['tide']['call']={k:x for k,x in v['tide']['call'].items()if k!='position'}
   if not probe and r['n']>=10370:
    v['tide'].pop('foot')
    if r['n']in (20045,20448):
     z=v['tide']['z'].copy()
     z['real']={k:x for k,x in z['real'].items()if k!='occupied'}
     v['tide']['z']=z
  h.update((json.dumps(v,sort_keys=True,separators=(',',':'))+'\n').encode())
 return h.hexdigest()
def course(d):
 o,s,r,p=load(d)
 assert len(s)==20897 and r['state']=='EMPTY_UP_LOADED_DOWN_EXIT'
 assert o['reference']=='acc725e4f750a23f42652c158a565dacb682e312b54c88f397ba7e2f6b673544'
 assert r['downSHA']==sha((d/'down65.mjs').read_bytes())=='e69c9ed081473e81f15b064866d0d1803be71b04d0a8fc86e59d85b8654930e8'
 assert not r['pauses'] and r['end']['saves']==2 and r['end']['steps']==20897 and r['end']['climbTicks']==0
 assert r['end']['airTicks']==3 and r['reads']['checked']==20897 and not r['reads']['bufferFailures']
 assert r['reads']['clicks']==[[48,'call',True],[10331,'board',False],[15469,'lift',False],[20603,'main',False],[20653,'auto',False],[20654,'low',False],[20817,'exit',False]]
 assert [x['n'] for x in r['marks']]==[10369,15467,15469,18598,18608,20591,20603,20653,20654,20655,20805,20817,20849,20897]
 assert not r['yardOther'][0]['moving'] and [v['id'].split('.')[-1] for v in r['yardOther']]==['mine','passenger']
 check={};up=down=recall=seated=0;data=[];last=1.8000000000000007;maxStep=0;body=set();pre=[]
 for n,(row,e) in enumerate(zip(s,p,strict=True),1):
  t=row['tide'];q=t['call'];l=t['l'];train=t['train']
  assert t['solves']==n and row['ground']==(n>=4) and row['enabled']==t['capsule'] and not row['climb']
  assert t['active']==106 and t['keys']==8
  if t['mounted']:seated+=1;assert not t['capsule'] and t['busy']
  if t['calling']:recall+=1;assert not t['canBoard'] and t['capsule'] and not t['mounted']
  if q:
   assert q['live'] and not q['fault'] and q['id']=='m02.ridge-tide.loaded';body.add(q['body'])
   pre.append(q['position'])
  if l:
   assert not l['movingWithPin']
   if abs(l['dy'])>1e-9:
    assert not any(l['pins']+l['gate']) and l['owner']=='m02.ridge-tide.loaded' and l['phase'] in ('transfer','landing')
    if l['dy']>0:up+=1;assert t['calling'] and not t['mounted']
    else:down+=1;assert t['mounted']
  if train:
   maxStep=max(maxStep,abs(train[0]-last));last=train[0]
  if n in (10319,10369,15467,18598,20653,20849,20897):
   check[n]=[t['phase'],t['mounted'],t['canBoard'],t['capsule'],train[0],train[1],l['side'],l['y'],t['z']['real']['locked']]
  if n==10319:assert t['canBoard'] and not t['busy'] and train[1]==0 and l['permit'] and l['side']=='high' and l['gate'][1] and l['pins'][1]
  if n==10369:assert t['mounted'] and abs(q['travel']-129.300345800844)<1e-8
  if n==15467:assert t['mounted'] and l['side']=='high' and abs(l['y']-58.43519482333)<1e-8
  if n==18598:assert l['side']=='low' and l['pins'][0] and l['gate'][0]
  if n==20653:assert t['z']['real']['locked']=='main' and t['z']['real']['proved']
  if n>=20849:assert t['phase']=='walk' and not t['busy'] and t['canBoard'] and train[1]==0 and abs(train[0]-1.8)<1e-8
  wall,cpu,solve=(round(t*1000)for t in row['time'])
  data.append([cpu,wall,e[10],solve,*e[:10]])
 assert up==down==3019 and seated==10455 and recall==10270 and len(body)==1 and maxStep<.02
 post=(d/'post.local.jsonl').read_bytes();events=list(map(json.loads,post.splitlines()))
 assert len(events)==10528 and all(x['live'] and x['n']==i for i,x in enumerate(events,10370))
 err=max(x['seatError']for x in events if x['seatError'] is not None)
 assert err<.0001
 o.update(steps=len(s),state=r['state'],marks=check,upSteps=up,downSteps=down,seated=seated,remote=recall,postRows=len(events),
          maxSeatErrorM=err,maxStepM=maxStep,states=ledger(s),excludingMountedPreDraw=ledger(s,False),excludingMountedShellObservations=ledger(s,False,False),
          preDraw=digest(pre),post=sha(post),actions=digest(r['operations']),other=digest([r['other'],r['yardOther']]),saves=r['end']['saves'])
 for name,a,b in [('all',1,20897),('empty',49,10319),('lowOut',252,2100),('rising',2250,5150),('upperOut',5400,10100),
                   ('on',10332,10369),('upperBack',10440,15300),('descending',15590,18490),('lowBack',18650,20520),('parked',20849,20897)]:
  o[name]=summary(data[a-1:b])
  o[name]['allIndexDelta']=s[b-1]['fullIndexes']-(s[a-2]['fullIndexes'] if a>1 else 1)
 print(d.name,o['builds'],o['queries'],o['direct'],o['all']['sim'],o['all']['simPlusUI'],o['parked']['sim'],o['states'][:9],o['post'][:9],flush=True)
 return o
def run(dest,*ds):
 runs=list(map(course,ds))
 for r in runs[1:]:
  for key in ['inputs','actions','post','other','saves','state','marks','quality','steps','upSteps','downSteps','seated','remote','excludingMountedShellObservations']:
   assert r[key]==runs[0][key],(r['lane'],key)
  if 'VITE_WS_PRIVATE_P0_TIDE_127K' not in r['flags']:assert r['states']==runs[0]['states']
 if 'VITE_WS_PRIVATE_P0_TIDE_127K' in runs[-1]['flags']:
  from seat_delta import run as compare
  # Every excluded physical observation is independently proven against
  # the previous or current rendered shell. No loose gameplay tolerance.
  compare(dest.with_name("seat-delta.json"),ds[0],ds[-1])
 dest.write_text(json.dumps(dict(units='ms. P50 P95 mean. Work = sim scene/direct/index then UI scene/direct/index. allIndexDelta includes instrumentation.',runs=runs),indent=1)+'\n')
if __name__=='__main__':run(*map(Path,sys.argv[1:]))
