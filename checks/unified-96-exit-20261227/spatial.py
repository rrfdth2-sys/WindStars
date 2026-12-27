"""Verify production logpoints against an independent geometric oracle. Inputs local only.
Python >=3.10 and NumPy. No browser, network or product writes. Run with assertions on.
"""
from pathlib import Path
from collections import defaultdict,Counter
from itertools import product
from math import floor,hypot,dist,isfinite,sqrt
import hashlib,sys,json,numpy as np
if not __debug__:raise RuntimeError("assertions required")
def sha(data):return hashlib.sha256(data).hexdigest()
def h(f):return sha(f.read_bytes())
def js(f):return json.loads(f.read_bytes())
def digest(x):return sha(json.dumps(x,separators=(',',':'),sort_keys=True).encode())
def vec(x):return np.array(x,dtype=float)
def box(r):return vec([r['min'],r['max']])
def includes(A,B):return np.all((A[:,None,1]>=B[None,:,0])&(A[:,None,0]<=B[None,:,1]),axis=2)
def members(A,B):return set(int(i) for i in np.flatnonzero(includes(A,B).any(axis=0)))
def key(p):return ','.join(str(floor(x/6))for x in p)
def bounds(p,n,r):return vec([np.minimum(p,n)-r,np.maximum(p,n)+r])
def close(a,b):return np.allclose(a,b,atol=1e-8,rtol=0)
def cellgrid(a,b):return [','.join(map(str,v))for v in product(*(range(floor(i/6),floor(j/6)+1)for i,j in zip(a,b)))]
def ids(cells,indices):return set(i for j in indices for i in cells[j][2])
def require(x,msg):
 if not x:raise AssertionError(msg)
def geometry(registry):
 A,C=registry['rows'],registry['cells']
 assert len(A)==7784 and len(C)==527 and registry['grid']==6 and len(registry['bins'])==932
 assert len(set(a[0]for a in A))==len(A) and Counter(a[5]for a in A)=={1:7465,6:319}
 pins=registry['pins'];assert len(set(pins))==2
 solid=vec([a[2:4]for a in A]);owner=vec([c[:2]for c in C]);halos=vec([box(b) for b in registry['halos']])
 assert np.isfinite(solid).all() and (solid[:,1]>solid[:,0]).all()
 assert np.isfinite(owner).all() and (owner[:,1]>owner[:,0]).all()
 assert np.max(np.abs(solid))<32768 and np.max(np.abs(owner))<32768
 grid=defaultdict(list);closures=defaultdict(list);groups=defaultdict(list);keys={}
 for i,(handle,ordinal,lo,hi,shared,shape,p,half,rot,valid)in enumerate(A):
  assert valid and 0<=ordinal<len(C) and isinstance(handle,(float,int)) and isfinite(handle)
  for k in cellgrid(lo,hi):grid[k].append(i)
  if shape==1:
   assert shared is None and min(half)>0
   x,y,z,w=rot
   assert abs(hypot(*rot)-1)<1e-5
   m=vec([[1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y)],
          [2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)],
          [2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]])
   # True oriented box transformed to world, plus the 5 cm registration margin.
   assert close(solid[i],bounds(p,p,abs(m)@vec(half)+.05))
   cellbox=bounds(p,p,hypot(*half)+.05)
   k='stop/'+str(pins.index(i)) if i in pins else key(p)
  else:
   assert shape==6 and not half and p==[0,0,0] and abs(rot[-1])==1
   assert shared and i not in pins
   k=shared;cellbox=solid[i]
  assert keys.setdefault(ordinal,k)==k
  closures[ordinal].append(cellbox);groups[ordinal].append(i)
 # The install registry inserts in construction order. Sealed uses Rapier enumeration instead.
 # Compare exact multiset membership per key. The solver plan order is independently asserted below.
 assert dict(grid)=={k:sorted(v) for k,v in registry['bins']} and len(set(keys.values()))==len(C)
 for j,c in enumerate(C):
  assert groups[j]==c[2]
  hull=vec(closures[j])
  assert close(owner[j],vec([hull[:,0].min(axis=0),hull[:,1].max(axis=0)]))
 for r,i in enumerate(pins):assert close(halos[r],bounds(A[i][6],A[i][6],16))
 return solid,owner,halos,keys
def verify(d,checks,route,partial=False):
 assert route in ('save','journey')
 full=route=='journey'
 previous=js(checks/'web.json');build=js(checks/'build.json')
 assert h(checks/'web.json')=='90fab8922149482a635618af77c0cfa0fd12aec6a3f89d43d508b387b7fe2d08'
 assert h(checks/'build.json')=='31bd2430111debcb6f868239d9e0744c235bad1833aa7846d18d975d6c03a23a'
 assert previous['state']=='HOLD' and previous['limited'] and previous['stats']['bad']==6
 assert previous['checks']['remaining']==['world'] and previous['checks']['fullWeb']=='HOLD'
 assert previous['finalSample']['tick']==4295 and previous['finalSample']['active']==1164
 assert [a['name']for a in previous['events']][-2:]==['return-gate','down']
 assert [a['tick']for a in previous['events'][-2:]]==[4205,4283]
 assert [a['active']for a in previous['events'][-2:]]==[106,1164]
 assert [a['bad']for a in previous['events'][-2:]]==[0,4]
 earlier={q['name']:q for q in previous['events']}
 start=js(d.parent/(d.name+'-start.json'));w=js(d/'web.json')
 assert start['peers']==0 and start['browser']=='Chromium '+w['browser']=='Chromium 158.0.8127.0'
 assert w['driver']==start['driver'] and w['launcher']==start['launcher']==build['launcher']
 assert w['web']==build['web']['sha256'] and w['model']==build['model']
 assert w['entry']==previous['entry'] and w['fresh'] and w['viewport']==previous['viewport']
 assert w['events'][0]['offline'] and 'SwiftShader' in w['events'][0]['engine']
 assert all(len(i['actual'])==1 for i in w['probes']) and len(w['probes'])==6
 assert not w.get('error') and not w.get('errors',[])
 if not full:assert w['saveSHA']=='d8fde256083796a6678307be4b1d9443c2e133d5ed8f747fb08575ba0c923e4f'
 if not partial:
  assert w['state']=='PENDING_SPATIAL_AUDIT' and w['completedControls'] and w['events'][-1]['name']=='end'
  assert w['errors']==[] and h(d/'outside-v2.json')==w['saved']['sha']
  for im in w['images']:assert h(d/(im['name']+'.png'))==im['sha256']
  s=w['stats']
  assert s['minQuality']==2 and s['frames']==s['legacyFrames']==sum(s['phases'].values()) and s['legacy']==8
  assert s['fallbacks']==s['airFrames']==s['climbFrames']==0 and s['steps']==s['solves']>0
  assert s['bad']==s['strictNon106'] and s['activeMin']==106 and s['activeMax']<7784
  assert w['original106']==dict(passed=not s['bad'],bad=s['bad'],strictNon106=s['strictNon106'])
  expected='passenger deploy retract sit vista vista depart return stand retract retract'.split()if full else []
  for k in ['clicks','presses']:assert s[k]==[[e,True]for e in expected]
  end=w['reload']
  assert end['quality']==2 and end['old']==8 and end['hidden'] and end['rects']==0 and end['ground']
  assert end['delta']<.2 and end['buffers']==[True,True] and end['vehicles']==5 and end['lifts']==2
  assert not end['fallback'] and end['active']==106 and end['epoch']==1
  assert abs(dist(w['saved']['p'],end['p'])-end['delta'])<1e-8
  final=w['finalSample']
  assert final['hidden'] and final['ground'] and final['active']==106 and final['oldKeys']==8
 milestones={r['name']:r for r in w['events']}
 for r in w['events']:
  if r['name'] in ['end','reload']:continue
  assert r['quality']==2 and r['bones']==65 and r['clips']==28 and r['oldKeys']==8
  assert r['buffers']==[True,True] and r['vehicles']==5 and r['lifts']==2 and r['draw']>0 and r['triangles']>0
  assert not any(r[k]for k in ['failure','revokes','refused','fallback'])
  assert r['sampledSolves']==r['sampledSteps']
  if r['name'] not in ['down','world','exterior','quiet']:assert r['bad']==0 and r['active']==106
 if full:
  order='start foot align up berth platform choose arrived open aisle inside-refused window ready seated space-clear outbound east inbound back standing doorway plate plate-refused deck closed return-gate down world exterior quiet'.split()
  assert [k for k in milestones if k in order]==order
  assert abs(w['occupiedM']-37.478579698670934)<1e-8
  for k in ['outbound','east','inbound']:
   r=milestones[k];assert r['lock'] and r['activeCabin'] and r['members']==16 and not r['canStand'] and not r['door'] and not r['capsule']
  assert milestones['east']['speed']==0 and milestones['east']['canReturn'] and not milestones['east']['canDeploy']
  assert milestones['back']['released']==1 and milestones['back']['door'] and milestones['back']['legs']==3
  assert milestones['standing']['ground'] and milestones['standing']['capsule']
  assert milestones['inside-refused']['blocked']==1 and milestones['plate-refused']['blocked']==2 and milestones['plate-refused']['door']
  assert not milestones['closed']['fixed'] and not milestones['closed']['door']
  if not partial:assert s['lockedFrames']==sum(s['phases'][k]for k in ['outbound','east','inbound'])>0
 for k in ['return-gate','down','world']:
  assert milestones[k]['ground'] and milestones[k]['error']<.16
 assert not milestones['down']['hidden'] and milestones['world']['hidden']
 assert milestones['quiet']['waited']>=150 and milestones['quiet']['active']==106
 parts=[json.loads(row)for row in (d/'segments.jsonl').read_text().splitlines()]
 assert not any(p['errors']for p in parts)
 if not partial:assert parts[-1]['label']=='end-steps' and not parts[-1]['enabled']
 series=lambda name:sum([p[name]for p in parts],[])
 S=series('steps');F=series('frames');P=series('plans');H=series('snapshots');E=series('events');K=series('keys')
 R=js(d/'registry.json');A=R['rows'];C=R['cells'];pins=set(R['pins'])
 solids,cells,halos,keys=geometry(R)
 assert len(S)>300 and len(H)>15 and len(P)>15 and len(F)>45
 assert len(set(x['n']for x in H))==len(H)
 assert [x['n']for x in S]==list(range(S[0]['n'],S[-1]['n']+1))
 assert [x['serial']for x in F]==list(range(F[0]['serial'],F[-1]['serial']+1))
 kits=parts[-1]['kits']
 assert Counter(x[2] for x in kits)=={'walk':7,'deck':1,'receiver-closed':3} and all(x[-2:] == [True,False]for x in kits)
 assert len(set(x[0]for x in kits))==len(kits) and set(x[0]for x in kits).isdisjoint(set(q[0]for q in A))
 for a in kits:
  if a[1].endswith('exit.6'):
   assert abs(2*a[4][0]-hypot(.365,.125))<1e-5 and abs(2*a[4][2]-1.45)<1e-5
 rows={x['n']:x for x in S};snaps={x['n']:x for x in H};plans={x['n']:x for x in P}
 assert len(plans)==len(P) and set(plans)<=set(snaps) and all(p['bounded'] and p['ordinals'] and not p['reason']for p in P)
 roles=[(a[0],a[1])for a in P[0]['actors']]
 assert len(set(x[0] for x in roles))==len(roles)==44
 assert Counter(x[1] for x in roles)==dict(vehicle=5,lift=2,dynamic=36,player=1)
 assert roles[0]==('player','player')
 roster=defaultdict(list)
 for e in E:roster[e[0]].append(e)
 assert set(roster)<=set(snaps)
 required=set();held=set();live=set();leases={};last=None;baseline=None
 changed=[];directActors=set();lastEvent=None;trigger=[];traces=[];maxStep=0;maxSpeed=0;exposure=0
 contactBoard=[];floors=Counter();physicalHits=0;terrainHits=0;terrainGaps=[];heightCasts=Counter()
 anchor=vec(F[-1]['anchor'])
 for x in S:
  n=x['n'];p=vec(x['p']);q=vec(x['q']);v=vec(x['v']);dt=x['dt'];elapsed=x['elapsed']
  assert x['untouched'] and x['old']==8 and x['quality']==2 and x['capsule'] and x['computed'] and x['ground'] and not x['wall']
  assert x['phase']==('docked' if full else 'yard')
  if full:
   assert x['coach'][:4]==['walk',False,False,True] and not x['coach'][4] and x['coach'][5:]==[False,0,3,2,True]
  assert not any(x[k]for k in ['guardFailure','fallback','revokes','refused','cabin','invalid','mismatch'])
  assert x['active']==x['real']<7784 and x['buffers']==[True,True] and x['epoch']==1
  assert x['receiver'] and x['vehicles']==5 and x['lifts']==2 and x['guardBodies']>0
  assert abs(x['step']-.32)<1e-6 and abs(x['snap']-.31)<1e-6 and abs(x['radius']-.86)<1e-6 and dt==float(np.float32(1/60))
  assert x['solver'][0]==x['solver'][2] and x['solver'][1]==0
  assert np.max(abs(p))<32768 and np.max(abs(q))<32768 and dist(p,q)<.8 and hypot(*v)<48
  if last:
   assert close(p,last['q']) and abs(last['elapsed']+dt-elapsed)<1e-6
   assert abs(hypot(*v)*dt-dist(last['q'],last['p']))<1e-4
   assert x['guardPlans']+x['covered']==last['guardPlans']+last['covered']+1
   assert (n in plans)==(x['guardPlans']==last['guardPlans']+1)
  maxStep=max(maxStep,dist(p,q));maxSpeed=max(maxSpeed,hypot(*v))
  if n in snaps:
   a=snaps[n]
   assert a['n']==n and a['plan']==x['guardPlans'] and a['changes']==x['changed'] and a['elapsed']==elapsed
   boxes=vec([box(z)for z in a['boxes']])
   assert len(boxes)==len(roles) and np.max(abs(boxes))<32768 and (boxes[:,1]>=boxes[:,0]).all()
   if n in plans:
    u=plans[n]
    assert [(q[0],q[1])for q in u['actors']]==roles
    assert close(boxes,vec([bounds(i,j,r)for _,_,i,j,r in u['actors']]))
    radius=x['radius']+12+hypot(*v)*(3+dt)+1+max(abs(p-q))/2
    assert close(boxes[0],bounds((p+q)/2,(p+q)/2,radius))
   overlap=includes(boxes,solids);needed=set(int(j)for j in np.where(overlap.any(axis=0))[0])|pins
   directActors.update(roles[i][0] for i in np.flatnonzero(overlap.any(axis=1)))
   haloMatches=includes(boxes,halos)
   assert list(haloMatches.any(axis=0))==x['halos']
   if haloMatches.any():
    assert list(zip(*np.nonzero(haloMatches)))==[(0,0)]
    assert n in plans and not overlap[0].any()
    zone=members(halos[[0]],solids)
    trigger.append(dict(tick=n,label=x['label'],playerSpeed=round(hypot(*v),9),verticalSpeed=round(v[1],9),horizontalSpeed=round(hypot(v[0],v[2]),9),previousDrop=round(last['p'][1]-p[1],9),
      radius=round(radius,9),overlapY=round(halos[0,1,1]-boxes[0,0,1],9),approachPlan=len(needed),haloHandles=len(zone),haloOnly=len(zone-needed),touchesDirectly=int(overlap[0].sum())))
    needed.update(zone)
   assert len(needed)==x['chosen']
   if n in plans:assert sorted(needed)==plans[n]['selected'] and x['halos']==plans[n]['halos']
   required={A[i][1]for i in needed}
   expanded=boxes+vec([[-6]*3,[6]*3])
   intended=required|members(expanded,cells)
   assert intended==set(a['held'])
   for j in held-intended:
    if j in live:leases[j]=elapsed+1.5
   held=intended
   for j in required:leases[j]=elapsed+1.5
   if baseline is None:
    baseline=required.copy();live=baseline.copy()
    assert len(ids(C,baseline))==106 and len(live)==14
   wake=required-live;live|=wake
   retire={j for j in live-held if leases.get(j,float('inf'))<=elapsed}if last and last['nextRetire']<=elapsed else set()
   if wake or retire:
    assert not(wake and retire)
    tag='wake'if wake else 'retire';reason='guarded-approach'if wake else 'far-exit'
    assert x['last']==reason and all(e[1]==tag and e[3]==reason and e[4]==elapsed and e[5]for e in roster[n])
    assert sorted(e[2]for e in roster[n])==sorted(wake|retire)
    changed.append(dict(tick=n,event=tag,why=reason,groups=sorted(wake|retire),count=len(ids(C,wake|retire)),elapsed=elapsed))
   else:assert not roster.get(n)
   live-=retire
   assert live==set(a['live']) and len(live)==len(a['live'])
   if trigger:
    for j,expiry in a['leases']:
     if j not in baseline:assert abs(expiry-leases[j])<1e-7
   realSet=ids(C,live);membersHash=digest(sorted(realSet))
  # Every current sweep must fit the last plan. No spare handle can be unexplained.
  radius0=x['radius']+12+hypot(*v)*(3+dt)+max(abs(p-q))/2
  now=bounds((p+q)/2,(p+q)/2,radius0)
  slack=vec([now[0]-boxes[0,0],boxes[0,1]-now[1]])
  assert slack.min()>=-1e-7 and slack.max()<=4.000001
  assert x['chosen']==len(needed) and x['live']==len(live) and x['active']==len(realSet) and needed<=realSet and pins<=realSet
  assert x['active']==106+x['woken']-x['retired']
  assert x['changed']==sum(len(i['groups'])for i in changed)
  assert x['halos']==list(haloMatches.any(axis=0))
  if x['active']!=106:exposure+=1
  assert all(q[4] and not q[5]for q in x['contacts'])
  assert all(q[2] and not q[3]for q in x['hits'])
  if x['hits']:physicalHits+=1
  for cid,gap,ny,point,ok,owned in x['contacts']:
   floors[cid.split('exchange.')[-1]]+=1
   assert -.02<=gap<=.06501
   if cid.endswith('exit.6'):contactBoard.append([n,gap,ny])
  if x.get('terrain'):
   terrainHits+=1
   for cell,gap,normal,shape,enabled,owned in x['terrain']:
    assert enabled and not owned
    heightCasts[cell]+=1;terrainGaps.append([n,gap,normal])
  foot=p-vec([0,.86,0])
  assert x['hidden']==(dist(foot,anchor)>10),('panel',n,x['hidden'],dist(foot,anchor))
  traces.append([n,x['active'],membersHash,x['guardPlans'],x['hidden'],x['old']])
  last=x
 assert len(changed)==2 and len(trigger)==1 and changed[0]['event']=='wake' and changed[-1]['event']=='retire'
 enter,leave=changed
 assert enter['tick']==trigger[0]['tick'] and enter['groups']==leave['groups']
 assert len(enter['groups'])==14 and enter['count']==leave['count']==1058
 assert live==baseline and rows[leave['tick']]['retired']==1058
 assert all(x['active']==106 for x in S if x['label']=='quiet') and S[-1]['n']-leave['tick']>=150
 assert set(floors)>={'board',*('exit.'+str(i)for i in range(7))} and contactBoard
 assert any(abs(g-.012)<.002 and ny>.90 for n,g,ny in contactBoard)
 assert all(q['active']==rows[q['tick']]['active'] and q['ground'] and q['anim']!='climb' and q['old']==8 and q['steps']==q['solves'] for q in F if q['tick'] in rows)
 assert all(q['hidden']==(not q['visible'])==(q['display']=='none')==(q['controls']==0)for q in F)
 assert F[0]['visible'] and not F[-1]['visible'] and F[-1]['distance']>12
 assert all(a['tick']+b['steps']==b['tick']for a,b in zip(F,F[1:]))
 assert sum(x['active']!=106 for x in F)==w['stats']['strictNon106']if not partial else True
 assert end['delta']<.2 if not partial else True
 rise=trigger[0];added=ids(C,enter['groups'])
 hitSet=members(halos[[0]],solids)
 assert len(hitSet-added)==1 and len(added-hitSet)==161
 p=vec(rows[enter['tick']]['p']);b=solids[sorted(added)]
 near=float(np.min(np.linalg.norm(np.maximum(np.maximum(b[:,0]-p,p-b[:,1]),0),axis=1)))
 assert len(added)==1058 and all(A[i][5]==1 and A[i][9]for i in added)
 frame=next(f for f in F if f['hidden'])
 step=next(s for s in S if s['hidden'])
 assert not any(not q['hidden'] for q in F if q['tick']>=frame['tick'])
 assert abs(milestones['down']['delta']+4.422)<.01 and milestones['down']['steps']==78
 assert milestones['down']['pushes']==[['KeyS',10]] and milestones['down']['bad']==4
 assert enter['tick']==milestones['return-gate']['tick']+60
 assert enter['tick']<step['n']<leave['tick'] and enter['tick']<frame['tick']<=leave['tick']+6
 return dict(status='PARTIAL_RAW_ONLY' if partial else 'PASS_CONTINUOUS_WEB_SPATIAL' if full else 'PASS_SAVED_WEB_EXIT_SPATIAL',
  scope='Continuous production passenger journey'if full else 'Diagnostic automatic station V2 reload. Yard UI, no active passenger transaction.',
  source=build['source'],web=w['web'],launcher=w['launcher'],model=w['model'],monitor=w['monitorHash'],driver=w['driver'],
  raw={f:h(d/f)for f in ['web.json','registry.json','segments.jsonl']},syntheticLegacySHA=w['legacyHash'],
  priorStrict106={'state':'HOLD','tick':4295,'bad':6,'active':1164,'exit':2,'raw':previous['raw']},strict106=w.get('original106'),
  browser=w['browser'],viewport=w['viewport'],render='SwiftShader',hardwareFPS='UNMEASURED',android='UNMEASURED',quality=2,
  frames=w.get('stats',{}),wholeSteps=[S[0]['n'],S[-1]['n']],observedSteps=len(S),observedFrames=len(F),sampledPlans=len(P),snapshots=len(H),
  perStepLedgerSHA=digest(traces),inputSHA=digest(K),plansSHA=digest(P),aggregate=dict(total=7784,boxes=7465,meshes=319,bins=932,totalGroups=527,cellM=6,actors=44,
   directActors=sorted(directActors),baseGroups=sorted(baseline),base=106,baseSHA=digest(sorted(ids(C,baseline))),max=max(x['active']for x in S),
   extraSHA=digest(sorted(added)),expandedSteps=exposure,groups=[dict(id=i,cell=keys[i],boxes=len(C[i][2]),halo=len(hitSet&set(C[i][2])))for i in sorted(enter['groups'])],
   closestBoxM=round(near,6),trigger=trigger,transitions=changed,graceSec=1.5,retirementCheckSec=.25,afterRetirement=S[-1]['n']-leave['tick']),
  controls=dict(deck=milestones['return-gate']['tick'],down=milestones['down']['tick'],downM=milestones['down']['delta'],downSteps=milestones['down']['steps'],
   downBad=milestones['down']['bad'],outside=milestones['world']['tick'],quiet=milestones['quiet']['tick'],panelStep=step['n'],panelFrameStep=frame['tick'],panelM=round(frame['distance'],6),
   endM=round(F[-1]['distance'],6),hidden=F[-1]['hidden'],visibleControls=F[-1]['controls'],occupiedM=w.get('occupiedM'),phase=S[-1]['phase']),
  support=dict(grounded=len(S),computedGrounded=len(S),capsule=len(S),maxStepM=round(maxStep,8),maxSpeedMps=round(maxSpeed,8),boardChecks=dict(floors),
   terminalContacts=contactBoard,contactTicks=physicalHits,terrainCastTicks=terrainHits,terrainCells=dict(heightCasts),terrainGapM=[min(t[1]for t in terrainGaps),max(t[1]for t in terrainGaps)]if terrainGaps else None,
   enabledMismatches=0,unexplained=0,missingRequired=0,oldKeysEachStep=8,vehicles=5,lifts=2,buffers=2,allActiveSteps=0,solverBypass=0),
  reload=None if partial else {k:v for k,v in end.items()if k!='p'},savedSHA=w.get('saved',{}).get('sha'),screens=w.get('images',[]))
if __name__=='__main__':
 print(json.dumps(verify(Path(sys.argv[1]),Path(sys.argv[2]),sys.argv[3],len(sys.argv)>4),indent=2,ensure_ascii=False))

