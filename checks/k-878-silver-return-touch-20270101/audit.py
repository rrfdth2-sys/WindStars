"""Audit the isolated player on observable evidence only. Requires no game source, saved profile or browser."""
import sys,json,hashlib,lzma,statistics
from pathlib import Path
from itertools import groupby,pairwise
from math import dist,isclose
if not __debug__:raise SystemExit('assertions required')
here=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def read(n):return(here/n).read_bytes()
def get(n):return json.loads(read(n))
def verified():
 c=get('stream.json')
 assert sha(read('lease.json'))==c['leaseSHA256']
 buf=[]
 for part in c['parts']:
  b=read(part['file'])
  assert sha(b)==part['sha256']and len(b)==part['bytes']
  buf.append(lzma.decompress(b))
 raw=b''.join(buf)
 assert sha(raw)==c['sha256']and len(raw)==c['bytes']
 p=json.loads(raw)
 assert [len(p[x])for x in ('frames','touch','events')]==[c['samples'],c['contacts'],c['events']]
 return p,get('lease.json')
if len(sys.argv)==1:m,l=verified()
else:
 assert sys.argv[1]=='--raw'and len(sys.argv)==3
 m,l=[json.loads((Path(sys.argv[2])/f).read_bytes())for f in ('receipt.json','lease.json')]

old=l['previous']
assert l['attempts']==1 and l['exclusive']and l['started']and l['exit']==0 and l['restoredPath']and l['sameOrigin']and l['sameInodeBefore'] and not l['lockedAfter']
assert old['source']=='60324d9f6141d3f3eec49150504e12092735899e57c7536342d22e2b51e68041'
assert old['web']=='4599d12e3a3eeb3afeca38e49fab5e29e6da3d33bab5d6d58dc8f2110919608f'
assert old['raw']=='f83bf503a6db7ad51141ba9c2a0f72dd7f88fa236581d620a312b2171cea9e7e'
assert old['exit']['closed']and not old['exit']['connected'] and old['finalStep']==4009 and old['layer'].startswith('L+1')
assert old['testLogSHA']=='bb04f6935b6adac4c80ab55649de432b322fcdf15948cc48e83266eab218d87b'
assert old['fingerprints'][0]==[486,'0695e5e6fc74c0d0f87598996bcc72903779be55fc71f00048f6d1416b452546']
assert l['source']==m['source']=='5cb5bdcd19431db0ccfe3d9c0e7ce5f7bf16382f828192f9c4afca26a22bb219'
assert l['candidate']==m['web']=='781bdc8e9b83e1d8d3b1b0cc7d8eeadac86451729c1a91cbcfea27db0089ac62'
assert l['driver']==m['driver']==sha(read('smoke.mjs'))=='cc0eeb8381c7ded2f0b28c1b3334fc503a32a8fa6dfc0805c201e1c21ee1ce22'
assert l['launcher']==m['boot']=='d80771d1c5162fb889d9e0a7697550d57b5469fa93fca1988b1d77b53a1bf6ce'
assert l['game']=='78086dd9d88a842eef246a715835821ae2eaf5af1429c847b31d16a8941e67fe'
assert l['hero']=='cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
e,f,t=m['events'],m['frames'],m['touch']
def ev(name,label=None,doc=1):
 r,=[v for v in e if v['doc']==doc and v['name']==name and (label is None or v.get('label')==label)]
 return r
def groups(items):return [k for k,g in groupby(items)]
def at(v):return by[v['doc'],v['n']]
def snap(k,doc=1):return at(ev('snapshot',k,doc))
def lay(k,doc=1):return ev('layout',k,doc)
def still(q):return q['ground']and not(q['axis']or q['busy']or q['dialog'])and q['cap']and q['anim']=='idle'
def on(q,k):return any(key==k and ready==1 for key,ready,label in q['yard'])
def xyz(p):return p['p']
def xz(p):return p['p'][::2]
def hit(z):return bool(z and z['visible']and z['hit']and not z['disabled']and z['samples'])
def section(a,b):return [x for x in f if a['n']<=x['n']<=b['n']]
def pathxz(r):return sum(dist(xz(a),xz(b))for a,b in pairwise(r))
def out():print(json.dumps(summary,indent=1,ensure_ascii=False))
assert m['documents']==1 and len(m['runs'])==1 and not m['runs'][0]['fresh']and not ev('open-request')['empty']
assert m['runs'][0]['clean']and m['runs'][0]['closedAt']>m['runs'][0]['openedAt']and not m['errors']
assert ev('shutdown')['closed']and not ev('shutdown')['connected']
assert m['viewport']=={'width':800,'height':400}
assert [x['ms']for x in e]==sorted(x['ms']for x in e)
by={(q['doc'],q['n']):q for q in f}
assert len(by)==len(f)
docs=groups(q['doc']for q in f)
assert docs==[1]and all(v['doc']==1 for v in e+t)
assert all(v['actor']==[65,28]and v['draw']['calls']>0 and v['draw']['triangles']>0 for v in f)
details=[]
for doc in docs:
 z=ev('ready',doc=doc)
 assert z['ready']=='1' and z['coarse']and z['multi']>=1 and z['entry']and z['q']==2 and not z['adaptive']
 assert z['res']==[800,400,800,400]and z['documents']==doc and z['bootId']==1
 rows=[q for q in f if q['doc']==doc]
 assert all(q['high']and q['sealed']and not q['unsafe'] and q['screen']==[800,400]for q in rows)
 assert all(q['buffers']==[True,True]and q['guard']==[7784,5,2]and q['closed']==[True]*(3 if q['coach']else 6)for q in rows)
 assert all(q['solver']==[q['n'],q['n'],0]and not q['call'] and q['hp']==100 for q in rows)
 spans=[b['n']-a['n']for a,b in zip(rows,rows[1:])]
 times=[b['at']-a['at']for a,b in zip(rows,rows[1:])]
 assert min(spans)>0 and min(times)>0
 details.append(dict(doc=doc,samples=len(rows),start=rows[0]['n'],last=rows[-1]['n'],maxStepGap=max(spans),
  airborneWalkSamples=[q['n']for q in rows if not q['ground']and not q['busy']],
  gapMsMedian=round(statistics.median(times),1),gapMsMax=round(max(times),1)))
assert all(z['trusted']and z['pointer']=='touch' for z in t)
clicks=[z for z in t if z['kind']=='click']
assert all(not z['off'] and z['key']==z['under'] for z in clicks)
downs=[z for z in t if z['kind']=='pointerdown']
assert all(not z['off']and z['key']==z['under']for z in downs)
assert len({q['id'] for q in downs})==len(downs)
gestures={}
for z in downs:
 seq=[q for q in t if q['id']==z['id']]
 kinds=[x['kind']for x in seq]
 gestures[z['id']]=kinds
 assert kinds[0]=='pointerdown' and kinds.count('pointerdown')==1
 assert 'pointerup' in kinds and 'pointercancel' not in kinds
 assert 'gotpointercapture' in kinds and 'lostpointercapture'in kinds
 if z['key']=='stick':
  assert z['cap']and not z['busy']
  assert all(r['key']=='stick'for r in seq if r['kind'].startswith('pointer'))
lags=[q['received']-q['at']for q in downs]
assert min(lags)>-1
assert len({v['id']for v in t})==len(downs)

for d in downs:
 seq=[q for q in t if q['id']==d['id']]
 keys=[v['kind']for v in seq]
 assert keys.count('pointerup')==keys.count('gotpointercapture')==keys.count('lostpointercapture')==1
 assert keys.index('pointerdown')<keys.index('gotpointercapture')<keys.index('pointerup')<keys.index('lostpointercapture')
assert not any(v['name']=='navigation'for v in e)
start=snap('settled')
assert still(start) and start['level'].startswith('L+1') and not start['coach']
assert all(not r['busy'] and r['cap']and not r['rideCSS']and not r['service']and r['phase']=='walk'and not r['coach']for r in f)
assert all(r['car']==f[0]['car'] and not r['rail']for r in f)
assert f[0]['car'][0]=='m02.ridge-tide'and abs(f[0]['car'][1]-1.8)<1e-6 and f[0]['car'][2]==0
assert start['floor']and on(start,'passenger') and start['guide']=='返回松岭南站 · 地图 → 步行导航'
reload=ev('restore')
assert reload['position']==start['p'] and reload['layer']==start['level']and reload['guide']==start['guide']
assert dist(xz(start),old['position'][::2])<.23 and abs(start['p'][1]-old['position'][1])<.3
cold=ev('storage-check','cold')
assert cold['version']==2 and cold['world']=='windstars'and cold['region']==old['region']and cold['quality']==2 and not cold['adaptive']
assert cold['layer']=='L+1' and cold['fingerprints'][1:]==old['fingerprints'][1:]
assert all(cold[k]==old[k]==0 for k in ['visits','stars','quests','items'])
assert all(hit(lay('station')['props'][k])for k in ['stick','map','settings'])
assert hit(lay('station')['buttons']['passenger'])
assert not lay('station')['mine'] and not lay('station')['axis']
choices=ev('choices')
assert choices['open'] and choices['heading'].startswith('六境游记')
assert choices['options']==[['◇返回松岭南站从银岭站台约 120 米 · 绕车场北端，勿穿轨',True]]
assert [x['key']for x in downs[:5]]==['map','wayNavigate','tour','world','world']
assert all(x['key']=='stick'for x in downs[5:]) and len(downs)>5
assert [x['key']for x in clicks[:3]]==['map','wayNavigate','tour']
assert all(x['key']in ['stick','world']for x in clicks[3:])
assert all(x['key']not in ['atlas','ws-land'] and not x['key'].startswith(('yard/','rail/'))for x in t)
assert [x['selector']for x in e if x['name']=='tap']==['#map','#wayNavigate','details[data-m04-tour="m04-six-walks"] button:has-text("返回松岭南站")']
assert all(r['ground'] and not r['axis'] for r in f if reload['n']<=r['n']<=downs[5]['n'])
assert max(dist(xz(r),xz(start)) for r in f if reload['n']<=r['n']<=downs[5]['n'])<.07
bearings=ev('bearings')
assert bearings['first']==bearings['after']and '沿站台走向外坡'in bearings['first']
for j,(name,direction)in enumerate([('right',178),('left',-178)],3):
 q=ev('pan',name)
 r=[v for v in t if v['id']==downs[j]['id']]
 assert all(u['key']=='world'and u['trusted']for u in r) and any(u['kind']=='pointermove'for u in r)
 fin=next(u for u in r if u['kind']=='pointerup')
 assert abs(fin['x']-downs[j]['x']-direction)<1 and q['dx']==direction and q['d']<.07
 assert q['n']<downs[j]['n']<fin['n']<=q['to']
assert [bearings['first'][0],ev('pan','right')['route'][0],ev('pan','left')['route'][0]]==['↑','↖','↑']

assert m['outcome']=='CHECK-TWO' and len(t)==35 and len(downs)==7 and len(f)==119
assert all(q['ground'] and (q['colliders'],q['bodies'])==(19369,627)for q in f)
assert f[0]['n']==30 and f[-1]['n']==733 and details[0]['maxStepGap']<=6
huds=['platform','begin','second','slope-end']
texts=[start['guide'],'↑ 沿站台走向外坡 · 1 m','→ 向东下坡，勿穿轨 · 7 m','↗ 向东北接上东坡 · 8 m']
assert [z['label']for z in e if z['name']=='line']==huds
for k,caption in zip(huds,texts):
 z=ev('line',k)
 assert z['visible'] and not z['overlap'] and not z['masks'] and z['text']==at(z)['guide']==caption
 x,y,u,v=z['rect']
 assert 0<=x<u<=800 and 0<=y<v<=400
controls=['stick','attack','dodge','Q','E','R','F','run','jump','settings','map']
for name in ['station','final']:
 layout=lay(name)
 assert all(hit(layout['props'][k])and layout['props'][k]['samples']==9 for k in controls)
 assert not layout['open'] and layout['cap'] and not layout['busy'] and not layout['mine'] and not layout['axis']
a=[]
for j,(label,goal,limit,minimum)in enumerate([('platform',[-61.47,-203.59],.125,.6),('downhill',[-55.50,-201.29],.2,6)]):
 rec,rel=ev('leg',label),ev('release',label)
 down=downs[5+j]
 up,=[z for z in t if z['id']==down['id']and z['kind']=='pointerup']
 assert rec['n']==rel['n']and rec['start']<down['n']<up['n']<rel['n']
 if j:assert rec['start']==a[0]['end']
 begin,end=by[1,rec['start']],at(rel)
 points=section(begin,end)
 assert still(begin)and still(end)and not rel['axis']and rel['ground']and end['p']==rec['p']==rel['p']
 assert begin['guide']==texts[1+j]and end['guide']==texts[2+j]
 assert any(q['anim']=='walk'and q['axis']for q in points)
 assert all(not q['dialog']and q['ground'] for q in points)
 assert all(not q['axis'] for q in points if q['n']>up['n'])
 assert dist(xz(begin),xz(end))>minimum and isclose(dist(xz(begin),xz(end)),rec['d'])
 assert dist(xz(end),goal)<limit and isclose(dist(xz(end),goal),rec['gap'])
 assert max(dist(xz(r),xz(s))for r,s in pairwise(points))<.25
 a.append(dict(leg=label,start=begin['n'],down=down['n'],up=up['n'],end=end['n'],nSamples=len(points),netXZ=rec['d'],sampledXZ=pathxz(points),rise=end['p'][1]-begin['p'][1],targetGap=rec['gap'],anim=groups(r['anim'] for r in points),endPoint=end['p'],releasedStill=True,releaseToIdleSampleShiftXZ=dist(xz(at(up)),xz(end))))
assert all(still(q)for q in f if q['n']>=a[-1]['end'])
stop=at(ev('walked'))
assert stop==f[-1]and stop['level'].startswith('L0')and groups(x['level'].split()[0]for x in f)==['L+1','L0']
settle=max(dist(xz(stop),xz(q))for q in f if q['n']>=a[-1]['end'])
assert settle<.01
walked=ev('storage-check','walked')
assert walked['layer']=='L0' and walked['n']==stop['n']
assert all(walked[k]==cold[k]for k in ('version','world','region','visits','stars','quests','items','quality','adaptive'))
assert walked['fingerprints'][1:]==cold['fingerprints'][1:]
assert sha(read('storage.json'))=='369b1227e5749493bb30c432e84c4290a4cf0516fb9243d0bb1ed249a37bc34a'
db=get('storage.json')
assert db['beforeSHA']==old['testLogSHA'] and db['keysSHA']==old['keyHashes'] and db['before']==old['fingerprints']
assert db['primary'][0]['bytesAndSHA']==cold['fingerprints'][0] and db['after']==walked['fingerprints']
assert db['writes']==[4,0,0]and db['primary'][-1]['bytesAndSHA']==db['after'][0]
assert all(v['changesFromOriginal']==['clock.hour','position.xyz']for v in db['primary'][:3])
assert db['primary'][-1]['changesFromOriginal']==['clock.hour','position.layer','position.xyz']
# Same meadow coordinates are offsets. Compare differences, never extrapolate a restarted player.
delta=[q-p for p,q in zip(db['primary'][0]['relativePositionDelta'][::2],db['primary'][-1]['relativePositionDelta'][::2])]
estimate=[p+q for p,q in zip(xz(start),delta)]
near=min(f,key=lambda r:dist(estimate,xz(r)))
assert near['ground'] and near['level'].startswith('L0') and dist(estimate,xz(near))<.08
summary=dict(result='PASS same-origin previous QA station boot, menu and first two legs only',origin='Linux Chromium / software WebGL / actual launcher openWorld high / touch emulation',source=m['source'],web=m['web'],files=l['game'],inputReceipt=old['raw'],raw=get('stream.json')['sha256'],xzSHA=sha(read('receipt-01.xz')),session=m['runs'][0],entry=ev('ready'),shutdown=ev('shutdown'),samples=details[0],
 recovery=dict(previousN=old['finalStep'],previous=old['position'],coldN=start['n'],cold=xyz(start),xzFromEarlierLastFrame=dist(xz(start),old['position'][::2]),deltaY=xyz(start)[1]-old['position'][1],priorGuide=old['oldHint'],guide=start['guide'],previousProgress='zero visits, quests, items and stars',primaryChangedAtStartup=db['primary'][0]['changesFromOriginal'],primaryChangesAfterWalk=db['primary'][-1]['changesFromOriginal'],mirrorAndWayfindingIdentical=True,
 latestStoredApproxXZ=estimate,nearestObservedN=near['n'],distanceToNearestSampleXZ=dist(estimate,xz(near)),finalObservedXZ=xz(stop),distanceFromStopXZ=dist(estimate,xz(stop)),terminalResume='HOLD last autosave is mid-slope. No second cold boot.'),
 touches=dict(trustedEvents=len(t),downOrder=[r['key']for r in downs],releasedCaptures=len(gestures),menu=choices,pan=[ev('pan',k)for k in ['right','left']],vehicleOrWarpClicks=0),
 lines=[ev('line',k)for k in huds],controlHitTest=dict(at=['station','final'],buttons=controls,pointsEach=9),walk=a,sampledHorizontalMetres=pathxz(section(by[1,a[0]['start']],stop)),netDropMetres=start['p'][1]-stop['p'][1],idleShiftXZ=settle,stop=ev('walked'),
 safety=dict(allSamplesGrounded=True,scope='sampled only',character=f[0]['actor'],colliders=f[0]['colliders'],bodies=f[0]['bodies'],buffers=stop['buffers'],blockedTrackChecks=stop['closed'],mineUnchanged=stop['car'],guard=stop['guard'],lastSolver=stop['solver'],fallbackObserved=False),
 notRun=['web legs 3-14 or through railway','second restart or final position persistence','nonempty progress and cross-profile import','Windows and Android devices, hardware FPS','pixel/screenshot inspection and clicking settings','substep contact or new testing of old strict failures'])
rebuild=get('recovery.json')
assert rebuild['sourceProof']['oldSource']==old['source']and rebuild['sourceProof']['oldWeb']==old['web']
assert rebuild['sourceProof']['source']==m['source']and rebuild['verifiedBuild']['manifest']==m['web']and rebuild['candidate']['launcher']==m['boot']
assert rebuild['matchedFiles']==121 and rebuild['independentMatch']['files.json']==l['game']and rebuild['candidate']['art']==70
module=rebuild['moduleOnly']
assert module['evidence']['sha256']=='c019031a6574bb59c069a26ccbb6886191c168154fa0a7153c1df3505986117e'
assert len(module['labels'])==14 and all(v in msg for v,msg in zip(module['labels'][:3],texts[1:],strict=True))
summary['routeCoverage']={'legsInPriorModuleRecord':14,'shownCountInMenu':False,'webCompletedLegs':2,'nextLabelOnly':module['labels'][2]}
out()
