"""Check only existing traces. No installation, browser access, game calls or player data are needed."""
from lineage import *
import lzma,math,itertools
def gap(a,b):return math.hypot(a[0]-b[0],a[2]-b[2])
def pts(x):return {k:x[k]for k in ('doc','n','p')}
def only(xs):
 a=list(xs)
 assert len(a)==1,len(a)
 return a[0]
def vals(a,k):return [x[k]for x in a]
def span(a):return [min(a),max(a)]
def deidentified(raw):
 assert not re.search(rb'(/(?:workspace|home|Users|tmp)/|libfile_|file://|https?://|-----BEGIN|[A-Za-z0-9_.-]+@[\w.-]+\.\w+)',raw)
def review(ticket,raw):
 proof=identity(ticket);sealed0=read(here/'entry.json')
 deidentified(raw);deidentified(compact(ticket))
 r=json.loads(raw)
 for k in ('source','web','driver','launcher'):
  assert r[k if k!='launcher'else 'boot']==ticket[k]==sealed0[k]
 assert sealed0['parent']==revision and sealed0['archive']==ticket['archive']
 assert sealed0['runner']==digest(ref/'run.py') and sealed0['public']==proof['publicManifest']
 assert ticket['lockReleased']and ticket['unchanged']and ticket['exit']==1
 assert r['outcome']=='HOLD' and r['hold']=='frame timeout wooden-steps-release' and not r['errors']
 runs=r['runs'];q=r['events'];fr=r['frames'];tp=r['touch'];stores=r['stores'];changes=r['changes'];notices=r['notices']
 assert r['documents']==len(runs)==1 and runs[0]['fresh'] and runs[0]['clean'] and runs[0]['files']>0
 ev=lambda name,i=1:only(x for x in q if x['doc']==i and x['name']==name)
 frame=lambda i,n:only(x for x in fr if x['doc']==i and x['n']==n)
 assert all(x['doc']==1 for x in fr+tp+q+notices+stores+changes)
 assert not any(x['name']in ('navigation','wooden-steps-release','wooden-steps-stop','complete')for x in q)
 assert ev('hold')['reason']==r['hold']and ev('closed')['errors']==0 and vals(q,'ms')==sorted(vals(q,'ms'))
 assert r['viewport']==dict(width=800,height=400)
 s=ev('ready')
 assert s['entry']and s['coarse'] and s['multi']>=1 and s['q']==2 and not s['adaptive']
 assert s['res']==[800,400,800,400] and not s['reload'] and s['documents']==1
 assert ev('open-request')['empty']is True and ev('closing')['ms']<=runs[0]['closedAt']<=ev('closed')['ms']
 samples=fr;ticks=vals(samples,'n')
 assert len(samples)>=2 and ticks==sorted(set(ticks))
 assert all(x['solver']==[x['n'],x['n'],0]and x['guard']==[7784,5,2]and x['buffers']==[True,True]for x in samples)
 assert all(x['phase']=='walk' and x['cap'] and not x['busy'] and not x['driving'] and not x['unsafe']and
   x['closed']==[True]*6 and x['high']and x['screen']==[800,400]and x['lost']is False for x in samples)
 render=dict(doc=1,samples=len(samples),fixedStepRange=span(ticks),grounded=sum(vals(samples,'ground')),
     maxStepGap=max(b-a for a,b in itertools.pairwise(ticks)),drawCalls=span([x['render']['calls']for x in samples]),
     triangles=span([x['render']['triangles']for x in samples]),colliders=span(vals(samples,'colliders')),bodies=span(vals(samples,'bodies')))
 touches=tp
 assert all(t['trusted']and t['pointer']=='touch'and t['kind']!='pointercancel'for t in touches)
 clicks=[v for v in touches if v['kind']=='click']
 actions=[v for v in q if v['name']=='tap']
 assert len(clicks)==len(actions)
 for a,b in zip(clicks,actions):
  assert not a['off'] and b['enabled'] and math.hypot(a['x']-b['x'],a['y']-b['y'])<=1
  assert a['label'].strip()[:60]==b['text'].strip()[:60]
 assert vals(clicks,'key')==['map','L0',proof['marker'],'F']
 assert vals([x for x in tp if x['kind']=='pointerdown'],'key')==vals(clicks,'key')+['stick']*3
 finger=[]
 for name,items in itertools.groupby(tp,key=lambda x:(x['doc'],x['id'])):
  group=list(items);down=group[0];button=down['key']
  assert all(x['key']==button for x in group) and down['under']==button and not down['off']
  if button=='stick':
   seq=['pointerdown','gotpointercapture','pointermove','pointerup','lostpointercapture']
   assert vals(group,'kind')==(seq if len(finger)<2 else seq[:3])and group[2]['captured']
   if len(group)==5:assert group[3]['captured'] and not group[4]['axis']and group[2]['n']<group[3]['n']
   finger.append(dict(down=down['n'],move=group[2]['n'],up=group[3]['n']if len(group)==5 else None,
      dx=group[2]['x']-down['x'],dy=group[2]['y']-down['y']))
  else:
   assert vals(group,'kind')==['pointerdown','gotpointercapture','pointerup','lostpointercapture','click']
 tab=ev('tab')
 assert tab['on']==['L0']and tab['layer']=='L0'and len(tab['layers'])==5 and tab['mode']=='true'and tab['atlas']and tab['full']=='true'
 assert only(u for u in tab['list'] if u[0]==proof['marker'] and u[2] and '听风楼'in u[1])
 assert gap(ev('settled')['p'],[0,18,115])<.2 and math.dist(ev('porch')['p'],[61,6.5,114])<.2
 assert ev('timber-foot')['foot']and ev('timber-foot')['ok'] and ev('porch')['n']>=ev('timber')['n']+18
 assert len(finger)==3 and [(s['dx'],s['dy']) for s in finger]==[(0,-28),(28,0),(0,-29)]
 a=ev('door-press');z=ev('door-result');t=tp[a['idx']];notice=notices[a['from']]
 assert t['role']=='交互'and t['kind']=='pointerdown'and t['key']==t['under']=='F'
 assert a['button']['hit']and not a['button']['disabled']and not t['busy']and t['cap']
 assert a['shown']and t['shown']and '推开木门'in a['context']and '推开木门'in t['context']
 assert z['ground']and z['shown']and '合上木门'in z['context']and gap(t['p'],z['p'])<.11
 assert notice['text']=='右侧木梯通往阁楼' and notice['opacity']=='1' and z['issued']==1
 assert a['n']<=t['n']<=notice['n']<=z['n']and math.dist(t['p'],notice['p'])<.12 and notice['at']>=t['received']
 assert all(x['text']!=proof['letter']for x in notices) and not any('旅人的信'in x['context']and x['shown'] for x in fr)
 door=dict(down=t['n'],notice=notice['n'],settled=z['n'],prompt=t['context'],next=z['context'],hint=notice['text'])
 # The last touch stream is truncated. Rendering crossed the cut line but no pointerup/idle proof exists.
 start=ev('porch')['n'];end=fr[-1]['n']
 leg=[x for x in fr if x['n']>=start]
 assert all(x['level'].startswith('L0')and not x['dialog']and x['ground']for x in leg)
 pairs=list(itertools.pairwise(leg))
 maxStep=max(y['n']-x['n']for x,y in pairs)
 maxXZ=max(gap(x['p'],y['p'])for x,y in pairs)
 assert maxStep<=6 and maxXZ<.7
 distance=lambda l,h:sum(gap(x['p'],y['p'])for x,y in pairs if l<=x['n']<y['n']<=h)
 for label,stroke in zip(('threshold','stair-foot'),finger):
  begin=ev(label+'-begin');stop=ev(label+'-stop-ui');release=ev(label+'-release')
  x=begin['n'];y=stop['n']
  assert x<=stroke['down']<=stroke['move']<release['n']<=stroke['up']<y
  assert ev(label+'-walk')['cutReached']and stop['ground']and frame(1,y)['anim']=='idle'and not frame(1,y)['axis']
  stroke.update(name=label,release=release['n'],stop=y,p=stop['p'],pathXZ=distance(x,y))
 foot=ev('wooden-steps-begin')
 assert 109.83<ev('threshold-stop-ui')['p'][2]<111.12 and abs(foot['p'][0]-64.68)<.62 and abs(foot['p'][1]-6.5)<.2
 motion=finger[-1]
 assert foot['n']==ev('stair-foot-stop-ui')['n']<=motion['down']<=motion['move'] and motion['up']is None
 motion.update(name='wooden-steps',pathXZ=distance(foot['n'],end))
 wait=only(x for x in tp if x['kind']=='pointermove'and x['n']==motion['move'])
 upper=[x for x in leg if x['place']=='听风楼 · 二层']
 assert upper and upper[0]['n']>motion['move'] and upper[-1]==leg[-1]
 left,right=leg[-2:];cut=foot['cut']
 assert cut==103.34 and left['p'][2]>cut>=right['p'][2]and all(x['p'][2]>cut for x in leg[:-1])
 assert right['anim']=='walk' and right['axis'] and right['n']-foot['n']<405
 assert abs(right['p'][1]-10.1)<.2 and gap(right['p'],proof['desk'])>proof['radiusXZ']
 assert left['at']-wait['received']<200000<right['at']-wait['received']
 assert 'label+\'-release\'' in (ref/'visit.mjs').read_text() and '>1.2,200000)'in (ref/'visit.mjs').read_text()
 interruption=dict(reason=r['hold'],waitLimitMs=200000,cutZ=cut,before=pts(left),after=pts(right),
     pageMsFromTouchMoveToPrevious=left['at']-wait['received'],pageMsFromTouchMoveToCrossing=right['at']-wait['received'],
     driverMsFromGestureBegin=ev('hold')['ms']-foot['ms'],pointerUpObserved=False,settledObserved=False,
     clockNote='Page observations use performance.now. The Node wait starts after touchMove returns. Those instants are not identical.')
 route=dict(initial=pts(ev('settled')),porch=pts(ev('porch')),mapTransfers=1,strokes=finger,door=door,
     stairRise=right['p'][1]-foot['p'][1],firstLoft=pts(upper[0]),lastDeskXZ=gap(right['p'],proof['desk']),lastAnimation=right['anim'],
     steps=[start,end],samples=len(leg),maxStepGap=maxStep,maxAdjacentXZ=maxXZ,totalXZ=distance(start,end),grounded=sum(vals(leg,'ground')))
 saves=persistence(proof,r)
 return dict(status='HOLD',scope=r['scope'],archive=ticket['archive'],source=r['source'],web=r['web'],launcher=r['boot'],driver=r['driver'],
    receiptBytes=len(raw),receiptSHA256=sha(raw),renderer='SwiftShader',viewport=r['viewport'],starts=runs,version=runs[0]['version'],
    lockAttempts=ticket['attempts'],released=ticket['lockReleased'],elapsedS=ticket['elapsedS'],errors=r['errors'],renderSamples=render,
    trustedRecords=len(tp),trustedTapCount=len(clicks),fingerDowns=sum(t['kind']=='pointerdown'for t in tp),
    keyboardCommands=0,destination=proof['marker'],route=route,interruption=interruption,saves=saves,
    observed=['fresh profile','map','hearth marker','door','two complete stick strokes','upstairs movement','three visits'],
    notRun=['desk prompt','claim','leave/return','reread','relaunch','persisted task and item','inventory use','hardware FPS','Android'])
def persistence(proof,r):
 # Verify the two deliberate snapshots and each observed update from the temporary profile.
 prefix='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
 slot=key(prefix+'windstars.save.2')
 mirror=dict(key=key(prefix+'wind-stars-v1'),size=23,sha256=key('{"open":[0],"found":[]}'))
 guide=key('windstars.u01-g-copy-v2.wayfinding.1')
 stores=r['stores'];changes=r['changes'];q=r['events']
 assert vals(stores,'name')==['fresh','front']
 seed=stores[0]['info']['fields']
 assert set(seed)==set('worldId saveSchemaVersion unlocked stars quests items visits enabled position clock prefs'.split())
 assert seed['saveSchemaVersion']==key('2')
 marks=[proof['building']+'.entry',proof['marker'],proof['building']+'.loft']
 def verify(v):
  f=v['fields'];assert set(f)==set(seed)
  count=v['counts'];amount=count['quests'];seen=count['visits']
  assert amount==0 and 0<=seen<=3
  exp=dict(stars=[],enabled=[],unlocked=['windstars.base.site.meadow'],visits=marks[:seen],
        quests=[],items=[])
  assert v['schema']==2 and v['quality']==2 and v['adaptive']is False and v['level']=='L0'
  assert v['visited']==[key(s)[:16]for s in marks[:seen]]
  assert all(f[k]==seed[k]for k in ('worldId','saveSchemaVersion','prefs'))
  assert set(count)==set(exp) and all(len(a)==count[k]and sha(compact(a))==f[k]for k,a in exp.items()),count
  return amount
 checkpoint=[]
 for j,s in enumerate(stores):
  ref0=only(x for x in q if x['name']=='storage-'+s['name'])
  assert s['doc']==ref0['doc']==1 and s['n']==ref0['n']
  assert ref0['slot']==s['keys']['slot']['sha256']and s['keys']['slot']['key']==slot
  assert s['session']==0 and s['count']==len(s['keys'])==(3 if j else 2)
  assert s['keys']['mirror']==mirror
  if j:assert s['keys']['other']==dict(key=guide)
  got=verify(s['info'])
  assert got==0 and s['info']['counts']['visits']==(2 if j else 0)
  checkpoint.append(dict(name=s['name'],doc=s['doc'],n=s['n'],counts=s['info']['counts'],slotBytes=s['keys']['slot']['size'],
    sha256=ref0['slot'],changedVsPrevious=sorted(k for k,v in s['info']['fields'].items() if j and stores[j-1]['info']['fields'][k]!=v)))
 assert all(c['local']for c in changes)
 pref=only(c for c in changes if c['role']!='slot')
 assert pref['role']=='other'and pref['key']==guide and pref['kind']=='domStorageItemAdded'and pref['before'] is None
 assert pref['after']==dict(size=28,sha256=key('{"target":null,"signs":true}'))
 assert pref['doc']==1 and pref['n']<=only(x for x in q if x['name']=='porch')['n']
 writes=[]
 anchor=lambda s:{k:s['keys']['slot'][k]for k in ('size','sha256')}
 events=[c for c in changes if c['role']=='slot']
 chain=[anchor(stores[0])];prev=stores[0]['info']
 for c in events:
  assert c['kind']=='domStorageItemUpdated'and c['key']==slot
  assert c['before']==chain[-1]
  new=c['state'];amt=verify(new);old=prev['counts']
  assert amt>=old['quests']and new['counts']['visits']>=old['visits']
  delta=sorted(k for k,v in prev['fields'].items()if new['fields'][k]!=v)
  record=dict(doc=1,lastSampleN=c['n'],receivedMs=c['ms'],fieldsChanged=delta,counts=new['counts'],after=c['after'])
  assert amt==0 and set(delta)<={'visits','position','clock'}
  writes.append(record);prev=new;chain.append(c['after'])
 assert anchor(stores[-1])in chain and writes[-1]['counts']['visits']==3
 assert [x['counts']['visits']for x in writes if 'visits'in x['fieldsChanged']]==[1,2,3]
 return dict(questObserved=False,itemObserved=False,visitOrder=marks,checkpoints=checkpoint,observedSlotUpdates=writes,
    compatibilityMirror=mirror,wayfinding=pref['after'],observation='CDP changes from attachment to closing, plus two explicit snapshots. Step numbers on changes are the preceding sample.')
if __name__=='__main__':
 if len(sys.argv)==3:
  logs,out=map(Path,sys.argv[1:])
  ticket=read(logs/'lease.json')
  raw=(logs/'receipt.json').read_bytes()
  assert raw==(logs/'stream.json').read_bytes()
  result=review(ticket,raw)
  packed=lzma.compress(raw,format=lzma.FORMAT_XZ,preset=5)
  assert lzma.decompress(packed)==raw
  out.mkdir()
  (out/'receipt.json.xz').write_bytes(packed)
  (out/'lease.json').write_bytes(pretty(ticket))
  (out/'result.json').write_bytes(pretty(result))
 else:
  assert len(sys.argv)==1
  out=here/'web'
  packed=(out/'receipt.json.xz').read_bytes()
  raw=lzma.decompress(packed)
  result=review(read(out/'lease.json'),raw)
  assert pretty(result)==(out/'result.json').read_bytes()
 print(result['status'],len(raw),sha(raw),len(packed),sha(packed))
 print('Touches, gestures, observations',result['trustedTapCount'],len(result['route']['strokes']),result['trustedRecords'])
 print('Last observed counts',result['saves']['observedSlotUpdates'][-1]['counts'])
