"""Offline semantic checks of the published evidence. Python 3.10+, no packages or game files required."""
from pathlib import Path
import copy, hashlib, json, math, operator
from functools import reduce
if not __debug__:raise RuntimeError("assertions required")
root=Path(__file__).resolve().parent
pins={
    "stage":"d1566a066b6e718f3160cf8cbb54a2c2603b52308254c9335c2fff82cd481ca4",
    "rollback":"c7e8bef44436967dfa2dde616318e839dfee46c3737939db59f3f6031083de91",
    "build":"31bd2430111debcb6f868239d9e0744c235bad1833aa7846d18d975d6c03a23a",
    "comparison":"cb7b6db4c5c090bf750189d537576e1968c9aa1075dda906f1f683a908e65a9e",
    "negative":"8a540bea82deefcb53201480b8ca62df1139846732b6ad24b1942cdbd5d4489b",
    "failures":"c96585bc872609ae462a025b30b078ac39555417947e731ef88a737c9986b14c",
    "postflight":"c016bb4628a7fd3977e7ebaf0c1772380bfeff0bcb8e95867ca4781712320ca3",
    "readback":"7dcc9b2c52422e57c7a75345f97cf4354a2e1c8efbfdc51e65cd5a57ba053606"
}
def sha(b):return hashlib.sha256(b).hexdigest()
def check(data):
    p,a,b,c,n,f,z,h=(data[k] for k in pins)
    assert p['base']==c['reference']==h[0]['parent']=='d6a0a790fc059133b1f5b5c77279e8f315257f18'
    assert h[0]['commit']==h[1]['parent'] and [len(r['checked']) for r in h]==[5,11]
    assert all(v['readback'] for r in h for v in r['checked'])
    assert p['filesA']==a['files']==852 and p['filesB']==b['files']==853 and p['unchanged']==843
    assert a['source']==p['original'] and b['source']==p['candidate']==c['stage']==n['source']
    assert [q['ref'] for q in p['inputs']]==['4e1ccc2c80742bd9a582978e7049c14f903dfaa2','8984725613e823632f1f802c6925d710f826622e']
    fixture=p['sharedFixture']
    assert fixture['reverseVerified'] and fixture['boardFirstEqualsMotionFirst'] and fixture['board']==[[48,5,48,23]]
    assert [r[0] for r in fixture['motion']]==[1,207,260,452] and all(i+j<=48 or i>=53 for i,j,*_ in fixture['motion'])
    assert len(p['changes'])==10 and len(set(r['path'] for r in p['changes']))==10
    assert sum(r['before'] is None for r in p['changes'])==1
    assert {r['path'] for r in p['changes'] if r['before'] is None}=={'src/world/p0-motion83.ts'}
    lock=p['buildOnly']
    flags={'VITE_WS_PRIVATE_P0_MOTION_83':'1','VITE_WS_PRIVATE_P0_CABIN_85':'1'}
    assert lock['pinCount']==71 and lock['transformUnchanged'] and set(lock['newFlags'])==set(flags)
    assert a['observed']['config']==b['observed']['config'] and a['observed']['transformedMain']==b['observed']['transformedMain']
    for i,q in enumerate((a,b)):
        o=q['observed']
        assert q['selector']=='WS_M04_69=1' and q['tsc'] and p['tscNoEmit']
        assert len(o['flags'])==q['flags']==34+2*i and len(o['effective'])==q['effective']==51+2*i
        assert o['mainVisits']==o['m04Plugins']==1 and len(o['mounts'])==7 and set(o['mounts'].values())=={1}
        assert o['chunks']==o['reachable']==29 and o['storageTests']==30 and o['rejectedBeforeRead']==6
        assert o['hooks']['__p0Motion83']==o['hooks']['__p0Cabin85']==i
        assert len(o['owners'])==16 and all(v==(i if k=='world/p0-motion83' else 1) for k,v in o['owners'].items())
        assert q['model']==p['model'] and q['web']['files']==101 and q['fixed']==70 and q['runtime']==17
        assert q['unchangedByPath']==[101,82][i] and q['identicalToOriginal']==(i==0)
        assert q['launcherCheck']==z['verifiedWeb'][['A1','B1'][i]]=='OK 101 '+q['web']['sha256']
    for k in ['flags','effective']:assert b['observed'][k]=={**a['observed'][k],**flags}
    assert b['observed']['effective']==c['flags']
    assert a['web']['sha256']==p['package']['web'] and z['archive']==p['package']
    assert z['restoredExact'] and z['trees']==[849,852,853,852] and z['identities'][1:]==[a['source'],b['source'],a['source']]
    assert z['archiveBytes']==17845093 and z['archive']['members']==123 and z['archive']['crc']
    assert z['comparisonSHA']==pins['comparison'] and z['negativeRaw']==n['raw']
    assert c['method']['deviceFPS']=='UNMEASURED' and c['method']['timingOrder']==['B1','A1']
    assert c['method']['ignored']==['active','fallback','fullIndexes']
    assert c['tour']['quality']==2 and c['tour']['collisionDelta']==0 and c['tour']['beforeRidge']==[21792,1414]
    assert c['station']['restored'] and len(c['station']['owners'])==3 and not c['station']['publicRoute']
    A,B,S,R=c['runs']
    assert sum(r['controlSteps'] for r in [B,S,R])==c['repeats']['candidateSolves']==10791
    for i,r in enumerate(c['runs']):
        j=r['integrity']
        assert r['name']==['A1','B1','B2','B3'][i] and r['run']['exit']==0
        assert r['pins']['source']==(b if i else a)['source'] and r['pins']['fixture']==p['fixture']
        assert j['bothBuffers']==r['controlSteps']==(5063 if i<2 else 2864)
        assert r['requests']==(95 if i<2 else 76) and r['gameplayMismatches']==0
        assert r['identicalEvents']==(34 if i<2 else 32) and r['probes']==(0 if i==2 else 26)
        assert j['vehicles']==5 and j['lifts']==2 and j['locked']==(2194 if i<2 else 0)
        assert r['controller']==r['walk']==r['ground']==1919 and r['legacyEveryStep']==8
        assert len(r['writes'])==2 and all(k.startswith('windstars.u01-g-m02-unified-copy-v2.') for k in r['writes'])
        if i:
            assert j['full']==j['guardFallbacks']==0 and j['active']==[106,106] and not j['fallbacks']
            m=r['perf']['motion']
            d=r['perf']['cabin']
            assert m['starts']==m['ends']==(3 if i==1 else 1) and m['revokes']==m['refused']==0
            assert not m['run'] and not m['revoked'] and not m['reason'] and not d['failure']
            assert d['checks']==(2197 if i==1 else 0) and d['targets']==(8782 if i==1 else 0)
            assert d['sealed']==d['released']==(1 if i==1 else 0) and not d['live'] and d['members']==1
    for k in ('controlSHA','requestSHA','comparableSHA','player','coach','eventSHA','syntheticKeys','probeSHA'):
        assert A[k]==B[k]
    assert S['controlSHA']==R['controlSHA'] and R['probeSHA']==B['probeSHA']
    assert A['different']=={} and B['different']==dict(fullIndexes=4386,active=3475,fallback=3475)
    assert A['integrity']['firstFallback']==dict(tick=1589,reason='new-attachment',active=7784,phase='outbound',seat='seated')
    assert A['integrity']['full']==3475 and A['integrity']['lastFullIndexes']==4254 and B['integrity']['lastFullIndexes']==200
    assert B['timeline'][4:8]==[[1589,True,17,True,16,1,0],[2685,False,0,True,16,1,0],[2686,True,17,True,16,1,0],[3783,False,0,False,15,1,1]]
    t=c['trips']
    assert t['unchangedMine'] and t['same'] and t['lockedTicks']==2194 and t['peakGap']==0
    assert abs(t['occupiedM']-37.478579698670934)<1e-10 and abs(t['totalM']-t['occupiedM']-t['metres']['calling'])<1e-10
    w=c['walk']
    assert w['air']==w['wall']==w['climb']==w['assist']==0 and [w['autostep'],w['snap']]==[.32,.31]
    assert w['terminal']==dict(run=.365,width=1.45,drop=.125,meshColliderError=0,rotationDot=1,solids=1)
    for path,start in [('outside-ramp',466),('ramp-out',4712)]:
        face=c['topFace'][path]
        assert [q['n'] for q in face]==list(range(start,start+4))
        assert all(q['face'] and q['skin'] and q['edgeMargin']>.009 and q['normalY']>.946 and abs(q['gap']-.012)<.0005 for q in face)
    ev={e['s']:e for e in c['events']}
    assert all(e['protectedKeys']==8 and e['live']['receiver'] and e['live']['queue']==0 for e in ev.values())
    assert ev['east-end']['noExit'] and ev['east-end']['live']['lock'] and not ev['east-end']['live']['door']
    assert ev['back-same-train']['live']['door'] and ev['back-same-train']['live']['legs']==3
    stand=ev['stand-40']
    assert stand['tick']-stand['from']==40 and stand['driftM']<=.000008 and not stand['actions'] and stand['grounded']
    for k in ['inside-refused','plate-refused']:
        e=ev[k]
        assert e['refused']==1 and e['hits'][-1]=='avatar' and not e['closed'] and e['fixed']
    for k in ['plate-clear','sealed-again']:
        e=ev[k]
        assert e['refused']==0 and e['hits']==['clear','clear'] and e['closed'] and not e['fixed']
    assert ev['ordinary-reload']['error']==0 and ev['jump-landed']['backToGround']
    assert c['finish']['preJumpAir']==0 and c['finish']['postJumpAir']==81 and c['finish']['closed'] and c['finish']['panelHidden']
    for group in c['times'].values():
        assert group['last']-group['first']+1==group['n']>=group['lowerWallSteps']>=0
        for side in ['A','B']:
            for stats in group[side].values():
                assert all(math.isfinite(v) for v in stats.values())
                assert 0<stats['median']<=stats['p95']<=stats['p99']<=stats['max']
                assert 0<stats['mean']<=stats['max']
        delta=100*(group['B']['fixedWallMs']['median']/group['A']['fixedWallMs']['median']-1)
        assert abs(delta-group['wallMedianDeltaPct'])<.000051
    group=c['times']['locked']
    assert [group[k] for k in ['first','last','n','lowerWallSteps']]==[1589,3782,2194,2178]
    assert n['matchBeforeExceptTime']==1684 and n['originalDriver']==B['pins']['driver']
    assert n['observedFirstFull']['tick']==1685 and n['observedFirstFull']['reason']=='new-attachment'
    o=n['outcome']
    assert o['size']==17 and o['restored']==16 and o['retained']==8 and o['locked'] and o['legacy']==8
    assert o['before']['active']==106 and not o['before']['fallback']
    assert all(o[k]['active']==7784 and o[k]['fallback']=='new-attachment' for k in ['immediate','after'])
    assert f['failures'][0]['state']=='FAIL' and f['failures'][0]['raw']==B['raw'] and f['failures'][0]['recheck']=='PASS'
def run():
    raw={k:(root/(k+'.json')).read_bytes() for k in pins}
    assert {k:sha(v) for k,v in raw.items()}==pins
    data={k:json.loads(v) for k,v in raw.items()}
    check(data)
    # Run semantic checks on mutated in-memory copies after the digest check.
    mutations={
       "stage.sharedFixture.motion.1.0":49,"stage.sharedFixture.reverseVerified":False,
       "stage.buildOnly.pinCount":70,"build.observed.flags.VITE_WS_PRIVATE_P0_CABIN_85":"0",
       "build.observed.effective.VITE_WS_PRIVATE_P0_MOTION_83":"0","build.observed.m04Plugins":2,
       "build.observed.owners.preview/m04-tour/guide":0,"build.model":"other","build.fixed":69,
       "rollback.unchangedByPath":100,"postflight.restoredExact":False,"readback.0.checked.0.readback":False,
       "comparison.tour.quality":1,"comparison.station.publicRoute":True,"comparison.runs.1.controlSteps":5062,
       "comparison.runs.1.controlSHA":"different","comparison.runs.1.coach":"different",
       "comparison.runs.1.legacyEveryStep":7,"comparison.runs.2.integrity.vehicles":4,"comparison.runs.3.integrity.lifts":1,
       "comparison.runs.1.integrity.bothBuffers":5062,"comparison.runs.1.perf.motion.revokes":1,
       "comparison.runs.1.perf.cabin.checks":0,"comparison.runs.1.integrity.full":1,
       "comparison.runs.1.integrity.lastFullIndexes":0,"comparison.runs.3.ground":1918,
       "comparison.trips.occupiedM":56.217869548,"comparison.trips.unchangedMine":False,
       "comparison.walk.assist":1,"comparison.walk.terminal.solids":0,"comparison.topFace.ramp-out.2.face":False,
       "comparison.events.2.live.door":True,"comparison.events.4.driftM":.1,"comparison.events.5.closed":True,
       "comparison.events.6.hits.1":"avatar","comparison.events.8.closed":False,"comparison.events.9.error":.1,
       "comparison.times.locked.B.fixedWallMs.median":0,"comparison.method.deviceFPS":60,
       "negative.outcome.after.active":106,"negative.outcome.size":16,"negative.outcome.locked":False,
       "failures.failures.0.state":"PASS"
    }
    rejected=[]
    for path,value in mutations.items():
        altered=copy.deepcopy(data)
        keys=[int(k) if k.isdigit() else k for k in path.split('.')]
        at=reduce(operator.getitem,keys[:-1],altered)
        assert at[keys[-1]]!=value
        at[keys[-1]]=value
        try:check(altered)
        except AssertionError:rejected.append(path)
        else:raise RuntimeError('accepted invalid evidence '+path)
    print(json.dumps(dict(status='PASS_OFFLINE',hashed=len(raw),rejected=len(rejected),mutations=rejected,
       scope="Published summaries only. Raw solver ledgers, Web prefix and original device require separate checks."),indent=2))
if __name__=='__main__':run()
