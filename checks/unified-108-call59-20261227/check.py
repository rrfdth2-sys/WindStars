"""Read-only receipt check. Optionally supply the pinned M02-59 checks/m02-59-call directory."""
import csv, hashlib, json, math, re, sys
from pathlib import Path
if not __debug__:
    raise SystemExit('run without -O')
R=Path(__file__).resolve().parent
def read(k):return (R/k).read_bytes()
def get(k):return json.loads(read(k+'.json'))
def digest(b):return hashlib.sha256(b).hexdigest()
def oid(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def rows(data):return list(csv.DictReader(data.decode().splitlines(),delimiter='\t'))
base='7310308a10c8249d77dec1e48e71d0f444754ebd'
donor='65a911a616959c96a37511c562692bf3d43236ae'
b,a,s,w,refs=map(get,('build','audit','silver','web','upstream'))
n,l,i,r=a['native'],a['leave'],a['idle'],a['reverse']
f,c,z=n['full'],n['control'],n['brake']
assert len(refs)==27 and {t['ref'] for t in refs}=={base,donor}
files={Path(t['path']).name:t['blob'] for t in refs if t['ref']==donor}
st,lk=map(read,('station.patch','lock.patch'))
assert oid(st)==files['station.patch']=='1e07661da6daef9e4b9a4a3078492704e7837fe6'
assert [digest(x) for x in (st,lk,st+lk)]==[b['patch'],b['lockPatch'],b['delta']]
changes=b['sourceDiff']
assert re.findall('^--- a/(.+)$',(st+lk).decode(),re.M)==sorted(changes) and len(changes)==5
for sign,j in [('-',0),('+',1)]:
    lines=[v[1:].strip().rstrip(',') for v in lk.decode().splitlines() if v.startswith(sign) and not v.startswith(sign*3)]
    assert len(lines)==len(b['locked'])==3
    assert json.loads('{'+','.join(lines)+'}')=={k:changes[k][j] for k in b['locked']}
assert b['tsc'] and b['status']=='PASS' and b['sourceFiles']==854 and b['unmodified']==849
assert [b[k] for k in ['files','runtime','static','uiBytes','lockEntries','flags','effective']]==[101,17,70,435,73,38,55]
assert len(b['observed']['flags'])==38 and len(b['observed']['effective'])==55
assert sorted(b['contentDiff'])==['assets/index.js','assets/m02-dual-entry.js','assets/m02-jade-mirror-entry.js']
assert r['tsc'] and r['unmodified']==854 and r['sameRuntime']==120 and r['current120']==b['baseline120']
assert r['source']==b['baseSource']==c['source'] and r['web']==b['reference']==c['web']
assert not r['sourceDiff'] and not r['contentDiff'] and r['unchanged103'] and r['untouched108']
assert r['rejected']==['missing-style','old-entry'] and r['wrongDirectionsRefused']==2
for q in (r,b):assert q['verified']=='OK 101 '+q['web']
def guard(g,count,origin):
    assert g['samples']==g['ticks']==g['solves']==count and g['legacy']==6
    assert [g['source'],g['web']]==[origin['source'],origin['web']]
    assert not g['revoked83'] and not g['failed85'] and g['minActive']==106 and g['peakActive']<7784
    assert g['guard']==dict(active=g['changes'][-1][1],bufferCount=2,vehicles=5,lifts=2,fallbacks=0)
    assert sum(g['windows'].values())==g['streamCalls'] and sum(g['remoteWindows'].values())==g['remote']
    assert g['finalCount']==g['changes'][-1][2]==9 and g['changes'][0][0]==1
    assert all(9<=int(k)<=18 for k in g['windows'])
    assert all(u[0]<v[0] for u,v in zip(g['changes'],g['changes'][1:]))
    assert all(1<=step<=count and 106<=num<=g['peakActive'] and 9<=area<=18 for step,num,area,*_ in g['changes'])
    assert sum(q[3] is None for q in g['streams'])==g['release']
    for _,x,y,tx,ty,size,num in g['streams']:
        centers=[(x,y)] if tx is None else [(x,y),(tx,ty)]
        assert size==len({(u+dx,v+dy) for u,v in centers for dx in (-1,0,1) for dy in (-1,0,1)})
        assert 106<=num<=g['peakActive']
for record,count,origin in [(c,296,r),(f,2219,b),(z,621,b),(l['base'],871,r),(l['candidate'],871,b),(i['base'],689,r),(i['candidate'],689,b)]:
    guard(record,count,origin)
assert not c['originalOffer'] and c['walk']==f['approach']['length']==z['approach']['length'] and f['approach']['steps']==280
assert f['origin']==3.6 and f['steps']==1833 and f['maxStep']<.051667 and f['maxShell']<.000005 and not f['maxModel']
assert f['duplicates']==25 and len(f['refused'])==9 and f['other']==z['other'] and all(q[-2:]==[0,0] for q in f['other'])
assert f['remote']==3719 and f['release']==5 and f['peakActive']==339
assert [e['n'] for e in f['events']]==[6,286,2119,2163,2203,2219]
assert [e['n'] for e in z['events']]==[6,286,420,448,587,621]
assert not any(e['canBoard'] for e in z['events'])
assert f['events'][2]['canBoard'] and f['events'][3]['mounted'] and f['events'][4]['grounded'] and not f['events'][4]['mounted']
assert z['obstacleAt']-z['stop']>5.27 and z['release']==7
assert abs(n['curve']['travelM']-(f['end']-f['origin']))<1e-8 and n['curve']['independent']['edges']==14
assert l['grounded']==865 and [l['braking'],l['halt']]==[245,284] and l['confirmed']['arm']=='brake'
assert l['confirmed']['s']==l['haltAt'] and not l['confirmed']['v'] and '15' in l['candidate']['windows']
assert l['outside72']==[1,1] and l['returned240']==[4,240]
assert not i['base']['remote'] and not i['candidate']['remote']
for step0,step1,pair in zip(i['baseSteps'],i['candidateSteps'],[(4,240),(2,2),(2,120)],strict=True):
    assert (step0['indexes'],step1['indexes'])==pair and step0['active']==step1['active']
    assert step0['drift']==step1['drift']<.000003
    if step1['name']!='outside':
        q=step1['inUI']['intersectionsWithShape']
        assert step1['offers']==step1['indexes']==q['withinStand']==q['rebuilds']==step1['steps']
        assert q['calls']==step1['steps']*3
assert s['stepsEach']==s['solvesEach']==1680 and s['activeRange']==[106,106] and s['buffers']==2
assert not s['fallbacks'] and not s['changedFields'] and not s['historical103Differences']
assert s['walking']==s['grounded']==804 and s['motionLive']==782 and s['cabinLive']==92
assert [x['source'] for x in s['sources']]==[r['source'],b['source']]
for k in ['input','trace','coachTrace','allButTiming']:assert s['sources'][0][k]==s['sources'][1][k]
for row in s['samples']:
    m=row['perf']['motion']
    assert row['active']==106 and not m['revokes'] and not m['refused'] and not row['perf']['cabin']['failure']
t=a['closed']
assert t['originals']==6 and t['candidateKeys']==2 and not t['legacyOverwrites'] and not t['deletions']
assert w['source']==b['source'] and w['web']==b['web'] and w['checkpoint']==f['checkpoint']==z['checkpoint']
assert w['status']=='PASS' and not w['errors'] and w['fresh'] and w['environment']['offline']
assert w['touches']==[[132,name,'call',True,'touch'] for name in ['pointerdown','pointerup','click']]
assert digest(read('web.tsv'))==w['trace'] and w['short']['peakError']<.000009
touch=rows(read('web.tsv'))
assert len(touch)==w['frames']==63 and 6*len(touch)==w['steps']==w['solves']==378
for frame,y in enumerate(touch,2):
    step=frame*6+12
    assert int(y['frame'])==frame and int(y['step'])==step and y['fixed']==y['solves']=='6'
    assert y['phase']=='walk' and y['flags']==('100011' if step<=132 else '000011')
    assert int(y['tick'])==max(0,step-132) and 106<=int(y['active'])<7784
assert sum(float(y['v'])>0 for y in touch)==w['short']['moving']==43
print('PASS receipt, native, guard, silver, short touch, rollback. HOLD station idle index cost and release.')
if len(sys.argv)>1:
    d=Path(sys.argv[1])
    for name,blob in files.items():assert oid((d/name).read_bytes())==blob,name
    chunks=[(d/('motion-%d.tsv'%k)).read_bytes().splitlines(keepends=True) for k in [1,2,3]]
    data=b''.join(chunks[0]+chunks[1][1:]+chunks[2][1:])
    assert digest(data)==f['trace'] and digest((d/'transfer.tsv').read_bytes())==f['poses']
    before=(d/'before.tsv').read_bytes()
    assert digest(before)==c['trace'] and digest((d/'brake.tsv').read_bytes())==z['trace']
    batch=rows(before)
    assert [int(q['step']) for q in batch]==list(range(7,297))
    ground=batch[:280]
    assert all(v['leg']=='5' and v['panel']==v['callPanel']==v['busy']=='0' for v in batch[280:])
    assert len(ground)==280 and all(v['grounded']=='1' and all(v[k]=='0' for k in ['wet','air','busy','overlap']) for v in ground)
    for route,g in [(data,f),((d/'brake.tsv').read_bytes(),z)]:
        table=rows(route)
        assert len(table)==g['steps']
        prev=g['origin']
        for step,q in enumerate(table,287):
            _,ac,size,call,busy=next(p for p in reversed(g['changes']) if p[0]<=step)
            assert [int(q[k]) for k in ['step','active','chunks','calling']]==[step,ac,size,call] and not busy
            assert int(q['board'])==(step==2119) and 0<=float(q['s'])-prev<=.051667
            prev=float(q['s'])
    train=rows(data)
    assert train[-2]['s']==train[-1]['s'] and train[-2]['v']==train[-1]['v']=='0'
    assert train[-1]['arm']=='brake' and train[-1]['board']=='1' and train[-2]['board']=='0'
    count=0
    for y in touch:
        if int(y['tick'])==0:continue
        q=train[int(y['tick'])-1]
        for k in ['s','v','legs','travel']:assert float(y[k])==float(q[k])
        assert math.dist([float(y[k]) for k in 'xyz'],[float(q[k]) for k in 'xyz'])<.000009
        count+=1
    assert count==w['short']['compared']==44
    print('PASS donor blob identities, station tables and 44 matched touch samples.')
