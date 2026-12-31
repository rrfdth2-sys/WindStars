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
build,meta,index,plan=[js(n+'.json')for n in ['build','meta','trace','plan']]
assert build['previous']=='75c7ebc5287ab21aa3183af4047254e2600cb9e3'
assert build['source']=='b3086ab6c10fe5ea023a94eb9ebd0266036d624c38b033d17b0dcc24f81594dc'
assert build['web']==meta['expected']=='b57d76fc20b0855a1d49e38128984641fc9e43a24fd1d39bd770af45f0009a0c'
assert build['launcher']==lease['launcher']=='79d7bd64ce6204f1848816957fafc4c537b4bd3810516a15a69948b2dc11c04a'
assert build['sourceFiles']==876 and build['files']==101 and build['runtimeVerified']and build['radarInsideMap']
assert build['actualDriver']==lease['driver']==sha((root/'water-touch.mjs').read_bytes())
assert lease['executable']=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
assert plan['source']=='b0426f9ca60acbfd6620e372824960d11d7c6b7f210f9fe2831a4b3ea0358403'
assert plan['towerResult']=='26a326d24f346604aeb57001263bf1859a2730e607c5bfca5d0dc5f4acfcf478'
assert plan['estimatingWithPriorCountsS']['427']==round((plan['porchMs']+(427-plan['porchThroughStep'])*plan['towerApproximatePageMsPerStep'])/1000,3)
assert lease['ran']and lease['exclusive']and lease['released']and lease['attempts']==1
b=gzip.decompress(base64.b64decode(b''.join((root/n).read_bytes().strip() for n in index['files']),validate=True))
assert sha(b)==index['sha256'] and len(b)==index['rawBytes']
if meta.get('hash'):assert meta['hash']==sha(b)
rows=list(map(json.loads,b.splitlines()))
assert len(rows)==index['rows']and all(b['wall']>=a['wall'] for a,b in zip(rows,rows[1:]))
k=collections.defaultdict(list)
for x in rows:k[x['kind']].append(x)
frames,events=k['frame'],k['input']
assert all(b['step']>a['step']for a,b in zip(frames,frames[1:]))
point='windstars.base.water.shallows'
def owner(key):return 'map' if key=='radar'else key
def onframe(fn):return find(frames,fn)
def first(action,key):return find(events,lambda e:e['type']==action and owner(e['key'])==key)
held={};issues=[];pairs=[]
for x in events:
 key=owner(x['key']);pid=x['id'];kind=x['type']
 if not x['trusted']or (kind!='click'and x['device']!='touch'):issues.append([x['step'],'input trust'])
 if kind=='pointerdown':
  if pid in held:issues.append([x['step'],'duplicate'])
  held[pid]=x
 if kind=='pointermove'and pid not in held:issues.append([x['step'],'motion'])
 if kind in ('pointerup','pointercancel'):
  start=held.pop(pid,None)
  if not start or owner(start['key'])!=key or kind=='pointercancel':issues.append([x['step'],'release'])
  else:pairs.append(dict(key=key,id=pid,down=start['step'],up=x['step'],labelsDown=start['labels'],labelsUp=x['labels'],holdMs=round(x['received']-start['received'],2)))
bad=[r['step']for r in frames if not(r['safe']and r['pins']==[True,True]and r['hp']==100 and not r['guard']and not r['busy']and not r['bypass']
     and r['quality']==2 and not r['adaptive']and r['size']==[844,390]and r['solved']==r['step']==r['restored']
     and all(map(math.isfinite,r['p'])))]
ready=next(iter(k['ready']),{})
normal=bool(ready and ready['bones']==65 and len(set(ready['clips']))==28 and not ready['tail']and dist(ready['p'],[0,0,115])<.13)
menu=next(iter(k['map']),{})
bank=next(iter(k['arrival']),{})
dry=onframe(lambda r:r['phase']=='settle'and r['grounded']and r['anim']=='idle'and r['swim']=='奔跑'and r['p'][1]>0)
axis=first('pointerdown','stick')
walk=onframe(lambda r:r['phase']=='walk-in'and r['anim']=='walk'and r['grounded'])
dive=first('pointerdown','run');rise=first('pointerdown','jump')
fresh=k['store'][0]if k['store']else {}
saved=len(k['store'])==2 and [x['name']for x in k['store']]==['fresh','end'] and all(x['known']and x['quality']==2 and x['layer']=='L0'and x['progress']==fresh['progress']for x in k['store'])
safeRelease=bool(k['release-check']and k['release-check'][0]['reason']=='all released'and not held and meta.get('pressed')==0 and meta.get('finger')is None and not k['release-attempt'])
boot=bool(normal and not bad and not issues and meta.get('fresh')and meta.get('launched')and meta.get('pages')==1
 and all(first('click',key)for key in ('map',point)) and menu.get('mode')=='true'and menu.get('layer')=='L0'and menu.get('off')
 and bank.get('msg')=='织藻浅滩 · L0 · 附近干地 9.0 m'and dry and math.dist(dry['p'],[22.364,.799,59.364])<.18 and axis
 and all(r['renderer']['calls']>0 for r in frames if not r['dialog']and r['phase']not in ('launch','map','nearby-bank')))
shallow='按住潜水下潜'
deep=shallow+' · 按住「升」上浮'
wet=[r for r in frames if r['swim']=='潜水'and not r['dialog']]
low=[r for r in wet if r['rise']=='跃'];high=[r for r in wet if r['rise']=='升']
mismatch=[r['step']for r in wet if r['rise']not in ('升','跃')or r['guide']!=(deep if r['rise']=='升'else shallow)]
unavailable=[r['step']for r in wet if not all(btn[4]for btn in r['buttons'][:3])]
after=[x for x in low if rise and x['step']>rise['step']]
before=[x for x in low if dive and x['step']<=dive['step']]
def overlap(a,b):
 return max(0,min(a[2],b[2])-max(a[0],b[0]))*max(0,min(a[3],b[3])-max(a[1],b[1]))
def containment(a,b):
 return a[0]>=b[0]-.5 and a[1]>=b[1]-.5 and a[2]<=b[2]+.5 and a[3]<=b[3]+.5
def layout(r):
 u=r['layout'];cells={e['id']:e for e in u['hud']}
 assert [cells[key]['text']for key in ('route','en','run','jump')]==[r[key]for key in ('guide','level','swim','rise')]
 invalid=[];desc=[]
 for key in ('route','en','run','jump'):
  e=cells[key];a=e['ink'];box=e['box'];size=e['size']
  clips=[]
  for name,x,y,v in e['clipped']:
   if not containment(a,[v[0] if x!='visible'else -1e4,v[1] if y!='visible'else -1e4,v[2]if x!='visible'else 1e4,v[3]if y!='visible'else 1e4]):clips.append(name)
  inFrame=containment(a,[0,0,*u['viewport'][:2]])
  inBox=containment(a,box)
  conflicts=[name for name,v in u['other']if name!=key and overlap(a,v)>0]
  internal=[n for n,t in cells.items()if n!=key and overlap(a,t['ink'])>0]
  if not(e['shown']and e['text']and len(e['lines'])==1 and a[0]<a[2]and a[1]<a[3]and inFrame and inBox and not clips and not conflicts and not internal):invalid.append(key)
  desc.append(dict(id=key,text=e['text'],shown=e['shown'],font=e['font'],box=box,range=a,lines=len(e['lines']),insideViewport=inFrame,
     inBox=inBox,overflowScrollPx=[size[1]-size[0],size[3]-size[2]],ancestorClips=clips,overlapControls=conflicts,overlapTexts=internal))
 return dict(step=r['step'],viewport=u['viewport'],fontState=u['fontState'],testedOthers=len(u['other']),invalid=invalid,hud=desc)
layouts=[layout(r)for r in wet if 'layout'in r]
segments=[dict(labels=list(group),steps=window([r['step']for r in g]))for group,g in itertools.groupby(wet,lambda r:(r['swim'],r['rise'],r['guide']))]
def shots():
 receipts=[]
 for x in k['image']:
  actual=[r for r in frames if x['begin']<=r['step']<=x['end']]
  expect='升' if x['label']=='depth' else'跃'
  okay=bool(actual and x['buttons']==['潜水',expect]and x['route']==(deep if expect=='升'else shallow)
            and all([r['swim'],r['rise']]==x['buttons']and r['guide']==x['route']and not r['dialog']for r in actual))
  receipts.append(dict(name=x['label']+'.png',stepWindow=[x['begin'],x['end']],sameLabelsAcrossRequestedWindow=okay,
    steps=[r['step']for r in actual],requestedRoute=x['route'],requestedButtons=x['buttons'],sha256=x['sha256'],bytes=x['bytes'],durationMs=x['elapsed']))
 return receipts
images=shots()
def sameOnPress(action,expected):
 return bool(action and action['labels']==['潜水',expected,deep if expected=='升'else shallow])
assert build['main']=='b919021bd04bcb22ada3a72ddd716d40c4b0c2fecc86eedc991a07551d7bb844'
assert build['game']=='1bc82bdbfecb980a264752cdf61193c5dca498317cc1cb0eb8e06956933f8fe5'
assert build['surfaceY']==0 and build['waterMap']=='dca81a69fa45d53a88fb84bbce6f513057aa1eafb0f8aecf7403854f577c8811'
# This cross-check applies only to the original open surface lake on this route.
depthFailures=[r['step']for r in wet if not (r['level'].startswith('L0') and 15<r['p'][0]<29 and 42<r['p'][2]<65
  and (r['rise']=='升')==(build['surfaceY']-r['p'][1]>1.02))]
edges=[]
for x,y in zip(wet,wet[1:]):
 if x['rise']!=y['rise']:
  edges.append([[a['step'],a['rise'],a['guide'],a['level'],round(build['surfaceY']-a['p'][1],6)]for a in (x,y)])
labelsCorrect=(not depthFailures and len(wet)==len(low)+len(high) and not mismatch and not unavailable)
hasDescent=bool(dive and find(high,lambda r:r['step']>dive['step']and r['p'][1]<dive['p'][1]-.08))
proofKeys=[p['key']for p in pairs]
diveOK=bool(boot and labelsCorrect and before and high and axis and walk and
  first('pointermove','stick')and hasDescent and first('pointerup','run')and sameOnPress(dive,'跃') and
  proofKeys[:4]==['map',point,'stick','run'])
returnOK=bool(diveOK and sameOnPress(rise,'升')and high[0]['step']<=rise['step']and after
 and max(r['p'][1]for r in after)>rise['p'][1]+.05 and 'jump'in proofKeys and first('pointerup','jump')
 and all(r['anim']!='jump'for r in frames if r['step']>=rise['step']))
layoutGood=bool(layouts and not any(r['invalid']or r['viewport']!=[844,390,1]or r['fontState']!='loaded'for r in layouts))
layoutStages=[r['step']for r in layouts]
transitionCheck=bool(layoutStages and layoutStages==[v['steps'][0]for v in segments])
closed=bool(safeRelease and lease.get('childExit')==0 and lease['released']and meta.get('closed')and not meta.get('errors')and not meta.get('launcherErrors')and not k['failure'])
shotOK=[x['name']for x in images if x['sameLabelsAcrossRequestedWindow']]
def detail(e):
 if not e:return None
 return {key:e[key]for key in ('step','phase','key','labels','anim','trusted','x','y','wall')}
stats=dict(status='OBSERVATIONS_ONLY',production='HOLD / OFF',entryValidated=boot,safeClosure=closed,hash=sha(b),
 session=dict(startUTC=utc(lease['start']),elapsedS=lease['elapsed'],launchMs=meta.get('launchMs'),version=meta.get('version'),rendering='Chromium / SwiftShader requested, QA high, fresh profile; no hardware measurement',
   frameRows=len(frames),docReads=len(k['ready']),badGuards=bad,inputs=len(events),badInputs=issues,held=len(held),endReason=meta.get('reason'),snapshotProgressSame=saved),
 controls=dict(pairs=pairs,bank=bank.get('p'),arrival=bank.get('msg'),settled=pos(dry),walk=pos(walk),dive=detail(dive),rise=detail(rise),released=safeRelease),
 display=dict(shallowToDeep=diveOK,withdrawal=returnOK,wet=len(wet),shallow=len(low),deep=len(high),mismatches=mismatch,obscuredTouchCenters=unavailable,gateDifferences=depthFailures,transitions=edges,
   segments=segments,firstSwim=pos(wet[0]if wet else None),riseKeyAppears=pos(high[0]if high else None),riseKeyWithdrawn=pos(after[0]if after else None),
   layoutsMeasuredOnTransition=transitionCheck,layoutGood=layoutGood,layouts=layouts),
 screens=images,failedScreens=len(k['image-error']),shotWindowsOK=shotOK,renderTimingAfterArrival=timing([r for r in frames if dry and r['step']>=dry['step']]),
 qaOnly=True,notRun=['on-device multitouch','hardware performance','other screen sizes','underground','long trip','return to land','fresh attack','deployment'])
if closed and saved and diveOK and layoutGood and transitionCheck and {'shallow.png','depth.png'}<=set(shotOK):
 stats['status']='PASS_SCOPED_WEB_RISE_AND_RETURN' if returnOK and 'resurface.png'in shotOK else 'PASS_SCOPED_WEB_RISE_ONLY'
else:stats['status']='HOLD / check individual results'

# Re-evaluate the archived control without rerunning its route. Denominators differ.
# The HUD depth pair and button availability are independent observations.
def readout(q):
 m=re.fullmatch(r'L0\s+·\s+潜深 ([-.0-9]+) / ([-.0-9]+) m',q['level'])
 assert m
 return tuple(map(float,m.groups()))
def describe(q):
 return dict(step=q['step'],receivedMs=q['wall'],depthFromY=round(build['surfaceY']-q['p'][1],6),
   hud=q['level'],animation=q['anim'],pose=q['pose'],grounded=q['grounded'],button=q['rise'],hint=q['guide'])
stats['display']['aboveDisplayedColumn']=[describe(r)for r in wet if readout(r)[0]>readout(r)[1]]
stats['display']['depthRoundingDifferences']=[r['step'] for r in wet if abs(readout(r)[0]-build['surfaceY']+r['p'][1])>.050001]
stats['display']['deepest']=describe(min(wet,key=lambda r:r['p'][1]))if wet else None
stats['display']['wetDraws']=window([r['renderer']['calls']for r in wet])
stats['display']['wetTriangles']=window([r['renderer']['triangles']for r in wet])
stats['session']['inputKinds']=dict(collections.Counter(r['type']for r in events))
stats['session']['trustedInputs']=sum(bool(r['trusted'])for r in events)
stats['session']['inputCancellations']=len([r for r in events if r['type']=='pointercancel'])
stats['session']['firstFrame']=pos(next(iter(frames),None))
stats['session']['latestFrame']=pos(frames[-1]if frames else None)
stats['session']['pendingShots']=[x['label']for x in k['request-image']if not any(y['label']==x['label']for y in k['image']+k['image-error'])]
stats['session']['failures']=[x['err']for x in k['failure']]
stats['session']['endComplete']=meta.get('reason')=='rise and withdrawal observed'and not stats['session']['pendingShots']
stats['display']['wetStepIntervals']=sorted(set(b['step']-a['step']for a,b in zip(wet,wet[1:])))
stats['controls']['diveResponse']=pos(find(wet,lambda f:dive and f['step']>dive['step']and f['pose']=='dive-entry'))
stats['controls']['riseResponse']=pos(find(wet,lambda f:rise and f['step']>rise['step']and f['p'][1]>rise['p'][1]+.025))
stats['controls']['swimControlCenters']={n:sorted({tuple(r['buttons'][i][:2])for r in wet})for i,n in enumerate(('stick','run','jump'))}
stats['controls']['pressWithinControls']=[dict(step=act['step'],key=act['key'],position=[act['x'],act['y']],targetCenter=tuple([act['x'],act['y']])in stats['controls']['swimControlCenters'][act['key']])for act in (dive,rise)if act]
stats['session']['imageRequests']=[{k:z[k]for k in ('label','begin','wallStart')}for z in k['request-image']]
stats['session']['advanceToFirstRiseMs']=high[0]['wall']if high else None
stats['session']['advanceToWithdrawalMs']=after[0]['wall']if after else None
ref=root.parent/'c03-drybank-shore-web-20261231'
base=gzip.decompress(base64.b64decode((ref/'web.jsonl.gz.b64.00').read_bytes().strip(),validate=True))
assert sha(base)==plan['source']
history=list(map(json.loads,base.splitlines()))
past=[x for x in history if x['kind']=='frame'and x['swim']=='潜水']
assert len(past)==63
assert all(r['size']==[844,390]and r['quality']==2 and not r['adaptive']for r in past)
assert all(next(f['wall']for f in history if f['kind']=='frame'and f['step']==int(n))==v for n,v in plan['previousObservedMs'].items())
origBad=[x for x in past if '上浮'in x['guide']and x['rise']!='升']
assert len(origBad)==52
stats['earlier']={'commit':'d1c3662d4ce9423d95e098c406f0881d143a9af9','swimmingSamples':len(past),'wrongEarly':len(origBad),
   'sample':[[r['step'],r['rise'],r['guide']]for r in past if r['step']in [307,427,493]],'pairedPlayback':False}
print(json.dumps(stats,ensure_ascii=False,indent=1))
