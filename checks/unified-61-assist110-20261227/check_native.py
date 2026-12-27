"""Independent read-only acceptance and mutation tests on the redacted native evidence."""
from copy import deepcopy
from review_rider import audit,h,j,root
if not __debug__:raise RuntimeError('run with assertions')
def build():
    b=j(root/'build.json')
    assert b['baseSource']=='1039fa1e1825adff7ad44ea817e3c03f993ff712fce70c8131929a51191792cc'
    assert b['source']=='dae404fb46332d5bc6025a53b8fa8ed04de2668ab01f07e32246f91724aa2e0f'
    assert b['reference']=='64218a2c28f8b38d6701ceeca1da8e215aead23d1f445aff0c6179ca47d1ed64'
    assert b['web']=='a82849a4eb75cba38844d927b3016443fd21ef51ba24597cb2a134079646041b'
    assert b['tsc'] and b['files']==101 and b['sourceFiles']==854 and b['unmodified']==852
    assert (b['flags'],b['effective'],b['lockEntries'],b['uiBytes'])==(38,55,73,435)
    assert b['verified']=='OK 101 '+b['web'] and b['patch']==h(root/'join.patch')
    assert list(b['contentDiff'])==['assets/m02-dual-entry.js']
    assert list(b['sourceDiff'])==['src/cartography/m02-world-ride.ts','tools/m04-69.mjs']
    assert len(j(root/'upstream.json'))==21
    read=j(root/'stage1-readback.json')
    assert read['base']=='d4fa2609301e7803931a34c37a936473e06e4933' and len(read['files'])==6 and all(q['exact'] for q in read['files'])
    return b
def station(n):
    b=build()
    f,z,l,d=[n[k] for k in ['full','brake','leave','denials']]
    for q,count in [(f,2219),(z,621),(l,871),(d,233)]:
        g=q['guard']
        assert g['ticks']==g['solves']==count and g['legacy']==6
        assert sum(g['windows'].values())==g['streamCalls'] and g['finalCount']==9
        assert all(9<=int(u)<=18 for u in g['windows'])
        assert g['minActive']==106<=g['peakActive']<7784 and not g['revoked83'] and not g['failed85']
        a=g['guard']
        assert [a[k] for k in ['bufferCount','vehicles','lifts','fallbacks']]==[2,5,2,0]
    assert n['drivers']['build.json']==h(root/'build.json') and n['drivers']['station.patch']==b['stationPatch']
    for q in (f,z):
        assert q['firstOffer']==230 and q['startStep']==286 and q['firstMotion']==294
        assert q['counts'][0]['stand']==q['counts'][0]['remote']==0
        assert q['clicks'][0]['remote']==21 and q['clicks'][0]['release']==1 and q['clicks'][0]['scan']==336
        assert q['counts'][-1]['rideStand']==q['counts'][-1]['rideTicks']==q['steps']
        assert not any(x['insideUI'] for x in q['counts'])
        assert all(x['stand']==x['shape']==2 and x['remote']>=20 and x['lockRays']==72 for x in q['clicks'])
    assert f['refused']==['off-platform','wet-before-click','occupied-destination','obstacle-beyond-lookahead','missing-boundary-support','duplicate-before-first-step','already-here','boarding','occupied']
    assert f['guard']['streamCalls']==7791 and max(map(int,f['guard']['windows']))==18
    assert f['steps']==1833 and f['guard']['remote']==3719 and n['distanceM']==f['end']-f['origin']
    assert f['maxStep']<.051667 and f['guard']['peakActive']==339 and f['maxShell']<.000005
    assert [x['n'] for x in f['events']]==[6,286,2119,2163,2203,2219]
    assert [x['board'] for x in f['snapshots'][-2:]]==['0','1']
    assert [x['n'] for x in z['events']]==[6,286,420,448,587,621] and z['obstacleAt']-z['stop']>5.27
    assert next(x for x in z['snapshots'] if x['step']=='588')['reason']=='OBSTACLE'
    assert l['returned240']==[4,240,4] and l['outside72']==[1,1,1] and [l['braking'],l['halt']]==[245,284]
    assert l['confirmed']['arm']=='brake' and l['confirmed']['s']==l['haltAt']
    assert d['trainsUnchanged'] and d['restored'] and d['noAutoRestart'] and d['edgeClick']['distance']>1.36
    assert len(d['events'])==7 and all(not e['calling'] for e in d['events']) and d['counts']['blocked']==1
    assert [u['display'] for u in d['events']]==['prompt']+['hidden']*4+['disabled']*2
    assert d['events'][0]['blocked']==d['events'][0]['stand']==d['events'][0]['shape']==1
    assert not d['edgeClick']['remote'] and not any(u['remote'] for u in d['events'][:-1])
    assert d['events'][-1]['stand']==2 and d['events'][-1]['remote']==21
def negative(fn,original,cases):
    for keys,value in cases:
        sample=deepcopy(original)
        target=sample
        for key in keys[:-1]:target=target[key]
        assert target[keys[-1]]!=value
        target[keys[-1]]=value
        try:fn(sample)
        except AssertionError:continue
        raise AssertionError(keys)
    return len(cases)
def verify():
    n=j(root/'station.json')
    station(n)
    m=j(root/'native.json')
    assert audit(root,m)==j(root/'native-audit.json')
    baseline=root.parent/'m02-60-hint-20261227/native.json'
    if baseline.is_file():
        prev=j(baseline)
        for name in ('full','brake','leave','denials'):
            q=deepcopy(n[name])
            q['guard']['rawResult']=prev[name]['guard']['rawResult']
            assert q==prev[name]
    reject=negative(station,n,[
        (['full','clicks',0,'stand'],1),(['full','clicks',0,'lockRays'],36),(['full','clicks',0,'scan'],0),
        (['full','counts',-1,'rideStand'],0),(['full','guard','finalCount'],18),(['full','guard','guard','fallbacks'],1),
        (['full','guard','legacy'],5),(['full','snapshots',-2,'board'],'1'),(['brake','stop'],15.5),
        (['leave','braking'],246),(['denials','edgeClick','remote'],1),(['denials','noAutoRestart'],False)])
    reject+=negative(lambda d:audit(root,d),m,[
        (['walk','landed'],0),(['walk','back'],0),(['walk','miss'],.25),(['walk','horizontal'],0),(['walk','farDenied'],False),
        (['stats','guard','vehicles'],4),(['stats','solves'],0),(['stats','guard','bufferCount'],1),
        (['events','fast-park',1],80.030182),(['events','reverse-click',8],1),
        (['events','obstacle-next',13],None),(['events','manual-refuse',8],4),(['events','auto-home',2],1)])
    print('PASS native, denial, ground, transfer, manual and AUTO. Rejected mutations',reject)
if __name__=='__main__':verify()

