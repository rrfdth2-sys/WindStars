"""Offline verification for one continuous native session. Standard library only."""
from pathlib import Path
import json,math,gzip,hashlib,sys,copy,collections
from export67 import enc,sha,read,safe
from ride67 import rider
from interlocks67 import interlocks
assert __debug__
here=Path(__file__).resolve().parent
def xyz(o):return [o[k]for k in 'xyz']
def xz(p,q):return math.hypot(p[0]-q[0],p[2]-q[2])
def near(a,b,err=1e-8):assert math.isfinite(a) and math.isfinite(b) and abs(a-b)<=err,(a,b,err)
def span(ns):
 out=[]
 for n in ns:
  if out and n==out[-1][1]+1:out[-1][1]=n
  else:out.append([n,n])
 return out
def h1(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+bytes([0])+b).hexdigest()
def evidence(root):
 meta=read(root/'run.json');ev=read(root/'events.json');pins=read(root/'pins.json')
 assert meta['session']['id']=='f6901f78-5b01-48ce-87fe-f6baa69bb4fd'
 assert meta['session']['id']!=read(here/'one-hold.json')['session'] and meta['legacyInput']=='b96e09bda0133dff8d6a31a69b5896314f043f7210b5f7ce395eedb4ce7f03fe'
 assert pins['source63']=='54946666744e73fb7a04f08e4ecc4f8946621537'and pins['parent66']=='3c324550f2d7eea0e8542de2c7dc81fb419226a5'
 assert pins['source']==meta['source']=='c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513'
 assert pins['runtime']=='056657a817c8d2ccd6a0942f0b09e3c93abc599b943dadbb40014b19e499a91c'
 assert pins['web']==meta['inputs']['manifest']=='84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb'
 assert pins['observer']['yard.mjs']=='efeb5d2de179620147aad88c5cc8ebc640d020252eaa8d7d4ea6114817f75fba'
 assert meta['test']=='e26d0844954bb429229223835ae6130ffbadd8743ad84636e96636e87fd82f31'
 assert [pins[k]for k in ('files','runtimeFiles','webFiles','flags','effectiveFlags')]==[854,120,101,38,55]
 assert all(sha((here/k).read_bytes())==v for k,v in pins['driver'].items())
 guard=read(here/'protected.json')
 assert guard['selected']==36 and guard['digests']==pins['digests'] and guard['css105']==pins['uiCSS']
 assert all(guard[k]==pins[k] for k in ('source','runtime','web'))
 boot=meta['bootstrap'];assert boot['restored'] and not boot['empty'] and boot['buffers']==[True,True]
 assert boot['authority']=='native-services-only'and not boot['publicRoute'] and boot['closedPort']=='m02.ridge-link.run.end'
 # This is sampled before armSealedCells. Both enabled probes are checked below on each actual step.
 assert meta['stepSeconds']==1/60 and meta['probe']=={'quality':2,'rig':65,'clips':28,'motion':False,'cabin':False}
 assert boot['position']==[-49.52165039950799,24.89173937307639,-198.99676326404847]
 assert meta['main']=='95f0230173cc990f558b3af24f7fdd143d7f13860d090be018577afee9b47d89'
 assert boot['expected']==[-49.52165039950799,6.563969830069144,-313.99676326404847]
 assert meta['route']['station']=='m02.ridge-tide.exchange'
 assert [meta['station'][k]['id'] for k in ('high','low')]==['m02.silver-ridge.a','m02.tide-ledge.b']
 assert meta['session']['crossbar']['id']==803158906021 and meta['session']['tideFrom']['n']==5
 ledger=json.loads(gzip.decompress((root/'ledger.json.gz').read_bytes()))
 assert sum(v[1]for v in ledger)==meta['captured'] and all(i==e[0]and 1<=e[1]<=60 and len(e[3])==64 for i,e in enumerate(ledger,1))
 rows=[];digest=hashlib.sha256()
 assert sorted(f.name for f in root.glob('steps-*.gz'))==[q[0]for q in meta['chunks']]
 for name,num,length,packed,flat in meta['chunks']:
  assert name==f'steps-{len(rows)+1:05}.jsonl.gz'
  b=(root/name).read_bytes();assert len(b)==length and sha(b)==packed
  data=safe(gzip.decompress(b));digest.update(data)
  assert sha(data)==flat and len(data.splitlines())==num
  rows.extend(map(json.loads,data.splitlines()))
 assert len(rows)==meta['captured'] and digest.hexdigest()==meta['projectionsSha256']
 assert sum(q['post']is not None for q in rows)==meta['postSteps']
 if meta['postSteps']:
  assert meta['downSHA']==pins['down'] and meta['fixtures']['count']==len(set(meta['fixtures']['handles']))==13
 for event in ev['coach']:
  if event['tick']:
   r=rows[event['tick']-1];assert math.dist(event['position'],r['p'])<1e-6 and event['protectedKeys']==8
 for event in ev['tape']+ev['descent']:assert event['p']==rows[event['n']-1]['p']
 assert all(q['n']==i for i,q in enumerate(rows,1))
 return rows,meta,ev
home,signal,deck,high,rise=1.8000000000000007,2.55,36.083307585810985,131.10034580084422,58.43519482333088
def validate(u,r,m):
 i=r['n'];t=r['t'];x=r['x'];k=r['link'];c=r['coach'];j=k['coach'];l=t['l'];z=t['z'];s,v,_=t['train'];a=t['call'];post=r['post']
 assert i==r['solves']==r['steps']==(u['n']+1 if u else 1)
 assert r['vehicles']==5 and r['lifts']==2 and r['active']==106 and r['buffers']==[True,True]
 assert r['legacyCount']==8 and not r['guardFallbacks'] and not r['guard'] and not r['fallback']
 assert k['live'] and k['crossbar']and x['phys']==0 and x['health']==100 and not r['climb']
 assert r['enabled']!=r['busy'] and r['delta']<.8 and all(map(math.isfinite,r['p']))
 near(r['delta'],math.dist(r['p'],u['p'] if u else m['bootstrap']['position']))
 dt=k['time']-(u['link']['time'] if u else 0)
 assert abs(dt)<1e-8 or abs(dt-1/60)<1e-8
 if u:assert r['fullIndexes']>=u['fullIndexes']
 if r['enabled']:assert k['dry']and k['hit'] is None
 g=r['perf']['motion'];assert not(g['revokes']or g['refused']or g['reason']or g['revoked']or r['perf']['cabin']['failure'])
 assert k['stage']==('approach' if i<=24 else 'coach'if i<=4344 else 'walk'if i<=7134 else 'tide-empty'if not any(a['k']=='board' and i>a['n'] for a in m['controls']) else 'tide-rider')
 assert k['tideBody']==(m['session']['tideFrom']['body'] if i>=5 else None)
 if i>=5:
  assert k['tideBody']==803158892473 and k['shellXYZ']
  if i<=7134:assert k['shellXYZ']==m['session']['tideFrom']['p']
 if a:assert a['live'] and a['body']==k['tideBody'] and xyz(a['position'])==k['shellXYZ']and a['id']=='m02.ridge-tide.loaded'
 if i<=666:
  assert not c and not j and x['receiver']==[True,True,True,False,False] and t['rig']==[False,False,False,True,True]
 else:
  assert c and j and j['tick']==i and not j['hold']and j['id']=='m02.ridge-tide.exchange.car.passenger'
  assert c['same']and c['shaft'] is None and not c['donor'] and (c['receiver']or i>7134)
  assert j['handles']==[1411,1412,803158906022,803158906023,0] and len(set(j['handles']))==5
  if i>667:
   assert j['mine']==u['link']['coach']['mine'] and 0<=c['s']-u['coach']['s']<.041
   assert math.dist(xyz(j['body']),xyz(u['link']['coach']['body']))<.07
  if c['v']!=0:assert not c['fixed'] and not c['door']
  if c['door']:assert c['v']==0 and c['fixed'] and c['phase']=='docked'
  if c['phase']in ('outbound','inbound','east'):
   assert c['lock'] and c['seat']=='seated'and not c['door']and r['busy']and j['point']=='through' and r['perf']['cabin']['live']
  if i>=4141:
   assert c['v']==0 and c['phase']=='docked' and c['brake']=='brake'and c['seat']=='walk'and not c['door']
   assert j['legs']==3 and j['b']=='platform' and j['body']==u['link']['coach']['body'] and c['s']==u['coach']['s']
 if 4138<=i<=7134:
  assert r['enabled'] and not r['busy'] and not t['calling']and k['found'] and k['dry'] and not r['wall']
  if i>=4142 and r['computed']is not None:assert r['computed']==r['ground'] and r['limit']<=.33
 if i<=7134:
  assert s==home and v==0 and not t['calling']
  if i>=7086:assert t['button']==[False,False,'召唤潮汐矿车']and t['ui'] and r['ground'] and not r['air']and not t['canBoard']
  return
 assert a and a['id']==l['id'] and not a['fault']and a['calling']==t['calling']and a['reason'] not in ('OBSTACLE','QUERY_FAULT','EMERGENCY')
 assert not t['hit'] and not t['block'] and t['role']=='m02.ridge-tide'and t['ui']and x['gear'][1:]==[a['travel'],a['arm'],a['reason'],0]
 assert not z['denied']and l['ports']==t['proof']['ports']==[True,True] and not l['movingWithPin']
 assert t['proof']['maxEndGap']<.016 and t['proof']['fixed']['maxHeadM']<.024 and t['proof']['fixed']['maxBedM']<.023
 assert not all(l['gate']) and not all(l['pins'])
 for side in (0,1):
  if l['gate'][side]:assert l['align'][side]and l['pins'][side]
 if l['permit']:assert l['phase']=='dock'and l['gate']==l['pins']==l['align']and any(l['pins'])
 prev=u['t'];ps=prev['train'][0];ds=s-ps;dy=l['dy'];last=prev['l']or{}
 near(l['y']-last.get('y',0),dy);near(a['travel'],s-home)
 assert 0<=l['y']<=rise+1e-8 and home-1e-8<=s<=high+1e-8 and abs(v)<=1.15 and abs(l['v'])<=1.2
 assert abs(ds)<=1.15/60+1e-8 and abs(dy)<=1.2/60+1e-8 and not(ds and dy)
 assert l['movingSteps']==last.get('movingSteps',0)+int(abs(dy)>1e-9)
 assert math.dist(k['shellXYZ'],u['link']['shellXYZ'])<.035
 assert not x['receiver'][3] and not x['receiver'][4]
 if i>=17456:assert post and x['hardware']and k['tideBody']==803158892473
 if t['calling']:
  assert not c['receiver'] and r['enabled']and r['ground'] and not r['air'] and not t['mounted']and not t['canBoard']and not l['rider']
  assert t['phase']=='walk'and not post and l['emptyGrant']and a['direction']==1 and ds>=0 and v>=0
  assert math.dist(r['p'],m['station']['high']['platform']['center'])<=1.36
 if t['mounted']:
  assert r['busy'] and not t['calling'] and not t['canBoard'] and t['phase']=='ride'and ds<=0 and v<=0
  if prev['mounted']:assert l['rider']
 if ds or v:
  assert t['calling'] if ds>0 or v>0 else (t['mounted'] and post and post['held']and a['direction']==-1)
  assert l['permit'] and l['custody']=='rail' and l['phase']=='dock'
  below=max(ps,s)<=deck+1e-8 and min(ps,s)<deck
  assert l['side']==('low'if below else 'high') and l['pins']==[below,not below]
  path='main' if max(ps,s)<=signal+1e-8 else 'west';real=z['real']
  assert z['selected']==real['locked']==real['seated']==path and z['authorized']and not z['pending'] and real['proved']and not real['moving']
  if t['calling']:assert l['free']and not l['clamped']and l['closed']==l['pins'][::-1]
  if ds<0 and s<14.25-1e-7:assert x['reverse']==dict(s=14.25,brake='brake',v=0,observations=1)
 if z['pending']or z['real']['moving']:assert s==signal and ds==v==0 and not z['authorized']and not z['real']['occupied']and a['arm']=='brake'
 if dy:
  assert s==deck and v==0 and not l['permit']and l['brake']==a['arm']=='brake' and l['deckFit'] and l['owner']==a['id']and l['custody']=='deck'
  assert not any(l['gate']+l['pins']) and z['selected']=='west'and z['authorized'] and l['phase']in('transfer','landing')
  pos=(post or{}).get('body',k['shellXYZ']);center=m['station']['st']['center']
  near(pos[0],center[0],.00002);near(pos[2],center[2],.00002);near(pos[1],center[1]+l['y']+.63,.00002)
  if dy>0:assert t['calling']and l['empty'] and l['emptyGrant']and l['clamped']and l['boltsClear']and not l['free']and all(l['closed'])
  else:assert t['mounted'] and l['rider']and post and not post['held'] and post['layer']=='L-1'and a['direction']==-1
 if i==17405:assert t['canBoard']and t['station']==m['station']['high']['id'] and s==high and v==0 and a['arm']=='brake'
 if 17418<=i<=17448:assert t['phase']=='board'and not t['mounted']and s==high and not r['enabled']and v==0
 if i==17418:assert r['input'][1]==[['rail','board']]
 if i==17456:assert r['input'][1]==[['keyboard','KeyS',True]]
 if i==22556:
  assert r['input'][1]==[['rail','lift']] and not l['permit'] and l['custody']=='deck'and t['mounted'] and v==0
 if post:
  assert post['n']==i and post['live']and not t['calling']
  if u['post']:assert k['shellXYZ']==u['post']['body']
  if t['mounted']:
   assert post['seatError']<.001 and l['rider']and not r['air']
   q,b=post['rot'],post['body'];near(sum(v*v for v in q),1,.000002)
   qx,qy,qz,qw=q;A,B=-.18,.369;U,V,K=-2*qz*B,2*qz*A,2*(qx*B-qy*A)
   seat=[b[0]+A+qw*U+qy*K-qz*V,b[1]+B+qw*V+qz*U-qx*K,b[2]+qw*K+qx*V-qy*U]
   assert math.dist(seat,r['p'])<.001
  if post['segment']=='on-platform':
   assert t['station']==m['station']['low']['id'] and t['canBoard']and not t['mounted']and r['ground']and r['enabled']and not r['busy']and s==home and v==0
   assert post['exit'] and post['exit']['id']==t['station'] and post['exit']['capsuleEnabled']
  hw=x['hardware'];assert hw['solid']and hw['error']<.00005;near(hw['deckM'],l['y'],.00005)
  closed=[]
  for idx in (0,1):
   bars=hw['bars'][3*idx:3*idx+3];assert len(bars)==3 and max(bars)-min(bars)<.00005
   closed.append(all(abs(v)<.004 for v in bars))
   assert all(abs(v-2.55)<.004 for v in bars)==l['gate'][idx]and (abs(hw['bolt'][idx]-.2)<.004 and l['align'][idx])==l['pins'][idx]
  assert len(hw['chock'])==4 and max(hw['chock'])-min(hw['chock'])<.00005
  if dy:assert all(closed)and all(abs(v)<.004 for v in hw['bolt'])and all(abs(v-.31)<.004 for v in hw['chock'])
  if ds or l['permit']:assert closed==l['pins'][::-1]and all(abs(v+.06)<.004 for v in hw['chock'])

def mutations(rows,m):
 errors=[]
 def reject(n,path,v):
  assert 0<n<=len(rows);r=copy.deepcopy(rows[n-1]);item=r
  for k in path[:-1]:item=item[k]
  assert item[path[-1]]!=v;(item.__setitem__(path[-1],v))
  try:validate(rows[n-2]if n>1 else None,r,m)
  except AssertionError:errors.append([n,'.'.join(map(str,path))]);return
  raise AssertionError(['accepted corrupt row',n,path,v])
 for path,v in [('solves',0),('steps',0),('legacyCount',7),('active',7784),('vehicles',4),('lifts',1),('guardFallbacks',1),('fallback','full'),('delta',.65),('climb',True),('enabled',False),('busy',True),('wall',True),('computed',False),('limit',.5)]:reject(5520,[path],v)
 for path,v in [(('link','live'),False),(('link','time'),345),(('link','hit'),99),(('link','dry'),False),(('link','crossbar'),False),(('link','tideBody'),123),(('p',0),99),(('x','health'),99),(('x','phys'),2),(('buffers',0),False),(('buffers',1),False),(('perf','motion','refused'),1),(('perf','cabin','failure'),'failure')]:reject(5530,path,v)
 for path,v in [(('coach','receiver'),False),(('coach','lock'),False),(('coach','same'),False),(('coach','door'),True),(('coach','seat'),'walk'),(('coach','s'),55),(('coach','donor'),True),(('coach','shaft'),'bad'),(('link','coach','mine','x'),0),(('link','coach','body','x'),0),(('link','coach','handles',2),9)]:reject(1700,path,v)
 reject(7100,['t','button',1],True);reject(7100,['t','canBoard'],True);reject(6581,['ground'],True)
 for path,v in [(('t','calling'),False),(('t','canBoard'),True),(('t','call','fault'),'stop'),(('t','call','live'),False),(('t','call','body'),9),(('t','train',0),19),(('t','z','denied'),1),(('t','l','movingWithPin'),True),(('t','l','gate',1),True),(('link','crossbar'),False),(('coach','v'),.1),(('coach','door'),True)]:reject(7150,path,v)
 for pred,tests in [
  (lambda r:r['t']['train'][1]>.25,[(['t','z','real','proved'],False),(['t','l','permit'],False)]),
  (lambda r:r['t']['l']['dy']>0,[(['t','l','pins',0],True),(['t','l','clamped'],False),(['t','l','rider'],True),(['t','l','dy'],.04)]),
  (lambda r:r['post']and r['t']['train'][1]<-.1,[(['post','live'],False),(['post','held'],False),(['post','seatError'],1),(['post','rot',3],2)]),
  (lambda r:r['t']['l']['dy']<0,[(['t','l','pins',1],True),(['t','l','rider'],False),(['x','hardware','bolt',0],.2),(['x','hardware','bars',0],1)])]:
  u=next((r for r in rows[7134:] if pred(r)),None)
  if u:
   for path,v in tests:reject(u['n'],path,v)
 if len(rows)>=17456:
  reject(17405,['t','canBoard'],False);reject(17418,['input',1],[]);reject(17418,['t','phase'],'ride');reject(17456,['input',1],[])
  for path,v in [(['post','live'],False),(['x','hardware','solid'],False),(['x','receiver',3],True),(['x','receiver',4],True),(['x','hardware','deckM'],10),(['t','l','rider'],False)]:
   reject(17456,path,v)
 if len(rows)>=22604:
  reject(22556,['input',1],[]);reject(22556,['t','l','custody'],'rail')
  for path,v in [(['t','l','brake'],'power'),(['t','l','permit'],True),(['t','l','owner'],None),(['post','held'],True),(['post','layer'],'L0'),(['x','hardware','chock',3],-.06),(['t','l','deckFit'],False),(['t','l','gate',1],True),(['t','call','direction'],1),(['t','z','authorized'],False)]:
   reject(22604,path,v)
 for pred,tests in [
  (lambda r:r['t']['l']['side']=='low' and r['t']['l']['permit'],[(['x','hardware','chock'],[.31]*4),(['t','l','align',0],False)]),
  (lambda r:r['t']['train'][0]<14 and r['t']['train'][1]<0,[(['x','reverse'],None),(['post','held'],False)]),
  (lambda r:r['post']['segment']=='on-platform',[(['post','exit','id'],'wrong'),(['post','exit','capsuleEnabled'],False),(['ground'],False),(['t','canBoard'],False)])]:
  u=next((r for r in rows[22603:] if pred(r)),None)
  if u:
   for path,v in tests:reject(u['n'],path,v)
 return errors

def handover(rows,m):
 first=m['pauses'][0];s=first['state']
 k=first['n'];assert k==15837 and s['n']==s['solves']==k and s['part']==297
 old=read(here/'prefix-15837.json');control=read(here/'paused-readback.json')
 assert old['session']==m['session']['id'] and old['originalParts']==297 and control['head']=='ee57662588ae41dde25fc3002077b9f92c831b07'
 assert control['sameRef']=='identical' and not control['errors'] and control['checked']==109
 assert first['rawSHA']==old['rawSha256']=='d8d6259057975d29d5fdfe6a6e175f607eae253bde7bb14559063ecda1d92211'
 assert first['resumedSHA']==first['snapshotSHA']=='3077edcf562b2fc35c51bcb4d5d58189bdcf78456f12b00ef3dc9b237a516040'
 assert old['projectionsSha256']=='495ec76af4d61b298045de47beb50be5cae28448d96e832dc3276252410199e2'
 assert old['kind']=='suspended' and old['sameSession']
 assert first['at']=='2026-12-27T11:16:55.020Z' and first['resume']=='2026-12-27T11:19:41.069Z'
 u,r=rows[k-1],rows[k];a=u['t'];t=r['t'];c=u['coach'];j=u['link']['coach']
 assert s['live'] and s['step']==1/60 and s['active']==106 and s['legacy']==8 and s['capsule']==0
 assert s['input']==r['input'][0] and s['pending']==r['input'][1]==[] and s['p']==u['p']
 assert s['tide']['train']==a['train']==[102.63222385436265,1.1452097378990953,0] and u['ground'] and r['ground']
 for field in ('call','l','z','calling','busy','mounted','phase','role','station'):
  assert s['tide'][field]==(u['busy'] if field=='busy' else a[field])
 assert s['coach']['body']==j['body']==r['link']['coach']['body'] and s['coach']['v']==c['v']==0
 assert a['calling'] and t['calling']and not(a['mounted'] or t['mounted'] or a['canBoard'] or t['canBoard'])
 assert r['n']==r['solves']==15838 and t['call']['body']==a['call']['body']==803158892473 and t['call']['age']==a['call']['age']+1
 assert s['time']==u['link']['time'] and s['stage']==r['link']['stage']=='tide-empty'
 dt=r['link']['time']-s['time'];ds=t['train'][0]-a['train'][0];near(dt,1/60);near(ds,1.15/60)
 assert r['p'][0::2]==u['p'][0::2] and r['enabled']and r['delta']<.0001
 return dict(priorCommit=control['head'],pausedStep=k,firstResumed=r['n'],priorRaw=first['rawSHA'],snapshotBefore=first['snapshotSHA'],
  snapshotAtRelease=first['resumedSHA'],at=first['at'],resume=first['resume'],fromTrain=a['train'],toTrain=t['train'],clockStep=dt,metres=ds,
  inputUnchanged=True,previousParts=s['part'],body=a['call']['body'],standingAtPlatform=True)

def analyse(rows,m,events):
 N=len(rows);assert N>=7200
 for i,r in enumerate(rows):
  try:validate(rows[i-1]if i else None,r,m)
  except Exception:print('failed at',i+1,file=sys.stderr);raise
 at=lambda n:rows[n-1]
 def segment(i,j):
  q=rows[i:j]
  return dict(start=i,end=j,count=j-i,startXYZ=at(i)['p'],endXYZ=at(j)['p'],metres=math.fsum(v['delta']for v in q),
   xz=math.fsum(xz(a['p'],b['p'])for a,b in zip(rows[i-1:j-1],q)),ground=sum(r['ground']for r in q),
   airSteps=[v['n']for v in q if not v['ground']],peakStep=max(v['delta']for v in q),lowestY=min(v['p'][1]for v in q),highestY=max(v['p'][1]for v in q))
 steps=dict(approach=segment(24,666),enter=segment(1362,1527),leave=segment(3853,4138),transfer=segment(4138,7086),wait=segment(7086,7134))
 assert steps['transfer']['airSteps']==[6581] and not steps['wait']['xz']
 assert steps['wait']['ground']==48 and all(not steps[n]['airSteps']for n in ('approach','enter','leave'))
 assert at(6581)['air'] and not at(6581)['computed'] and at(6582)['ground']and not at(6582)['air']and at(6582)['computed']
 corner=dict(n=6581,p=at(6581)['p'],pre=at(6580)['p'],next=at(6582)['p'],vy=at(6581)['vel'][1],
     floorY=at(6581)['t']['foot'][0],contactToRayTarget=at(6581)['link']['gap'],dropToRecoveryMM=1000*(at(6581)['p'][1]-at(6582)['p'][1]))
 assert 0<=corner['dropToRecoveryMM']<1
 assert math.dist(at(6542)['p'],[-84.2185,29.5580,-183.7374])<.001
 assert all(at(n)['p'][0]<at(n-1)['p'][0] and at(n)['p'][2]<at(n-1)['p'][2] and at(n)['input'][1][0][0]=='stick'for n in range(6570,6590))
 marks={u['k']:u for u in events['tape']}
 assert marks['requested']['calling'] and not marks['ready']['calling']and marks['requested']['n']==marks['ready']['n']==7134
 assert marks['ready']['feet']['canStand'] and marks['ready']['feet']['dry'] and not marks['ready']['feet']['capObstruction']
 expected=[[666,'passenger'],[1358,'deploy'],[1450,'retract'],[1558,'sit'],[1584,'vista'],[1584,'vista'],[1588,'depart'],[2685,'return'],[3787,'stand'],[4053,'retract'],[4138,'retract'],[7134,'call']]
 assert [a[:2]for a in m['clicks'][:12]]==expected
 assert [[a['n'],a['k']]for a in m['controls'][:12]]==expected and all(a['offered']and a['callback']and not a['hidden']and not a['disabled']for a in m['controls'])
 clicks=[[q['n']-1,u[1]]for q in rows for u in q['input'][1]if u[0]in('yard','rail')]
 assert clicks==[a[:2]for a in m['clicks']]
 assert [a[1]for a in clicks[11:]]==['call','board','lift','main','auto','low','exit'][:len(clicks)-11]
 for w in (1585,3784):
  edges=at(w)['input'][1];assert [s[1]for s in edges if s[0]=='keyboard'and s[2]]==['KeyE','KeyQ','KeyZ','KeyR','Space','KeyX']
  assert not at(w)['coach']['queue']
 assert all(not u['coach']['queue']for u in rows[1558:3813])
 assert at(1453)['coach']['blocked']==1 and at(4056)['coach']['blocked']==2 and at(4056)['coach']['door'] and not at(4141)['coach']['door']
 locks=span(r['n']for r in rows if r['coach']and r['coach']['lock']);assert locks==[[1589,3782]]
 assert at(2685)['coach']['phase']=='east'and at(2685)['coach']['v']==0 and not at(2685)['coach']['door']
 assert at(3783)['coach']['phase']=='docked'and at(3783)['coach']['door']and at(3813)['enabled']
 meters=collections.defaultdict(list);tides=collections.defaultdict(list);changes=[];seen=None;maxSeat=0
 for u,v in zip(rows,rows[1:]):
  n=v['n'];c=v['coach'];j=v['link']['coach'];t=v['t'];l=t['l'];a=t['call']
  if c and u['coach']:
   ds=c['s']-u['coach']['s']
   if ds:
    ph=c['phase'] if c['phase']in('calling','outbound','inbound')else u['coach']['phase']
    assert ph in('calling','outbound','inbound')
    if ph=='calling':assert v['enabled'] and not v['busy'] and c['seat']=='walk'
    else:assert c['seat']=='seated' and v['busy'] and (c['lock'] or n==3783 and u['coach']['lock'] and ph=='inbound' and ds<.0005 and c['v']==0 and c['phase']=='docked' and c['door'] and c['fixed'] and c['brake']=='brake')
    meters[ph].append((n,ds))
  if n<=7134:continue
  ds=t['train'][0]-u['t']['train'][0];dy=l['dy']
  if ds:tides['emptyRail'if ds>0 else 'riderRail'].append((n,abs(ds)))
  if dy:tides['up'if dy>0 else 'down'].append((n,abs(dy)))
  ph=[a['block'],t['calling'],t['phase'],t['mounted'],t['z']['stage'],t['z']['selected'],l['side'],l['phase'],l['permit'],l['pins'],l['gate'],t['canBoard'],(v['post']or{}).get('segment')]
  if ph!=seen:changes.append([n,*ph]);seen=ph
  if v['post']:maxSeat=max(maxSeat,v['post']['seatError']or 0)
 def totals(d,k):
  a=d[k];return dict(metres=math.fsum(b for i,b in a),moving=len(a),ranges=span(i for i,b in a))
 coach={k:totals(meters,k)for k in('calling','outbound','inbound')}
 for k,x in coach.items():near(x['metres'],m['trips']['metres'][k]);near(x['metres'],18.73928984933547)
 coach['occupied']=coach['outbound']['metres']+coach['inbound']['metres'];coach['lock']=locks
 tide={k:totals(tides,k)for k in ('emptyRail','up','riderRail','down')}
 if N>=12331:
  assert tide['up']['ranges']==[[9249,12267]]and tide['up']['moving']==3019
  assert tide['emptyRail']['ranges'][:2]==[[7142,7285],[7338,9199]]and tide['emptyRail']['ranges'][2][0]==12331
  near(tide['up']['metres'],rise)
  for idx,key,value in [(12267,'phase','landing'),(12284,'pins',[False,True]),(12313,'gate',[False,True]),(12329,'permit',True)]:
   assert at(idx)['t']['l'][key]==value and at(idx-1)['t']['l'][key]!=value
  assert all(r['t']['train'][0]==deck and r['t']['train'][1]==0 for r in rows[9199:12330])
 calls=span(q['n']for q in rows[7134:] if q['t']['calling']);assert len(calls)==1 and calls[0][0]==7135
 mounted=span(q['n']for q in rows[7134:]if q['t']['mounted']);assert len(mounted)<=1
 if calls[-1][-1]<N and not m.get('error'):
  near(tide['emptyRail']['metres'],high-home);near(tide['up']['metres'],rise)
  stop=at(calls[0][1]+1)['t'];assert stop['canBoard']and stop['train'][1]==0 and stop['station']==m['station']['high']['id']
 if mounted:
  board=next(a[0]for a in clicks if a[1]=='board')
  assert board>calls[0][1]and at(board)['t']['canBoard'] and board<mounted[0][0]
  assert at(board)['link']['shellXYZ']==at(mounted[0][0])['link']['shellXYZ']
  assert all(not q['t']['calling']for q in rows[board:])
 full=m['kind']=='finished' and m['condition']=='EMPTY_UP_LOADED_DOWN_EXIT'
 last=rows[-1];t=last['t'];l=t['l'];a=t['call']
 tm=[0]+[q['link']['time']for q in rows]
 frozen=span(i for i in range(1,N+1) if abs(tm[i]-tm[i-1])<1e-8)
 numFrozen=sum(b-a+1 for a,b in frozen);near(tm[-1],(N-numFrozen)/60,1e-7)
 gaps=[q['n'] for q in rows if not q['busy']and not q['ground']]
 running=dict(clockFrozen=frozen,clockFrozenCount=numFrozen,clockAdvanced=N-numFrozen,walkingOffGround=gaps,peakActorStep=max(r['delta']for r in rows),
    peakActorAt=max(rows,key=lambda q:q['delta'])['n'],fullActivations=sum(q['active']==7784 for q in rows))
 assert gaps==[6581]
 if full:
  end=m['end'];term=m['terminal'];summary=term['final']
  assert end['steps']==term['checked']==summary['n']==summary['solves']==N and summary['live'] and summary['legacy']==8
  assert end['airTicks']==len(gaps) and end['climbTicks']==0 and term['fullTicks']==0 and term['activeRange']==[106,106]
  near(end['maxStep'],running['peakActorStep'])
  assert term['body']==last['link']['tideBody']==803158892473 and term['coach']['body']==last['link']['coach']['body']
  assert term['tide']['train']==t['train']and summary['p']==last['p'] and summary['time']==tm[-1]
  assert term['tide']['ground'] and term['tide']['capsule'] and not term['tide']['busy'] and not term['tide']['mounted']
  assert term['tide']['canBoard']and term['tide']['station']==m['station']['low']['id']
  changesInSaves=[q['n']for q in rows if q['t']['saves']!=(rows[q['n']-2]['t']['saves'] if q['n']>1 else 0)]
  assert changesInSaves==[1559,1597,3813,17418,27935]
  assert [at(n)['t']['saves']for n in changesInSaves]==[1,2,3,4,5] and end['saves']==len(changesInSaves)
  # The original SaveBook writes a slot only when its serialized value changes.
  assert term['compatibilitySlots']==2 and end['writes']==5
  running['saveObservations']=changesInSaves
  near(tide['riderRail']['metres'],high-home);near(tide['down']['metres'],rise)
  f=marks['low-stable']['feet'];assert f['dry'] and f['canStand']and not f['capObstruction']
  assert len(clicks)==18 and all(q['enabled']and q['ground']and q['t']['canBoard']and not q['busy']and q['post']['segment']=='on-platform'for q in rows[-48:])
  assert last['post']['exit']['id']==m['station']['low']['id']and last['post']['exit']['capsuleEnabled']
  assert math.dist(last['p'],m['station']['low']['platform']['center'])<.08
  assert t['train'][0]==home and t['train'][1]==0 and t['z']['selected']=='main'and l['side']=='low'
 if m['kind']=='suspended':
  p=m['pauses'][-1];st=p['state']
  assert p['rawSHA']==m['rawSha256'] and st['p']==last['p']and st['n']==st['solves']==N and st['live']and st['legacy']==8
  assert st['tide']['train']==t['train']and st['tide']['l']==l and st['coach']['body']==last['link']['coach']['body']and st['time']==last['link']['time']
 for p in m['pauses']:
  if p['n']<N:assert p['resumedSHA']==p['snapshotSHA'] and p['resume']
 assert last['perf']['motion']['starts']==last['perf']['motion']['ends']==3
 assert last['perf']['cabin']['sealed']==last['perf']['cabin']['released']==1
 return dict(runtime=running,interlocks=interlocks(rows,m,full),rider=rider(rows,m,events,full),handover=handover(rows,m) if N>15837 else None,session=m['session']['id'],ticks=N,seconds=N/60,kind=m['kind'],fullJourney=full,raw=m['rawSha256'],project=m['projectionsSha256'],
    walk=steps,corner=corner,strictGround=False,walkPlayable=True,coach=coach,clicks=clicks,tide=tide,changes=changes,calls=calls,mounted=mounted,
    maxStep=max(r['delta']for r in rows),maxSeatError=maxSeat,guard83=last['perf']['motion'],guard85=last['perf']['cabin'],
    final=dict(n=N,stage=last['link']['stage'],p=last['p'],body=(last['post']or{}).get('body',last['link']['shellXYZ']),
     station=t['station'],train=t['train'],liftY=l['y'],liftV=l['v'],liftPhase=l['phase'],calling=t['calling'],mounted=t['mounted'],
     segment=(last['post']or{}).get('segment'),held=(last['post']or{}).get('held'),arm=a['arm'],reason=a['reason'],block=a['block'],gameTime=last['link']['time']),
    rejected=mutations(rows,m))
if __name__=='__main__':
 args=[x for x in sys.argv[1:]if not x.startswith('--')]
 base=Path(args[0]) if args else here
 rows,meta,events=evidence(base/'raw')
 audit=analyse(rows,meta,events);path=base/'audit.json'
 if '--write' in sys.argv:path.write_text(json.dumps(audit,indent=2,ensure_ascii=False,allow_nan=False)+'\n')
 else:assert read(path)==audit
 print('PASS evidence',audit['ticks'],audit['kind'],'rejected',len(audit['rejected']),'strict ground FAIL','full journey',audit['fullJourney'])
 if '--complete' in sys.argv and not audit['fullJourney']:raise SystemExit(2)
 if '--strict-ground' in sys.argv and not audit['strictGround']:raise SystemExit(3)
