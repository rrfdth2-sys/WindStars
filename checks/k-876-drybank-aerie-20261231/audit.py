"""Offline review. To encapsulate a new receipt, use an empty directory for the second argument.
python3 -B audit.py                   # verify archived run and print its summary
python3 -B audit.py PRIVATE_LOG NEW   # verify the same route from a new, separate run
"""
from source import *
import lzma,collections
def encode(d):return (json.dumps(d,indent=1,ensure_ascii=False,sort_keys=True)+'\n').encode()
def gap(a,b):return math.hypot(a[0]-b[0],a[2]-b[2])
def ticks(rows):return [r['n']for r in rows]
def extrema(rows):return [min(rows),max(rows)]
def one(seq):
 a=list(seq);assert len(a)==1,len(a)
 return a[0]
def run(ticket,raw):
 proof=read(here/'source.json')
 assert not re.search(rb'(/(?:workspace|home|Users|tmp)/|libfile_|file://|https?://|-----BEGIN|[A-Za-z0-9_.-]+@[\w.-]+\.\w+)',raw)
 r=json.loads(raw)
 assert ticket['archive']==proof['zip']==digest and ticket['web']==r['web']==proof['web']==web
 assert r['source']==ticket['source']==proof['source']==root
 assert ticket['playerFiles']==proof['launchFiles']==120 and ticket['openedAtRoot']
 assert ticket['driver']==r['driver']==hashfile(here/'visit.mjs') and ticket['launcher']==r['boot']==proof['launch']
 assert ticket['attempts']==1 and all(ticket[k]for k in ['started','exclusive','lockReleased','unchanged'])
 assert ticket['exit']==0 and r['outcome']=='COMPLETE' and not r['errors']
 assert r['documents']==len(r['runs'])==2 and [x['fresh']for x in r['runs']]==[True,False]
 assert all(x['clean']and x['files']>0 for x in r['runs']) and r['runs'][0]['closedAt']<r['runs'][1]['openedAt']
 assert len(set(x['version']for x in r['runs']))==1
 q=r['events'];fr=r['frames'];tp=r['touch'];stores=r['stores'];changes=r['changes']
 ev=lambda name,doc=1:one(x for x in q if x['doc']==doc and x['name']==name)
 bydoc=lambda items,i:[r for r in items if r['doc']==i]
 assert ev('closed')['ms']<ev('open-request',2)['ms']
 assert not any(x['name']in ['navigation','restart-needs-travel','review-progress','hold']for x in q)
 for i in (1,2):
  ready=ev('ready',i)
  assert ready['entry']and ready['coarse'] and ready['multi']>=1 and ready['q']==2 and not ready['adaptive']
  assert ready['res']==[800,400,800,400]
  samples=bydoc(fr,i)
  assert len(samples)>=2 and ticks(samples)==sorted(set(ticks(samples)))
  assert all(x['solver']==[x['n'],x['n'],0]and x['guard']==[7784,5,2]and x['buffers']==[True,True]for x in samples)
  assert all(x['phase']=='walk' and x['cap'] and not x['busy'] and not x['driving'] and not x['unsafe']and
    x['closed']==[True]*6 and x['high']and x['screen']==[800,400]and x['lost']is False for x in samples)
  touches=bydoc(tp,i)
  assert all(t['trusted']and t['pointer']=='touch'and t['kind']!='pointercancel'for t in touches)
  clicks=[v for v in touches if v['kind']=='click']
  actions=[v for v in bydoc(q,i)if v['name']=='tap']
  assert len(clicks)==len(actions)
  for a,b in zip(clicks,actions):
   assert not a['off'] and b['enabled'] and math.hypot(a['x']-b['x'],a['y']-b['y'])<=1
   assert a['label'] and a['label'].strip()[:60]==b['text'].strip()[:60]
  assert [x['key']for x in clicks]==(['map','L+2',port]+['map','wayNavigate','BUTTON']*4+['map','wayNavigate','close'] if i==1 else ['map','wayNavigate','close'])
  for e in bydoc(q,i):
   if e['name'].startswith('guide-'):
    assert e['active']==['aerie'] and e['six'] and e['nav']=='true' and e['open'] and e['title'].endswith('L+2 · 122 m')
    assert all(a['visible'] and a['enabled']for a in e['actions'])
 assert [t['key']for t in tp if t['kind']=='pointerdown'].count(port)==1
 controls=[t for t in tp if t['key']=='stick']
 strokes=[]
 for i in range(0,len(controls),5):
  x=controls[i:i+5]
  assert [t['kind']for t in x]==['pointerdown','gotpointercapture','pointermove','pointerup','lostpointercapture']
  assert len(set(t['id']for t in x))==1 and all(t['doc']==1 and t['cap']for t in x)
  dy=x[2]['y']-x[0]['y']
  assert x[2]['x']==x[0]['x'] and dy!=0
  assert x[2]['captured'] and x[3]['captured'] and not x[4]['axis'] and x[3]['n']>x[2]['n']
  strokes.append(dict(down=x[0]['n'],move=x[2]['n'],up=x[3]['n'],deltaY=dy))
 assert len(strokes)==2 and strokes[0]['deltaY']<0<strokes[1]['deltaY']
 walk=bydoc(fr,1)
 frame=lambda n:one(a for a in walk if a['n']==n)
 name=proof['journal']['aerie']
 stamp=name['stamp']
 pier=[207,122.094,-170.55];watch=[207,122.012,-176.2]
 tab=ev('tab')
 assert len(tab['layers'])==5 and tab['on']==['L+2'] and tab['mode']=='true' and [t for t in tab['list']if t[0]==port and t[2]and '浮光港'in t[1]]
 a=ev('spire-stable')['n'];b=ev('appointed')['n'];c=ev('approach-stop')['n'];d=ev('watched')['n'];e=ev('toward-pier')['n'];z=ev('home-stop')['n']
 cross=next(f['n']for f in walk if '金隼穿环'in f['route'])
 stamped=next(f['n']for f in walk if f['toast']==stamp)
 assert gap(ev('settled')['p'],[0,18,115])<.2 and math.dist(frame(a)['p'],pier)<.13
 assert a<ev('guide-initial')['at']<b<strokes[0]['move']<strokes[0]['up']<c<d<=ev('guide-question')['at']<e<strokes[1]['move']<strokes[1]['up']<=stamped<=z
 assert c<=cross<d and gap(frame(c)['p'],watch)<1.02 and gap(frame(z)['p'],pier)<.88
 assert '沿岛心到白花穗旁'in frame(b)['route'] and '金隼飞向哪里'in frame(d)['route'] and '原路回浮光港'in frame(e)['route']
 quiz=ev('guide-question')
 assert '金隼飞向哪边' in quiz['caption'] and all(any(v in x['text'] for x in quiz['actions']) for v in ('转向岛上的亭子','转向外侧云海'))
 assert len([t for t in tp if t['key']=='BUTTON'and t['kind']=='click'])==4
 assert all(s in t['label']for s,t in zip([name['start'],'转向外侧云海',name['again'],name['cancel']],[u for u in tp if u['key']=='BUTTON'and u['kind']=='click']))
 initial=ev('guide-initial');win=ev('guide-returned');cancel=ev('guide-kept');new=ev('guide-new-session',2)
 assert initial['caption']==new['caption'] and name['start']in initial['actions'][0]['text'] and new['actions']==initial['actions']
 assert win['caption']==cancel['caption']==stamp and name['again'] in win['actions'][0]['text'] and cancel['actions']==win['actions']
 assert name['cancel'] in ev('guide-revisit')['actions'][0]['text'] and ev('revisit-on')['n']<ev('revisit-off')['n']<cancel['at']
 assert '沿岛心到白花穗旁'in frame(ev('revisit-on')['n'])['route']and '沿岛心到白花穗旁'not in frame(ev('revisit-off')['n'])['route']
 leg=[r for r in walk if b<=r['n']<=z]
 assert all(i['ground']and 'L+2'in i['level']for i in leg)
 gapN=max(v['n']-u['n']for u,v in zip(leg,leg[1:]))
 assert gapN<=6 and max(gap(u['p'],v['p'])for u,v in zip(leg,leg[1:]))<.65
 path=lambda l,r:sum(gap(u['p'],v['p'])for u,v in zip(leg,leg[1:])if l<=u['n']<v['n']<=r)
 assert path(c,e)<.02 and path(b,z)>10
 assert [x['name']for x in stores]==['fresh','dock','stamped','after','restarted','end']
 spawn,dock,won,after,recovered,final=stores
 schema=proof['save']['schema']
 assert spawn['info']['counts']==dict(stars=0,items=0,quests=0,visits=0,unlocked=1,enabled=0)
 assert spawn['count']==2 and spawn['info']['level']=='L0' and spawn['info']['visited']==[]
 prefix='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
 checkFields=['worldId','saveSchemaVersion','unlocked','stars','quests','items','enabled','prefs']
 for i,r0 in enumerate(stores):
  info=r0['info']
  assert r0['session']==0 and len(r0['keys'])==r0['count'] and sorted(info['fields'])==sorted(schema)
  assert info['schema']==2 and info['quality']==2 and not info['adaptive']
  assert r0['keys']['slot']['key']==key(prefix+'windstars.save.2')
  assert r0['keys']['mirror']['key']==key(prefix+'wind-stars-v1')
  assert r0['keys']['mirror']==spawn['keys']['mirror']
  assert all(info['fields'][k]==spawn['info']['fields'][k]for k in checkFields)
  if not i:continue
  assert info['level']=='L+2' and info['regionHash']==dock['info']['regionHash']
  assert info['counts']==dict(spawn['info']['counts'],visits=1)
  assert info['visited']==[key(port)[:16]] and info['fields']['visits']==key(json.dumps([port]))
  assert r0['count']==3 and r0['keys']['other']['key']==proof['guidePrefKeyHash']
 notes=one(x for x in changes if x['role']!='slot')
 assert notes['kind']=='domStorageItemAdded' and notes['key']==proof['guidePrefKeyHash']
 assert notes['after']==dict(size=28,sha256=key('{"target":null,"signs":true}')) and notes['n']<=a
 assert all(x['local']for x in changes)
 # CDP was attached after launch and detached before closing. Check each observed interval on its own.
 for i in (1,2):
  batch=bydoc(stores,i)
  anchor=lambda sample:{k:sample['keys']['slot'][k]for k in ('sha256','size')}
  chain=[anchor(batch[0])]
  for event in bydoc(changes,i):
   if event['role']=='slot':
    assert event['key']==spawn['keys']['slot']['key'] and event['kind']=='domStorageItemUpdated'
    assert event['before']==chain[-1]
    chain.append(event['after'])
  assert chain[-1]==anchor(batch[-1]) and all(anchor(x) in chain for x in batch)
 diff=lambda p,t:[k for k in schema if p['info']['fields'][k]!=t['info']['fields'][k]]
 assert set(diff(spawn,dock))=={'position','clock','visits'}
 assert all(set(diff(dock,s))<={'position','clock'}for s in stores[2:])
 reload=ev('restored',2)
 assert reload['pier']and reload['ground']and reload['ok']and reload['visits']==after['info']['visited']
 assert gap(reload['p'],ev('after-exit')['p'])<.15 and abs(reload['p'][1]-ev('after-exit')['p'][1])<.15
 assert ev('new-session-close',2)['p']and ev('new-session-close',2)['n']>new['at']
 air=[dict(doc=x['doc'],n=x['n'],p=x['p'])for x in fr if not x['ground']]
 assert all(x['doc']==1 and x['n']<ev('spire')['n'] for x in air)
 pts=[ev('spire')['n'],a,b,c,cross,d,e,stamped,z,ev('revisit-on')['n'],ev('revisit-off')['n'],ev('after-exit')['n']]
 return dict(scope='DryBank high-quality offline Chromium touch emulation. One map transfer, out and back on foot, one revisit ended, two process launches using a single new test directory.',
  status='PASS: bounded route, menu, observed saves and restart',archive=digest,source=root,web=web,driver=r['driver'],launcher=r['boot'],
  receiptBytes=len(raw),receiptSHA256=sha(raw),renderer='SwiftShader',viewport=r['viewport'],browser=r['runs'][0]['version'],starts=r['runs'],
  independentLockAttempts=1,released=ticket['lockReleased'],elapsedS=ticket['elapsedS'],errors=r['errors'],touchRecords=len(tp),
  trustedTapCount=sum(t['kind']=='click'for t in tp),fingerDowns=sum(t['kind']=='pointerdown'for t in tp),strokes=strokes,
  tabLayer=tab['layer'],destination=port,mapTransfers=1,firstGround=ev('spire')['n'],stableDock=a,airSamples=air,high=True,adaptive=False,
  route=dict(steps=[b,z],samples=len(leg),maxStepGap=gapN,grounded=sum(i['ground']for i in leg),outXZ=path(b,c),backXZ=path(e,z),walkXZ=path(b,z),
   maxAdjacentXZ=max(gap(u['p'],v['p'])for u,v in zip(leg,leg[1:])),stationaryXZ=path(c,e),pierReturnGapXZ=gap(frame(z)['p'],frame(a)['p']),
   watchGapXZ=gap(frame(c)['p'],watch),glideFirst=cross,questionAvailable=d,answerAccepted=e,stampFirst=stamped,
   worldBodyRange=extrema([x['bodies']for x in leg]),colliderRange=extrema([x['colliders']for x in leg]),displayCalls=extrema([x['render']['calls']for x in leg]),
   triangles=extrema([x['render']['triangles']for x in leg])),
  poses=[{k:frame(t)[k]for k in ('n','p','ground','route','toast')}for t in pts],
  stepsPerDocument=[dict(first=bydoc(fr,i)[0]['n'],last=bydoc(fr,i)[-1]['n'],samples=len(bydoc(fr,i)))for i in (1,2)],
  panelChecks=[dict(doc=x['doc'],n=x['at'],caption=x['caption'],options=[v['text'].split('\n')[1]for v in x['actions']]) for x in q if x['name'].startswith('guide-')],
  sixVisibleAtEveryCheck=True,otherLocalGuidesVisible=0,headerAfterRestart=new['caption'],recoveredXYZ=reload['p'],restartXZ=gap(reload['p'],ev('after-exit')['p']),
  store=dict(storageEvents=len(changes),observedBetweenReadyAndClose=True,firstVisitID=port,markerOnlyOnce=True,grantsFromJournalObserved=0,
   countsByCheckpoint={s['name']:s['info']['counts']for s in stores},
   changesFreshToDock=diff(spawn,dock),changesDockToStamp=diff(dock,won),changesStampToExit=diff(won,after),changesExitToRestart=diff(after,recovered),
   changesExitToEnd=diff(after,final),mirrorUnchanged=True,preferencesUnchanged=True,scopedWayPreferenceAdded=1,sessionKeysAtSnapshots=0,
   mainByteIdenticalAcrossRestart=after['keys']['slot']==recovered['keys']['slot']),
  safety=dict(sampled=len(fr),bothBarriersAndNoAuthority=True,noSolverFallbackOrBypass=True,vehicles=5,lifts=2,sealedCount=7784),
  notRun=['second complete lap','remaining four DryBank journal walks','real device','Windows','GPU timing','new game build'])
if __name__=='__main__':
 if len(sys.argv)==3:
  src,out=[Path(x).resolve()for x in sys.argv[1:]]
  assert not out.exists()and src!=out
  raw=(src/'receipt.json').read_bytes()
  assert raw==(src/'stream.json').read_bytes()
  r=run(read(src/'lease.json'),raw)
  out.mkdir(mode=0o700)
  (out/'lease.json').write_bytes((src/'lease.json').read_bytes())
  (out/'receipt.json.xz').write_bytes(lzma.compress(raw,preset=6))
  (out/'result.json').write_bytes(encode(r))
 else:
  assert len(sys.argv)==1
  out=here/'web'
  r=run(read(out/'lease.json'),lzma.decompress((out/'receipt.json.xz').read_bytes()))
  assert encode(r)==(out/'result.json').read_bytes()
 print(r['status'],r['receiptSHA256'],r['route']['walkXZ'],r['trustedTapCount'])
