"""Recompute the recorded game/control assertions offline. No engine, profiles or network."""
import json,itertools,base64,gzip,math,hashlib
from pathlib import Path
from types import SimpleNamespace as Fields
assert __debug__
here=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def data(f):return (here/f).read_bytes()
def get(f):return json.loads(data(f))
def rows(key,metadata):
 b=gzip.decompress(base64.b64decode(data(key+'.jsonl.gz.b64').strip(),validate=True))
 assert sha(b)==metadata['hash'],key
 return list(map(json.loads,b.splitlines()))
def span(vals):
 v=list(vals);return [min(v),max(v)]
def transitions(fs):
 return [[next(items).step,name]for name,items in itertools.groupby(fs,key=lambda r:r.anim)]
def xy(p,q):return round(math.hypot(p.x-q.x,p.z-q.z),5)
def req(obs,pairs):
 for s,n in pairs:
  assert obs[s].anim==n,(s,n,obs[s].anim)
def grounded(r):return r.grounded and not r.air and r.hold<0 and not r.queue
def checkidle(r):return grounded(r) and r.anim=='idle'
def asframes(r):
 return {u[1]:Fields(**dict(zip(cols,u[1:],strict=True)))for u in r if u[0]=='frame'}
def steps(r):return [e[1:7]for e in r if e[0]=='event']
def order(r):return [u for u in r if u[0]=='frame']
def common(a,b):
 return min([k for k,p in enumerate(zip(a,b)) if p[0]!=p[1]]+[min(len(a),len(b))])
g=get('geometry.json');actor=g['actor'];stone=g['stone'];traces=get('runs.json');rosters=get('rosters.json')
assert g['sourceCount']==876 and g['webCount']==101 and actor['bones']==65 and len(actor['clips'])==28 and actor['triangles']==169202
assert g['files']['liora.glb']=='cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
assert g['source']=='9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3'
assert g['webManifest']=='df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e'
assert abs(stone['A'][1][0]-stone['B'][1][0]-.56052450)<1e-7
assert stone['triangles']==522 and stone['edgesSharedTwice']==783
qa={'A':'6bf56cd26161375d8fbbfcbf34aab4aa3840d99fbbf3ca4c554be9e2f20e3004'}
for a,p,q in [('B','pilot.json','stone.patch'),('C','surface.json','surface.patch')]:
 ri=get(p)
 assert ri['patch']==sha(data(q))and ri['before']==g['files'][ri['file']] and ri['duplicateRejected']and ri['reverseExact'] and ri['reapplyExact']
 qa[a]=ri['inventory']['observed']
assert len(set(qa.values()))==3
for a,m in rosters.items():
 r=m['roster'];d=r['stone']
 assert m['arm']==a and m['note0']==['',106,12,[True,True]]and m['note1']==['forEachCollider',7784,12,[True,True]]
 assert r['remaining']==19635 and r['signature']==rosters['A']['roster']['signature']
 assert d[4:]==[True,True,False,4294967295,4294967295]
 if a in ('A','B'):
  assert d[2]==1
  for i,sgn in enumerate([-1,1]):
   assert math.dist([v+sgn*w for v,w in zip(d[0],d[3])],stone[a][i])<1e-5
 else:
  assert a=='C'and d[2]==6 and math.dist(d[0],stone['position'])<1e-5
  assert abs(d[1][1]-math.sin(math.radians(stone['yaw']/2)))<1e-6
assert sorted(rosters)==list('ABC')
cols=traces['clear-A']['columns']
raw={name:rows(name,m)for name,m in traces.items()}
for m in get('interrupts.json'):
 if 'hash'in m:raw[m['key']]=rows(m['key'],m)
frames={name:asframes(rr)for name,rr in raw.items()}
summary={}
for name,m in traces.items():
 seq=list(frames[name].values());k=m['stock']
 assert k['qa']==qa[name[-1]] and k['manifest']==g['webManifest'] and k['source']==g['source']
 assert (k['vehicles'],k['lifts'],k['bones'],k['clips'])==(5,2,65,actor['clips'])
 assert m['dt']==1/60 and m['quality']==2 and not m['adaptive'] and m['resolution']==1 and m['errors']==0
 assert m['fixed']==m['frames']==len(seq)>0 and m['columns']==cols
 assert all(f.step==i and not f.busy and not f.mounted and f.buffers==1 and f.enabled and f.hp==100 and f.clip in actor['clips'] and math.isfinite(f.x+f.y+f.z)for i,f in enumerate(seq,1))
 assert checkidle(seq[-1]) and seq[-1].left<=0
 summary[name]=dict(steps=len(seq),events=len(steps(raw[name])),transitions=transitions(seq),registered=span(f.registered for f in seq),active=span(f.active for f in seq),lastQueries=seq[-1].queryTotal)
assert order(raw['first'])==order(raw['edge-A'])[:267] and len(order(raw['first']))==267
assert steps(raw['first'])==[u for u in steps(raw['edge-A'])if u[0]<=267]
assert frames['first'][267].anim=='air' and not grounded(frames['first'][267])
assert len(frames['census-in-route'])==13 and frames['census-in-route'][13].active==7784 and not frames['census-in-route'][13].buffers
f=frames['clear-A'];edge=frames['edge-A']
req(f,[(22,'walk'),(32,'run'),(45,'sprint'),(46,'jump'),(130,'land'),(151,'idle'),(159,'dodge'),(181,'slash1'),(201,'lunge'),(227,'thrust'),(262,'idle'),(273,'charge'),(294,'idle'),(328,'charge'),(329,'idle'),(336,'frost'),(461,'land'),(486,'lunge'),(540,'run'),(545,'sprint'),(576,'slash1'),(615,'charge'),(622,'idle'),(637,'walk'),(647,'slash1'),(675,'idle')])
assert f[328].hold>0 and f[328].sword and f[328].charge and all(checkidle(f[i]) and not f[i].sword and not f[i].charge for i in range(329,336))
assert all(f[i].anim=='frost'for i in range(336,434))
assert f[485].cooldown>0 and not f[485].sword and f[486].sword and f[486].cooldown>0 and xy(f[486],f[527])>5.4
assert f[575].hold>0 and f[576].hold<0 and checkidle(f[622])
assert any(e[1:4]==[575,'pointercancel','attack']and e[8]>0 and not e[9]for e in raw['clear-A']if e[0]=='event')
assert any(e[1:4]==[575,'keyup','KeyZ']and e[8]<0 and e[9]=='slash'for e in raw['clear-A']if e[0]=='event')
req(edge,[(13,'jump'),(62,'fall'),(65,'plungePrep'),(76,'plunge'),(80,'plungeLand'),(118,'idle'),(119,'start'),(128,'walk'),(140,'slash1'),(205,'climb'),(219,'glide'),(266,'air'),(287,'land'),(325,'run'),(364,'slash1'),(392,'idle')])
assert all(edge[i].anim=='plungeLand'and grounded(edge[i]) for i in range(80,118))
assert edge[137].hold>0 and edge[140].hold<0 and all(checkidle(edge[i])for i in range(308,316))
assert any(e[1:5]==[137,'pointerup','attack',36]and e[8]>0 and not e[9]for e in raw['edge-A']if e[0]=='event')
assert any(e[1:5]==[139,'pointerup','attack',35]and e[8]<0 and e[9]=='slash'for e in raw['edge-A']if e[0]=='event')
# Same tick control schedule. Edge route waits for natural landing, so compare only to tick 227.
for k in 'ABC':
 key='approach-'+k
 assert len(frames[key])==314 and len(steps(raw[key]))==14 and steps(raw[key])==steps(raw['approach-A'])
 req(frames[key],[(22,'walk'),(263,'slash1'),(291,'idle')])
 assert all(checkidle(frames[key][i])for i in range(291,315))
 assert [e for e in steps(raw['edge-'+k])if e[0]<=227]==[e for e in steps(raw['edge-A'])if e[0]<=227]
assert raw['clear-A']==raw['clear-C']
poseExact = traces['clear-A']['poseDigest']==traces['clear-C']['poseDigest']
# A distinct visual gate. The first replay failed exact pose equality. Do not conflate this with input recovery.
assert not poseExact, 'this report describes the archived mismatch only'
assert order(raw['approach-A'])[:50]==order(raw['approach-C'])[:50]
assert order(raw['edge-A'])[:203]==order(raw['edge-C'])[:203]
req(frames['approach-A'],[(52,'climb'),(61,'climb'),(63,'air'),(64,'glide')])
req(frames['approach-B'],[(63,'walk'),(64,'jump'),(135,'land'),(204,'air'),(225,'land')])
req(frames['approach-C'],[(63,'walk'),(64,'jump'),(140,'land'),(161,'idle'),(204,'walk'),(206,'run')])
req(frames['edge-C'],[(80,'plungeLand'),(140,'slash1'),(218,'sprint'),(219,'jump'),(305,'land'),(343,'run'),(382,'slash1'),(410,'idle')])
assert all(f.anim not in ('climb','glide') for name in ('edge-C','approach-C')for f in frames[name].values())
assert all(grounded(frames['approach-C'][i])for i in range(140,195))
assert len(frames['edge-B'])==445 and all(checkidle(frames['edge-B'][i])for i in range(442,446))
assert not checkidle(frames['edge-B'][441])
contacts=get('contacts.json')
for k,v in contacts.items():
 assert v['axesChecked']==len(frames[k]) and v['hash']==sha(gzip.decompress(base64.b64decode(data(k+'.jsonl.gz.b64'))))
 for a in v['samples']:
  u=frames[k][a['step']];assert a['foot']==[u.x,u.y,u.z]
 if k.endswith('C'):
  assert .011<v['minSignedGap']<.013 and v['stepsWithin3cm']>10
def sample(k,i):
 return next(t for t in contacts[k]['samples']if t['step']==i)
for k,s in [('approach-A',51),('edge-A',204)]:
 hit=contacts[k]['firstWall'][0]
 assert hit['step']==s and abs(hit['point'][0]-stone['A'][1][0])<1e-5 and hit['modelDistance']>.68
assert sample('approach-B',194)['modelDistance']>.42 and sample('approach-B',194)['lowerSphereAirGap']>.26
assert .011<sample('approach-C',194)['lowerSphereAirGap']<.013
meta=get('meta.json');lease=get('lease.json');web=list(map(json.loads,data('web.jsonl').splitlines()))
assert lease['code']==0 and lease['attempts']==1 and lease['exclusive']and lease['released']and lease['driver']==sha(data('touch.mjs'))
assert meta['closed'] and meta['fresh']and meta['pages']==1 and meta['expected']==g['webManifest']and meta['errors']==meta['launcherErrors']==meta['pressedAtEnd']==0
init,=[e for e in web if e['kind']=='ready']
assert init['clips']==actor['clips'] and init['bones']==65 and all(t['visible']and t['enabled']for t in init['controls'].values())
wf=[Fields(**r)for r in web if r['kind']=='frame'];we=[Fields(**r)for r in web if r['kind']=='event']
assert len(wf)==meta['frames']==38 and len(we)==meta['events']==12
assert all(x.safe and x.pins==[True,True]and not x.guardFallback and not x.busy and x.courtSkills and x.quality==2 and not x.adaptive and x.size==[844,390]and x.hp==100 for x in wf)
assert all(a.step<b.step and a.ts<b.ts for a,b in zip(wf,wf[1:]))
assert all(x.trusted and x.device=='touch'for x in we)
active=set()
for e in we:
 if e.type=='pointerdown':
  assert e.id not in active
  if not e.primary:assert e.key=='attack' and e.step==246 and active=={4}
  active.add(e.id)
 elif e.type=='pointerup':active.remove(e.id)
 else:assert e.type=='lostpointercapture'and e.id not in active
assert not active and [(e.key,e.step,e.primary)for e in we if e.type=='pointerdown']==[('jump',84,True),('attack',144,True),('stick',216,True),('attack',246,False)]
w={x.step:x for x in wf}
req(w,[(90,'jump'),(144,'fall'),(156,'plungePrep'),(162,'plunge'),(168,'plungeLand'),(204,'idle'),(222,'start'),(228,'walk'),(246,'walk'),(252,'slash1'),(276,'idle'),(282,'idle')])
assert all(x.grounded for x in wf if x.step>=168) and w[246].p[0]-w[216].p[0]>.25
assert all(x.charge==0 for x in wf)
print(json.dumps(dict(status='BASE CONTROL TRANSITIONS OBSERVED / WEST CONTACT REPRODUCED / B REJECT / C NATIVE ONLY, HOLD OFF',
 actor=actor,web=dict(original=True,cdpTouch=True,software=True,deviceFPS=None,clipFrames=len(wf),trusted=len(we),transitions=transitions(wf),walkX=round(w[246].p[0]-w[216].p[0],6),
  draws=span(x.renderer['calls'] for x in wf),triangles=span(x.renderer['triangles'] for x in wf),registered=span(x.colliders for x in wf)),
 native=summary,controls=dict(exploreSecondsLeft=f[486].cooldown,swordReturnXZ=xy(f[486],f[527]),firstLungeXZ=xy(f[201],f[227]),firstThrustXZ=xy(f[227],f[262]),clearRecordedRowsIdentical=True,clearOriginalBoneDigestEqual=poseExact,visualVerdict="HOLD exact bone equality not met"),
 matched=dict(approachInputs=14,edgeInputsThrough227=len([e for e in steps(raw['edge-A'])if e[0]<=227]),identicalEdgeFramesBeforeCollision=common(order(raw['edge-A']),order(raw['edge-C'])),identicalApproachFramesBeforeCollision=common(order(raw['approach-A']),order(raw['approach-C'])),
  otherDescriptors=19635,boxGap194=sample('approach-B',194)['lowerSphereAirGap'],surfaceGap194=sample('approach-C',194)['lowerSphereAirGap'],assetDistanceFromFoot194=sample('approach-C',194)['modelDistance'],
  minSampledGap={k:contacts[k]['minSignedGap']for k in ['approach-C','edge-C']}),notRun=['candidate raster','physical touch','Android','Windows','damage targets','complete world regression']),indent=1,ensure_ascii=False))
