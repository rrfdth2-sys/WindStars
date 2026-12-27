"""The R8-96 B1 native driver is pinned. Change provenance and compiler defines only."""
from derive import *
import math
OLDWEB='6306e2c92ceeb58afcafb48e907a004604f6ceb8d1e72b531671c0e893af7d56'
PIN='0c7e3cf9d843d37bf99bd7296421ac3ef39a27a060c56e1323c90e921188ea83'
HELPER='c9afa4a4ab0430baa371d02bc5cc76811ce1710296f863dbdb2c1ea9992c0cf3'
OLDRAW='231a9fa3b3306df9c38e023ac16e4d1c7b25140ea4148a865b137bc80d0185a6'
OLDREPORT='67f30c0c29e1b99e30e32bdbb5fc2815fa3e9f2d50efe6e6a91c16b94634c858'
def prepare(ref,game):
    code=pin(ref/'yard.mjs',PIN).decode()
    host=pin(ref/'host.ts','ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef')
    data=pin(ref/'input.json','490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6')
    stock=json.loads(pin(ref/'complete.local.json',OLDREPORT))
    audit=j(game/'result.json')
    files=inventory(game/'coach')
    assert tree(files)==SOURCE==audit['source'] and webhash(inventory(game/'runner/web'))==CANDIDATE==audit['web']
    assert webhash(inventory(game/'runner/runtime'))==RUNTIME and h(game/'runner/play.mjs')==audit['launcher']
    assert j(game/'flags.json')==audit['observed']['flags']==proof(files)[1]['flags']
    assert len(j(game/'flags.json'))==37 and len(audit['observed']['effective'])==54
    assert stock['flags']|{'VITE_'+KEY:'1'}==audit['observed']['effective']
    assert h(game/'runner/web/liora.glb')==stock['inputs']['model']==MODEL
    code=sub(code,S96,SOURCE)
    code=sub(code,OLDWEB,CANDIDATE)
    i=code.index(',changes:')+len(',changes:')
    end=code.index(',\n  scope: field',i)
    old=json.loads(code[i:end])
    assert old==stock['changes'] and all(sha(files[k])==v for k,v in old.items() if k!=LOCK)
    delta={k:sha(files[k]) for k in [TOOL,RIDE,CHOICE,CSS,LOCK]}
    code=sub(code,code[i:end],compact(old|delta).decode())
    code=sub(code,"const flags = {","const flags = {\n  M02_UNIFIED_RIDER_SPEED: '1',")
    i=code.index('const allow=')+len('const allow=')
    end=code.index(';\nfor(const [k,v]',i)
    assert json.loads(code[i:end])|{KEY:'1'}==j(game/'flags.json')
    code=sub(code,code[i:end],compact(j(game/'flags.json')).decode())
    # The complete operating route, scene load, real input wiring, stop checks, saves and probes are unchanged.
    prior=(ref/'yard.mjs').read_bytes()
    assert code.split('report.flags=observedFlags;')[1].encode()==prior.split(b'report.flags=observedFlags;')[1]
    pins=dict(test='ride',source=SOURCE,web=CANDIDATE,driver=sha(code.encode()),host=sha(host),fixture=sha(data),
              proof=sha(code.encode()+host),base=PIN,route='ride-support')
    return {'yard.mjs':code.encode(),'host.ts':host,'input.json':data},pins
def run(ref,game,m52,seed,out):
    items,pins=prepare(ref,game)
    out.mkdir()
    for k,b in items.items():put(out/k,b)
    save(out/'pins.json',pins)
    assert h(seed)=='c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0'
    args=['node',out/'yard.mjs',game/'coach',game/'runner/web',m52/'base/inputs/field-habitat-v1/districts.json',
          m52/'base/inputs/flora.json',seed]
    subprocess.run(['node','--check',out/'yard.mjs'],cwd=game/'coach',env=env(out),check=True)
    subprocess.run(args,cwd=game/'coach',env=env(out),check=True)
    assert tree(inventory(game/'coach'))==SOURCE
def rows(root):
    parts=sorted(root.glob('steps-*.local.jsonl'))
    assert len(parts)==112 and [p.name for p in parts]==[f'steps-{i:03}.local.jsonl' for i in range(1,113)]
    data=b''.join(p.read_bytes() for p in parts)
    assert sha(data)==j(root/'complete.local.json')['reads']['rawHash']
    return sha(data),[json.loads(x) for x in data.splitlines()]
def validate(record,baseline):
    assert len(record)==len(baseline)==5063
    for i,(a,b) in enumerate(zip(record,baseline),1):
        assert a['n']==a['solves']==a['steps']==i and a['legacyCount']==8
        assert len(a['time'])==3 and all(v>=0 and math.isfinite(v) for v in a['time'])
        assert a['buffers']==[True,True] and a['vehicles']==5 and a['lifts']==2
        assert a['active']==106 and not a['guardFallbacks'] and not a['fallback']
        assert a['enabled']!=a['busy']
        m=a['perf']['motion']; c=a['perf']['cabin']
        assert not (m['refused'] or m['revokes'] or m['reason'] or m['revoked'] or c['failure'])
        live=1589<=i<=3782
        assert c['live']==live and c['members']==(16 if live else 15 if (a['coach'] or {}).get('door') else 1)
        if live:
            q=a['coach']
            assert q['same'] and q['receiver'] and q['lock'] and not q['door'] and q['seat']=='seated'
            assert not q['donor'] and q['shaft'] is None and not a['enabled']
        assert set(a)==set(b) and all(a[k]==b[k] for k in b if k!='time'),(i,[k for k in b if k!='time' and a.get(k)!=b[k]])
def verify(ref,game,out,extract):
    items,pins=prepare(ref,game)
    assert j(out/'pins.json')==pins and all((out/k).read_bytes()==b for k,b in items.items())
    assert h(extract)==HELPER
    def audit(p):return subprocess.check_output(['node',extract,p],env=env(out))
    original=audit(ref); fresh=audit(out)
    assert sha(original)=='363248aae4dcf786787886a1181ce4f4b3962925f4c5e256feaee2f6ef6f0e80'
    u,s=map(json.loads,[original,fresh])
    assert s['inputs']==u['inputs']|dict(manifest=CANDIDATE)
    assert s.keys()==u.keys()
    assert all(s[k]==u[k] for k in s if k not in ('inputs','audit','pins'))
    source=j(out/'complete.local.json')
    assert source['flags']==j(game/'result.json')['observed']['effective']
    assert source['state']=='PASS_RIDE' and source['tour']['quality']==2 and source['tour']['collisionDelta']==0
    assert source['probe']==dict(quality=2,rig=65,clips=28,motion=False,cabin=False)
    assert s['station']['publicRoute'] is False and s['station']['authority']=='native-services-only'
    assert s['walk']['ticks']==s['walk']['computed']==s['walk']['ground']==1919
    assert s['integrity']['locked']==s['trips']['lockedTicks']==2194
    assert s['finish']['finalGround'] and s['finish']['finalEnabled'] and s['finish']['panelHidden']
    assert s['path']['trace']==u['path']['trace'] and s['path']['coachTrace']==u['path']['coachTrace']
    support={}
    for key,first in [('outside-ramp',466),('ramp-out',4712)]:
        probes=s['walk']['near6'][key]
        skin=[r for r in probes if r['skin']]
        assert [r['n'] for r in skin]==list(range(first,first+4))
        assert all(r['face'] and r['edgeMargin']>.009 and r['normalY']>.946 and abs(r['normalDot']-1)<1e-5 and abs(r['gap']-.012)<.0005 for r in skin)
        support[key]={'probes':len(probes),'top':skin}
    oldHash,base=rows(ref);newHash,actual=rows(out)
    assert oldHash==OLDRAW
    validate(actual,base)
    assert actual[-1]['perf']['cabin']['checks']==2197
    calls=[[q['n']-1,*v] for q in actual for v in q['input'][1]]
    assert len(calls)==95 and [[r[0],r[2]] for r in calls if r[1]=='yard']==s['clicks']
    def summary(a):return sha(compact([{k:v for k,v in r.items() if k!='time'} for r in a]))
    assert summary(base)==summary(actual)
    mutations=[]
    for n,parts,val in [(1,['legacyCount'],7),(1589,['active'],7784),(1589,['coach','lock'],False),(1589,['perf','cabin','members'],15),
        (3782,['coach','door'],True),(2685,['coach','receiver'],False),(2685,['enabled'],True),(4000,['buffers',0],False),
        (4712,['support6','gap'],.15),(5010,['solves'],5009),(5063,['input',0,'yaw'],0)]:
        target=actual[n-1]
        for k in parts[:-1]:target=target[k]
        key=parts[-1];before=target[key]
        assert before!=val
        target[key]=val
        try:validate(actual,base)
        except AssertionError:mutations.append([n,'.'.join(map(str,parts))])
        else:raise AssertionError('accepted changed row')
        finally:target[key]=before
    validate(actual,base)
    return dict(status='PASS_NATIVE_SAME_SOURCE',scope='Node simulated DOM, R8-96 B1 adapter. No Web rendering, GPU, device FPS or live profile.',
         originalSource=S96,source=SOURCE,web=CANDIDATE,driver=pins['driver'],originalDriver=PIN,extractor=HELPER,
         manifestVerified=True,defines=len(source['flags']),quality=source['tour']['quality'],visualCollisionDelta=source['tour']['collisionDelta'],
         preRegistrationProbe=source['probe'],stepProbes=actual[-1]['perf'],originalRaw=oldHash,raw=newHash,parts=s['audit']['parts'],
         verifiedOriginalSummary=sha(original),summary=sha(fresh),steps=len(actual),solves=s['audit']['solves'],
         excludedComparisonFields=['time'],allOtherFieldsSame=True,stableRowsDigest=summary(actual),
         inputCount=len(calls),clicks=s['clicks'],motion=s['path']['trace'],coach=s['path']['coachTrace'],trips=s['trips'],
         walkingSteps=s['walk']['ticks'],ground=s['walk']['ground'],computed=s['walk']['computed'],support=support,integrity=s['integrity'],
         legacyEveryStep=s['legacy'],newKeysOnly=len(s['candidateWrites']),postReloadJumpAir=s['finish']['postJumpAir'],
         finalGround=s['finish']['finalGround'],exitPanelHidden=s['finish']['panelHidden'],publicRoute=s['station']['publicRoute'],mutationsRejected=mutations)
if __name__=='__main__':
    args=[Path(s).resolve() for s in sys.argv[2:]]
    if sys.argv[1]=='run':run(*args)
    elif sys.argv[1]=='verify':print(json.dumps(verify(*args),indent=2))
    else:raise ValueError('run or verify')

