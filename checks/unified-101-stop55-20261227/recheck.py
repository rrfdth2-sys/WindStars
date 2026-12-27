"""Recheck the build and native assertions without any source tree, browser profile or game asset."""
from pathlib import Path
from hashlib import sha256
import json,subprocess,sys
if not __debug__:raise RuntimeError('assertions required')
here=Path(__file__).resolve().parent
def read(k):return json.loads((here/k).read_bytes())
def digest(k):return sha256((here/k).read_bytes()).hexdigest()
a,b,s=map(read,('reverse.json','build.json','source.json'))
assert a['exactReverse'] and not a['privateGround'] and b['privateGround'] and not b['exactReverse']
assert s['reverse']==s['baseSource']==a['source']==b['baseSource']=='265dac881320994b94d4ee63484d23b1f5891347cb941bd4da7ba024052cb0a8'
assert a['web']==s['baseWeb']==b['reference']=='f9a8542d362e46d64a28b9d1697fc024514d508d6a348353eda0964a1748e525'
assert a['launcher']=='e6b758cef3089c5fb4513f2da797c4c3e6baa25e63c9c31cbb57c75a552dd0a8'
assert s['source']==b['source']=='ad821900819bd171a302fe0b07a2212e85cb8e04ee19531894bfab0506e6a42f'
assert b['web']=='8f4c748acd67bd7522f91d62f39583c7ceb607a872567e5d756787d5d4c99712'
assert s['sourceFiles']==854 and s['unchanged']==849 and s['lockEntries']==73 and s['patchHunks']==11
assert s['overlapWith101vs53']==[] and s['sharedWithSpeed']==['src/cartography/m02-world-ride.ts']
assert s['modified']==s['previousCommon']|{'tools/m04-69.mjs':s['modified']['tools/m04-69.mjs']}
assert {k:y for k,(x,y) in s['modified'].items()}==b['changedSource']
assert s['delta']==a['delta']==b['delta'] and a['unchangedByPath']==101 and not a['contentChanges']
assert all(k.endswith('.js') for k in b['contentChanges'])
assert s['newFlag']=='WS_M02_PRIVATE_DRY_GROUND' and s['upstream']==len(read('upstream.json'))
assert a['model']==b['model']=='cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
for q in [a,b]:
    obs=q['observed']
    assert q['tsc'] and q['files']==101 and q['static']==70 and q['runtime']==17 and q['status']=='PASS'
    assert q['verified']=='OK 101 '+q['web'] and q['referencesOnly']+q['unchangedByPath']+len(q['contentChanges'])==101
    assert q['flags']==len(obs['flags'])==37+int(q['privateGround'])
    assert q['effective']==len(obs['effective'])==54+int(q['privateGround'])
    assert obs['chunks']==obs['reachable']==29 and obs['mainVisits']==obs['m04Plugins']==1
    assert obs['storageTests']==30 and obs['rejectedBeforeRead']==6
    assert len(obs['mounts'])==7 and all(v==1 for v in obs['mounts'].values())
    assert obs['hooks']['__p0Motion83']==obs['hooks']['__p0Cabin85']==1
    for key in ['M02_UNIFIED_RIDER_SPEED','PRIVATE_P0_MOTION_83','PRIVATE_P0_CABIN_85']:assert obs['effective']['VITE_WS_'+key]=='1'
x,y=[q['observed'] for q in [a,b]]
assert y['flags']==x['flags']|{s['newFlag']:'1'} and y['effective']==x['effective']|{'VITE_'+s['newFlag']:'1'}
assert set(k for k in x if x[k]!=y[k])=={'flags','effective','transformedMain','config'}
assert len(read('gates.json')['lockRefused'])==9 and read('gates.json')['sameSpeedTruthTableExceptFileHash']
assert len(read('predicates.json')['locked'])==14 and len(read('predicates.json')['excluded'])==12
r=json.loads(subprocess.check_output(['node',here/'verify-north.mjs']))
assert r==read('north-clearance.json')
print('PASS 854 / 101 / 38 / 55; reverse 853 / 101 / 37 / 54; north',r['steps'],'steps and',r['walking'],'grounded walking steps')
t,w,l,c=map(read,('touch.json','touch-check.json','silver.json','regression.json'))
assert t['source']==l['source']==b['source'] and t['web']==l['web']==b['web']
assert t['launcher']==b['launcher'] and not t['errors'] and t['assets']==89
assert t['session'][-1]['state']=='closed' and t['session'][-1]['status']==0
assert t['closedLog']['originals']==6 and t['closedLog']['legacyOverwrites']==t['closedLog']['deletions']==0
assert w==json.loads(subprocess.check_output(['node',here/'verify-touch.mjs']))
rejects=subprocess.check_output(['node',here/'negative-touch.mjs'],text=True).splitlines()
assert rejects[0]=='Original ACCEPTED' and len(rejects)==20 and all(x.endswith(' REJECTED') for x in rejects[1:])
rim=json.loads(subprocess.check_output([sys.executable,'-B',here/'rim.py']))
assert rim==read('rim.json') and abs(rim['outMM']-w['out']['profileMinRimGapMM'])<1e-8
assert abs(rim['backMM']-w['ret']['profileMinRimGapMM'])<1e-8 and abs(rim['returnMM']/1000-w['reboardDistance'])<1e-8
assert l['crossCheck']['source101']==s['baseSource'] and l['crossCheck']['web101']==a['web']
assert l['steps']==l['solves']==l['crossCheck']['sameStepsExceptTimeVs101']==l['integrity']['bothBuffers']==5063
assert l['stableRowsDigest']=='8b13c7bef8b12531f4963ee1ddf7cf9d014ea6cead19efc351cd5e63bced948d'
assert l['integrity']['active']==[106,106] and not l['integrity']['full'] and not l['integrity']['guardFallbacks']
assert l['defines']==55 and l['quality']==2 and l['legacyEveryStep']==8 and l['newKeysOnly']==2
assert l['trips']['same'] and l['trips']['lockedTicks']==2194 and l['finalGround'] and l['exitPanelHidden']
assert l['ground']==l['walkingSteps']==l['computed']==1919 and len(l['mutationsRejected'])==11
assert c['typecheck'] and c['valid']==c['deniedWhenLocked']==27 and c['coast'] and c['dwellOnlyTicks']==8
print('PASS touch',w['frames'],w['fixed'],w['touchDown'],'actions. Silver',l['steps'],'steps. Valid targets',c['valid'])

# The 101 controller and AUTO evidence checks, applied only to this build's wide run.
import csv
from collections import Counter
from math import isclose
root=here
src=s
build=b
sha=digest
def verify_wide():
    name="wide"
    doc=read(name+'.json');m=doc['metrics'];tab=name+'.tsv'
    assert doc['status']=='PASS' and doc['source']==src['source'] and sha(tab)==doc['framesSHA']
    assert m['web']==build['web'] and m['launcher']==build['launcher'] and m['fresh']
    assert m['environment']['offline'] and m['environment']['motion83'] and m['environment']['cabin85']
    assert m['environment']['controls']==[['m02-rail-controls',1],['',0],['',0]]
    assert not any(m[k] for k in ['pageErrors','blockers','fullFallbacks','lost','motion83OrCabin85Faults'])
    assert m['objects']==7784 and m['vehicles']==5 and m['lifts']==m['retainedBuffers']==2
    with (root/tab).open(encoding='utf8') as f:r=list(csv.DictReader(f,delimiter='\t'))
    assert len(r)==m['frames'] and sum(int(q['fixed']) for q in r)==m['fixed']==m['solves']
    assert all(q['fixed']==q['solves'] and int(q['active'])<7784 for q in r)
    assert Counter(q['active'] for q in r)==doc['activeHistogram']
    assert [min(int(q['active']) for q in r),max(int(q['active']) for q in r)]==m['active']
    gaps=[]
    for x,y in zip(r,r[1:]):
        seq,after,t,u,n=map(int,[x['serial'],y['serial'],x['step'],y['step'],y['fixed']])
        assert u>=t
        if after!=seq+1 or u-t!=n:gaps.append([seq,after,t,u,n])
    assert gaps==m['gaps']
    a={k['name']:k for k in doc['events']}
    assert all(g[2]>a['on-foot']['step'] for g in gaps)
    assert a['seated']['s']==a['low-set']['s']==3.6 and a['low-set']['v']==0
    assert a['coast']['command']=='COAST' and a['braking']['v']>0
    assert a['stopped']['s']==a['held']['s']==a['exit-refused']['s'] and a['stopped']['v']==0
    assert a['held']['step']-a['stopped']['step']>=24 and a['exit-refused']['revision']==1
    assert a['on-foot']['phase']=='walk' and a['on-foot']['revision']==2
    assert a['on-foot']['viewport']==a['seated']['viewport']==m['environment']['viewport']
    assert m['landing']['layer']=='L0' and m['landing']['sameRegion'] and m['landing']['savedError']<.09
    assert any(int(x['step'])==a['on-foot']['step'] and x['collider']==x['foot']=='1' for x in r)
    assert sum(q['phase']=='ride' for q in r)==m['rides']
    assert all(x['collider']=='0' for x in r if x['phase']=='ride')
    assert all(x['enabled']=='0' and x['value']=='0.5' for x in r if x['mode']=='AUTO' or x['trip'] in ['pause','run'])
    assert sum(q['mode']=='AUTO' for q in r)==m['auto']==m['homeAuto']+m['northAuto']
    assert sum(q['trip']=='pause' for q in r)==m['paused']
    drives=[q for q in r if q['enabled']=='1' and q['command']=='DRIVE']
    assert len(drives)==m['driveSamples'] and all(abs(float(q['v']))<=float(q['effective'])+.00001 for q in drives)
    assert [level['target'] for level in m['levels']]==[.5,1.8,3.1]
    for level in m['levels']:
        q=next(q for q in drives if int(q['step'])==level['at'])
        assert float(q['value'])==level['target'] and float(q['v'])==level['actual']
        assert isclose(float(q['limit']),level['limit'],abs_tol=1e-8)
        cap=min(level['limit'],level['target'])
        assert cap-.028<=level['actual']<=cap+.00001
    assert m['levels'][-1]['limit']==2.6
    inputs=doc['inputs']
    def clicks(label):return [q for q in inputs if q[1:5]==['click',label,True,'touch']]
    assert len(clicks('board'))==len(clicks('brake'))==1 and len(clicks('exit'))==2
    assert [q[5] for q in inputs if q[1:4]==['change','speed',True]]==[.5,1.8,3.1,.5]
    assert all(q[0]>a['on-foot']['step'] for q in clicks('ws-full-perf-run'))
    home='m02.silver-foothills.foot'
    assert len(clicks(home))==len(doc['returnByTouch'])==1
    for k,c in zip(doc['returnByTouch'],clicks(home)):
        assert c[-2:]==k['point'] and k['hits']==5 and k['press']<=c[0]==k['click']<k['arrival']
        segment=[q for q in r if k['click']<=int(q['step'])<=k['arrival'] and q['mode']=='AUTO' and q['target']==home]
        assert len(segment)==k['autoFrames'] and min(float(q['v']) for q in segment)==k['minSpeed']<-.55
        assert abs(k['endS']-3.6)<=.04 and k['endS']<k['startS']
    assert sum(k['autoFrames'] for k in doc['returnByTouch'])==m['homeAuto']
    assert all(x[3] for x in inputs) and m['settingsAtStart']==m['settingsAtEnd']
    assert m['settingsAtEnd']==dict(quality=0,adaptive=True,flow=True)
    old=doc['closedProfile']
    assert old['status']=='PASS' and old['originals']==len(old['unchanged'])==6 and old['candidateKeys']==2
    assert old['legacyOverwrites']==old['deletions']==0
    print(name,'PASS',len(r),'samples',m['fixed'],'observed solves',len(gaps),'sampling gaps')
    return old['unchanged']
assert verify_wide()==t['closedLog']['unchanged']
short=read('wide.json')
assert short['metrics']['frames']==282 and short['metrics']['fixed']==1691 and not short['metrics']['gaps']
assert len(short['negativeChecks'])==16 and short['returnByTouch'][0]['autoFrames']==101
assert short['metrics']['environment']['viewport']==[844,390] and short['metrics']['active']==[106,253]
assert short['metrics']['settingsAtEnd']=={k:t['finalSettings'][k] for k in ['quality','adaptive','flow']}
if (here/'zip-receipt.json').is_file():
    z=read('zip-receipt.json')
    assert z['source']==s['source'] and z['web']['sha256']==b['web'] and z['launcher']==b['launcher']
    assert z['runtime']['sha256']==b['runtimeSha256'] and z['original96']==s['archive96']
    assert z['members']==z['web']['files']+z['runtime']['files']+z['nonGameFiles']==123
    assert z['web']['bytes']==b['webBytes'] and z['model']==b['model'] and z['build']==digest('build.json')
    assert z['crc'] and z['allBytesRoundTrip'] and z['repeatZipEqual'] and z['independentBuildExact']
    assert z['verifiedBeforeAndAfterMutations']==b['verified'] and z['state']=='UNPUBLISHED_PRIVATE_TEST_ONLY'
    assert len(z['negativeRejections'])==3 and all(code!=0 for _,code in z['negativeRejections'])
    assert z['playerGuide']==digest('PLAYER.zh-CN.md') and z['profile']=='R8-101-Stop55-Isolated'
    assert z['sidecar']==sha256((z['sha256']+'  '+z['archive']+'\n').encode()).hexdigest()
    print('PASS archive receipt',z['sha256'],'(metadata only)')
if (here/'postflight.json').is_file():
    j=read('postflight.json')
    assert j['status']=='PASS' and j['bundle']==z['sha256'] and j['source']==b['source'] and j['web']==b['web']
    assert j['original96']==s['archive96'] and j['reverseSource']==s['baseSource'] and j['reverseWeb']==a['web']
    assert len(j['reducedAgain'])==20 and all(digest(k)==d for k,d in j['reducedAgain'].items())
    assert j['controllerIdenticalTo101']==digest('regression.json') and j['rebuiltSame']
    for i,driver in [('touch','again.mjs'),('wide','web.mjs')]:
        assert j['guards'][i]['status']==0 and j['guards'][i]['driver']==read('drivers.json')[driver]
    assert j['guards']['touch']['closed']<j['guards']['wide']['start']
    print('PASS closed-session report digests',len(j['reducedAgain']))
if (here/'preserved.json').is_file():
    m=read('preserved.json')
    assert m['status']=='PASS_STATIC' and m['web']==z['web']['sha256'] and m['fromArchive']==z['sha256']
    assert m['sourceUnchanged']['src/style.css']==s['unchangedCSS']
    assert m['sourceUnchanged']['src/cartography/m02-speed-choice.ts']==s['unchangedSpeed']
    assert len([k for k in m['sourceUnchanged'] if k.startswith('src/preview/m04-')])==13
    assert m['normalizedWebUnchanged']['liora.glb']==b['model']
    assert set(m['normalizedThenIndexImportResolved']).isdisjoint(m['otherNormalizedChanges'])
    assert sorted(list(m['normalizedThenIndexImportResolved'])+m['otherNormalizedChanges'])==b['contentChanges']
    assert len(m['normalizedThenIndexImportResolved'])==8
    q=read('first-partial.json')
    assert q['status']=='PARTIAL' and q['archive']==z['sha256'] and q['closed']==1 and q['fresh'] and not q['seeded']
    assert q['driver']==digest('first-launch.mjs') and q['web']==b['web'] and q['launcher']==b['launcher']
    assert [q[k]['step'] for k in ('start','last')]==[72,168] and q['assets']==89 and not q['errors']
    assert q['notReached']==['atlas','tour','keyboard walk'] and list(q['screens'])==['last']
    for k in ('start','last'):
        x=q[k]
        assert x['offline'] and x['ground'] and x['adaptive'] and x['quality']=='高' and x['active']==106
        assert x['buffers']==[True,True] and x['originalKeys']==0 and x['candidateKeys']==2 and not x['lost']
    print('PARTIAL high first launch. Spawn observed, screenshot timed out, atlas and tour input not reached.')
