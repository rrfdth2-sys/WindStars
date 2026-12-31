"""Recompute the reach of one browser interaction. An incomplete run remains incomplete."""
import sys,json,pathlib,math,base64,gzip,hashlib,collections,statistics,itertools,re
from datetime import datetime,timezone
assert __debug__
P=pathlib.Path
root=P(__file__).resolve().parent
def js(n):return json.loads((root/n).read_bytes())
def sha(b):return hashlib.sha256(b).hexdigest()
def dist(a,b):return round(math.hypot(a[0]-b[0],a[2]-b[2]),5)
def utc(s):return datetime.fromtimestamp(s,tz=timezone.utc).isoformat()
def window(v):
 if not v:return None
 return [min(v),max(v)]
def q(v,p):return sorted(v)[math.ceil(p*len(v))-1]if v else None
def timing(frames):
 spans=[b['ts']-a['ts']for a,b in zip(frames,frames[1:])]
 gaps=[b['wall']-a['wall']for a,b in zip(frames,frames[1:])]
 if not spans:return None
 delta=frames[-1]['step']-frames[0]['step']
 sec=round(sum(gaps)/1000,3)
 return dict(samples=len(frames),advance=delta,stepClockS=round(delta/60,3),elapsedS=sec,
  simSPerWallS=round(delta/60/sec,5)if sec else None,
  rafTimestampDeltaMs=[round(q(spans,p),2)for p in (.50,.95,1)],
  receivedGapMs=[q(gaps,p)for p in (.50,.95,1)])
def pos(t):
 if t is None:return None
 return dict(step=t['step'],phase=t['phase'],xyz=[round(n,4)for n in t['p']],anim=t['anim'],pose=t['pose'],ground=t['grounded'],keys=[t['swim'],t['rise']],height=t['level'])
def find(a,pred):return next((r for r in a if pred(r)),None)
lease=js('lease.json')
build=js('build.json')
meta=js('meta.json')
assert build['previous']=='eb32e3b5beea57182e6972207f1be81ff3b766b8'
assert build['launcher']==lease['launcher']=='24ac29280b68077f01d4e621daecaa17e1d00527f40514b65349ecbab313cb50'
assert build['sourceFiles']==876 and build['source']=='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
assert build['web']==meta['expected']=='574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
assert build['files']==101 and build['runtimeVerified']and build['avatar']=='cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
assert lease['attempts']==1 and lease['exclusive'] and lease['released'] and lease['ran']
assert lease['driver']==build['actualDriver']==sha((root/'water-touch.mjs').read_bytes())
assert meta['entry']=='https://appassets.androidplatform.net/index.html'
trace=js('trace.json')
raw=gzip.decompress(base64.b64decode(b''.join((root/k).read_bytes().strip()for k in trace['files']),validate=True))
assert len(raw)==trace['rawBytes']and sha(raw)==trace['sha256']==meta.get('hash',trace['sha256'])
rows=list(map(json.loads,raw.splitlines()))
assert len(rows)==trace['rows']
kinds=collections.defaultdict(list)
for r in rows:kinds[r['kind']].append(r)
assert all(r['wall']<=n['wall']for r,n in zip(rows,rows[1:]))
frames=kinds['frame'];events=kinds['input']
contacts=[e for e in events if e['type']in ('pointerdown','pointerup','pointermove','pointercancel')]
assert build['radarInsideMap']
# Native touch begins on the canvas inside the map button and ends at its capture owner.
def owner(k):return 'map' if k=='radar' else k
held={};errors=[];pairs=[]
for e in contacts:
 if not e['trusted']or e['device']!='touch':errors.append(['trust',e['step']])
 if e['type']=='pointerdown':
  if e['id']in held:errors.append(['duplicate',e['step']])
  held[e['id']]=e
 if e['type']=='pointermove'and e['id']not in held:errors.append(['stray',e['step']])
 if e['type']in ('pointerup','pointercancel'):
  a=held.pop(e['id'],None)
  if not a or owner(a['key'])!=owner(e['key']) or e['type']=='pointercancel':errors.append(['release',e['step']])
  if a:pairs.append([owner(a['key']),a['step'],e['step'],a['phase'],e['phase']])
badFrames=[]
for t in frames:
 if not (t['safe']and t['hp']==100 and t['pins']==[True,True]and not t['guard']and not t['busy']and t['quality']==2 and not t['adaptive']and t['size']==[844,390]
         and t['solved']==t['step']==t['restored']and not t['bypass']and all(math.isfinite(x)for x in t['p'])):badFrames.append(t['step'])
assert all(b['step']>a['step'] for a,b in zip(frames,frames[1:]))
ready=find(rows,lambda r:r['kind']=='ready')
shape=bool(ready and ready['bones']==65 and len(set(ready['clips']))==28 and not ready['tail']and dist(ready['p'],[0,0,115])<.12)
point='windstars.base.water.shallows'
def paired(key):return [r for r in pairs if r[0]==key]
def down(key,phase=None):
 return find(contacts,lambda e:e['type']=='pointerdown'and e['key']==key and (phase is None or e['phase']==phase))
def lifted(key,phase=None):
 d=down(key,phase)
 return d and find(contacts,lambda e:e['type']=='pointerup' and e['key']==key and e['wall']>=d['wall']and e['id']==d['id'])
def declared(key):
 return bool(paired(key)and any(owner(r['key'])==key and r['trusted']and r['type']=='click'for r in events))
def movement(key,phase):
 a=down(key,phase);b=lifted(key,phase)
 return dict(down=a and a['step'],up=b and b['step'],horizontalM=dist(a['p'],b['p'])if a and b else None)
menu=kinds['map']
site=bool(kinds['arrival']and '织藻浅滩 · L0 · 附近干地 9.0 m' in kinds['arrival'][0]['msg'] and shape and declared('map')and declared(point) and menu and menu[0]['title'].startswith('自由传送') and menu[0]['mode']=='true' and menu[0]['layer']=='L0')
entry=find(frames,lambda r:r['phase']=='settle' and r['grounded']and r['anim']=='idle'and not r['dialog']and r['p'][1]>.1 and dist(r['p'],[22.364,0,59.364])<.35)
walk=find(frames,lambda t:t['phase']=='walk-in'and t['grounded']and t['anim']=='walk'and t['p'][2]<59.25)
wade=find(frames,lambda t:t['phase']=='walk-in' and t['grounded']and t['pose']=='wade'and t['anim']=='walk')
swims=[r for r in frames if r['anim']=='swim'and r['swim']=='潜水' and r['renderer'].get('calls',0)>0]
swim=find(swims,lambda t:t['phase']in ('walk-in','outbound') and not t['grounded'])
float0=find(swims,lambda t:t['phase']=='float'and not t['grounded'])
dive=down('run','dive')
rise=down('jump','rise')
def shown(e,k,name,idx):
 if e is None:return False
 before=[t for t in frames if t['step']<=e['step']and t['wall']<=e['wall']and not t['dialog']]
 if not before:return False
 t=before[-1];x,y,w,h,visible=t['buttons'][idx]
 return t[k]==name and visible and abs(x-e['x'])<w/2 and abs(y-e['y'])<h/2
desc=find(swims,lambda t:dive and t['step']>dive['step'] and t['phase']in ('dive','neutral')and t['p'][1]<dive['p'][1]-.32)
deep=[t for t in swims if t['phase']in ('dive','neutral')and dive and t['step']>dive['step']]
bottom=min(deep,key=lambda t:t['p'][1],default=None)
asc=find(swims,lambda t:rise and t['step']>rise['step']and t['phase']in ('rise','resurface')and t['p'][1]>rise['p'][1]+.24)
surf=find(swims,lambda t:rise and t['step']>rise['step']and t['rise']=='跃'and t['p'][1]>-1.025 and t['phase']in ('rise','resurface','return'))
out=down('stick','return')
toward=find(swims,lambda t:out and t['p'][2]>out['p'][2]+.5 and t['step']>out['step'])
exiting=[t for t in frames if out and t['step']>out['step']and t['phase']in ('return','step-out')and t['swim']=='奔跑']
shore=find(exiting,lambda t:t['pose']=='shore')
planted=find(exiting,lambda t:t['grounded']and t['p'][2]>55)
dry=find(frames,lambda t:t['phase']=='dry'and t['grounded']and t['anim']=='idle' and t['p'][1]>0 and t['swim']=='奔跑' and t['rise']=='跃')
recover=down('stick','recovery')
moving=find(frames,lambda t:recover and t['step']>recover['step']and t['grounded']and t['anim']=='walk'and t['p'][1]>0 and t['phase']=='recovery')
attack=down('attack','attack')
hit=find(frames,lambda t:attack and t['phase']=='attack'and t['step']>attack['step']and t['anim']==t['action']=='slash1' and t['grounded'])
idle=find(frames,lambda t:hit and t['step']>hit['step']and t['grounded']and t['anim']==t['pose']=='idle')
nonempty=[r for r in frames if r['phase']not in ('launch','map','nearby-bank') and not r['dialog']]
over=[];hints=[];colLabels=[];swimSamples=[]
for f in frames:
 v=re.search(r'潜深\s*([\d.]+) / ([\d.]+) m',f['level'])
 if v:
  u,w=map(float,v.groups());colLabels.append((f['step'],u,w))
  assert abs(u+f['p'][1])<.051
  if u>w:over.append(pos(f))
  if f['rise']=='跃' and '按住「升」上浮'in f['guide']:hints.append(f['step'])
 if f['anim']=='swim':swimSamples.append(f['step'])
stores=kinds['store'];saved=None
if len(stores)==2:
 a,b=stores
 assert a['name']=='fresh'and b['name']=='end'
 saved=dict(known=a['known']and b['known'],progressStable=a['progress']==b['progress'],legacyStable=a['mirror']==b['mirror'],
    slotChanged=a['slot']!=b['slot'],wayExists=bool(b['way']),layer=[a['layer'],b['layer']],keys=[a['n'],b['n']])
pictures=[]
for r in kinds['image']:
 nearby=[f for f in frames if f['step']>=r['begin'] and f['step']<=r['end']]
 pictures.append(dict(label=r['label'],begin=r['begin'],end=r['end'],ms=r['elapsed'],hash=r['sha256'],frames=len(nearby),
  anims=sorted({f['anim'] for f in nearby}),allGrounded=all(f['grounded']for f in nearby),heights=list(dict.fromkeys(f['level']for f in nearby))))
closed=bool(meta.get('closed') and lease.get('childExit')==0 and not meta.get('errors') and not meta.get('launcherErrors') and not meta.get('pressed') and meta.get('finger') is None and meta.get('fresh') and meta.get('pages')==1)
trusted=bool(contacts and not errors and not held and all(e['trusted'] for e in events) and len(events)==meta.get('events'))
health=bool(nonempty and frames and not badFrames and all(f['cap']=='true' and f['renderer']['calls'] and f['renderer']['triangles'] for f in nonempty))
sampling=[]
for x in rows:
 if x['kind']=='input' and x['type']=='pointerdown' and x['key'] in ('stick','attack','run','jump'):
  k=('stick','run','jump','attack').index(x['key'])
  prior=[z for z in frames if z['wall']<=x['wall'] and z['step']<=x['step']]
  if not prior: sampling.append(False);continue
  cx,cy,w,h,on=prior[-1]['buttons'][k]
  sampling.append(bool(on and abs(x['x']-cx)<w/2 and abs(x['y']-cy)<h/2))
checks={
 'freshSpawn':shape and meta.get('fresh')and meta.get('pages')==1,
 'freeTravel':site,
 'dryLanding':bool(site and entry),
 'walkToWade':bool(entry and walk and wade and down('stick','walk-in')and entry['step']<walk['step']<wade['step']),
 'swimming':bool(wade and swim and swim['step']>wade['step'] and len(swims)>2 and min(t['p'][2] for t in swims)<52.5),
 'dive':bool(shown(dive,'swim','潜水',1)and lifted('run')and desc and bottom and bottom['p'][1]<-1.15),
 'ascent':bool(shown(rise,'rise','升',2)and lifted('jump')and asc and surf),
 'return':bool(out and toward and planted and dry and lifted('stick','return')and toward['step']<planted['step']<dry['step']),
 'onFootAfter':bool(dry and moving and lifted('stick','recovery')and movement('stick','recovery')['horizontalM']>.06),
 'meleeAfter':bool(hit and lifted('attack') and moving and moving['step']<attack['step']<hit['step'] and idle),
 'allInputReleased':bool(not meta.get('releaseError') and not held and not meta.get('pressed') and meta.get('finger')is None and kinds['release-check']),
 'trustedEvents':trusted,
 'liveButtonHits':bool(sampling and all(sampling)),
 'qualitySafety':health,
 'progressReadback':bool(saved and saved['known']and saved['progressStable']and saved['legacyStable'] and saved['layer']==['L0','L0']),
 'sessionClosed':closed,
}
measures={}
for phase,rs in itertools.groupby(nonempty,lambda t:t['phase']):
 samples=list(rs)
 measures[phase]=dict(first=samples[0]['step'],last=samples[-1]['step'],frames=len(samples),timing=timing(samples))
moves={}
for k,stage in [('stick','walk-in'),('run','dive'),('jump','rise'),('stick','return'),('stick','recovery'),('attack','attack')]:
 if down(k,stage):moves[stage]=movement(k,stage)
chain={name:pos(a)for name,a in [('bank',entry),('walk',walk),('wade',wade),('swim',swim),('neutralSurface',float0),('descend',desc),('depth',bottom),('ascend',asc),('surface',surf),('returnSwim',toward),('shorePose',shore),('ground',planted),('dry',dry),('walkAgain',moving),('slash1',hit),('idle',idle)]}
sampled=[]
for mode,members in itertools.groupby(nonempty,lambda x:(x['anim'],x['pose'])):
 v=list(members);sampled.append([v[0]['step'],v[-1]['step'],len(v),*mode])
pressDelays=[]
for t in contacts:
 if t['type']=='pointerdown'and t['trusted']:
  pressDelays.append([t['key'],t['step'],round(t['received']-t['at'],2)])
draws=[x['renderer']['calls'] for x in nonempty];tri=[x['renderer']['triangles'] for x in nonempty]
assert all(a['name'] in ('fresh','end') for a in stores)
assert all(s['step'] in [t['step'] for t in frames] for s in kinds['send'])
assert len(kinds['send'])==meta.get('requests',len(kinds['send']))
summary=dict(build=build['web'],status='WEB ROUTE OBSERVED' if all(checks.values())else'HOLD INCOMPLETE',
 checks=checks,guardsOrMissing=[k for k,v in checks.items()if not v],session=dict(startUTC=utc(lease['start']),endApproxUTC=utc(lease['start']+lease['elapsed']),
 elapsed=lease['elapsed'],version=meta.get('version'),launchMs=meta.get('launchMs'),reason=meta.get('reason'),exclusiveReleased=lease['released']),
 sample=dict(fullFrameRows=len(frames),afterMap=len(nonempty),afterMapTiming=timing(nonempty),
  solverDeltas=dict(collections.Counter(b['step']-a['step']for a,b in zip(nonempty,nonempty[1:]))),
  queryTally=window([f['queries']for f in nonempty]),registered=window([f['colliders']for f in nonempty]),bodies=window([f['bodies']for f in nonempty]),active=window([f['active']for f in nonempty]),
  drawCalls=window(draws),triangles=window(tri),frameGuardExceptions=badFrames),
 contact=dict(allEvents=len(events),touchContacts=len(contacts),downUpPairs=pairs,held=list(held),errors=errors,deliveredAfterMs=pressDelays),
 arrival=kinds['arrival'],movement=moves,chain=chain,swimFrameSamples=len(swims),recordedPoses=sampled,
 hud=dict(columns=colLabels,displayedOverColumn=over,hintMentionsRiseWhileButtonSaysJump=hints),
 shores=[pos(r)for r in exiting if r['pose']=='shore'],progress=saved,images=pictures,phaseStats=measures,
 limitations=['Single fresh headless Chromium touch session','SwiftShader, no hardware result','Per displayed callback with step change, not all solver ticks','Screenshot time bounded by request and completion','No user saves or persistent progress testing'])
print(json.dumps(summary,indent=1,ensure_ascii=False))
