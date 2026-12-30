"""Recheck archived input, motion, angles, handoff, station and the single browser trace offline."""
from pathlib import Path
from hashlib import sha256
from math import degrees, isclose, hypot
import json, gzip, sys, struct
if not __debug__:raise RuntimeError('Run without -O')
T=Path(__file__).resolve().parent
R=T.parents[1]
C=R/'checks/c03-mirror-facing-20261230'
P=C.parent/'c03-mirror-pair-20261230'
read=lambda p:json.loads(p.read_bytes())
sha=lambda b:sha256(b).hexdigest()
h=read(C/'hashes.json')
d=read(C/'lineage.json')
a=d['patch']
base=read(P/'lineage.json')
def unpack(k):
    raw=gzip.decompress((C/(k+'.json.gz')).read_bytes())
    assert sha(raw)==h[k]
    return json.loads(raw)
def trace(q,k,name='rows'):
    return [x for x in q[name] if x['phase']==k]
def xyz(q,k):
    c=next(i for i in q['cases'] if i['name']==k)
    s,t=q['rows'][c['from']-1],q['rows'][c['to']-1]
    assert [v-u for u,v in zip(s['p'],t['p'])]==c['delta']
    return [round(v,7) for v in c['delta']]
def angles(lst):return [round(degrees(x),5) for x in lst]
def near(a,b):return isclose(a,b,abs_tol=1e-12,rel_tol=0)
def lineage():
    assert a['pairCommit']=='e417e2e298539c78d870186a54143f01e964be64'
    assert a['parent']==base['resolution']['source'] and a['before']==base['resolution']['mainAfter']
    assert a['source']==d['built']['source']=='8b7396bb30e449b3fdefc0d3b15ec060dfff3b54a83808c0c7313fdd9ae982b5'
    assert a['duplicateRejected'] and a['reversedAndReapplied'] and a['files']==861
    p=(R/'forge/c03-mirror-facing/facing.patch').read_bytes()
    assert a['patch']==sha(p)=='f4a54615d987c47dabcb1fa9cbe7d8bcd8115e587dab93d758c2b2f68e4a3d09'
    assert [v[6:] for v in p.decode().splitlines() if v.startswith('+++ b/')]==a['changed']==['src/main.ts','tools/m04-69.mjs']
    g=read(C/'model.json')
    assert sha((C/'model.json').read_bytes())=='dc974ec95017cbff9d88c6ae9d998e5651e774085a13c62b1228e521ea3bd603'
    assert g['model']==base['model']==d['model'] and [g['joints'],g['clips'],d['faces']]==[65,28,169202]
    assert g['pelvisTranslation']['peakLocalXZ']==0 and g['chestRotation']['maxYawRad']<.001
    assert g['targets']['pelvis']==['translation'] and g['clip']=='dodge' and g['channels']==19
    assert d['game']==base['game'] and d['physics']==base['physics'] and d['animation']==base['sameAnimation']
    b=d['built']
    assert d['assets']==base['assets'] and d['fixedAndFollowUnchanged'] and b['typecheck']
    assert [b[k] for k in ['entries','pins','effective','identicalAssets','storage','rejected']]==[101,87,57,70,30,6]
    assert b['verified'][-1]=='OK 101 '+b['manifest']
def validate(q,kind):
    c=q['config']
    assert c['main']==a['before' if kind=='pair' else 'after'] and c['source']==a['parent' if kind=='pair' else 'source']
    assert c['flags']==57 and c['game']==d['game'] and c['model']==d['model']
    assert c['frame']=='c140dc80df6cbcd83a4411decf8f45b9d78f7246dcb82ce5b169a6a3cbb86f48'
    assert q['beforeArm']==19630
    n=ui=old=acc=wall=0
    for f in q['frames']:
        if kind=='station' and n==24:ui=1
        assert f['from']==n+ui and f['received']>=wall
        dt=min((f['now']-old)/1000,.1)
        assert dt==f['dt'] and f['ms']==f['now']-old and dt>=0
        old,wall=f['now'],f['received']
        acc+=dt
        while acc>=1/60:
            n+=1
            acc-=1/60
        assert f['n']==n+ui and f['fixed']==n and f['acc']==acc
    assert n+ui==len(q['rows'])
    for i,x in enumerate(q['rows'],1):
        assert x['n']==i==x['solver'] and x['buffers']==[True,True]
        if kind!='station':assert x['guarded']
    for c in q.get('cases',[]):xyz(q,c['name'])
    return q
def compare(x,y):
    assert x['events']==y['events'] and x['frames']==y['frames'] and x['cases']==y['cases']
    assert x['config']['schedule']==y['config']['schedule']=='146449b5ba428d714acef6ab938625a65aab70feeea93715ba2fbb7a7dd73190'
    assert len(x['rows'])==len(y['rows'])==603 and len(y['cases'])==18
    assert len(y['events'])==101 and len(y['frames'])==106
    assert sha((P/'native.jsonl.gz').read_bytes())=='9eedeb4085d434a5c416b7960cd3822b5a098afa81eead8a1e8a094672c6d182'
    old={q['config']['scenario']:q for q in map(json.loads,gzip.open(P/'native.jsonl.gz'))}
    for k in (x,y):
        for r,s in zip(k['rows'][:102],old['gap']['rows'][:102]):
            assert all(r[field]==s[field] for field in s)
    allowed={'side','mirror','noStepSide','withCamera'}
    changes={}
    for r,s in zip(x['rows'],y['rows']):
        assert len(r)==len(s)==45 and {k:v for k,v in r.items() if k!='body'}=={k:v for k,v in s.items() if k!='body'}
        assert r['body'][0]==r['facing']
        if r['body']!=s['body']:
            k=r['phase']
            assert k in allowed and r['anim']=='dodge'
            changes[k]=changes.get(k,0)+1
            assert abs(degrees(s['body'][0]-s['facing']))<=45.627
        if s['anim']!='dodge':assert s['body']==r['body']
    assert set(changes)==allowed
    reference=trace(old['split'],'side')
    lead=trace(y,'side')
    mirror=trace(y,'mirror')
    for i in range(25):
        assert near(lead[i]['body'][0],-mirror[i]['body'][0])
        if i<=12:assert near(lead[i]['body'][0],reference[i]['facing'])
        if i>=13:assert abs(lead[i]['body'][0])<abs(lead[i-1]['body'][0])
    assert near(lead[24]['body'][0],0) and near(mirror[24]['body'][0],0)
    assert all(v['facing']==0 and v['body'][0]==0 for k in ('side','mirror') for v in trace(x,k))
    assert lead[0]['v'][0]==13 and mirror[0]['v'][0]==-13
    for q in (lead,mirror):
        assert all(r['anim']=='dodge' for r in q[:25]) and q[26]['anim']=='idle'
        assert all(abs(degrees(t))>44 for t in q[11]['body'])
    assert [f['n']-f['from'] for f in trace(y,'noStepSide','frames')][:3]==[0,1,5]
    assert trace(y,'newOwner')[0]['stickId']==7 and trace(y,'newOwner')[0]['v'][0]==-13
    assert trace(y,'pan')[0]['yaw']==-.425 and trace(y,'panBack')[0]['yaw']==0
    assert trace(y,'nudge')[0]['anim']=='start' and trace(y,'blade')[0]['anim']=='slash1'
    assert trace(y,'skill')[0]['anim']=='lunge'
    assert all(v['anim']=='idle' and not v['queue'] for k in ['mode','blur','modeBack'] for v in trace(y,k))
    for k in ['cancelButton','cancelStick']:
        r=trace(y,k)
        assert r[0]['v']==[0,0,-13] and sum(v['anim']=='dodge' for v in r)==25
    samples=[1,2,3,6,12,18,24,25,26]
    def headings(q):return angles([q[i-1]['body'][0] for i in samples])
    return dict(stepsPerVersion=603,frames=106,cases=18,events=101,identicalFieldsPerStep=44,
        first102MatchPair=True,changedBodySamples=changes,damageRecorded=max(v['combat'][2] for v in y['rows']),
        sampleSteps=samples,splitRightDeg=headings(trace(y,'splitRight')),pairRightDeg=headings(trace(x,'side')),
        rightDeg=headings(lead),leftDeg=headings(mirror),rightModelPelvisChestHeadAt12=angles(lead[11]['body']),
        leftModelPelvisChestHeadAt12=angles(mirror[11]['body']),
        deltas={c['name']:xyz(y,c['name']) for c in y['cases']})

def ride(q):
    assert sha((P/'station.json.gz').read_bytes())=='b6b64a92f2af2ae59a04827deb4021312fe1fbb813e7005d9691428af9c5094d'
    prev=json.loads(gzip.decompress((P/'station.json.gz').read_bytes()))
    for k in ('beforeArm','events','frames','rows','notes'):assert q[k]==prev[k]
    assert q['config']['schedule']=='2a48f25d347de9e0906e516913eb32f14cdf85c872e36c1c6fb447e0782c52a7'
    m={v['label']:v for v in q['notes']}
    assert m['before-board']['queued']==['dodge'] and not m['board-click']['queued']
    assert m['board-click']['busy'] and m['seated']['mounted'] and m['out']['cap'] and not m['out']['busy']
    assert all(x['gates']==[True]*6 and x['restored']==x['n'] and not x['bypass'] for x in q['rows'])
    busy=[v for v in q['events'] if v['busy']]
    assert len(busy)==27 and not any(v['queued'] or v['stick']!=[-1,0,0] for v in busy)
    return dict(steps=445,menuSolve=1,events=len(q['events']),frames=len(q['frames']),busyEvents=len(busy),
        matchesPair=True,board=m['board-click']['n'],seated=m['seated']['n'],exit=m['out']['n'])

def browser(y):
    assert sha((C/'render-status.log').read_bytes())==h['render'] and b'Closed the test browser.' in (C/'render-status.log').read_bytes()
    q=unpack('web')
    assert q['driver']=='33d38985a1b35e6ab7aefd29a139538bd6c0a973b148d226eed7101c56c0dd2f'
    assert q['manifest']==d['built']['manifest'] and not q['failure'] and not q['errors']
    assert q['entry']=='https://appassets.androidplatform.net/index.html' and q['fresh'] and q['loaded']==90
    assert q['initial']['bones']==65 and q['initial']['clips']==28 and q['initial']['services']==3
    assert q['initial']['screen']==[844,390] and q['initial']['dpr']==1
    events=q['events']
    prior=json.loads(gzip.decompress((P/'web.json.gz').read_bytes()))
    assert prior['engine']==q['engine']
    assert len(events)==7 and all(e['trusted'] and e['source']=='touch' and e['step']==72 and e['after']==6 for e in events)
    for e,r in zip(events,prior['events']):
        assert all(e[k]==r[k] for k in ('key','type','source','captured','primary','x','y'))
    assert q['marks'][1]==['previousRelativeMs',[0,8.8,24,78.5]]
    age=events[3]['received']-events[3]['at']
    duration=events[3]['at']-events[0]['at']
    assert age>8000/60
    rows=q['rows']
    assert [v['step'] for v in rows]==list(range(42,115,6))
    assert [v['anim'] for v in rows]==['idle']*6+['dodge']*4+['idle']*3
    assert all(r['guarded'] and r['buffers']==[True,True] and r['px']==[844,390] and not r['adaptive'] and
       r['quality']==2 and r['renderer']['calls']>0 and not r['stick'] and r['hp']==100 and r['controlYaw']==0 for r in rows)
    drift=[]
    for r in rows[6:]:
        s=y['rows'][59+r['step']-72]
        assert s['anim']==r['anim']==r['pose'] and s['age']==r['age'] and s['grounded']==r['grounded']
        assert s['body'][0]==r['modelYaw'] and s['facing']==r['controlYaw']
        drift.append(hypot(*[(r['p'][i]-rows[5]['p'][i])-(s['p'][i]-y['rows'][59]['p'][i]) for i in range(3)]))
    images={}
    for k,step in [('dodge',84),('idle',102)]:
        data=(C/(k+'.png')).read_bytes()
        assert sha(data)==h[k]==q['pictures'][k]['sha256'] and q['pictures'][k]['step']==step
        assert data[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack_from('>II',data,16)==(844,390)
        i=next(i for i,v in enumerate(rows) if v['step']==step and v['anim']==k)
        images[k]=dict(step=step,followingObservationGapMs=round(rows[i+1]['observed']-rows[i]['observed'],1))
    return dict(observedEvents=7,step=72,listenerAgeMs=round(age,1),actualStickMs=round(duration,1),
        observations=len(rows),steps=[r['step'] for r in rows[6:]],modelDeg=angles(r['modelYaw'] for r in rows[6:]),
        controlDeg=angles(r['controlYaw'] for r in rows[6:]),maxRelativeDifferenceM=round(max(drift),8),
        delta=[round(v-u,7) for u,v in zip(rows[5]['p'],rows[-1]['p'])],pictures=images)

def main():
    assert sha((C/'hashes.json').read_bytes())=='46982c96a15b7dc97be7269e49f02a35279675b95340a279991e8601af074277'
    assert sha((C/'lineage.json').read_bytes())=='f3d708bc56724b58790a4791cd93914051c2ae17a33ad2754ee00d4c71bb580f'
    lineage()
    x,y,s=[validate(unpack(k),k) for k in ('pair','facing','station')]
    return dict(status='HOLD',native=compare(x,y),passenger=ride(s),web=browser(y),notRun=[
        'Human feel','Android device','Windows','Mobile FPS','New damage hit','Web left dodge','Moving train'])
result=main()
if sys.argv[1:]==['--json']:print(json.dumps(result,indent=2))
else:
    assert len(sys.argv)==1 and read(C/'result.json')==result
    print('Verified 603 paired steps, 446 station solves, seven post-input Web samples and two original canvases. HOLD.')
