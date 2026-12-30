"""Verify isolated Q against unmodified Mirror K. Default offline, --collect only for a fresh CPU replay."""
import gzip, json, math, sys
from pathlib import Path
from run import T, ROOT, sha, MOBILE, host, edges, tape, sub
if not __debug__: raise RuntimeError("assertions required")
C=ROOT/'checks/c03-mirror-q-20261230'
F=ROOT/'forge/c03-mirror-q/q.patch'
OLD=C.parent/'c03-mirror-touch-20261230'
CASES=('split','gap','guard')
VERSIONS=('shipping','isolated')
def read(p): return json.loads(p.read_bytes())
def write(p,obj): p.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n')
def same(a,b,keys): return all(a[k]==b[k] for k in keys)
def mag(d): return math.hypot(d[0],d[2])
def delta(a,b): return [y-x for x,y in zip(a['p'],b['p'])]
def starts(rows,skill): return [r['n'] for r in rows if r['anim']==skill and r['age']==0]

def lineage():
    meta=read(C/'lineage.json')
    assert sha((C/'lineage.json').read_bytes())=='69808ace1479447a0d83774885b696b5067b9b597e54025c10f29c4bed43fff0'
    patch=F.read_bytes()
    assert sha(patch)==meta['patch']
    assert [s[6:] for s in patch.decode().splitlines() if s.startswith('+++ b/')]==list(meta['changed'])==[
        'src/main.ts','src/game.ts','tools/m04-69.mjs']
    assert meta['files']==861 and meta['checkedPins']==87
    dodge=read(OLD/'lineage.json')
    pair=read(C.parent/'c03-mirror-pair-20261230/lineage.json')
    facing=read(C.parent/'c03-mirror-facing-20261230/lineage.json')
    assert meta['shipping']==dodge['shippingCommit']==pair['shipping']==facing['originalCommit']
    assert meta['receipt']==dodge['deliveryCommit']==pair['delivery']==facing['originalReceipt']
    assert dodge['model']==pair['model']==facing['model']==host.MODEL
    assert meta['source']==MOBILE==dodge['source']['MirrorK']['source']==pair['resolution']['parent']==facing['patch']['shipping']
    assert meta['changed']['src/game.ts'][0]==host.GAME==pair['game']==facing['game']==dodge['patch']['game']
    assert pair['resolution']['source']==facing['patch']['parent']
    assert meta['candidate'] not in (MOBILE,pair['resolution']['source'],facing['patch']['source'],dodge['patch']['candidate'])
    return meta

def route():
    data=(OLD/'shipping.jsonl.gz').read_bytes()
    assert sha(data)=='bbf78e9518b8a763acee39198d1a1986bb903aeb89c671b87aaf45627c5cc9a0'
    return next(r for r in map(json.loads,gzip.decompress(data).splitlines()) if r['config']['scenario']=='hit')

def verify_run(d,meta,index,case,prior):
    c=d['config']
    assert c['scenario']==case and c['source']==meta[('source','candidate')[index]]
    assert c['main']==meta['changed']['src/main.ts'][index] and c['game']==meta['changed']['src/game.ts'][index]
    assert c['model']==host.MODEL and c['baselineWeb']==host.WEB and c['flags']==57
    assert same(c,prior['config'],('frame','host'))
    program=sub(tape,"    await import('./guards.mjs')",(T/'guard.mjs').read_text()) if case=='guard' else tape
    assert c['schedule']==sha(program.encode())
    rows=d['rows']
    assert len(rows)==(543 if case=='guard' else 546)
    assert len(d['events'])==(78 if case=='guard' else 26)
    assert d['beforeArm']==prior['beforeArm'] and rows[0]['hp']==100
    for n,r in enumerate(rows,1):
        assert r['n']==r['solver']==n and r['guarded'] and r['buffers']==[True,True]
        assert abs(r['time']-n/60)<1e-10 and len(r['foes'])==6
    prev=0
    for f in d['frames']:
        assert f['from']==prev and f['n']==f['fixed'] and f['n']-prev==round(60*f['dt'])
        assert f['dt']==min(.1,f['ms']/1000)
        prev=f['n']
    assert prev==len(rows)
    for a in d['cases']:
        assert a['delta']==delta(rows[a['from']-1],rows[a['to']-1])
    if case=='guard': return
    assert all(same(x,y,x.keys()) for x,y in zip(prior['rows'][:498],rows))
    assert [[e['n'],*e['edge'][1:6]] for e in d['events'][:19]]==edges
    events=d['events'][19:]
    assert [(e['edge'][0],e['edge'][1],e['edge'][3]) for e in events]==[
      (5,'stick','pointerdown'),(14,'stick','pointermove'),(23,'Q','pointerdown'),
      (43,'Q','pointerup'),(43,'Q','lostpointercapture'),(81,'stick','pointerup'),(81,'stick','lostpointercapture')]
    assert all(e['at']==e['received']==8300+e['edge'][0] and e['edge'][6]=='touch' for e in events)
    q=events[2]
    assert q['n']==498 and q['stickId']==2 and q['mode'] and q['grounded'] and q['hitRange']
    assert q['queue']==[['drive',rows[497]['time']+.44]] and q['stickX']**2+q['stickY']**2>.03
    assert [e['n'] for e in events[5:]]==([501,501] if case=='split' else [498,498])
    assert [f['ms'] for f in d['frames'][83:]]==([50,50] if case=='split' else [350])+[100]*7
    assert all(r['stickId']==-1 and not r['directed'] for r in rows[501 if case=='split' else 498:])
    assert starts(rows,'lunge')==[499] and not starts(rows,'thrust')
    assert [r['n'] for r in rows if r['anim']=='lunge']==list(range(499,540))
    assert all(r['hp']==89 and not r['queue'] for r in rows[498:])
    assert rows[498]['left']==.67 and rows[518]['strike']>0>=rows[519]['strike']
    assert rows[539]['anim']=='idle'

def measure(q,hit):
    s=q['rows']
    first,contact,last=s[498],s[519],s[545]
    assert first['lock']==contact['lock']==(0 if hit else -1)
    assert all(r['foes'][0][0]==55 for r in s[497:519])
    assert all(r['foes'][0][0]==(23 if hit else 55) for r in s[519:])
    assert all([f[0] for f in r['foes'][1:]]==[55,95,95,95,55] for r in s[497:])
    assert (contact['feedback']=='突刺命中')==hit
    if hit:
        assert all(mag(r['v'])==0 for r in s[498:])
        assert mag(delta(s[497],last))<.003
    else:
        assert 2.83<mag(delta(s[497],last))<2.84
    presses=sum(e['edge'][1:4]==['Q',3,'pointerdown'] for e in q['events'])
    crosses=[r['n'] for prev,r in zip(s[497:],s[498:]) if prev['strike']>0>=r['strike']]
    idle=next(r['n'] for r in s[498:] if r['anim']=='idle')
    assert presses==1 and crosses==[520] and idle==540
    return dict(lock=first['lock'],presses=presses,lunge=starts(s,'lunge'),strikeCross=crosses[0],
        contactFeedback=contact['feedback'],idle=idle,targetHP=[s[497]['foes'][0][0],contact['foes'][0][0]],
        playerHP=[s[497]['hp'],last['hp']],horizontalAt520=mag(delta(s[497],contact)),
        horizontalAt546=mag(delta(s[497],last)),deltaXYZ=delta(s[497],last),
        firstFrameMs=q['frames'][83]['ms'],firstFrameSteps=q['frames'][83]['n']-498)

def evaluate(data,meta):
    prior=route()
    for i,v in enumerate(VERSIONS):
        for case in CASES:
            verify_run(data[v][case],meta,i,case,prior)
    a,b=(data[v] for v in VERSIONS)
    for case in CASES:
        assert same(a[case],b[case],['events','frames','beforeArm'])
        if case!='gap': assert same(a[case],b[case],['rows','cases'])
    ref=a['split']
    refrows=ref['rows']
    t=refrows[497]
    assert t['lock']==-1 and t['hp']==89 and t['grounded'] and t['anim']=='idle'
    assert t['foes'][0][4:]==[False,False]
    assert [i for i,f in enumerate(t['foes']) if math.hypot(f[1]-t['p'][0],f[3]-t['p'][2])<7]==[0]
    dx,dz=t['foes'][0][1]-t['p'][0],t['foes'][0][3]-t['p'][2]
    e=ref['events'][21]
    x,z,h=e['stickX'],e['stickY'],e['heading']
    assert h==e['yaw']==-.425
    def angle(x,z): return math.degrees(math.atan2(abs(x*dz-z*dx),x*dx+z*dz))
    manual=angle(x*math.cos(h)+z*math.sin(h),x*math.sin(h)-z*math.cos(h))
    auto=angle(-math.sin(t['facing']),-math.cos(t['facing']))
    assert manual<26 and auto>52 and math.hypot(dx,dz)<1.32
    for case in (a['gap'],b['gap']):
        assert case['rows'][:498]==refrows[:498]
        assert [e['edge'] for e in case['events']]==[e['edge'] for e in ref['events']]
        assert all(same(r,s,('age','left','time','act','anim','queue','strike','yaw','next','inv','hp','energy'))
                   for r,s in zip(refrows,case['rows']))
    diffs={r['n']:sorted(k for k in r if r[k]!=s[k]) for r,s in zip(refrows,b['gap']['rows']) if r!=s}
    assert diffs=={i:['directed','stickId','stickX','stickY'] for i in [499,500,501]}
    guard=a['guard']
    seq={c['name']:guard['rows'][c['from']:c['to']] for c in guard['cases']}
    expected=dict(blur='idle',modeSwitch='idle',stickCancel='lunge',linkedQ='thrust',buttonCancel='lunge',
                  returnCenter='lunge',liveOverride='lunge',noStick='lunge',dodgeFirst='dodge',exploreQ='frost')
    assert {k:r[0]['anim'] for k,r in seq.items()}==expected
    for key in ('stickCancel','buttonCancel','returnCenter'):
        assert seq[key][0]['facing']==0 and len(starts(seq[key],'lunge'))==1
    assert seq['liveOverride'][0]['facing']==seq['noStick'][0]['facing']==math.pi/2
    assert seq['liveOverride'][0]['stickId']==11 and not seq['noStick'][0]['directed']
    assert len(starts(guard['rows'],'thrust'))==1 and len(starts(guard['rows'],'lunge'))==5
    assert not any(r['queue'] or r['anim']!='idle' for k in ('blur','modeSwitch') for r in seq[k])
    assert not starts(seq['dodgeFirst'],'lunge') and not seq['exploreQ'][0]['mode']
    return dict(status='HOLD',entry='Mirror K / native CPU / fresh tour / scheduled touch edges',
        oldShippingStepsMatched=498,stepSeconds=1/60,player=t['p'],foe0=t['foes'][0][1:4],
        rangeXZ=math.hypot(dx,dz),stickErrorDeg=manual,neutralErrorDeg=auto,
        runs={v:{k:measure(data[v][k],v=='isolated' or k=='split') for k in ('split','gap')} for v in VERSIONS},
        splitABEqualSteps=546,guardABEqualSteps=543,guardStart=expected,
        isolatedGapVsShippingSplitRowDifferences={str(k):v for k,v in diffs.items()},
        notRun=['Web','Android','human feel','device FPS','passenger route','new package','air pursuit regression'])

def collect(folder):
    assert read(folder/'isolated/lineage.json')==lineage()
    hashes={}
    for v in VERSIONS:
        chunks=[]
        for k in CASES:
            sample=(folder/v/k/'sample.json').read_bytes()
            assert sample.endswith(b'\n') and sample.count(b'\n')==1
            assert not any(s in sample for s in (b'/workspace/',b'/home/',b'http:',b'file:',b'api_key',b'Bearer ',b'localStorage'))
            chunks.append(sample)
        payload=b''.join(chunks)
        hashes[v]=dict(uncompressed=sha(payload),cases={k:sha(chunk) for k,chunk in zip(CASES,chunks)})
        (C/(v+'.jsonl.gz')).write_bytes(gzip.compress(payload,compresslevel=9,mtime=0))
    write(C/'hashes.json',hashes)

def check():
    hashes=read(C/'hashes.json')
    runs={}
    for v in VERSIONS:
        raw=gzip.decompress((C/(v+'.jsonl.gz')).read_bytes())
        assert sha(raw)==hashes[v]['uncompressed']
        lines=raw.splitlines(keepends=True)
        assert len(lines)==len(CASES)
        assert {k:sha(line) for k,line in zip(CASES,lines)}==hashes[v]['cases']
        runs[v]={k:json.loads(line) for k,line in zip(CASES,lines)}
    return evaluate(runs,lineage())

if __name__=='__main__':
    if len(sys.argv)==3 and sys.argv[1]=='--collect':
        collect(Path(sys.argv[2]).resolve())
        write(C/'result.json',check())
    elif len(sys.argv)!=1: raise SystemExit('usage: check.py [--collect WORK]')
    assert check()==read(C/'result.json')
    print('Mirror K ground Q: 498 prior steps, 4 casts, split and 10 guards verified. Native only. HOLD.')
