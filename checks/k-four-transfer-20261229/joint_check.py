"""Recheck public, non-save test evidence. No game, network or elevated privileges needed."""
from pathlib import Path
import gzip,hashlib,json,math,sys,collections,itertools
if not __debug__:raise RuntimeError('assertions required')
p=Path(__file__).resolve().parent
def data(f):return json.loads((p/f).read_bytes())
def digest(b):return hashlib.sha256(b).hexdigest()

def read(prefix):return gzip.decompress((p/('climb-'+prefix+'.jsonl.gz')).read_bytes()).splitlines(keepends=True)
origin,fixture=data('source.json'),data('fixture.json')
assert origin['game']=='63de75b59f15aaf1cebbc80daa60313360e010ab' and origin['evidenceParent']=='18fb2ae629ff6ad5d2290439dd1d649812dd09e1'
assert origin['manifest']=='c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06' and origin['count']==101
assert origin['launcher']=='647b797d0bbc33dfe15cd4480c93fc97de7715c207150233fbe2c34b4179c749' and origin['fresh']
assert origin['entry']=='https://appassets.androidplatform.net/index.html'
assert fixture['source']=='701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae'
assert fixture['sha']=='31005b8665855d0a4bf9d7e89547cf610cc737aecf7a8da782aa4c95b6576151'
for f,h in origin['sha256'].items():
 assert Path(f).name==f and f.endswith('.mjs') and digest((p/f).read_bytes())==h
t=data('together.json')
assert t['original']==fixture['source'] and t['originalWeb']==origin['manifest']
assert t['source']=='0621ce70ee8d2c500c4989fcb97e0e0e5c27f2c0a03899bb56f19ecffd7b3baa'
assert t['manifest']=='edbf3e0ec3b67006ddf0bb33b161d1f20184698d147fc8fbdce6489cd283e31d'
assert t['launcher']=='4a96b1daac0e313e05b9cb8d28e06cf4d42fd06fcdeb190ba9168c6fa292d385' and t['runtime']=='a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99'
assert t['sourceDelta']==['src/game.ts','src/style.css','tools/m04-69.mjs'] and t['sourceFiles']==857 and t['sameWeb']==85
assert t['flagsExactlyEqual'] and t['allPinsRechecked'] and t['typecheck'] and t['notSameBuildEndToEnd'] and not t['flagsAdded']
assert [t[k] for k in ['entries','effective','pins','storage','rejected','identicalAssets']]==[101,57,83,30,6,70]
assert t['replay']==digest((p/'build_together.py').read_bytes())
assert t['diffs']=={n:digest((p/n).read_bytes()) for n in ['crest.patch','crest-pin.patch','coach-toast.patch']}
assert sorted(t['reversedStates'])==sorted([[a,[1,1],b,[0,0]]for a in [[0,1],[1,0]]for b in [[0,1],[1,0]]])
assert t['verified']==['OK 101 '+d for d in [origin['manifest'],t['manifest']]]
assert t['before']['src/game.ts']=='ac84fd6d0e41acd43db457ca6394be0f934a5b9b1d683659b950ac512fa2b71c'
assert t['after']['src/game.ts']=='7993754669f1a275eccccd4e6cfab22541daa711879897129121539d53218c31'
inputs=data('climb-inputs.json')
assert inputs['touch.mjs']=='59f96d510de385a588dd03e5df65cd6fb839557d4f0791885a8393800ca4702b'
for f in ['driving.mjs','crestcontrols.mjs']:assert inputs[f]==digest((p/f).read_bytes())
ev=[json.loads(b) for b in read('events')]
raw=read('frames')
h=hashlib.sha256()
hashes=[h.hexdigest()]
for line in raw:
 h.update(line);hashes.append(h.hexdigest())
frames=[json.loads(l) for l in raw]
by=lambda kind:[e for e in ev if e['k']==kind]
assert ev[-1]['num']==len(raw)
prev=0
for e in ev:
 i=e['num'];assert prev<=i<=len(raw) and e['hash']==hashes[i]
 prev=i
 if i and frames[i-1]['doc']==e['doc']:assert frames[i-1]['n']==e['n']
for e in by('driver'):assert inputs[e['id']+'.mjs']==e['code']
assert [json.loads(b) for b in (p/'climb-orders.jsonl').read_bytes().splitlines()]==[e['actions'] for e in by('batch')]
nav,ready,start=map(by,['navigation','ready','boot'])
assert len(nav)==2 and [e['doc'] for e in nav]==list(range(1,len(nav)+1))
assert all(e['entry'] for e in nav)
assert len(start)==len(nav) and all(all(e['old']) and not e['park'] for e in start)
assert start[0]['before'] is None and start[1]['before']==fixture['payloadSha'] and start[1]['prior']
assert len(by('confirm'))==1 and by('confirm')[0]['fixture']==fixture['sha']
assert ready[0]['offline']
assert all(q['entry'] and q['high']==2 and not q['lost'] and q['touch'][0] and q['touch'][1]>=1 for q in ready)
assert ready[1]['view']==[740,360,1] and not ready[1]['adaptive']
assert math.dist(ready[1]['deck'],fixture['deck'])<.001
assert all(not by(k) for k in ['crash','monitor-failure'])
storage=by('storage')
assert all(all(e['old']) and not e['park'] for e in storage)
assert all(e['previous']==start[1]['prior'] and e['format']==2 and e['quality']==2 and not e['adaptive'] for e in storage if e['doc']>=2)
assert all(e['counts'][3]==0 for e in storage)
inp=by('input')
assert not [e for e in inp if e['event'].startswith('key')]
assert not [e for e in inp if e['doc']>=2 and not e['trusted'] and e['event']!='change']
assert not [e for e in inp if e['button']=='wayFast']
assert not [e for e in inp if e['event'].startswith('pointer') and (e.get('device')!='touch' or not e['trusted'])]
def hits(name,doc=2):
 return [e for e in inp if e['doc']==doc and e['button']==name and e['event']=='click' and e['trusted']]
assert len(hits('importSave',1))==1
assert sum(bool(e['trusted']) and e['event']=='click' and e.get('label')=='恢复并重启' for e in inp)==1
assert len([e for e in inp if e['event']=='change' and e['button']=='saveFile'])==1
def stages(fs,label):
 return [[k,r[0]['n'],r[-1]['n']] for k,g in itertools.groupby(fs,label) if (r:=list(g))]
def stats(fs):
 ids=[r['n'] for r in fs]
 diffs=[b-a for a,b in zip(ids,ids[1:])]
 assert min(diffs,default=1)>0
 assert all(r['solve']==r['restore'] and not r['bypass'] and not r['fallback'] for r in fs)
 assert all(r['fleet']==[5,2] and r['buffers']==[1,1] and r['sealed'] and r['fixedHigh'] for r in fs)
 assert all(r['phys'][0]==106+r['phys'][1]-r['phys'][2] for r in fs)
 return dict(first=ids[0],last=ids[-1],count=len(fs),maxGap=max(diffs,default=0),solver=[fs[0]['solve'],fs[-1]['solve']],
  active=[min(r['phys'][0] for r in fs),max(r['phys'][0] for r in fs)],stepsOtherThan106=sum(r['phys'][0]!=106 for r in fs),
  browserOfflineSamples=sum(r['offline'] for r in fs),allBrowserFlagsOffline=all(r['offline'] for r in fs),bad=collections.Counter(k for r in fs for k in r.get('broken',[])))
journey=[r for r in frames if r['doc']==2]
refresh=[r for r in frames if r['doc']==3]
assert not refresh and len(journey)==len(frames)>0
assert math.dist(journey[0]['p'],fixture['landing'])<.25
assert journey[0]['dock'][2].endswith('.mine-store') and journey[0]['old']==[1]*6
assert all(r['old']==[1]*6 for r in frames if r['old'])
assert all(set(r.get('broken',[]))==({'settings'} if not r['offline'] else set()) for r in frames)
assert all(r['hp']==100 and r['cap'] and r['v']==0 and abs(r['s']-1.8)<.002 and not r.get('call') and r['coach'] is None for r in frames)
assert all(e['doc']!=2 or e['step'][0] in ('drive','store','read','finish') for e in by('start'))
assert [s[0] for s in frames[0]['stock']]==['m02.silver-foothills','m02.jade-mirror.intertie.passage','m02.ridge-tide']
assert all(r['stock']==frames[0]['stock'] and r['dock'][2:]==frames[0]['dock'][2:] for r in frames)
assert all(s[2]==0 for s in frames[0]['stock'])
assert not by('stale-frame')
assert all(e['doc']==1 and e['step']==['load'] and 'locator.waitFor' in e['message'] for e in by('pause'))
assert len(by('meta'))==len(by('complete'))==len(by('closed'))==1
m=by('meta')[0]
assert m['entry']==origin['entry'] and m['length']==101 and m['fresh'] and m['manifest']==t['manifest'] and m['boot']==t['launcher']
assert ev[-1]['k']=='closed' and ev[-1]['closes']==1 and not ev[-1]['errors'] and not ev[-1]['crashes']
c=by('complete')[0]
assert c['imports']==1 and c['pages']==[True,True] and not c['closes'] and c['manifest']==101 and c['entry'] and c['browsers']==1
assert not c['crashes'] and not c['errors'] and not c['loadErrors'] and not c['extras']
assert storage[-1]['label']=='final' and storage[-1]['candidate'] and all(storage[-1]['old'])
fn=stats(journey)
assert [e['op'] for e in by('prompt')]==['summon','descend']
assert [e['op'] for e in by('dock')]==['summon','descend']
assert len(hits('F'))==2 and [e['button'] for e in inp if e['event']=='click' and e['doc']==2 and e['button'] not in ('stick','run')]==['F','F']
assert all(e['button'] in ('F','stick','run') for e in inp if e['doc']==2 and e['event'].startswith('pointer'))
assert all(e['doc']==2 for k in ['prompt','dock','goal','leg','move','advance-foot','released-foot','foot-pause'] for e in by(k))
steps={r['n']:r for r in frames}
interval=lambda a,b:[r for r in journey if a<=r['n']<=b]
pressure=lambda target:[e for e in inp if e['doc']==2 and e['event']=='pointerdown' and e['button']==target]
ups=lambda target:[e for e in inp if e['doc']==2 and e['event']=='pointerup' and e['button']==target]
def signature(q):return {k:q[k] for k in ['n','p','anim','ground','hp']}
lift=[]
for i,(a,b,tap) in enumerate(zip(by('prompt'),by('dock'),hits('F'))):
 src=steps[a['n']];dst=steps[b['n']]
 assert a['n']==b['from']<=tap['step']<b['n'] and a['from']==src['p'] and b['after']==dst['p']
 assert a['title']==src['context'] and ('召回青铜矿梯' if i==0 else '青铜矿梯 → 矿脉下站') in a['title']
 assert src['ground'] and dst['ground'] and not src['busy'] and not dst['busy']
 assert math.hypot(src['p'][0]+86,src['p'][2]+(87.55 if i==0 else 84))<.45
 assert abs(src['p'][1]-dst['p'][1]-b['dy'])<.00001 and abs(b['dy']-(0 if i==0 else 18.9))<.16
 unit=interval(a['n'],b['n'])
 assert all(math.dist([r['p'][0],r['p'][2]],[src['p'][0],src['p'][2]])<.25 for r in unit)
 assert tap['device']=='touch' and not tap['disabled'] and not any(e['step']>tap['step'] and e['step']<=b['n'] for e in pressure('stick'))
 motion=[r for r in unit if '行驶中' in r['context']]
 assert len(motion)>=44 and all(r['ground'] for r in unit)
 if i==0:
  assert all('站台等候' in r['context'] and math.dist(r['p'],src['p'])<.01 for r in motion)
  assert '已靠站' in dst['context'] and '走到甲板中间' in dst['context']
 else:
  assert all('矿脉下站' in r['context'] and r['p'][0::2]==src['p'][0::2] for r in motion)
  assert all(v['p'][1]<u['p'][1] for u,v in zip(motion,motion[1:]))
  assert '青铜矿梯 → 银松林站' in dst['context']
 lift.append(dict(prompt=a['title'],click=tap['step'],start=signature(src),end=signature(dst),verticalM=b['dy'],sampleCount=len(unit),motionSamples=len(motion),allGrounded=True,
  promptChanges=stages(unit,lambda r:r['context'])))
assert by('dock')[0]['n']<by('prompt')[1]['n']<by('dock')[1]['n']<by('advance-foot')[0]['n']
# The station, upper landing, lower landing and named legs must be in the same document.
w=by('leg')
walked=dict()
for r in w:
 if r['ground']:walked[r['label']]=r['n']
sequence=['exit-stairs','outside-stock','ore-upper','board-ore','step-off','ringN','ramp-fork','ramp-toe']
assert sorted(walked[k] for k in sequence)==[walked[k] for k in sequence]
assert walked['ore-upper']<=by('prompt')[0]['n']<by('dock')[0]['n']<walked['board-ore']<=by('prompt')[1]['n']<by('dock')[1]['n']<walked['step-off']
def length(path):return sum(math.dist(r['p'],s['p']) for r,s in zip(path,path[1:]))
def continuous(a,b):
 dst=[math.dist(r['p'],s['p']) for r,s in zip(journey,journey[1:]) if a<=r['n']<b]
 return max(dst)
walkM=length(interval(fn['first'],by('prompt')[1]['n']))+length(interval(by('dock')[1]['n'],walked['ramp-toe']))
maxGapM=continuous(fn['first'],fn['last'])
assert maxGapM<1.3 and fn['maxGap']<=6
# Repeat a short approach only on the same page, using walking and ordinary touches.
assert len(by('foot-pause'))>=1
runs=[]
for pause in by('foot-pause'):
 n=pause['n']
 release=next(k for k in reversed(by('released-foot')) if k['n']<=n and k['op']=='rise')
 a=next(k for k in reversed(by('advance-foot')) if k['n']<release['n'] and k['op']=='rise')
 b=next(k for k in by('advance-foot') if k['n']>=n and k['op']=='resume')
 c=next(k for k in by('released-foot') if k['n']>b['n'] and k['op']=='resume')
 assert release['n']<=pause['from']<n<=b['n']<c['n'] and n-pause['from']>=132
 assert steps[n]['p']==pause['p'] and steps[n]['anim']==pause['anim'] and steps[n]['ground']==pause['ground']
 hold=interval(pause['from'],n)
 idle=interval(n-114,n)
 press=next(e for e in pressure('stick') if b['n']<=e['step']<c['n'])
 run=next(e for e in pressure('run') if b['n']<=e['step']<c['n'])
 assert press['id']!=run['id'] and abs(press['step']-run['step'])<=6 and abs(press['x']-b['t']['x'])<2 and abs(press['y']-b['t']['y'])<2
 up=next(e for e in ups('stick') if release['n']-6<=e['step']<=pause['from']+6)
 assert up['id']!=press['id'] and press['step']-up['step']>=120
 assert abs(run['x']-b['extra'][0]['x'])<2 and abs(run['y']-b['extra'][0]['y'])<2
 for key,e in [('stick',press),('run',run)]:
  assert any(i['id']==e['id'] and i['step']>=e['step'] and abs(i['step']-c['n'])<=6 for i in ups(key))
 assert not [e for e in pressure('stick')+pressure('run') if pause['from']<e['step']<b['n']]
 push=interval(press['step'],c['n']+36)
 crossed=next((r for r in push if r['ground'] and r['p'][2]>-119.97),None)
 assert crossed and push[-1]['ground'] and push[-1]['p'][2]>-118.01
 assert steps[a['n']]['p'][2]<-120.55 and abs(steps[n]['p'][0]+106)<.65
 assert not any(e['event']=='pointerdown' and up['step']<e['step']<press['step'] for e in inp if e['doc']==2)
 assert all(r['anim']=='idle' and not r['ground'] for r in interval(release['n']+6,press['step']))
 assert len(idle)>=18 and n-hold[0]['n']>=132
 settle=max(math.dist(r['p'],pause['p']) for r in idle)
 rawOff=sum(not r['ground'] for r in idle)
 statuses=stages(interval(a['n'],c['n']+36),lambda r:r['anim'])
 assert settle<.08 and all(r['anim']=='idle' for r in idle)
 assert not any(r['anim'] in ('hard','fall') for r in interval(a['n'],c['n']+36))
 assert all(not r['busy'] and r['hp']==100 for r in push)
 assert crossed['n']-press['step']<=60 and c['n']-press['step']<=120
 runs.append(dict(approach=signature(steps[a['n']]),release=signature(steps[release['n']]),waited=n-pause['from'],stopped=signature(steps[n]),
    up=up['step'],releasedPointer=up['id'],newPointers=[press['id'],run['id']],stepsBetweenTouches=press['step']-up['step'],
    idleUntilTouchSamples=len(interval(release['n']+6,press['step'])),forwardM=push[-1]['p'][2]-pause['p'][2],
    samplesWhenIdle=len(idle),rawGroundFalseWhenIdle=rawOff,maxDriftM=settle,stickDown=press['step'],runDown=run['step'],crossed=signature(crossed),
    toCrestGroundSteps=crossed['n']-press['step'],after=signature(push[-1]),toForwardReleaseSteps=c['n']-press['step'],animations=statuses))
assert any(r['rawGroundFalseWhenIdle']>=18 and not r['stopped']['ground'] for r in runs)
assert fn['maxGap']<=6
assert all(not q['visiblePerf'] for q in journey if q['old'] and q['dock'][1] and q['yard'])
offBlocks=[]
for flag,group in itertools.groupby(journey,lambda q:q['ground']):
 if not flag:
  block=list(group)
  offBlocks.append(dict(first=block[0]['n'],last=block[-1]['n'],samples=len(block),animations=stages(block,lambda r:r['anim'])))
assert any(b['first']<=runs[0]['release']['n'] and b['last']>=runs[0]['stickDown'] for b in offBlocks)
record=dict(notSameBuildEndToEnd=True,main='63de75b59f15aaf1cebbc80daa60313360e010ab',rebuiltManifest=t['manifest'],mode='independent Web touch from the same single new station file',
   scope='station to ore lift to upper edge of staircase only, no coach or train trip',entry=m['entry'],boot=m['boot'],engine=m['engine'],view=ready[-1]['view'],
   imports=1,documents=2,trace=ev[-1]['hash'],events=len(ev),samples=fn,trustedPointers=sum(e['event'].startswith('pointer') and e['trusted'] for e in inp),
   inputLog=inputs,backupPreserved=True,sixOldKeysRemainAbsent=True,landing=journey[0]['p'],walkToToeM=walkM,largestSampleDistanceM=maxGapM,lift=lift,attempts=runs,
   rawGroundFalseIntervals=offBlocks,stockInitial=journey[0]['stock'],preImportStops=[q['message'].splitlines()[0] for q in by('pause')],
   pauseCount=len(by('pause')),allRailsStill=True,buffers=2,offGroundSamples=sum(not r['ground'] for r in journey),strictEveryStepGrounded='FAIL',
   upperEdgeResumeByTouch='PASS',browserOfflineFlag='HOLD' if not fn['allBrowserFlagsOffline'] else 'observed offline',errors=0,crashes=0,
   nativeLongReplay='NOT RUN',hardware='NOT RUN',dynamicClearance='NOT RUN',samePatchedBuildCoachAndMineTrip='NOT RUN')
target=p/'climb.json';payload=(json.dumps(record,ensure_ascii=False,indent=2)+'\n').encode()
if sys.argv[1:]==['--write']:target.write_bytes(payload)
assert target.read_bytes()==payload
print('verified',len(journey),'separate Web samples,',len(ev),'events, lift summon and descent,',len(runs),'touch attempt(s), strict raw floor FAIL')
