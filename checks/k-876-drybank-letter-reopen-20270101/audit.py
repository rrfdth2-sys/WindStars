"""Re-evaluate a real DryBank test receipt. No game process or user profile is needed."""
from trial import prepare,here,prev,orig,pretty,h,sha,load
import sys,lzma,json,math,itertools,re
from pathlib import Path
assert __debug__
sys.path.insert(0,str(prev))
import lineage
def key(s):return sha(s.encode())
def digest_object(x):return sha(json.dumps(x,ensure_ascii=False,separators=(',',':')).encode())
def only(seq):
 rows=list(seq)
 assert len(rows)==1,len(rows)
 return rows[0]
def bydoc(rows,d):return [x for x in rows if x['doc']==d]
def values(rows,k):return [x[k]for x in rows]
def span(xs):return [min(xs),max(xs)]
def gap(p,q):return math.hypot(p[0]-q[0],p[2]-q[2])
def coords(x):return {k:x[k] for k in ('doc','n','p')}
def privacy(s):
 assert not re.search(rb'/(?:workspace|home|Users|tmp)/|libfile_|file://|https?://|-----BEGIN|[A-Za-z0-9_.-]+@[\w.-]+\.\w+',s)
def identify(ticket,raw):
 plan,driver,lease=prepare()
 assert plan==load(here/'plan.json') and plan['driver']==sha(driver) and plan['runner']==sha(lease)
 proof=lineage.check_source()
 privacy(raw);privacy(pretty(ticket))
 r=json.loads(raw)
 assert ticket['archive']==proof['archive']==plan['archive']
 for k in ('source','web','driver'):
  assert ticket[k]==plan[k]==r[k]
 assert r['boot']==ticket['launcher']==proof['launcher']
 assert ticket['chromium']=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
 assert ticket['observer']==h(here.parent/'k-876-regions-20261231'/'touch-dive.mjs')
 assert ticket['attempts']==1 and ticket['playerFiles']==120 and all(ticket[k] for k in ('openedAtRoot','exclusive','started'))
 return r,proof
def session(r,doc,finished):
 ev=lambda k:only(v for v in bydoc(r['events'],doc)if v['name']==k)
 run=r['runs'][doc-1]
 assert run['bootId']==doc and run['fresh']==ev('open-request')['empty']==(doc==1)
 assert run['files']>0 and run['version']=='158.0.8127.0'
 ready=ev('ready')
 assert ready['entry'] and not ready['reload'] and ready['documents']==doc and ready['ready']=='1'
 assert ready['q']==2 and not ready['adaptive'] and ready['coarse'] and ready['multi']>=1 and ready['res']==[800,400,800,400]
 assert r['viewport']==dict(width=800,height=400)
 if finished:
  assert run['clean'] and not ev('closed')['errors'] and ev('closing')['ms']<=run['closedAt']<=ev('closed')['ms']
  if doc==2:
   first=only(x for x in bydoc(r['events'],1)if x['name']=='closed')
   assert first['ms']<=ev('open-request')['ms']<run['openedAt']
 frames=bydoc(r['frames'],doc);ticks=values(frames,'n')
 assert ticks==sorted(set(ticks)) and len(frames)>1
 assert all(x['phase']=='walk'and x['cap']and not x['busy']and not x['driving']and x['high']and x['screen']==[800,400]for x in frames)
 assert all(not x['lost']and not x['unsafe']and x['buffers']==[True,True]and x['guard']==[7784,5,2]and x['closed']==[True]*6 for x in frames)
 assert all(x['solver']==[x['n'],x['n'],0]for x in frames)
 return dict(start=run,doc=doc,observations=len(ticks),groundSamples=sum(values(frames,'ground')),ticks=span(ticks),
    maxStepGap=max(b-a for a,b in itertools.pairwise(ticks)),firstReadyMs=ready['ms']-ev('open-request')['ms'],
    drawCalls=span([f['render']['calls']for f in frames]),triangles=span([f['render']['triangles']for f in frames]),
    colliders=span(values(frames,'colliders')),bodies=span(values(frames,'bodies')))

def touches(r,proof,complete):
 ui=r['touch'];events=r['events']
 assert all(t['trusted'] and t['pointer']=='touch' and t['kind']!='pointercancel'for t in ui)
 groups=[list(g) for name,g in itertools.groupby(ui,key=lambda x:(x['doc'],x['id']))]
 expected=['map','L0',proof['marker'],'F','stick','stick','stick','stick']
 # A small, ordinary correction can occur on a desk approach. It uses another full stick stroke.
 strokes=[e['name'][:-6]for e in events if e['name'].endswith('-begin')]
 if 'desk-closer'in strokes:expected.append('stick')
 expected+=['F','stick','stick']
 if 'back-closer'in strokes:expected.append('stick')
 expected+=['F','F']
 if complete:assert len(expected)==len(groups)
 assert [g[0]['key']for g in groups]==expected[:len(groups)]
 fingers=[];presses=[];pending=None
 for j,g in enumerate(groups):
  s=g[0];button=s['key']
  assert s['under']==button and s['primary'] and not s['off']
  assert all(v['key']==button and v['cap']and v['phase']=='walk'and not v['busy']for v in g)
  assert s['doc']==(2 if j==len(expected)-1 else 1)
  kinds=['pointerdown','gotpointercapture']+(['pointermove','pointerup','lostpointercapture']if button=='stick'else ['pointerup','lostpointercapture','click'])
  assert values(g,'kind')==kinds[:len(g)]
  if len(g)<5:
   assert not complete and j==len(groups)-1
   pending=dict(key=button,pointer=s['id'],events=values(g,'kind'))
   continue
  up=g[3 if button=='stick' else 2];lost=g[4 if button=='stick'else 3]
  assert up['captured'] and not lost['captured'] and not lost['axis']
  row=dict(doc=s['doc'],id=s['id'],button=button,down=s['n'],up=up['n'],x=s['x'],y=s['y'])
  if button=='stick':
   move=g[2]
   assert move['captured'] and move['n']<up['n']and up['axis']
   row.update(dx=move['x']-s['x'],dy=move['y']-s['y'],move=move['n'],moveAt=move['received'])
   fingers.append(row)
  else:
   row.update(click=g[-1]['n'],role=s['role'],prompt=s['context'],shown=s['shown'],p=s['p'])
   presses.append(row)
 taps=[x for x in events if x['name']=='tap']
 assert len(taps)==len(presses) or not complete and abs(len(presses)-len(taps))<=1
 for a,b in zip(presses,taps):
  assert b['enabled'] and a['doc']==b['doc'] and math.hypot(a['x']-b['x'],a['y']-b['y'])<=1
  if a['button']=='F':assert b['selector']=='#F'and a['role']=='交互'and a['shown']
  if a['button']==proof['marker']:assert '听风楼'in b['text']and '传送'in b['text']
 if any(x['name']=='tab'for x in events):
  tab=only(x for x in events if x['name']=='tab')
  assert tab['on']==['L0'] and tab['mode']=='true'and tab['full']=='true'and tab['layer']=='L0'and tab['atlas']
  assert values([dict(k=x[0])for x in tab['layers']],'k')==['L-2','L-1','L0','L+1','L+2']
  assert only(u for u in tab['list']if u[0]==proof['marker'] and u[2]and '听风楼'in u[1])
 return dict(pointerRecords=len(ui),clicks=presses,fingers=fingers,partialGesture=pending,keyboardCommands=0,allTrusted=True)
def interact(r,proof,complete):
 table=[(1,'door','推开木门','合上木门','右侧木梯通往阁楼'),(1,'claim','收取旅人的信','重读旅人的信',proof['letter']),
        (1,'reread','重读旅人的信','重读旅人的信',proof['letter']),(2,'reopened-read','重读旅人的信','重读旅人的信',proof['letter'])]
 seen=[]
 for d,label,before,after,reply in table:
  events=bydoc(r['events'],d)
  ev=lambda name:only(x for x in events if x['name']==label+name)
  if not any(x['name']==label+'-result' for x in events):
   assert not complete
   break
  a=ev('-press');end=ev('-result');down=r['touch'][a['idx']];up=r['touch'][a['idx']+2]
  assert a['button']['hit'] and not a['button']['disabled']
  assert down['doc']==d and down['kind']=='pointerdown' and down['key']==down['under']=='F'
  assert up['kind']=='pointerup'and up['id']==down['id'] and up['captured'] and down['role']=='交互'
  assert a['shown'] and down['shown']and before in a['context']and before in down['context']
  assert end['shown']and after in end['context']and end['ground']and gap(a['p'],end['p'])<.11
  notice=r['notices'][a['from']]
  assert notice['doc']==d and notice['text']==reply and notice['opacity']=='1' and end['issued']==1
  assert notice['at']>=down['received']and a['n']<=down['n']<=notice['n']<=end['n']and math.dist(down['p'],notice['p'])<.13
  if label!='door':
   assert down['place']=='听风楼 · 二层'and gap(down['p'],proof['desk'])<proof['radiusXZ']
   assert abs(down['p'][1]-proof['desk'][1])<proof['verticalTolerance']
  seen.append(dict(action=label,doc=d,press=down['n'],up=up['n'],notice=notice['n'],rest=end['n'],p=down['p'],
    deskXZ=gap(down['p'],proof['desk']),prompt=down['context'],next=end['context'],text=notice['text']))
 if complete:
  assert len(seen)==4 and sum(t['text']==proof['letter']for t in r['notices'])==3 and seen[1]['rest']<seen[2]['press']
 return seen

def movement(r,proof,complete,controls):
 # Walk distance starts on the porch after the sole allowed map transfer. Never bridge documents.
 q=bydoc(r['events'],1);f=bydoc(r['frames'],1);ev=lambda k:only(x for x in q if x['name']==k)
 has=lambda k:any(x['name']==k for x in q)
 if not has('porch'):
  assert not complete
  return None
 src=ev('settled');a=ev('porch');b=ev('complete-first')if complete else f[-1]
 assert gap(src['p'],[0,18.3,115])<.2 and math.dist(a['p'],[61,6.5,114])<.2
 assert ev('timber-foot')['foot']and ev('timber-foot')['ok']and a['n']>=ev('timber')['n']+18
 assert a['shown']and '推开木门'in a['context']
 leg=[x for x in f if a['n']<=x['n']<=b['n']]
 assert leg and leg[0]['n']==a['n']and leg[-1]['n']==b['n']
 assert all(x['level'].startswith('L0')and not x['dialog']for x in leg)
 pairs=list(itertools.pairwise(leg))
 step=max((y['n']-x['n']for x,y in pairs),default=0)
 far=max((gap(x['p'],y['p'])for x,y in pairs),default=0)
 assert step<=6 and far<.70
 path=lambda l,h:sum(gap(x['p'],y['p'])for x,y in pairs if l<=x['n']<y['n']<=h)
 legs=[e['name'][:-6]for e in q if e['name'].endswith('-begin')]
 pattern=['threshold','stair-foot','wooden-steps','desk','leave-desk','back']
 assert [k for k in legs if not k.endswith('-closer')]==pattern[:len([k for k in legs if not k.endswith('-closer')])]
 assert set(legs)<=set(pattern+['desk-closer','back-closer'])
 finished=[]
 for label,stroke in zip(legs,controls['fingers']):
  start=ev(label+'-begin')
  if not has(label+'-walk'):
   assert not complete
   break
  release=ev(label+'-release');stop=ev(label+'-stop-ui');l=start['n'];u=stop['n']
  assert l<=stroke['down']<=stroke['move']<release['n']<=stroke['up']<u and ev(label+'-walk')['cutReached']
  x=only(v for v in leg if v['n']==u)
  assert stop['ground'] and x['anim']=='idle'and not x['axis']and stop['p']==x['p']
  axis=start['axis'];sgn=start['sgn'];delta=sgn*start['px']
  assert (stroke['dx'],stroke['dy'])==((delta,0)if axis==0 else (0,delta))
  assert sgn*(stop['p'][axis]-start['p'][axis])>0 and abs(stop['p'][2-axis]-start['p'][2-axis])<1.2
  target=only(v for v in leg if v['n']==release['n'])
  finished.append(dict(name=label,fromStep=l,releaseStep=release['n'],pointerUpStep=stroke['up'],idleStep=u,
      p=stop['p'],pathXZ=path(l,u),rise=stop['p'][1]-start['p'][1],deskXZ=gap(stop['p'],proof['desk']),
      moveToCutPageMs=target['at']-stroke['moveAt'],prompt=stop['context']if stop['shown']else ''))
 info=dict(spawn=coords(src),porch=coords(a),last=coords(b),strokes=finished,maxStepGap=step,maxAdjacentXZ=far,
      samples=len(leg),groundSamples=sum(values(leg,'ground')),airSamples=[coords(x)for x in leg if not x['ground']],
      walkXZ=path(a['n'],b['n']),mapTransfers=1)
 if has('wooden-steps-walk'):
  top=ev('wooden-steps-stop-ui');stairs=ev('wooden-steps-begin')
  assert stairs['px']==31 and stairs['cut']==103.64 and abs(stairs['p'][0]-64.68)<.62
  assert abs(top['p'][1]-stairs['p'][1]-3.6)<.22 and top['place']=='听风楼 · 二层'
  assert 102.04<top['p'][2]<103.32 and gap(top['p'],proof['desk'])>proof['radiusXZ']
  assert not top['shown']or '旅人的信'not in top['context']
 if has('leave-desk-walk'):
  away=ev('leave-desk-stop-ui')
  assert away['ground'] and away['place']=='听风楼 · 二层'and gap(away['p'],proof['desk'])>proof['radiusXZ']
  assert not away['shown']or '旅人的信'not in away['context']
  info['awayXZ']=gap(away['p'],proof['desk'])
 if complete:
  assert len(legs)==len(finished)==len(controls['fingers'])and 'back'in legs
  assert top['n']<ev('claim-press')['n']<away['n']<ev('reread-press')['n']<=b['n']
  respawn=only(v for v in bydoc(r['events'],2)if v['name']=='restored')
  assert respawn['ground']and respawn['place']==top['place']and respawn['shown']and '重读旅人的信'in respawn['context']
  assert math.dist(b['p'],respawn['p'])<.20
  assert all(gap(x['p'],b['p'])<.2 for x in bydoc(r['frames'],2))
  info.update(toClaimXZ=path(a['n'],ev('claim-press')['n']),leaveAndReturnXZ=path(ev('claim-press')['n'],b['n']),
      restored=coords(respawn),positionGap=math.dist(b['p'],respawn['p']))
 return info

def persistence(r,proof,complete):
 # Project each captured storage update and explicit read independently. No raw slot values are published.
 prefix='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
 slot=key(prefix+'windstars.save.2');guide=key('windstars.u01-g-copy-v2.wayfinding.1')
 mirror=dict(key=key(prefix+'wind-stars-v1'),size=23,sha256=key('{"open":[0],"found":[]}'))
 stores=r['stores'];changes=r['changes'];q=r['events']
 names=['fresh','front','upstairs','offered','claimed','distant','returned','before-close','restarted','final']
 assert values(stores,'name')==names[:len(stores)] and (len(stores)==len(names)or not complete)
 if not stores:return None
 seed=stores[0]['info']['fields']
 assert set(seed)==set('worldId saveSchemaVersion unlocked stars quests items visits enabled position clock prefs'.split())
 assert seed['saveSchemaVersion']==key('2')
 marks=[proof['building']+'.entry',proof['marker'],proof['building']+'.loft']
 def validate(v):
  f=v['fields'];assert set(f)==set(seed)
  count=v['counts'];amount=count['quests'];seen=count['visits']
  assert amount in (0,1)and 0<=seen<=3 and (not amount or seen==3)
  expect=dict(stars=[],enabled=[],unlocked=['windstars.base.site.meadow'],visits=marks[:seen],
         quests=[proof['quest']]*amount,items=[proof['item']]*amount)
  assert v['schema']==2 and v['quality']==2 and v['adaptive']is False and v['level']=='L0'
  assert v['visited']==[key(s)[:16]for s in marks[:seen]]
  assert all(f[k]==seed[k]for k in ('worldId','saveSchemaVersion','prefs'))
  assert set(count)==set(expect)and all(len(a)==count[k]and digest_object(a)==f[k]for k,a in expect.items()),count
  return amount
 checkpoints=[]
 for j,s in enumerate(stores):
  ref=only(x for x in q if x['name']=='storage-'+s['name'])
  assert s['doc']==ref['doc']==(2 if j>=8 else 1) and s['n']==ref['n']
  assert ref['slot']==s['keys']['slot']['sha256']and s['keys']['slot']['key']==slot
  assert s['session']==0 and s['count']==len(s['keys'])==(3 if j else 2)and s['keys']['mirror']==mirror
  if j:assert s['keys']['other']==dict(key=guide)
  got=validate(s['info'])
  assert got==(1 if j>=4 else 0)and s['info']['counts']['visits']==(3 if j>=2 else 2 if j else 0)
  checkpoints.append(dict(name=s['name'],doc=s['doc'],n=s['n'],counts=s['info']['counts'],slotBytes=s['keys']['slot']['size'],
     sha256=ref['slot'],changedFields=sorted(k for k,v in s['info']['fields'].items()if j and stores[j-1]['info']['fields'][k]!=v)))
 assert all(c['local']for c in changes)
 pref=[c for c in changes if c['role']!='slot']
 assert len(pref)==1 or not pref and not complete and len(stores)==1
 if pref:
  g=pref[0]
  assert g['role']=='other' and g['key']==guide and g['kind']=='domStorageItemAdded' and g['before']is None
  assert g['after']==dict(size=28,sha256=key('{"target":null,"signs":true}'))and g['doc']==1
 transitions=[];writes=[]
 anchor=lambda s:{k:s['keys']['slot'][k]for k in ('size','sha256')}
 for i in (1,2):
  checks=bydoc(stores,i);events=[c for c in bydoc(changes,i)if c['role']=='slot']
  if not checks:
   assert not complete and not events
   continue
  # No continuity assumption across CDP detach/attach. The first slot of each process is checked separately.
  chain=[anchor(checks[0])];prevState=checks[0]['info']
  for c in events:
   assert c['kind']=='domStorageItemUpdated'and c['key']==slot and c['before']==chain[-1]
   new=c['state'];amt=validate(new);old=prevState['counts']
   assert amt>=old['quests']and new['counts']['visits']>=old['visits']
   delta=sorted(k for k,v in prevState['fields'].items()if new['fields'][k]!=v)
   record=dict(doc=i,lastSampleN=c['n'],receivedMs=c['ms'],changedFields=delta,counts=new['counts'],after=c['after'])
   if amt!=old['quests']:
    assert 'quests'in delta and 'items'in delta and 'visits'not in delta
    transitions.append(record)
   writes.append(record);prevState=new;chain.append(c['after'])
  at=0
  for s in checks:at=chain.index(anchor(s),at)
  if complete:assert anchor(checks[-1])==chain[-1]
 if len(stores)>=5:
  win=only(transitions);assert win['doc']==1
  pre=only(x for x in q if x['name']=='claim-press')
  post=only(x for x in q if x['name']=='storage-claimed')
  assert pre['ms']<=win['receivedMs']<=post['ms'] and pre['n']<=win['lastSampleN']<=post['n']
  assert all(set(c['changedFields'])<={'position','clock'} for c in checkpoints[5:])
 return dict(taskId=proof['quest'],itemId=proof['item'],slotKeySHA256=slot,expectedVisitOrder=marks,checkpoints=checkpoints,
    observedClaimTransitions=transitions,observedSlotUpdates=writes,compatibilityMirror=mirror,
    observation='Browser reads and attached local-storage events only. Events carry the preceding sampled step. No assertion about unseen boot/close intervals or other profiles.')

def door_stop(r,driver):
 # Correlate visible effects and the wall-time interruption. The 42-step predicate stays unsatisfied.
 q=r['events'];fr=r['frames'];tp=r['touch']
 ev=lambda k:only(x for x in q if x['name']==k)
 assert len(r['runs'])==1 and r['documents']==1 and r['runs'][0]['clean']and not r['errors']
 assert ev('hold')['reason']==r['hold']=='frame timeout door-settled'
 assert not any(x['name']in ('door-settled','door-result','navigation','claim-press','threshold-begin')for x in q)
 assert not any(x['key']=='stick'for x in tp)
 a=ev('door-press');tap=only(x for x in q if x.get('selector')=='#F')
 g=tp[a['idx']:]
 assert values(g,'kind')==['pointerdown','gotpointercapture','pointerup','lostpointercapture','click']
 down,_,up,_,click=g
 assert all(t['key']==t['under']=='F'and t['role']=='交互'and t['id']==down['id']and t['shown']for t in g)
 assert a['button']['hit']and not a['button']['disabled']and up['captured'] and not click['captured']
 assert '推开木门'in down['context']and '合上木门'in click['context']
 notice=r['notices'][a['from']]
 assert notice['text']==click['toast']=='右侧木梯通往阁楼'and notice['opacity']=='1'
 assert down['received']<=notice['at']<=click['received'] and down['n']<=up['n']<=notice['n']==click['n']
 assert b"await rest(label+'-settled',n+frames)"in driver and b"quiet(v,min),67000)" in driver
 assert "合上木门',42)"in driver.decode()
 tail=[x for x in fr if x['n']>=notice['n']]
 assert all(x['ground']and x['anim']=='idle'and not x['axis']and not x['dialog']and x['shown']and '合上木门'in x['context']for x in tail)
 assert all(math.dist(x['p'],down['p'])<.1 for x in tail)
 assert ev('hold')['ms']-tap['ms']>=67000 and 0<fr[-1]['n']-click['n']<42
 assert ev('closing')['ms']>=ev('hold')['ms']and ev('closed')['errors']==0
 assert len(r['stores'])==2 and r['stores'][-1]['info']['counts']['visits']==2
 assert all(c['state']['counts']['quests']==c['state']['counts']['items']==0 for c in r['changes']if c['role']=='slot')
 assert all(x['doc']==1 for x in q+fr+tp+r['changes']+r['stores'])
 old=json.loads(lzma.decompress((prev/'web/receipt.json.xz').read_bytes()))
 def sample(d):
  enter=only(x for x in d['events']if x['name']=='porch')
  act=only(x for x in d['events']if x['name']=='door-press')
  done=only(x for x in d['events']if x.get('selector')=='#F')
  read=only(x for x in d['events']if x['name']=='ready')
  n=d['touch'][act['idx']+4]['n']
  f0=only(t for t in d['frames']if t['n']==enter['n'])
  f1=only(t for t in d['frames']if t['n']==n)
  return dict(readyMs=read['ms'],porchMs=enter['ms'],requestThroughClickMs=done['ms']-act['ms'],
        porchToClickStepCount=n-enter['n'],pageMsPerStepInThisWindow=(f1['at']-f0['at'])/(n-enter['n']))
 return dict(pressed=down['n'],released=up['n'],click=click['n'],finalSample=coords(fr[-1]),afterClickSamples=values(tail,'n'),
   before=down['context'],after=click['context'],notification=notice['text'],releaseCaptureCleared=True,atRestCheck='HOLD',
   targetAdditionalSteps=42,observedAdditionalSteps=fr[-1]['n']-click['n'],targetStep=click['n']+42,
   driverWaitMs=ev('hold')['ms']-tap['ms'],driverLimitMs=67000,closeMs=ev('closed')['ms']-ev('closing')['ms'],
   pointerDownEventToReceiptMs=down['received']-down['at'],current=sample(r),previous=sample(old),
   notRun=['threshold','stair ascent','letter prompt and grant','leave and reread','relaunch and nonempty slot readback'],
   clockNote='Request through click includes locator checks. Driver and page intervals are calculated separately. This is not an FPS report.')

def review(ticket,raw):
 r,proof=identify(ticket,raw)
 assert ticket['lockReleased']and ticket['unchanged']
 complete=ticket['exit']==0
 if complete:
  assert not r['errors']and r['documents']==len(r['runs'])==2 and r['outcome']=='COMPLETE'
  assert only(x for x in r['events']if x['name']=='complete')['boots']==2
  assert not any(x['name']in ('navigation','hold')for x in r['events'])
 else:
  assert r['outcome']=='HOLD'
 assert values(r['events'],'ms')==sorted(values(r['events'],'ms'))
 assert all(x['doc']in (1,2)for group in ('frames','touch','events','notices','stores','changes')for x in r[group])
 docs=[session(r,i,'closedAt'in run) for i,run in enumerate(r['runs'],1)]
 if complete:assert all('closedAt'in v for v in r['runs'])
 controls=touches(r,proof,complete)
 actions=interact(r,proof,complete)
 route=movement(r,proof,complete,controls)
 saves=persistence(r,proof,complete)
 if complete:
  assert route and saves and route['mapTransfers']==1 and len(saves['observedClaimTransitions'])==1 and actions[-1]['action']=='reopened-read'
  assert actions[1]['press']<=saves['observedClaimTransitions'][0]['lastSampleN']<=actions[1]['rest']
 return dict(status='PASS'if complete else 'HOLD',reason=r.get('hold'),terminalEvent=r['events'][-1],scope=r['scope'],
    archive=ticket['archive'],source=r['source'],web=r['web'],launcher=r['boot'],driver=r['driver'],trialSHA256=h(here/'trial.py'),
    receiptBytes=len(raw),receiptSHA256=sha(raw),renderer='SwiftShader',viewport=r['viewport'],sessions=docs,
    lockAttempts=ticket['attempts'],released=ticket['lockReleased'],elapsedS=ticket['elapsedS'],exit=ticket['exit'],
    doorInterruption=None if complete else door_stop(r,prepare()[1]),errors=r['errors'],controls=controls,interactions=actions,route=route,saves=saves,
    limits=['Only the isolated test profile. No legacy import or migration.','Chromium with touch emulation, no Android, Windows or hardware FPS claim.',
     'A stored item ID does not establish a usable inventory screen. No follow-up quest was tested.'])
if __name__=='__main__':
 if len(sys.argv)==3:
  log,out=map(Path,sys.argv[1:])
  lease=load(log/'lease.json')
  raw=(log/'stream.json').read_bytes()
  assert (log/'receipt.json').read_bytes()==raw
  result=review(lease,raw)
  packed=lzma.compress(raw,format=lzma.FORMAT_XZ,preset=5)
  assert lzma.decompress(packed)==raw
  out.mkdir()
  (out/'receipt.json.xz').write_bytes(packed)
  (out/'lease.json').write_bytes(pretty(lease))
  (out/'result.json').write_bytes(pretty(result))
 else:
  assert len(sys.argv)==1
  out=here/'web'
  packed=(out/'receipt.json.xz').read_bytes()
  raw=lzma.decompress(packed)
  result=review(load(out/'lease.json'),raw)
  assert pretty(result)==(out/'result.json').read_bytes()
 print(result['status'],result['reason'],len(raw),sha(raw),len(packed),sha(packed))
 print('Trusted events and completed uses',result['controls']['pointerRecords'],values(result['interactions'],'action'))
 print('Snapshots and transitions',len(result['saves']['checkpoints']),len(result['saves']['observedClaimTransitions']))
