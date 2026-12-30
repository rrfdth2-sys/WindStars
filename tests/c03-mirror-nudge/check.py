"""Verify the sealed traces without launching a game, browser or Android build."""
from pathlib import Path
from hashlib import sha256
from math import hypot, isclose
import gzip, json, sys
if not __debug__: raise RuntimeError('Run without -O')

T=Path(__file__).resolve().parent
ROOT=T.parents[1]
OUT=ROOT/'checks/c03-mirror-nudge-20261230'
RUNS=('split','fine','gap','edges','reject','live','hit','detail')
MOBILE='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
NEW='1a5d9a7dbb1d3d988073c14ef3bc84501efa01035350ab4fd3cc15a1f2709086'
PATCH='fdffc8fcdd7e5e5ea14d82ba8771c037e0801452e242404426481c1f4554a296'
FIXED='c140dc80df6cbcd83a4411decf8f45b9d78f7246dcb82ce5b169a6a3cbb86f48'

def sha(b):return sha256(b).hexdigest()
def read(f):return json.loads((OUT/f).read_bytes())
def unpack(f):return gzip.decompress((OUT/f).read_bytes())
def rows(a,name):return [r for r in a['rows'] if r['phase']==name]
def steps(a,name):return [f['n']-f['from'] for f in a['frames'] if f['phase']==name]
def edges(a,name):return [e for e in a['events'] if e['phase']==name]
def speed(r):return hypot(r['v'][0],r['v'][2])
def cp(r,omit):return {k:v for k,v in r.items() if k not in omit}
def delta(a,name):
    c=next(i for i in a['cases'] if i['name']==name)
    x,y=a['rows'][c['from']-1],a['rows'][c['to']-1]
    d=[v-u for u,v in zip(x['p'],y['p'])]
    assert d==c['delta']
    return [round(v,7) for v in d]

def lineage():
    d=read('lineage.json')
    prior=(OUT.parent/'c03-mirror-touch-20261230/lineage.json').read_bytes()
    assert sha(prior)==d['priorLineageSHA256']=='8f1ddf78d7af6342ad99335aa60f997b11599da3cfc169e491c4a15c959036f9'
    old=json.loads(prior)
    assert d['baseWeb']==old['deliveryWeb'] and d['delivery']==old['deliveryCommit']
    assert d['baseCommandsToEndEqualFourD'] and d['game']==old['source']['MirrorK']['game']
    assert d['patch']['parent']==MOBILE and d['patch']['candidate']==NEW!=old['patch']['candidate']
    assert d['patch']['mainBefore']==old['source']['MirrorK']['main']
    patch=(ROOT/'forge/c03-mirror-nudge/nudge.patch').read_bytes()
    assert sha(patch)==PATCH==d['patch']['patch']
    assert [s[6:] for s in patch.decode().splitlines() if s.startswith('+++ b/')]==d['patch']['changed']==['src/main.ts','tools/m04-69.mjs']
    assert all(d['patch'][k] for k in ('duplicateRejected','rollback','reapplied'))
    assert [d['bones'],d['clips'],d['triangles']]==[65,28,169202]
    assert d['model']==old['model'] and d['animation']==old['source']['FourD']['animation']
    b=d['build']
    assert b['source']==NEW and b['sourceFiles']==861 and b['typecheck']
    assert [b[k] for k in ('pins','effective','storage','rejected','entries','identicalAssets')]==[87,57,30,6,101,70]
    assert b['verified'][-1]=='OK 101 '+b['manifest'] and d['assetsSHA256']==old['assetsDigest']
    return d

def load(label,d,hashes):
    result={}
    chunks=unpack(label+'.jsonl.gz').splitlines(keepends=True)
    assert len(chunks)==len(RUNS)
    for name,raw in zip(RUNS,chunks):
        assert sha(raw)==hashes[label+'-'+name]
        r=json.loads(raw)
        h=r['config']
        assert r['beforeArm']==19630 and h['scenario']==name
        assert h['source']==(MOBILE if label=='shipping' else NEW)
        assert h['main']==d['patch']['mainBefore' if label=='shipping' else 'mainAfter']
        assert h['game']==d['game'] and h['model']==d['model'] and h['flags']==57
        assert h['frame']==FIXED and h['baselineWeb']==d['baseWeb']
        tape=(T/'schedule.mjs').read_text()
        if name=='detail':
            tag="  }else if(profile==='edges'){"
            tape=tape.replace(tag,(T/'detail.mjs').read_text()+tag)
        assert sha(tape.encode())==h['schedule']
        n=last=acc=clock=0
        for f in r['frames']:
            assert f['from']==n and f['received']>=clock and f['now']>=last
            ms=f['now']-last
            last,clock=f['now'],f['received']
            dt=min(ms/1000,.1)
            assert f['ms']==ms and f['dt']==dt
            acc+=dt
            while acc>=1/60:
                n+=1
                acc-=1/60
            assert f['n']==f['fixed']==n and f['acc']==acc
        assert n==len(r['rows'])
        for i,x in enumerate(r['rows'],1):
            assert x['guarded'] and x['buffers']==[True,True] and x['n']==x['solver']==i
        assert all(e['received']>=e['at'] for e in r['events'])
        for c in r['cases']:delta(r,c['name'])
        result[name]=r
    return result

def compare(a,b):
    allowed={'anim','act','age','left','p','v','look','facing'}
    identical=('split','fine','reject','live','hit')
    total={k:sum(len(v[k]) for v in a.values()) for k in ('cases','rows','frames','events')}
    assert total==dict(cases=96,rows=2722,frames=511,events=462)
    exact=0
    for name in RUNS:
        x,y=a[name],b[name]
        assert x['frames']==y['frames']
        assert len(x['events'])==len(y['events']) and len(x['cases'])==len(y['cases'])
        assert x['config']['host']==y['config']['host']
        for field in ('rows','events'):
            for u,v in zip(x[field],y[field],strict=True):
                assert cp(u,allowed)==cp(v,allowed)
                if name in identical: assert u==v
                if u==v and field=='rows':exact+=1
        if name in identical:assert x['cases']==y['cases']
    assert exact==2206
    assert a['detail']['rows'][:377]==b['detail']['rows'][:377]
    # Same game results as timely 50 ms updates. Original live thumb state is
    # deliberately different: an already released stick must stay released.
    split,gap=a['split'],b['gap']
    for u,v in zip(split['rows'],gap['rows'],strict=True):
        assert cp(u,{'stickX','stickY','stickId','directed'})==cp(v,{'stickX','stickY','stickId','directed'})
        assert (v['stickId'],v['stickX'],v['stickY'],v['directed'])==(-1,0,0,False)
    s=edges(a['gap'],'right')
    assert s==edges(gap,'right') and [e['at']-1000 for e in s]==[5,14,81,81]
    assert [e['n'] for e in s]==[60]*4 and s[1]['stickX']==1 and s[2]['stickX']==0
    assert steps(gap,'right')[0]==6 and steps(split,'right')[:2]==[3,3]
    assert all(r['anim']=='idle' and not speed(r) for r in a['gap']['rows'][60:])
    dirs=['right','left','ahead','back','diagonal','partial','panned']
    for name in dirs:
        r=rows(gap,name)
        assert r[0]['anim']=='start' and r[-1]['anim']=='idle' and not speed(r[-1])
        assert all(speed(r[i])<speed(r[i+1]) for i in range(2))
        assert all(speed(r[i])>=speed(r[i+1]) for i in range(2,len(r)-1))
        assert delta(gap,name)==delta(split,name)
    assert rows(gap,'right')[0]['n']==61
    assert next(r['n'] for r in rows(gap,'right') if not speed(r))==71
    assert rows(gap,'panned')[0]['yaw']==-.425
    # Regression gates on the actual step count, not the intended frame labels.
    e,d=b['edges'],b['detail']
    assert steps(e,'oneAfterZero')[:3]==[0,1,5] and steps(e,'twoSteps')[:2]==[2,4]
    assert steps(e,'zeroThenExpired')[:2]==[1,1] and steps(d,'expireAfterZero')[:2]==[0,1]
    assert [i['received']-i['at'] for i in edges(e,'lag200')]==[110]*4
    assert delta(e,'lag200')==delta(gap,'right')
    for test,names in [(e,['pastRelease','stale350','stale600','sameTimestamp','tooBrief','holdThroughGap','newNeutral']),
                       (d,['expireAfterZero','delayBeyond','heldBeyond','tooShort','upReverse','moveReverseReturn',
                           'doubleCancel','handover','worldOnly','resetView','heldTooLong','neutralAfter'])]:
        for name in names:
            assert all(r['anim']=='idle' and speed(r)==0 for r in rows(test,name))
    for name,peak in [('oneAfterZero',0),('twoSteps',0),('zeroThenExpired',0),('partialSeen',0),
                      ('zeroBeforeMove',2),('centerSeen',3),('secondWins',2),('separateA',2),('separateB',2)]:
        r=rows(e,name)
        assert max(range(len(r)),key=lambda i:speed(r[i]))==peak
        assert all(speed(r[i])>=speed(r[i+1]) for i in range(peak,len(r)-1))
        assert r[-1]['anim']=='idle' and speed(r[-1])==0
    assert [i['v'] for i in rows(e,'partialSeen')]==[i['v'] for i in rows(a['edges'],'partialSeen')]
    assert all(v['v'][0]<=0 for v in rows(e,'secondWins')+rows(d,'newestOnly'))
    assert delta(e,'separateA')[0]>0 and delta(e,'separateB')[0]<0
    assert delta(d,'leftFromKnob')[0]<0 and delta(d,'multiMove')[0]>0
    assert max(range(6),key=lambda i:speed(rows(d,'slower')[i]))==1
    assert all(r['anim']=='idle' and speed(r)==0 for r in b['reject']['rows'][60:])
    assert len(b['reject']['cases'])==27 and not any(r['queue'] for r in b['reject']['rows'])
    r=rows(b['live'],'runPan')
    assert any(i['cameraFingers']==1 and i['down'] and i['stickId']>=0 for i in r)
    assert r[-1]['yaw']!=r[0]['yaw']
    assert [rows(b['live'],n)[0]['anim'] for n in ('attack','skill','jump')]==['slash1','lunge','jump']
    fall=rows(d,'falling')
    assert fall[0]['air'] and fall[0]['v'][1]<0 and fall[-1]['grounded'] and fall[-1]['anim']=='idle'
    assert {'fall','land'}<=set(r['anim'] for r in fall) and not any(speed(r) for r in fall)
    old=unpack('../c03-quad-web-20261229/quad.json.gz')
    assert sha(old)=='8a55d20ce0c116cc7a1ed37fcfbdde6ad09cf1fdfd1301827bb5d2953bff622d'
    approach=[[e[k] for k in ('step','control','id','type','x','y')] for e in json.loads(old)['events'][:19]]
    assert [[i['n'],*i['edge'][1:6]] for i in edges(b['hit'],'approach')]==approach
    h=b['hit']['rows']
    assert h[526]['grounded'] and h[526]['anim']=='idle' and h[526]['hitRange']
    assert [i['n'] for i in edges(b['hit'],'onImpact')]==[527]*4
    assert (h[526]['hp'],h[527]['hp'],h[527]['anim'],h[-1]['anim'])==(89,78,'hit','idle')
    return dict(perVersion=total,exactAllFieldsSteps=exact,identicalSessions=list(identical),
                identicalSessionSteps=sum(len(b[n]['rows']) for n in identical),
                frameDigest=FIXED,candidateGapMatches50msExceptLiveStickAndDirected=len(gap['rows']),
                mainRightDisplacementXYZm={name:delta(r,'right') for name,r in (
                    ('shipping50ms',split),('shippingFine',a['fine']),('shipping200ms',a['gap']),('candidate200ms',gap))},
                candidate200msXYZm={k:delta(gap,k) for k in dirs},
                candidateFirst6SpeedMps=[round(speed(r),6) for r in rows(gap,'right')[:6]],
                firstStartStep=61,firstHorizontalStopStep=71,atImpactStep=528,atImpactHP=[89,78],
                edgeSamples={name:dict(ticks=steps(test,name),xyzM=delta(test,name)) for test,name in [
                    (e,'oneAfterZero'),(e,'twoSteps'),(e,'zeroThenExpired'),(d,'expireAfterZero'),
                    (e,'stale350'),(e,'stale600'),(e,'partialSeen'),(e,'secondWins'),(d,'falling')]})

def browser(d,hashes,a):
    status=(OUT/'render-status.log').read_text()
    if 'web' not in hashes:
        assert 'Web NOT RUN' in status
        return {'status':'NOT RUN'}
    assert status.count('Opening one')==1 and status.endswith('Closed the test browser.\n')
    raw=unpack('web.json.gz')
    assert sha(raw)==hashes['web']
    w=json.loads(raw)
    assert w['fresh'] and not w['errors'] and not w['failure']
    assert w['driver']==sha((T/'touch.mjs').read_bytes()) and w['manifest']==d['build']['manifest']
    assert w['initial']['bones']==65 and w['initial']['clips']==28 and w['initial']['services']==3
    assert w['initial']['screen']==[844,390] and w['initial']['dpr']==1
    assert w['entry']=='https://appassets.androidplatform.net/index.html'
    assert len(w['rows'])==10 and w['loaded']==90
    for r in w['rows']:
        assert r['guarded'] and r['buffers']==[True,True] and r['quality']==2 and not r['adaptive']
        assert r['grounded'] and r['anim']=='idle' and not r['stick'] and r['renderer']['calls']>0
        assert r['p']==a['gap']['rows'][r['step']-1]['p']
    ev=w['events']
    assert [e['type'] for e in ev]==['pointerdown','pointermove','pointerup','lostpointercapture']
    assert all(e['trusted'] and e['primary'] and e['source']=='touch' and e['key']=='stick' and e['step']==72 for e in ev)
    press,move,up,lost=ev
    assert move['captured'] and up['captured'] and not lost['captured']
    assert up['x']==move['x']==press['x']+42 and press['y']==move['y']==up['y']
    duration=up['at']-press['at']
    stale=up['received']-up['at']
    assert duration<100 and up['at']-move['at']>=2*1000/60 and stale>8*1000/60
    frames=[r['step'] for r in w['rows'] if r['step']>up['step']]
    assert frames==[78,84,90,96]
    return dict(status='expired release only',freshRecovery='NOT RUN',step=up['step'],trusted=len(ev),
                durationMs=round(duration,3),releaseAgeAtListenerMs=round(stale,3),postSamples=frames,
                idlePositionMatchesControl=len(w['rows']),settings='high, adaptive off',pageErrors=0)

info=lineage()
hashes=read('hashes.json')
a,b=[load(i,info,hashes) for i in ('shipping','candidate')]
out=dict(status='HOLD',native=compare(a,b),web=browser(info,hashes,a),
         notRun=['Android','Windows','human feel','riding','device performance','combined candidate'])
if sys.argv[1:]==['--json']:
    print(json.dumps(out,indent=2))
else:
    assert not sys.argv[1:] and out==read('result.json')
    print('Verified both 2722-step traces, original scheduler, fresh and expired gestures, and receipt.')
    print('Web',out['web']['status'],'| candidate HOLD')
