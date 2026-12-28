"""Offline checks for the sanitized P0-136 deliverables. No game data required."""
import hashlib,json,math,sys,re
from pathlib import Path
from reduce import sub,sample,progress
assert __debug__
root=Path(__file__).resolve().parent
j=lambda k:json.loads((root/(k+'.json')).read_text())
identity=j('identity')
assert identity['base']=='54946666744e73fb7a04f08e4ecc4f8946621537'
assert identity['source']=='c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513'
assert identity['deliveryFiles']==126 and identity['sources']==854 and identity['runtimeFiles']==17
assert identity['web']=='84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb'
patch=(root/'candidate.patch').read_bytes()
edits=sorted(re.findall(r'^\+\+\+ b/(.+)$',patch.decode(),re.M))
assert edits==['src/batch.ts','src/world/p0-baked136.ts','tools/m04-69.mjs']
assert b'VITE_WS_PRIVATE_P0_BAKED136' in patch
assert all(token not in patch for token in (b'SLOTS134',b'__p0Draw',b'visible=false',b'frustumCulled=false'))
for k in ('on','off','reverse'):
    r=j(k)
    assert r['mode']==k and r['base']==identity['base'] and r['baseRoot']==identity['source']
    assert r['patch']==hashlib.sha256(patch).hexdigest() and r['edits']==edits
    assert r['observed'] and r['types'] and r['storage']==30 and r['reject']==6
    assert r['assets']==70 and r['runtime']==identity['runtime'] and r['webFiles']==101
    assert r['identicalWeb']==(k!='on') and r['verify']=='OK 101 '+r['web']
    assert r['flags']==identity['flags']+(k=='on') and r['files']==854+(k!='reverse')
    if k!='on':
        assert r['web']==identity['web'] and r['launcher']==identity['launcher'] and r['unchanged']==101
    else:
        assert r['web']!=identity['web']
    if k=='reverse':assert r['source']==identity['source']
assert j('on')['source']==j('off')['source']
g=j('guards')
assert g['revision']=='180' and g['skips']==18 and g['cells']==7 and g['preserved']==6 and g['negative']>0
assert g['frustumTests']==g['submitted']+g['culled']==504 and min(g['submitted'],g['culled'])>0
assert g['comparisons']==13 and g['tests'][-3:]==[[65535,2],[65536,4],[81111,4]]
print('PASS build, default off, reverse, guards')
def session(s,b):
    expected=j('on') if b else identity
    assert s['web']==expected['web'] and s['launcher']==expected['launcher']
    assert s['exit']==s['errors']==s['profilesRemaining']==0 and not s['contextLost']
    assert s['peakProfiles']==1 and s['fresh'] and s['offline'] and s['fixedSafety']
    assert s['depth']==24 and s['samplesMSAA']==4 and s['size']==[478,237] and s['settings']==[2,True,True,9.1,0,True,False]
    assert s['allowedCpus']==6 and s['hostCpus']==9 and 0<s['observedBrowserCpuSet']<=s['allowedCpus']
    assert s['hostPeakUsedPercent']<70 and s['hostMeanBusyPercent']>0 and 'SwiftShader' in s['gpu']
    assert s['startUTC']<s['endUTC']
data=j('timing')
a,b=data['A'],data['B']
assert a['session']['endUTC']<=b['session']['startUTC']
for side,record in data.items():
    B=side=='B';session(record['session'],B)
    assert record['session']['inputs']==dict(down=1,move=8,up=1,key=1,release=1)
    assert record['warmProgram']['state']=='complete' and record['warmProgram']['pending']==0
    f=record['frames'];span=record['span'];cells=record['cells']
    assert [x['x'] for x in f]==[0,49,147,245,294,245,147,49,0,0]
    assert record['first']==sample(f[1:5]) and record['hot']==sample(f[5:9]) and record['turns']==sample(f[1:9])
    assert [x[0]for x in span]==list(range(f[0]['serial']+1,span[-1][0]+1))
    assert all(x[1]==x[3] and x[2]>0 for x in span)
    assert record['continuous']==progress([r for r in span if r[0]<=f[8]['serial']])
    assert record['walkInterval']==progress([r for r in span if f[8]['serial']<r[0]<=f[9]['serial']])
    assert record['movementMetres']>.05 and record['window']==sub(record['throughTurn'],record['preTurn'])
    assert record['window']=={k:record['unsampled'][k]+sum(x[k] for x in f[1:9]) for k in record['window']}
    for i,x in enumerate(f):
        assert x['index']==i and x['steps']==x['solverCalls']==6 and x['bakedSub']==0
        assert x['ownerSteps']==f[0]['ownerSteps']+sum(r[1] for r in span if r[0]<=x['serial'])
        assert [x['draw'],x['tri']]==[sum(p[n]for p in x['passes'])for n in (0,1)]
        assert x['followingRafMs']==next((r[2] for r in span if r[0]==x['serial']+1),None)
        assert x['cpuUs']==sorted(x['cpuUs']) and x['wallUs']==sorted(x['wallUs'])
        v=x['cpuUs']
        assert (v[3]-v[0])/1000==x['renderMs'] and v[4]/1000==x['callbackMs'] and x['wallUs'][-1]/1000==x['wallMs']
        assert (v[1]-v[0])/1000==x['mirrorMs'] and (v[2]-v[1])/1000==x['mainMs']
    assert len(cells)==42 and sum(y['corners']for y in cells)==1177332
    assert sum(y['bytes']for y in cells)==(15079188 if B else 42383952)
    assert sum(y['resident']for y in cells)==(12350436 if B else 35517312)
    assert [z['id']for z in cells if not z['resident']]==[22,23,24,25,33,36]
    uploads=record['uploads'];assert len(uploads)==(24 if B else 18)
    for i,z in enumerate(cells):
        assert z['id']==i and z['index']==(2 if B else 0)
        assert z['bytes']==36*z['vertices']+z['index']*z['corners']
        assert z['resident'] in (z['bytes'],0)
        if B:assert z['bytes']<36*z['corners'] and z['vertices']<=65535
        actual={attr:n for idx,attr,n,view,point in uploads if idx==i}
        assert sum(actual.values())+z['resident']==z['bytes']
        if not z['resident']:
            for key in ['position','normal','color']:assert actual[key]==z['vertices']*12
            assert actual.get('index',0)==z['index']*z['corners']
    assert all(x[3:] == ['mirror',3] for x in uploads)
    assert sum(x[2] for x in uploads)==f[3]['baked']==record['window']['baked']
    assert record['hot']['new']['sum']==0 and record['window']['bakedSub']==0
    assert record['window']['forge']==16705792 and record['window']['returnIndex']==4279536
    assert record['window']['new']==(17151548 if B else 21289436)
    print(side,record['continuous'],record['window'])
for x,y in zip(a['frames'],b['frames'],strict=True):
    assert all(x[k]==y[k] for k in ['yaw','pitch','x','steps','solverCalls','forge','returnIndex'])
assert [x['corners']for x in a['cells']]==[x['corners']for x in b['cells']]
assert a['window']['new']-b['window']['new']==a['window']['baked']-b['window']['baked']==4137888
assert a['preTurn']['new']-b['preTurn']['new']==23166876
assert a['throughTurn']['new']-b['throughTurn']['new']==27304764
print('PASS timed allocation, phase and continuous accounting')
ph=j('phases')
for key in ('original','candidate','priorOriginal','priorOriginalCensus'):
    series=ph[key];rows=series['rows']
    assert series['web']==(j('on')['web']if key=='candidate'else identity['web'])
    for x,serial,frame,sim,draw,elapsed in rows:
        assert round(frame-sim-draw,3)==elapsed and elapsed>=0
    peaks=sorted(sorted(range(len(rows)),key=lambda i:rows[i][5],reverse=True)[:2])
    assert [(rows[i][0],i<len(rows)//2)for i in peaks]==[(147,True),(49,False)]
    if key in ('original','candidate'):
        bench=data['B' if key=='candidate'else 'A']['frames'][:9]
        assert [(z[0],z[1])for z in rows]==[(r['x'],r['serial'])for r in bench]
assert ph['priorCensusDeletes']==[0]*9+[12,12] and not ph['priorCensusHasEnd'] and ph['priorOriginalClockHasEnd']
lengths=ph['priorUnknownAllocAndLateGrassLengths']
assert len(lengths)==12 and sum(lengths)==1236648
assert all(lengths[i]==lengths[i+1]==3*lengths[i+2] for i in range(0,12,3))
print('PASS phase boundaries and prior-only reference accounting')
if '--timing-only'in sys.argv:sys.exit()
im=j('images');streams=im['streams']
session(streams['reference'],False);session(im['session'],True)
assert b['session']['endUTC']<=streams['reference']['startUTC']<=streams['reference']['endUTC']<=im['session']['startUTC']
assert streams['originalSHA256']==streams['candidateSHA256'] and len(streams['checks'])==42
assert all(x['id']==i and all(x[k]for k in ['position','normal','color','bound'])for i,x in enumerate(streams['checks']))
assert [v['label']for v in im['views']]==['spawn','east','walk']
for row in im['views']:
    p=row['passes'];assert set(p)=={'mirror','main','shadow','grade'}
    for k in ('calls','tri'):assert row[k]==sum(v[k]for v in p.values())
    for name,v in p.items():
        assert v['pixels']==dict(main=478*237,mirror=768*480,shadow=1536**2,grade=478*237)[name]
        if name!='grade':
            audit=v['audit']
            assert audit['draws']==len(audit['ids'])==audit['indexed']
            assert audit['words']==27*audit['tri']==9*sum(a['cells'][i]['corners'] for i in audit['ids'])
        for tag,i,l in [('A0B1',0,1),('A0A2',0,2),('B1A2',1,2)]:
            diff=v['diffs'][tag]
            assert (v['hashes'][i]==v['hashes'][l])==(diff['count']==0)
            assert diff['over1']<=diff['count']<=v['pixels']
    print(row['label'],{k:v['diffs']['A0B1']['count']for k,v in p.items()})
assert 25 in im['views'][1]['passes']['mirror']['audit']['ids']
print('PASS geometric hashes and image accounting. See image deltas separately.')
# Assert what was actually observed, including the two isolated mirror differences.
png=j('readback')
assert len(png)==3 and [r['cameraYawDeg'] for r in png]==[0,-70.18733,0]
assert png[2]['stepDistanceXZ']>.2 and max(r['stepDistanceXZ'] for r in png[:2])<.001
for row,proof in zip(im['views'],png,strict=True):
    assert row['steps']==6 and (row['label'],row['serial'])==(proof['label'],proof['serial'])
    assert proof['rgbaSHA256']==row['passes']['grade']['hashes'][:2]
    for name,v in row['passes'].items():
        assert all(re.fullmatch('[0-9a-f]{64}',h)for h in v['hashes'])
        out=v['envelope']
        assert out['pixels']<=min(v['diffs'][key]['count']for key in ['A0B1','B1A2'])
        assert out['max']<=min(v['diffs'][key]['max']for key in ['A0B1','B1A2'])
        if name!='mirror':
            assert len(set(v['hashes']))==1 and out['pixels']==0
        else:
            assert (out['pixels'],out['max'])==((2,1) if row['label']=='spawn' else (0,0))
            assert v['diffs']['A0B1']['max']==1
assert a['clockHashesValid'] is b['clockHashesValid'] is False
for record in (a,b):
    f=record['frames']
    hot=progress([z for z in record['span'] if f[5]['serial']<z[0]<=f[8]['serial']+1])
    assert hot['steps']==36 and hot['count']==6 and hot['simulationSec']==.6
    assert hot['rafSec']==(43.515 if record is a else 44.8149)
    assert record['turns']['sub']['sum']==21267568
print('PASS PNG receipts and same-step hot interval. Spawn mirror has 2 out-of-envelope pixels at 1/255.')
grid=j('boundary')
endpoints=grid['measuredPictureEndpoints']
assert endpoints['labels']==[r['label']for r in png]
assert endpoints['absoluteGridSteps10m']==[1,1] and endpoints['absoluteGridSteps16m']==[0,0]
for side,rows in grid['assumingUnobstructedInitialBoomOnly'].items():
    assert rows['inputs']==[r['x'] for r in data[side]['frames'][:9]]
    assert rows['absoluteGridSteps10m']==[0,1,0,0,0,0,1,0]
    assert rows['absoluteGridSteps16m']==[0]*8
assert max(max(x)for x in grid['offsetErrorAt0And245Metres'])<.001
print('PASS observed grid endpoints and conditional estimates, no timing attribution.')
