"""Read and audit one native recording at a time. Export no save contents or runtime assets."""
import json,sys,math
from pathlib import Path
from prepare import verify,sha
if not __debug__:raise SystemExit('enable assertions')
def load(f):return json.loads(Path(f).read_bytes())
def dump(f,x):
 Path(f).write_text(json.dumps(x,ensure_ascii=False,indent=2,allow_nan=False)+'\n')
def compact(x):return json.dumps(x,separators=(',',':'),ensure_ascii=False,allow_nan=False)
def order(xs):
 a=[]
 for x in xs:
  if not a or x!=a[-1]:a.append(x)
 return a
def read(path,prod,part=False):
 name=path.name
 done=not part
 rec=load(path/('complete.local.json' if done else 'partial.local.json'))
 identity=verify(prod)
 assert rec['source']==identity['source'] and rec['inputs']['manifest']==identity['web'] and rec['inputs']['model']==identity['model']
 assert rec['legacyInput'] and rec['flags']==load(prod/'result.json')['observed']['effective']
 assert rec['test']==sha((path/'yard.mjs').read_bytes()+(path/'host.ts').read_bytes())
 assert rec['settlement'] and rec['tour']['collisionDelta']==0 and rec['tour']['quality']==2
 assert rec['probe']['rig']==65 and rec['probe']['clips']==28 and rec['probe']['quality']==2
 assert rec['bootstrap']['vehicles']==5 and rec['bootstrap']['lifts']==2 and rec['bootstrap']['buffers']==[True,True]
 assert rec['bootstrap']['authority']=='native-services-only' and rec['bootstrap']['restored']
 assert rec['bootstrap']['owners']==['m02.silver-foothills','m02.jade-mirror.intertie.passage','m02.ridge-tide']
 assert rec['bootstrap']['closedPort']=='m02.ridge-link.run.end' and not rec['bootstrap']['publicRoute']
 assert rec['trip']['shaft']['id']=='m02.ridge-tide.loaded' and rec['trip']['shaft']['noPublicRouting']
 assert rec['trip']['shaft']['externalCap']['id']=='m02.ridge-link.saddle.limit' and rec['trip']['shaft']['externalCap']['hit']>0
 assert rec['candidateKeys']==['windstars.u01-g-m02-unified-copy-v2.windstars.save.2','windstars.u01-g-m02-unified-copy-v2.wind-stars-v1']
 assert all(sha((prod/'coach'/k).read_bytes())==v for k,v in rec['changes'].items())
 files=sorted(path.glob('steps-*.local.jsonl'))
 assert all(p.name==f'steps-{i:03}.local.jsonl' for i,p in enumerate(files,1))
 raw=b''.join(f.read_bytes() for f in files);rows=[json.loads(x) for x in raw.splitlines()]
 if done:
  assert sha(raw)==rec['reads']['rawHash'] and rec['reads']['parts']==len(files)
  assert rec['path']['worldSteps']==rec['ticks']==rec['reads']['checked']==len(rows) and rec['path']['noRescueWarp']
 else:
  rows=rows[:rec['ticks']]
  assert len(rows)==rec['ticks']
  raw=b''.join(raw.splitlines(keepends=True)[:len(rows)])
 prev=rec['bootstrap']['position'];lastCar=1.8
 commands=[];legs=[];compactRows=[];last=[0]*9
 for i,r in enumerate(rows,1):
  z=r['transfer'];c=r['coach'];l=z['l'];enabled=r['enabled'];g=r['ground']
  assert r['steps']==r['solves']==r['n']==i and r['legacyCount']==8
  assert r['vehicles']==5 and r['lifts']==2 and r['buffers']==[True,True] and z['health']==100
  assert enabled!=r['busy'] and not r['fallback'] and not r['guardFallbacks'] and 106<=r['active']<7784
  m=r['perf']['motion'];cb=r['perf']['cabin']
  assert not m['revoked'] and not m['reason'] and not m['refused'] and not m['revokes'] and not cb['failure']
  assert abs(math.dist(r['p'],prev)-r['delta'])<1e-7 and r['delta']<.8
  prev=r['p'];s,v,k=z['train'];assert abs(s-lastCar)<.021 and abs(v)<=1.15001
  lastCar=s
  if c:
   assert c['same'] and c['receiver'] and not c['donor'] and c['shaft'] is None and not c['queue']
   if c['door']:assert c['v']==0 and c['fixed'] and c['phase']=='docked'
   if c['lock']:assert not enabled and c['seat']=='seated' and not c['door'] and r['active']==106 and cb['live']
  if l:
   assert l['id']=='m02.ridge-tide.loaded' and l['phase']!='fault' and l['movingWithPin']==0
   if abs(l['dy'])>1e-9:
    assert l['deckFit'] and l['rider'] and l['brake']=='brake' and not any(l['pins']) and v==0 and not any(l['gate'])
    assert l['owner']==l['id'] and l['custody']=='deck' and not enabled and all(l['ports'])
  if z['phase']=='ride':
   assert z['activeId']=='m02.ridge-tide' and not enabled
   if not l:assert i>1 and rows[i-2]['transfer']['phase']=='board' and v==0

  if z['canBoard']:assert z['operator'] and enabled and g
  for a in r['input'][1]:
   if a[0] in ['rail','yard','keyboard']:commands.append([i,*a])
  if not legs or legs[-1][0]!=z['segment']:legs.append([z['segment'],i,i])
  else:legs[-1][-1]=i
  f=z['originClear'];tw=z['turnout']
  bits=[g,enabled,r['air'],r['climb'],r['wall'],z['operator'],z['canBoard'],z['phase']=='ride',c and c['seat']=='seated',c and c['lock'],c and c['door'],cb['live'],tw and tw['authorized'] and tw['real']['locked']=='west' and tw['real']['proved'],l and l['ready'],l and l['permit'],l and l['phase']=='transfer',l and l['rider'],l and l['deckFit'],l and l['brake']=='brake',l and l['pins'][0],l and l['pins'][1],l and l['gate'][0],l and l['gate'][1],bool(z.get('blocked')),bool(f and f[0] is not None),l and l['owner']=='m02.ridge-tide.loaded',tw and tw['denied']>0,tw and tw['real']['moving'],tw and tw['real']['occupied'],z['layer']=='L-1',z['layer']=='L-2',z['layer']=='L+1']
  # Position, exact service coordinates, height of the deck, support and normal.
  fields=[*r['p'],s,v,c['s'] if c else 0,l['y'] if l else 0,(f[0] or 0) if f else 0,(f[1] or 0) if f else 0]
  values=[round(x*1e6)for x in fields]
  compactRows.append(' '.join(str(a-b) if a!=b else '.' for a,b in zip(values,last))+' '+format(sum(1<<i for i,b in enumerate(bits) if b),'x')+' '+str(r['active']))
  last=values
 def window(a,b):
  assert 0<=a<b<=len(rows)
  z=rows[a:b];walk=[k for k in z if k['enabled']]
  y=[r['p'][1] for r in z];floor=[r['transfer']['originClear'] for r in walk]
  return dict(after=a,through=b,steps=len(z),meters=sum(k['delta'] for k in z),horizontal=sum(math.dist(r['p'][::2],p['p'][::2]) for r,p in zip(z,rows[a-1:b-1])) if a else None,
    y=[min(y),max(y)],enabled=len(walk),grounded=sum(r['ground']for r in walk),air=sum(r['air']for r in z),wall=sum(r['wall']for r in z),climb=sum(r['climb']for r in z),
    support=sum(f[0] is not None for f in floor),minNormalY=min((f[1] for f in floor if f[1] is not None),default=None),
    maxGap=max((abs(r['p'][1]-f[0]) for r,f in zip(walk,floor) if f[0] is not None),default=None),
    minHeadroomTo5m=min((f[2] if f[2] is not None else 5 for f in floor),default=None),
    boardTicks=sum(r['transfer']['canBoard']for r in z),operatorTicks=sum(r['transfer']['operator']for r in z),layers=order(r['transfer']['layer']for r in z),
    maxStep=max(r['delta']for r in z),activeRange=[min(r['active']for r in z),max(r['active']for r in z)])
 events=[]
 for k in rec['trip']['steps']:
  x={a:v for a,v in k.items() if a not in ['sig','lift','proof','reverse','exit','floor','old','role','blocker'] and v is not None}
  if k['role']:x['role']=k['role']
  if k.get('blocker'):x['blocker']=k['blocker']
  if k.get('floor'):
   f=k['floor'];x['foot']={a:f[a]for a in ['floorY','gap','headroomM','dry','canStand']};x['foot'].update(normalY=f['normal']['y'] if f['normal'] else None,shape=f['support']['shape'] if f['support'] else None,clear=f['capObstruction'] is None)
  if k['role']=='m02.ridge-tide' or k['name'] in ('high-exit','low-exit'):
   for key in ['lift','sig','reverse','proof','exit']:
    if k.get(key) and (key!='proof' or k['name'] not in ('start','board-low','lower-signal','signal-brake','west-lock','info','status')):x[key]=k[key]
  assert k['old']==8 and k['n']<=len(rows)
  events.append(x)
 marks=[{k:v for k,v in x.items() if k in ['s','tick','position','m','noExit','coach','originalMine','hits','closed','error','refused']} for x in rec['events'] if 'position'in x]
 em={e['name']:e['n'] for e in events};mm={x['s']:x['tick'] for x in marks}
 intervals={}
 if mm.get('safe') and em.get('High'):
  for k,a,b in [('fromSafe',mm['safe'],em['High']),('fromRamp',mm['ramp-out'],em['High']),('fromDoor',mm['door-line'],em['High'])]:
   if b>a:intervals[k]=window(a,b)
  if em.get('steady',0)>em['High']:intervals['stationWait']=window(em['High'],em['steady'])
 if 'high-exit' in em:
  h=em['high-exit']
  if 'outside-coach' in em and em['outside-coach']>h:intervals['walkToCoachRamp']=window(h,em['outside-coach'])
  elif 'ramp-in' in em and em['ramp-in']>h:intervals['walkToCoachRamp']=window(h,em['ramp-in'])
  if mm.get('at-coach-berth',0)>h:intervals['walkToCoach']=window(h,mm['at-coach-berth'])
  if em.get('High',0)>h:intervals['fromCoachReturn']=window(mm['safe'],em['High'])

 if rec.get('trips'):
  assert abs(rec['trips']['occupiedM']-37.47857969867)<1e-8 and rec['trips']['unchangedMine']
  assert rec['trips']['motions']==['calling','docked','outbound','east','inbound','docked']
  assert rec['trips']['lockedTicks']==sum(int(bool((r['coach']or{}).get('lock')))for r in rows)==2194
  assert sum(r['perf']['cabin']['live'] for r in rows)==2194
  assert not rec['contacts']
 tg=rec['trip'];errors=[x.splitlines()[0]for x in tg.get('errors',[])]
 q={'case':name,'completeRecording':done,'origin':tg['originStation'],'startUTC':tg['started'],'endUTC':tg.get('end'),'driverSha256':sha((path/'yard.mjs').read_bytes()),'rawSha256':sha(raw),
    'identity':identity,'oldKeys':8,'oldWrites':0,'oldCheckRounds':len(rows),'candidateWrites':tg.get('writes'),'saves':tg.get('saves'),
    'vehicles':5,'lifts':2,'buffers':2,'controlled':7784,'preexistingOwners':rec['bootstrap']['owners'],'quality':2,'bones':65,'clips':28,
    'fallbackSteps':sum(r['active']==7784 for r in rows),'guardFailures':0,'afterRestoreWarpCalls':0,'tide':tg['shaft']['id'],
    'legacySyntheticHash':rec['legacyInput'],'steps':len(rows),'solves':rows[-1]['solves'],'summary':window(0,len(rows)),
    'segments':legs,'events':events,'markers':marks,'inputs':commands,'windows':intervals,'coach':rec.get('trips'),'errors':errors,
    'rideRevision':order(r['transfer']['serial']for r in rows if r['transfer']['serial'] is not None),
    'liftPhase':order(r['transfer']['l']['phase']for r in rows if r['transfer']['l']),'outerRailMeters':sum(abs(r['transfer']['train'][0]-p['transfer']['train'][0]) for p,r in zip(rows,rows[1:])),
    'movingDeckSteps':sum(1 for r in rows if (l:=r['transfer']['l']) and abs(l['dy'])>1e-9),
    'onboardYTravel':sum(abs(l['dy'])for r in rows if (l:=r['transfer']['l'])),
    'endTide':rows[-1]['transfer']['train'],'endPosition':rows[-1]['p'],'lastBlocker':rows[-1]['transfer'].get('blocked'),
    'maxVelocity':max(abs(r['transfer']['train'][1])for r in rows),'tideStops':tg['shaft']['stop'][:2],
    'finalLiftRead':next((r['transfer']['l']for r in reversed(rows)if r['transfer']['l']),None)}
 q['level']={'restored':rec['bootstrap']['position'],'coachRoute':tg['route'],'low':tg['low'],'high':tg['high'],'strokeM':tg['shaft']['rise'],'center':tg['shaft']['center'],'seams':tg['shaft']['seams'],'closedPort':rec['bootstrap']['closedPort'],'noPublicRouting':True,'externalCap':tg['shaft']['externalCap']}
 q['probes']=[]
 for pr in tg['clearance']:
  assert pr['n']<=len(rows) and math.dist(pr['p'],rows[pr['n']-1]['p'])<.000002
  q['probes'].append({k:v for k,v in pr.items()if k!='ahead'}|{'rays':pr['ahead'][0]['rays'],'ahead':[[a['d'],a['floor'],a.get('normal',{}).get('y')]for a in pr['ahead']]})
 q['airIntervals']=[]
 for i,r in enumerate(rows):
  if not r['enabled'] or r['ground']:continue
  if i==0 or rows[i-1]['ground'] or not rows[i-1]['enabled']:q['airIntervals'].append([i+1,i+1])
  else:q['airIntervals'][-1][1]=i+1
 q['activeCounts']=sorted(set(r['active'] for r in rows))
 q['inputLogHash']=sha((path/'commands.local.jsonl').read_bytes())
 q['oldWritesVerified']=done
 q['motion']={k:rows[-1]['perf']['motion'][k]for k in ('starts','ends','revokes','refused','direct','demand','rayPairs','walkerClear')}
 q['elevated']={k:rows[-1]['perf']['cabin'][k]for k in ('sealed','released','prewarms','woken','checks','targets','stops','failure','arrival','live')}
 q['groundAtEnd']=rows[-1]['ground'] and rows[-1]['enabled']
 q['movingWindow']=[min((r['n']for r in rows if (l:=r['transfer']['l']) and abs(l['dy'])>1e-9),default=None),max((r['n']for r in rows if (l:=r['transfer']['l']) and abs(l['dy'])>1e-9),default=None)]
 q['coachBodyY']=[min((r['transfer']['coachBody']['y']for r in rows if r['transfer'].get('coachBody') and r['coach']['lock']),default=None),max((r['transfer']['coachBody']['y']for r in rows if r['transfer'].get('coachBody') and r['coach']['lock']),default=None)]
 if name=='three':
  if 'seated' in mm:
   seated=mm['seated']
   occupied=rows[-1]['coach']['s']-rows[seated-1]['coach']['s']
   q['seatTravel']={'from':seated,'to':len(rows),'coachM':occupied,'lockSteps':sum(bool(r['coach'] and r['coach']['lock'])for r in rows[seated:]),'endCoach':rows[-1]['coach'],'tideStationary':all(r['transfer']['train']==rows[seated-1]['transfer']['train']for r in rows[seated:])}
   assert q['seatTravel']['tideStationary'] and q['seatTravel']['coachM']>=0
  q['movingDeckCustody']=dict(wholeCar=True,rider=True,brake=True,outerVelocityZero=True,pinsEngaged=0,portsProved=True,openGateCount=0)
  q['lastFoot']=next((e.get('foot') for e in reversed(events) if e.get('foot')),None)
  if 'high-stop' in em:
   e=next(e for e in events if e['name']=='high-stop')
   q['highBerthErrorM']=e['train'][1]-q['tideStops'][1][1]
  if 'high-exit' in em:
   h=em['high-exit'];z=rows[h-1]['transfer'];s0=z['train']
   q['highExitReport']=dict(tick=h,point=rows[h-1]['p'],grounded=rows[h-1]['ground'],capsule=rows[h-1]['enabled'],train=s0,canBoard=z['canBoard'],layer=z['layer'],sameTideAfterExit=all(r['transfer']['train'][:2]==s0[:2] for r in rows[h:]))
   q['postExitMountedCoachSteps']=sum(int(bool((r.get('coach') or {}).get('lock'))) for r in rows[h:])
   q['postExitStationaryTideSteps']=sum(int(r['transfer']['train'][:2]==s0[:2]) for r in rows[h:])
   q['postExitOtherTideMotion']=sum(abs(r['transfer']['train'][0]-p['transfer']['train'][0]) for r,p in zip(rows[h:],rows[h-1:]))
   if not em.get('reboard-high'):
    assert q['highExitReport']['sameTideAfterExit'] and q['postExitOtherTideMotion']==0
  q['layerChanges']=[[r['n'],r['transfer']['layer'],r['p'][1]] for i,r in enumerate(rows) if i==0 or r['transfer']['layer']!=rows[i-1]['transfer']['layer']]
 if done and name=='two':
  assert em['High']<em['steady']==len(rows) and len(q['probes'])==2
  site=q['probes'][-1]
  assert site['gap']<.10 and site['feet']['canStand'] and site['feet']['dry'] and site['feet']['capObstruction'] is None
  assert not site['block'] and site['rays']==[None]*5 and abs(site['feet']['floorY']-site['high'][1])<.00001
  assert all(r['transfer']['train']==rows[0]['transfer']['train']for r in rows)
  assert all(r['ground'] and r['enabled'] and not r['transfer']['canBoard'] and not r['transfer']['operator'] for r in rows[em['High']-1:])
  assert intervals['stationWait']['steps']==48
  assert not errors
 return q,compactRows
def write(path,prod,to,part=False):
 data,rows=read(path,prod,part)
 to.mkdir(exist_ok=True,parents=True)
 (to/(path.name+'.commands.jsonl')).write_bytes((path/'commands.local.jsonl').read_bytes())
 paths={}
 for i in range(0,len(rows),920):
  key=path.name+'-%02d.txt'%(i//920+1)
  blob=('\n'.join(rows[i:i+920])+'\n').encode()
  (to/key).write_bytes(blob);paths[key]=sha(blob)
 data['table']=paths
 dump(to/(path.name+'.json'),data)
 print(path.name,len(rows),len(paths),data['summary'],data['windows'],data['errors'])
if __name__=='__main__':
 write(*map(Path,sys.argv[1:4]),'--partial' in sys.argv[4:])
