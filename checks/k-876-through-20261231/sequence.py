"""Recompute the order of deployed controls and continuous movement from raw records only."""
from pathlib import Path
from collections import Counter
import json,hashlib,lzma,math,sys
if not __debug__:raise RuntimeError('Assertions required')
base=Path(__file__).resolve().parent
last=sys.argv[1] if len(sys.argv)>1 else 'dew'
order=['ashore','south','raised','pickup','deck','down','low','dew']
assert last in order
names=order[:order.index(last)+1]
read=lambda f:json.loads((base/f).read_bytes())
def raw(stage,signal):
 root=base/stage
 meta=read(stage+'/part.json')
 for item in meta['chunks'].get(signal,[]):
  data=(root/item['file']).read_bytes()
  assert hashlib.sha256(data).hexdigest()==item['sha256']
  yield from lzma.decompress(data).splitlines(keepends=True)
commands=(base/'commands.jsonl').read_bytes()
assert commands.count(b'\n')==1 and not (base/'continue.jsonl').exists()
assert read('identity.json')['inputs']['commands.jsonl']==hashlib.sha256(commands).hexdigest()
plan=json.loads(commands)
events=[json.loads(line)for s in names for line in raw(s,'events')]
assert not any(e['event'] in ('not-ready','resume')for e in events)
done=[e for e in events if e['event']=='done']
assert [e['label']for e in done]==[':'.join(map(str,c[:2]))for c in plan[:len(done)]]
assert [e['n']for e in events if e['event']=='arrival']==[57]
assert [e['n']for e in events if e['event']=='initial']==[24]
answers={'yard':'coach','click':'action','guide':'menu','journal':'journal'}
btn=[(e['event'],e['label'])for e in events if e['event'] in answers.values()]
assert btn==[(answers[k],name)for k,name,*x in plan[:len(done)] if k in answers]
measures=[];chain=hashlib.sha256();prev=None;total=0
shifts=[];modes=[];caps=Counter();wait=0;maxdiff=(0,0,None)
maxMineStep=0;airWalk=[];dryFoot=0;issues=[]
def mode(q):
 if q['mounted']:return 'mine' if q['r'] else 'coach'
 if q['calling']:return 'platform-wait'
 if q['busy']:return 'change-mode'
 return 'foot'
for stage in names:
 sub=read(stage+'/part.json')
 assert sub['first']==total+1 and sub['before']==chain.hexdigest()
 for row in raw(stage,'frames'):
  q=json.loads(row);total+=1
  assert q['n']==total==q['solve']==q['restore'] and q['identity'] and not q['bypass']
  assert q['hp']==100 and not q['glide'] and not q['flight'] and not q['swim']
  assert q['weather'] in (0,1) and not q['ore'] and not q['support']
  if prev:assert q['peer']==read_peer
  else:read_peer=q['peer']
  owner=mode(q)
  if not modes or owner!=modes[-1]['mode']:modes.append({'mode':owner,'from':total,'to':total})
  modes[-1]['to']=total
  caps[owner]+=1
  if total>=57 and owner=='foot':
   assert q['cap'] and not q['wet']
   dryFoot+=1
   if q['air'] or not q['ground']:airWalk.append(total)
  if owner=='platform-wait':
   wait+=1
   assert q['ground'] and q['cap'] and not q['board'] and not q['mounted'] and q['vFoot']<.1
  c=q.get('coach')
  if c:
   if c['seat']!='walk':assert owner=='coach' and not q['cap']
   if owner in ('mine','platform-wait'):assert c['legs']==3 and not c['door'] and c['v']==0 and c['seat']=='walk' and c['brake']=='brake'
   if owner=='coach':assert q['v']==0 and not q['r'] and not q['calling']
   if q['n']>3294:assert c['phase']=='docked' and c['legs']==3 and not c['hold'] and not c['door']
  if prev:
   d=math.dist(prev['p'],q['p'])
   if total==25:
    assert q['phase']=='map' and prev['phase']=='spawn'
    shifts.append({'n':total,'from':prev['p'],'to':q['p']})
   else:
    maxdiff=max(maxdiff,(d,total,q['phase']))
    if d>.20:issues.append([total,q['phase'],d])
   if q['r'] and prev['r'] and q['mounted'] and prev['mounted']:
    maxMineStep=max(maxMineStep,d)
  chain.update(row);prev=q
 assert total==sub['last'] and chain.hexdigest()==sub['chain']
 measures.append({'stage':stage,'through':total,'hash':chain.hexdigest()})
assert total==events[-1]['n'] and len(shifts)==1
if last=='dew':
 assert len(done)==len(plan)==91 and done[-1]['label']=='finish:end'
 assert prev['stamped'] and prev['cap'] and prev['ground'] and not prev['busy'] and prev['layer']=='L-2'
 assert [e['label']for e in events if e['event']=='action']==['call','board','lift','main','auto','low','exit']
 assert [w['mode'] for w in modes if w['mode'] in ('coach','mine','platform-wait')]==['coach','platform-wait','mine']
print(json.dumps({'through':total,'simSeconds':round(total/60,6),'chain':chain.hexdigest(),'stages':measures,
 'verifiedCommands':len(done),'programLength':len(plan),'actionCallbacks':btn,'inputBatches':1,'failedActions':0,
 'menuLanding':shifts,'maximumOtherAvatarStepM':round(maxdiff[0],7),'where':maxdiff[1:],
 'otherStepsOver20cm':issues,'maximumMountedMineStepM':round(maxMineStep,7),
 'footDryAfterLanding':dryFoot,'footTransientOffGroundAfterLanding':airWalk,
 'controllerIntervals':modes,'stepsByMode':caps,'standingDuringEmptyCall':wait,
 'progress':'session journal only' if last=='dew' else 'prefix only'},indent=2,ensure_ascii=False))
