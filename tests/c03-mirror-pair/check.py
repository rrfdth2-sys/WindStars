"""Offline verification only. No browser, project files, device or server needed."""
from pathlib import Path
from hashlib import sha256
from math import hypot, isclose
import gzip, json, sys

if not __debug__: raise RuntimeError('Run without -O')
T=Path(__file__).resolve().parent
ROOT=T.parents[1]
C=ROOT/'checks/c03-mirror-pair-20261230'
PATCH=ROOT/'forge/c03-mirror-pair'
NU=C.parent/'c03-mirror-nudge-20261230'
DO=C.parent/'c03-mirror-touch-20261230'
RUNS=['short','cross','rapid','split','gap','hit']
def sha(b): return sha256(b).hexdigest()
def read(path): return json.loads(path.read_bytes())
def sub(q,case,field='rows'): return [x for x in q[field] if x['phase']==case]
def steps(q,k): return [f['n']-f['from'] for f in sub(q,k,'frames')]
def motion(q,k): return [x['anim'] for x in sub(q,k)]
def vel(r): return hypot(r['v'][0],r['v'][2])
def delta(q,k):
    c=next(c for c in q['cases'] if c['name']==k)
    a,b=c['from'],c['to']
    assert q['rows'][a:b]==sub(q,k)
    d=[v-u for u,v in zip(q['rows'][a-1]['p'],q['rows'][b-1]['p'])]
    assert d==c['delta']
    return [round(x,7) for x in d]
def idle(q,k):
    a=sub(q,k)
    assert a and all(x['anim']=='idle' and vel(x)==0 and x['stickId']==-1 and not x['queue'] for x in a),k
def age(q,k):
    e=next(e for e in sub(q,k,'events') if e['edge'][1:4]==['stick',2,'pointerup'])
    return next(f['received'] for f in sub(q,k,'frames') if f['n']>f['from'])-e['at']

def check_lineage():
    for f,h in [('lineage.json','e969a5852854a1b3259a31cac584e7396da3e68fb4c57b6251b0a22bf46e32aa'),
                ('hashes.json','a11a9f827384f371957308e04aa31f7b3ba53969ea0515f84e7ae3c2bcbecf63'),
                ('station-proof.json','d10f00f68a593864e7262084dce8e412f4650c87576a5bb540f82795fde74aa7')]:
        assert sha((C/f).read_bytes())==h
    d=read(C/'lineage.json')
    u,v=read(DO/'lineage.json'),read(NU/'lineage.json')
    a=d['resolution']
    assert d['shipping']==v['shipping'] and d['delivery']==v['delivery']==u['deliveryCommit']
    assert d['baseWeb']==v['baseWeb']==u['deliveryWeb']
    assert d['model']==v['model']==u['model'] and d['game']==v['game']==u['source']['MirrorK']['game']
    assert d['assets']==v['assetsSHA256'] and d['sameAnimation']==v['animation']==u['source']['FourD']['animation']
    assert d['sameFixedLoop'] and [d[k] for k in ('bones','clips','faces')]==[65,28,169202]
    assert a['parent']==a['rollback']==v['patch']['parent']==u['patch']['parent']
    assert a['files']==861 and a['verifiedReapply'] and a['duplicateRejected'] and a['conflictingDirectOrders']==2
    assert a['patches']==[sha((ROOT/'forge'/p).read_bytes()) for p in ('c03-mirror-touch/dodge.patch','c03-mirror-nudge/nudge.patch')]
    assert a['individual']==[u['patch']['candidate'],v['patch']['candidate']]
    for i,name in enumerate(('drop-nudge','drop-dodge','pair')):
        raw=(PATCH/(name+'.patch')).read_bytes()
        assert [s[6:] for s in raw.decode().splitlines() if s.startswith('+++ b/')]==a['changed']==['src/main.ts','tools/m04-69.mjs']
        if name=='pair':
            assert sha(raw)==a['patch'] and raw.count(b'+    if(tap)forgetNudge();')==1
        else:
            assert a['individualRestore'][name]==dict(patch=sha(raw),source=a['individual'][i])
    b=d['build']
    assert b['source']==a['source'] and b['typecheck'] and b['verified'][-1]=='OK 101 '+b['manifest']
    assert [b[k] for k in ('effective','pins','storage','rejected','entries','identicalAssets')]==[57,87,30,6,101,70]
    return d

def load(raw,k,d,h):
    assert sha(raw)==h[k]
    q=json.loads(raw)
    c=q['config']
    assert c['scenario']==k and c['source']==d['resolution']['source'] and c['main']==d['resolution']['mainAfter']
    assert q['beforeArm']==19630 and c['baselineWeb']==d['baseWeb'] and c['flags']==57
    assert c['game']==d['game'] and c['model']==d['model']
    assert c['frame']=='c140dc80df6cbcd83a4411decf8f45b9d78f7246dcb82ce5b169a6a3cbb86f48'
    if k!='station':
        old=(T.parent/'c03-mirror-nudge/schedule.mjs').read_text()
        tape=old[:old.index('  const profile=config.scenario')]+(T/'hand.mjs').read_text()
        assert c['schedule']==sha(tape.encode())
    else:
        assert c['schedule']=='c0104c16b55eba24020f4e9515116082d61726a81f95f974a33f50b8edaf10da'
        assert sha((T/'station.mjs').read_bytes())=='7b3ed2b920cd07b50549d904668b774418951139b94c992163739b942ec966ff'
    last=clock=acc=fixed=menu=0
    for f in q['frames']:
        if k=='station' and fixed==24 and menu==0:
            assert q['rows'][24]['phase']=='map'
            menu=1
        assert f['from']==fixed+menu and f['received']>=clock and f['now']>=last
        ms=f['now']-last
        last,clock=f['now'],f['received']
        dt=min(ms/1000,.1)
        assert f['ms']==ms and f['dt']==dt
        acc+=dt
        while acc>=1/60:
            fixed+=1
            acc-=1/60
        assert f['fixed']==fixed and f['n']==fixed+menu and f['acc']==acc
    assert len(q['rows'])==fixed+menu
    for i,r in enumerate(q['rows'],1):
        assert r['buffers']==[True,True] and r['n']==r['solver']==i
        if k!='station':assert r['guarded']
    if k!='station':
        assert all(e['at']<=e['received'] for e in q['events'])
        for c in q['cases']:delta(q,c['name'])
    return q

def history(runs):
    old={}
    for k,p,s in [
        ('dodge',DO/'candidate.jsonl.gz','16cf2e63568a61caf5b1b1774c98aa41cbfa7dc552c75a167baa13893dbbfcef'),
        ('short',NU/'candidate.jsonl.gz','7a69342a489d70ee0eb5ac8169baeeba978ba4cdccec9593b5af02dd8f27a58d'),
        ('baseD',DO/'shipping.jsonl.gz','bbf78e9518b8a763acee39198d1a1986bb903aeb89c671b87aaf45627c5cc9a0'),
        ('baseN',NU/'shipping.jsonl.gz','b4f6e15a28b6db8411d068ff452a87137d0918f923abc7ae3cfd78d4e633c4c0')]:
        assert sha(p.read_bytes())==s
        old[k]={q['config']['scenario']:q for q in map(json.loads,gzip.open(p))}
    compared=[]
    for run,k,reference,n in [('split','dodge','split',126),('split','baseD','split',126),
            ('gap','dodge','gap',126),('cross','dodge','gap',102),('rapid','dodge','windows',145),
            ('short','short','gap',78),('short','baseN','split',78),('hit','short','hit',528),
            ('hit','dodge','hit',610),('hit','baseD','hit',610)]:
        a,b=runs[run]['rows'][:n],old[k][reference]['rows'][:n]
        assert n==len(a)==len(b)
        omit={'stickX','stickId','directed'} if k=='baseN' else set()
        if run=='hit' and n==610:
            assert [x['n'] for x,y in zip(a,b) if x['phase']!=y['phase']]==[528]
            omit={'phase'}
        fields=set(b[0])-omit
        assert all(set(y)-omit==fields and all(x[z]==y[z] for z in fields) for x,y in zip(a,b)),(run,k)
        compared.append(dict(pair=run,archive=k,scenario=reference,prefixSteps=n,fields=len(fields),excluded=sorted(omit)))
    assert all(vel(x)==0 for x in sub(old['baseN']['gap'],'right'))
    assert delta(old['baseD']['gap'],'side')[2]<-4.4
    return dict(prefixes=compared,base200=delta(old['baseN']['gap'],'right'),base350=delta(old['baseD']['gap'],'side'),
                base50x2=delta(old['baseN']['split'],'right'),baseFine=delta(old['baseN']['fine'],'right'))

def foot(runs):
    totals={k:sum(len(r[k]) for r in runs.values()) for k in ('rows','frames','events','cases')}
    assert totals==dict(rows=1851,frames=324,events=222,cases=38)
    short,cross,rapid,split,gap,hit=[runs[k] for k in RUNS]
    for k in ['stale','cancel','lost','blur','opposite','replaceCancel','threeCancel','resetPan','zeroExpired']:idle(short,k)
    for k in ['blur','mode','modeBack','noRepeat']:idle(cross,k)
    for k in ['cancelAcrossZero','noRepeat']:idle(rapid,k)
    idle(gap,'shortPush')
    assert steps(short,'right')[0]==6 and age(short,'right')==119 and age(short,'stale')==134
    assert age(short,'right')<8000/60<age(short,'stale')
    assert steps(short,'zeroExpired')[:3]==steps(short,'zeroFresh')[:3]==[0,1,5]
    assert age(short,'zeroExpired')>8000/60>age(short,'zeroFresh')
    assert steps(short,'seen')[:2]==[1,6]
    for k in ('right','replace','zeroFresh','seen'):
        seq=sub(short,k)
        assert motion(short,k)==['start']*9+['idle']*(len(seq)-9)
        assert not any(r['queue'] for r in seq) and vel(seq[-1])==0 and seq[-1]['stickId']==-1
        assert all(r['v'][0]*(-1 if k=='replace' else 1)>=0 for r in seq)
    assert [r['v'] for r in sub(short,'zeroFresh')]==[r['v'] for r in sub(short,'seen')][:18]
    assert sub(short,'seen')[0]['stickId']==2 and sub(short,'seen')[1]['stickId']==-1
    assert sub(short,'threeCancel')[0]['yaw']==-.23 and sub(short,'resetPan')[0]['yaw']==0
    assert all(r['attack'] is None and not r['cameraFingers'] for r in sub(short,'threeCancel'))
    live=sub(short,'activeReplacement')[0]
    assert live['stickId']==7 and live['v'][0]==-13 and live['anim']=='dodge'
    assert {'air','fall','land'}<=set(motion(short,'liftReplacement'))
    assert sub(short,'clean')[0]['v'][2]==-13
    assert age(cross,'side')==119 and age(gap,'side')==269
    assert steps(split,'side')[:2]==[3,3]
    for q,k in [(split,'side'),(gap,'side'),(cross,'side'),(rapid,'zeroThenOne'),(rapid,'zeroPair')]:
        seq=sub(q,k)
        assert seq[0]['v'][0]==13 and abs(seq[0]['v'][2])<1e-12
        assert motion(q,k)[:25]==['dodge']*25 and motion(q,k)[25:]==['walk']+['idle']*(len(seq)-26)
        assert 4.4<delta(q,k)[0]<4.45 and abs(delta(q,k)[2])<.03
        assert all(not r['queue'] for r in seq) and seq[-1]['stickId']==-1 and vel(seq[-1])==0
    assert sub(cross,'side')==sub(gap,'side')
    assert sub(cross,'side')[0]['facing']==sub(gap,'side')[0]['facing']==0!=sub(split,'side')[0]['facing']
    assert all(not x['mode'] for x in sub(cross,'mode')) and all(x['mode'] for x in sub(cross,'modeBack'))
    for q,k in [(cross,'afterRelease'),(cross,'cancelButton'),(cross,'cancelStick'),(rapid,'plainAfter')]:
        assert sub(q,k)[0]['v']==[0,0,-13] and motion(q,k).count('dodge')==25
        assert 'start' not in motion(q,k) and motion(q,k)[-1]=='idle'
    for k,anim in [('blade','slash1'),('skill','lunge')]:
        assert set(motion(cross,k))=={anim,'idle'} and motion(cross,k)[0]==anim
    assert steps(rapid,'zeroThenOne')[:3]==[0,0,1]
    assert steps(rapid,'zeroPair')[:3]==steps(rapid,'cancelAcrossZero')[:3]==[0,1,5]
    assert sum(e['edge'][1]=='dodge' and e['edge'][3]=='pointerdown' for e in sub(rapid,'zeroThenOne','events'))==2
    assert max(len(e['queue']) for q in runs.values() for e in q['events'])==1
    a=hit['rows']
    assert a[526]['hitRange'] and a[526]['hp']==89 and a[527]['hp']==78 and a[527]['anim']=='hit'
    assert a[528]['queue'][0][0]=='dodge' and not a[534]['queue']
    assert set(motion(hit,'hitWindow'))=={'hit','recover','idle'} and a[576]['anim']=='slash1'
    assert not any(x['anim'] in ('start','dodge') for x in a[527:])
    return dict(totals=totals,
      longFrameGestureReleaseAge={k:age(short,k) for k in ['right','stale','zeroExpired','zeroFresh']},
      firstHitInTrialStep=528,queueExpiredStep=535,swordStep=577,
      deltas={k:{c['name']:delta(q,c['name']) for c in q['cases']} for k,q in runs.items()},
      previous=history(runs))

def station(q):
    p=read(C/'station-proof.json')
    assert p['axes']==sha((T/'station-axes.json').read_bytes())
    assert p['failedAdapter'][-1]=='77 !== 76'
    e=q['events']
    active=[v for v in e if v['busy']]
    assert len(e)==208 and len(active)==27
    assert {v['edge'][0] for v in active}=={'stick','dodge','Q','jump','attack'}
    def neutral(v):
        return v['stick']==[-1,0,0] and not v['queued'] and not v['keys'] and v['hold']<0 and v['attack'] is None and not v['up'] and not v['run']
    assert all(neutral(v) for v in active)
    axes=read(T/'station-axes.json')
    tape=[v for v in e if v['phase']=='walk']
    assert [(v['n'],v['edge']) for v in tape if v['edge'][0]=='key']==[(198,['key','Space',True]),(200,['key','Space',False])]
    assert [(v['n'],v['edge']) for v in tape if v['edge'][0]=='stick']==[
        (n,['stick',2,event,87+110*.355*x,303-110*.355*y]) for n,x,y,event in axes]
    notes={v['label']:v for v in q['notes']}
    assert [v['n'] for v in q['notes']]==[24,67,307,307,307,339,369,401,425,446]
    assert notes['platform']['board'] and notes['before-board']['queued']==['dodge']
    assert neutral(notes['board-click']) and notes['board-click']['busy'] and not notes['board-click']['cap']
    assert notes['seated']['exit'] and notes['seated']['p']==notes['still-seated']['p']
    assert notes['out']['board'] and notes['out']['cap'] and not notes['out']['busy']
    a=q['rows']
    assert len(a)==446 and len(q['frames'])==398 and q['frames'][-1]['fixed']==445
    assert len({x['peer'] for x in a})==1
    for x in a:
        n=x['n']
        assert x['restored']==n and not x['bypass'] and x['gates']==[True]*6 and x['guard']==[5,2]
        assert x['car'][0]=='m02.ridge-tide' and isclose(x['car'][1],1.8) and x['car'][2]==0 and x['hp']==100
        assert x['busy']==(308<=n<=400) and x['cap']!=x['busy'] and x['mounted']==(339<=n<=369)
        if 308<=n<=425:assert neutral(x) and x['anim']=='idle' and vel(x)==0
    assert a[425]['anim']=='start' and a[425]['v'][0]<0 and neutral(a[-1]) and a[-1]['anim']=='idle' and vel(a[-1])==0
    matched=0
    for seg in p['segments']:
        i,j=seg['pair']
        out=[[r[k] for k in p['fields']] for r in a[i-1:j]]
        assert sha(json.dumps(out,separators=(',',':')).encode())==seg['digest']
        matched+=j-i+1
    assert matched==407
    return dict(solves=len(a),fixed=445,menu=1,frames=len(q['frames']),events=len(e),disabledEvents=len(active),
                neutralAfterExit=24,postExitNewDragX=round(a[-1]['p'][0]-a[424]['p'][0],7),
                projectionMatch=matched,marks={k:v['n'] for k,v in notes.items()})

def browser(d,h,native):
    raw=gzip.decompress((C/'web.json.gz').read_bytes())
    log=(C/'render-status.log').read_bytes()
    assert sha(raw)==h['web'] and sha(log)==h['render'] and log.count(b'Closed the test browser.')==1
    q=json.loads(raw)
    assert q['fresh'] and not q['failure'] and not q['errors'] and q['loaded']==90
    assert q['entry']=='https://appassets.androidplatform.net/index.html'
    assert q['manifest']==d['build']['manifest'] and q['driver']==sha((T/'touch.mjs').read_bytes())
    x=q['initial']
    assert [x[k] for k in ('bones','clips','services','screen','dpr','courtSkills')]==[65,28,3,[844,390],1,True]
    assert all(v['visible'] for v in x['points'].values())
    a,e=q['rows'],q['events']
    assert len(a)==13 and all(r['guarded'] and r['buffers']==[True,True] and r['quality']==2 and
        not r['adaptive'] and r['px']==[844,390] and r['renderer']['calls']>0 and r['hp']==100 and not r['stick'] for r in a)
    assert [v['step'] for v in a]==list(range(36,109,6))
    assert all(v['trusted'] and v['source']=='touch' and v['step']==66 and v['after']==6 for v in e)
    assert [(v['type'],v['key']) for v in e]==[('pointerdown','stick'),('pointermove','stick'),('pointerdown','dodge'),
        ('pointerup','stick'),('lostpointercapture','stick'),('pointerup','dodge'),('lostpointercapture','dodge')]
    assert [v['anim'] for v in a]==['idle']*6+['dodge']*4+['idle']*3
    released=e[3]
    duration=released['at']-e[0]['at']
    late=released['received']-released['at']
    assert duration<=100 and late>8000/60 and released['captured'] and e[5]['captured']
    xyz=[round(y-x,7) for x,y in zip(a[5]['p'],a[-1]['p'])]
    assert 4.4<xyz[0]<4.45 and abs(xyz[2])<.03
    # Align each observed post-release frame by solved step, relative to its own start.
    # The unobserved ticks in the Web recording remain unobserved.
    drift=[]
    for sample in a[6:]:
        point=native['rows'][59+sample['step']-66]
        assert all(sample[k]==point[k] for k in ('anim','grounded','age'))
        drift.append(hypot(*[(sample['p'][i]-a[5]['p'][i])-(point['p'][i]-native['rows'][59]['p'][i]) for i in range(3)]))
    return dict(postInputSamplesCompared=len(drift),maxRelative3dDifferenceM=round(max(drift),8),engine='Chromium / SwiftShader',step=66,trustedEvents=len(e),displaySamples=len(a),contactMs=round(duration,2),
        listenerAgeAtStickUpMs=round(late,2),delta=xyz,observedDodgeSteps=[v['step'] for v in a if v['anim']=='dodge'],
        idleObservations=[v['step'] for v in a[6:] if v['anim']=='idle'],freshPushOnly='NOT RUN')

def verify():
    d=check_lineage()
    h=read(C/'hashes.json')
    chunks=gzip.decompress((C/'native.jsonl.gz').read_bytes()).splitlines(keepends=True)
    assert len(chunks)==len(RUNS)
    runs={k:load(raw,k,d,h) for k,raw in zip(RUNS,chunks)}
    s=load(gzip.decompress((C/'station.json.gz').read_bytes()),'station',d,h)
    for key in ['bindings','host','input','frame']:
        assert all(q['config'][key]==s['config'][key] for q in runs.values())
    return dict(status='HOLD',foot=foot(runs),station=station(s),web=browser(d,h,runs["cross"]),
        notRun=['Android WebView','human feel','Windows','phone performance JSON','moving train','fresh Web nudge'])
result=verify()
if sys.argv[1:]==['--json']:
    print(json.dumps(result,indent=2))
else:
    assert not sys.argv[1:] and read(C/'result.json')==result
    print('Verified 1851 foot steps, 445 station steps + 1 menu solve, and one delayed Web gesture. HOLD.')
