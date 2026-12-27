"""Check the prior prefix, landing, track return and handoff in this one native run.
Use verify65.py first. Optional --local reads the same authorized raw run for digest checks.
"""
from pathlib import Path
from hashlib import sha256
from datetime import datetime
import gzip,json,math,sys
if not __debug__:raise SystemExit('assertions must be enabled')
base=Path(__file__).resolve().parent
root=base/'raw'
load=lambda p:json.loads(p.read_bytes())
meta=load(root/'run.json');events=load(root/'events.json');ledger=load(root/'ledger.json')
stats=load(base/'statistics.json');mil=stats['milestones']
receipt=load(base/'readback-3.json')
old='75097cf8e3603505f9f618e5fd8abb0961318a68'
assert receipt['head']==old and not receipt['errors'] and receipt['checked']==112
assert meta['started']==stats['session']=='2026-12-27T09:35:14.132Z'
assert meta['stepSeconds']==1/60 and meta['source']==load(base/'pins.json')['source']
cut=16744;N=meta['captured']
assert N>cut and N==stats['ticks']==stats['solves']==meta['reported']==meta['tally']['checked']
assert meta['postSteps']==N-10369 and stats['body']==803158892473
assert stats['roster']==[5,2] and stats['legacy']==8 and stats['active']==106 and stats['buffers']==[True,True]
prefixSteps='77034d043b4400bea641396fc6431cdd94cb74512e966ae07e042ff1c7bfdcc7'
prefixPost='db2f36f2c25792bcef203a42665a4f9ad52555024890a83c0f615854f35d8edf'
prefixPublic='edbee64a6a61242f9aa9248479f1b9b4289826dd74b627fbfa374ce251a3808e'
encode=lambda d:json.dumps(d,separators=(',',':'),ensure_ascii=False).encode()+b'\n'
prefixLedger=sha256(encode(ledger[:286])).hexdigest()
assert sum(e[1]for e in ledger[:286])==cut
assert prefixLedger==receipt['files']['checks/m02-65-down-20261227/raw/ledger.json']['sha256']=='1db970f7518302c9490b54aae60ea502f0c6fb91d6f3f048b8385a0e74280f42'
if '--local'in sys.argv:
    src=Path(sys.argv[sys.argv.index('--local')+1])
    digest=sha256()
    for j,c,n,h in ledger:
        b=(src/f'steps-{j:03d}.local.jsonl').read_bytes()
        assert len(b)==n and sha256(b).hexdigest()==h and b.count(b'\n')==c
        digest.update(b)
        if j==286:assert digest.hexdigest()==prefixSteps
    assert digest.hexdigest()==meta['rawStepsSha256']
    post=sha256()
    with (src/'post.local.jsonl').open('rb')as p:
        for j,b in enumerate(p,10370):
            assert json.loads(b)['n']==j
            post.update(b)
            if j==cut:assert post.hexdigest()==prefixPost
            if j==N:break
    assert j==N and post.hexdigest()==meta['rawPostSha256']
    if meta['completeFile']:
        r=load(src/'complete.local.json')
        assert len(list(src.glob('steps-*.local.jsonl')))==len(ledger)
        assert sha256((src/'post.local.jsonl').read_bytes()).hexdigest()==post.hexdigest()
        assert r['ticks']==N and r['started']==meta['started'] and r['state']==meta['state']
        if not r.get('error'):assert r['reads']['rawHash']==digest.hexdigest()
k=0;d=sha256();rows={}
for f,count,n,packed,flat in meta['chunks']:
    b=(root/f).read_bytes();assert len(b)==n and sha256(b).hexdigest()==packed
    data=gzip.decompress(b);assert sha256(data).hexdigest()==flat and count==data.count(b'\n')
    for line in data.splitlines(keepends=True):
        d.update(line);k+=1
        if k==cut:assert d.hexdigest()==prefixPublic
        if k>=cut:
            q=json.loads(line)
            assert q['n']==q['steps']==q['solves']==q['post']['n']==k
            assert q['t']['call']['body']==stats['body'] and q['post']['live']
            rows[k]=q
assert k==N and d.hexdigest()==stats['hash']==meta['projectionSha256']
pauses=meta['pauses'];assert pauses and pauses[0]['n']==cut and pauses[0]['at']=='2026-12-27T10:01:45.085Z'
assert pauses[0]['segment']=='down' and not pauses[0]['held'] and 'resumed'in pauses[0]
pair=[r for r in events if r['n']==cut and r.get('label')in ('window-end','window-resume')]
assert len(pair)==2 and [e['label'] for e in pair]==['window-end','window-resume']
assert dict(pair[0],label='window-resume')==pair[1]
stamp=lambda s:datetime.fromisoformat(s.replace('Z','+00:00'))
duration=(stamp(pauses[0]['resumed'])-stamp(pauses[0]['at'])).total_seconds()
assert duration>0
def lift(i):return rows[i]['t']['l']
def metal(i):return rows[i]['x']['hardware']
def car(i):return rows[i]['t']['train'][:2]
def find(fn):return next((i for i in rows if fn(i)),None)
def close(a,b,tol=1e-8):assert abs(a-b)<=tol,(a,b,tol)
def brief(i):
    if i is None:return None
    r=rows[i];t=r['t'];x=r['x'];p=r['post'];l=t['l'];c=t['call'];h=x['hardware']
    return dict(tick=i,railM=car(i)[0],railMps=car(i)[1],liftM=l['y'],liftMps=l['v'],
        position=p['body'],actor=t['p'],layer=p['layer'],phase=t['phase'],body=c['body'],arm=c['arm'],
        seated=t['mounted'],capsule=t['capsule'],station=t['station'],canBoard=t['canBoard'],
        custody=l['custody'],permit=l['permit'],pins=l['pins'],doors=l['gate'],chocksM=h['chock'],
        switch=t['z']['selected'],indexes=r['fullIndexes'],queries=t['query'])
assert car(cut)==car(cut+1)==[36.083307585810985,0]
close(lift(cut)['y'],35.00290315666072);close(lift(cut+1)['y']-lift(cut)['y'],-.02)
assert lift(cut+1)['dy']==-.02 and lift(cut)['v']==lift(cut+1)['v']==-1.2 and not rows[cut+1]['inputs']
assert rows[cut]['fullIndexes']==49985 and rows[cut]['t']['query']==106079
assert all(lift(i)['ports']==[True,True] and not lift(i)['movingWithPin']for i in rows)
drop=math.fsum(-lift(i)['dy'] for i in rows if i>cut)
rail=math.fsum(car(i-1)[0]-car(i)[0]for i in rows if i>cut)
close(drop,lift(cut)['y']-lift(N)['y']);close(drop+23.432291666666668,stats['loadedDropM'])
close(rail+95.01703821503324,stats['loadedRailM'])
# Physical feedback is read independently of the request. Each gate has three bars.
def nearAll(values,target):return all(abs(v-target)<.004 for v in values)
land=find(lambda i:lift(i)['y']==0 and lift(i)['v']==0)
pin=find(lambda i:lift(i)['pins']==[True,False])
opened=find(lambda i:lift(i)['gate']==[True,False])
unlock=find(lambda i:not nearAll(metal(i)['chock'],.31))
released=find(lambda i:nearAll(metal(i)['chock'],-.06))
permit=find(lambda i:lift(i)['permit'])
start=find(lambda i:car(i)[0]<car(cut)[0])
lowPort=meta['station']['st']['lowPort']
cross=find(lambda i:car(i)[0]<=lowPort)
sequence=[land,pin,opened,unlock,released,permit,start,cross]
for prev,nxt in zip(sequence,sequence[1:]):
    if nxt:assert prev and prev<nxt,(prev,nxt)
assert (pin,opened,permit)==(mil['lowPin'],mil['lowOpen'],mil['lowPermit'])
assert cross==stats['reverseCrossings'].get('lowPort',{}).get('n')
for i in rows:
    r=rows[i];t=r['t'];l=lift(i);h=metal(i);c=t['call']
    assert l['y']>=0 and l['dy']<=0 and h['solid'] and not l['gate'][1] and not l['pins'][1]
    assert nearAll(h['bars'][3:],0) and abs(h['bolt'][1])<.004
    if not permit or i<permit:
        assert t['mounted'] and l['rider'] and l['deckFit'] and l['owner']==l['id'] and l['custody']=='deck'
        assert l['brake']==c['arm']=='brake' and car(i)==car(cut) and not r['post']['held']
        if not land or i<land:assert l['dy']<0 and not any(l['pins']) and nearAll(h['bolt'],0)
        if not pin or i<pin:assert nearAll(h['bars'][:3],0)
        if not opened or i<opened:assert nearAll(h['chock'],.31)
    else:
        assert l['side']=='low' and l['phase']=='dock' and l['permit'] and l['custody']=='rail'
        assert l['gate']==l['pins']==l['align']==[True,False] and nearAll(h['chock'],-.06)
        assert l['y']==l['v']==l['dy']==0 and abs(h['bolt'][0]-.2)<.004 and nearAll(h['bars'][:3],2.55)
    if l['dy']<0:assert not l['permit'] and nearAll(h['bars'],0) and nearAll(h['bolt'],0)
if land:
    close(drop,35.00290315666072);assert stats['descent']==[15518,land,land-15517]
    assert lift(land)['movingSteps']==6038
if cross:
    assert car(cross-1)[0]>lowPort>=car(cross)[0] and rows[cross]['post']['layer']=='L-2'
if mil['reverseBrake']:
    i=mil['reverseBrake'];assert car(i)==[14.25,0] and rows[i]['x']['reverse']==dict(s=14.25,brake='brake',v=0,observations=1)
    assert not rows[i]['t']['z']['real']['occupied']
if mil['main']:
    k=mil['main'];assert mil['reverseBrake']<mil['signal']<k and car(k)==[2.55,0] and rows[k]['t']['call']['arm']=='brake'
    assert not rows[k]['t']['z']['real']['occupied'] and rows[k]['t']['z']['real']['proved']
if mil['lowStation']:
    i=mil['lowStation'];assert rows[i]['t']['mounted'] and rows[i]['t']['station']=='m02.tide-ledge.b'
    close(rail,36.083307585810985-1.8000000000000007)
    assert all(car(j)==[1.8000000000000007,0] and rows[j]['t']['call']['arm']=='brake' for j in range(i,N+1))
done=stats['complete']
exitReceipt=None
if done:
    assert meta['completeFile'] and not meta.get('error') and mil['restored'] and mil['exitPhase']
    low=meta['station']['low'];k=mil['restored']
    assert k<=N-48 and all(rows[j]['t']['phase']=='exit' for j in range(mil['exitPhase'],k))
    exitReceipt=rows[k]['post']['exit']
    assert exitReceipt['id']==low['id'] and exitReceipt['capsuleEnabled'] and math.dist(exitReceipt['xyz'],low['platform']['center'])<.08
    assert all(rows[j]['post']['exit']==exitReceipt and rows[j]['t']['capsule'] and rows[j]['t']['phase']=='walk' for j in range(k,N+1))
    assert all(rows[j]['t']['canBoard'] and rows[j]['t']['ground'] and not rows[j]['t']['air']for j in range(N-47,N+1))
    assert [q['click']for q in meta['operations']if 'click'in q]==['lift','main','auto','low','exit']
    expected=['reverse-to-high-deck','high-ready','down','low-ready','reverse-to-switch','signal-braked','main-locked','picker','target-low','reverse-to-low','low-parked','exit-low','on-platform']
    marks=[q['label']for q in events if q.get('label')in expected]
    assert marks==expected
    assert len(pauses)==1
work={}
if done:
    # The lift host only samples seated physics. Its rider field stays at
    # the last seat-distance snapshot, even after the ride controller exits.
    i=mil['exitPhase'];k=mil['restored'];home=mil['lowStation'];signal=mil['signal']
    click=next(q['n']for q in meta['operations']if q.get('click')=='exit')
    assert click==i-1 and home<click<k and all(rows[j]['t']['mounted']for j in range(cut,i))
    assert all(not rows[j]['t']['mounted'] for j in range(i,N+1))
    assert all(lift(j)==lift(click)for j in range(click,N+1))
    assert all(rows[j]['x']['revision']==2 and rows[j]['t']['saves']==2 for j in range(k,N+1))
    assert all(rows[j]['t']['ground'] and not rows[j]['t']['air'] for j in range(k,N+1))
    assert stats['airborne']==[[1,3]] and meta['end']['airTicks']==3
    assert not meta['tally']['bufferFailures'] and meta['tally']['low']==meta['tally']['high']==106
    assert len(stats['occupancy'])==2 and stats['occupancy'][-1][1]<signal
    platform=next(e for e in events if e.get('k')=='low-stable')
    foot=platform['feet'];support=foot['support']
    assert support['enabled'] and not support['sensor'] and foot['dry'] and foot['canStand']
    assert foot['capObstruction'] is None and foot['normal']['y']>.99 and 0<=foot['gap']<.02
    assert exitReceipt['xyz']==rows[k]['t']['p'] and exitReceipt==platform['exit']
    assert rows[N]['t']['p']==foot['p']==platform['p']
    finalPoints=rows[N]['t']['z'];assert finalPoints['authorized'] and not finalPoints['pending']
    assert finalPoints['selected']==finalPoints['real']['seated']==finalPoints['real']['locked']=='main'
    assert not finalPoints['real']['occupied'] and not finalPoints['real']['moving']
    assert stats['end']['station']==low['id'] and stats['end']['reason']=='BERTH'
    assert not stats['end']['target'] and not stats['end']['block'] and not stats['end']['hit']
    work=dict(onSeat=[mil['mounted'],click,click-mil['mounted']+1],
      occupancy=stats['occupancy'],airborneBeforeCall=stats['airborne'],
      exitClick=click,settledAfter=k,observedAfterExit=N-k,
      liftRiderSnapshotAtExit=lift(click)['rider'],controllerMountedAtEnd=rows[N]['t']['mounted'],
      finalFeet=platform['p'],supportGapM=foot['gap'],upNormalY=foot['normal']['y'],
      supportSolid=support['enabled'] and not support['sensor'],headroomM=foot['headroomM'],
      dry=foot['dry'],canStand=foot['canStand'],canBoard=rows[N]['t']['canBoard'],
      clearCapsule=foot['capObstruction'] is None,settleFirstStepM=rows[k+1]['delta'],
      maxPostExitMotionM=max(rows[j]['delta']for j in range(k+1,N+1)),
      originalKeys=stats['legacy'],active=stats['active'],roster=stats['roster'],
      buffers=stats['buffers'],queriesAtPause=rows[cut]['t']['query'],queriesAtEnd=rows[N]['t']['query'],
      indexesAtPause=rows[cut]['fullIndexes'],indexesAtEnd=rows[N]['fullIndexes'])
status=lambda v:'PASS' if v else 'HOLD'
marks=dict(pause=cut,resume=cut+1,land=land,lowPin=pin,lowOpen=opened,chockReleaseStart=unlock,chocksClear=released,railPermit=permit,
        lowDepart=start,lowCross=cross,reverseBrake=mil['reverseBrake'],signal=mil['signal'],mainLock=mil['main'],
        manualTarget=mil['lowTarget'],lowStation=mil['lowStation'],exitPhase=mil['exitPhase'],restored=mil['restored'],last=N)
result=dict(
    nativeOnly=True,overall=status(done),session=meta['started'],priorHead=old,pausedSeconds=duration,
    checkpoints={k:brief(v)for k,v in marks.items()},ticks=marks,
    acceptance=dict(continuousPrefix='PASS',loadedDescent=status(land),lowInterlocks=status(permit),
        lowCross=status(cross),reverseBrake=status(mil['reverseBrake']),mainLock=status(mil['main']),
        stopped=status(mil['lowStation']),restored=status(mil['restored']),stable48CanBoard=status(done)),
    resumed=dict(steps=N-cut,solves=N-cut,downM=drop,railM=rail,queryIndexes=rows[N]['fullIndexes']-rows[cut]['fullIndexes'],
        shapeQueries=rows[N]['t']['query']-rows[cut]['t']['query']),
    exitReceipt=exitReceipt,platformEvidence=work,
    prior=dict(steps=cut,rawParts=286,rawStepsSHA256=prefixSteps,rawPostSHA256=prefixPost,publicSHA256=prefixPublic,ledgerSHA256=prefixLedger),
    current=dict(steps=N,rawParts=len(ledger),rawStepsSHA256=meta['rawStepsSha256'],rawPostSHA256=meta['rawPostSha256'],
        publicSHA256=d.hexdigest(),ledgerSHA256=sha256((root/'ledger.json').read_bytes()).hexdigest()))
print(json.dumps(result,ensure_ascii=False,indent=2))

