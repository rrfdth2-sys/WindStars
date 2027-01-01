"""Independent archive checks. Python 3, no dependencies, assets or network required."""
import re,base64,csv,gzip,hashlib,io,json,statistics,sys
from pathlib import Path
if not __debug__:raise RuntimeError("run with assertions enabled")
R=Path(__file__).resolve().parent
sha=lambda s:hashlib.sha256(s).hexdigest()
J=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
dump=lambda x:json.dumps(x,ensure_ascii=False,indent=2)+'\n'
write=len(sys.argv)==3 and sys.argv[1]=='--archive'
assert write or len(sys.argv)==1
routes=['a1','b1','a2']
turn=['b2','a3','b3']
keys=['generation','fault','released-generate','released-fault','fresh-generate','rawA1']+routes+turn
raw={}
for dest,chunk in [('raw',keys[:6]),('routes',routes),('turn',turn)]:
    archive=R/(dest+'.json.gz.b64')
    if write:
        folder=Path(sys.argv[2])
        assert folder.resolve()!=R
        payload={k:(folder/(k+'.json')).read_text() for k in chunk}
        archive.write_bytes(base64.encodebytes(gzip.compress(J(payload).encode(),compresslevel=9,mtime=0)))
    raw.update(json.loads(gzip.decompress(base64.decodebytes(archive.read_bytes()))))
assert list(raw)==keys
for v in raw.values():
    assert not any(prefix in v for prefix in ('/workspace','/home/','/mnt/','"rows":','"save":'))
    assert not re.search(r'libfile[_]\w+|BEGIN\s+[^\n]*PRIVATE',v)
receipts={k:{'sha256':sha(v.encode()),'bytes':len(v.encode())}for k,v in raw.items()}
rec={k:json.loads(v) for k,v in raw.items()}
build=json.loads((R/'build.json').read_text())
assert build['defaultOff'] and build['enabled'] and build['importsUnchanged'] and build['changedUndoRejected']
assert len(build['rejected'])==12 and build['digestCases']==25
assert build['original']==build['undo']!=build['candidate']
assert build['bytesAdded']==sum(q[1] for q in build['offsets'])==8846
assert build['delta']['freshRead']
ref=rec['released-generate']
assert ref['seal']==build['reference']['seal'] and ref['contract']==build['reference']['contract']
assert ref['tableBytes']==557 and ref['guideData']['stamp']['bytes']==4316556
assert ref['moduleSha']==build['original']
assert rec['generation']['guideData']['stamp']['key']!=ref['guideData']['stamp']['key']
assert rec['generation']['seal']!=ref['seal']
invariant=ref['guideData']
for name,o in rec.items():
    g=o['guideData']
    for k in ('records','negative','graphics','before','after'):assert g[k]==invariant[k],(name,k)
    assert len(g['records'])==6 and g['negative']==[0]
    assert [i for i,r in enumerate(g['records']) if r[1] is None]==[0]
    assert len(g['graphics'])==5 and all(not m['initial'] for m in g['graphics'])
    assert g['before']==g['after']==[25,479]
    if name not in ('generation','fault'):
        assert o['contract']==ref['contract'] and o['seal']==ref['seal']
fresh=rec['fresh-generate']
assert fresh['seenModule']==ref['seenModule'] and fresh['seal']==ref['seal']
assert fresh['guideData']['stamp']==ref['guideData']['stamp']
assert fresh['guideData']['calls']==ref['guideData']['calls']==268
host=json.loads((R/'host.json').read_text())
assert host['checkedOriginalQA'] and host['tags']==177 and host['differences']==[[7,'script','src'],[8,'link','href']]
assert host['receipt']==sha((R/'qa-trace.json').read_bytes())
audit=json.loads((R/'fresh-audit.json').read_text())
assert {**audit,'prepareMs':build['prepareMs']}==build
if write:
    for path,digest in [('released.json',ref['seal']),('fresh-dom/body.json',ref['seal']),
      ('DryBank-876.private-delta.json',audit['delta']['sha']),('fresh-dom/insertions.json',audit['delta']['sha'])]:
        assert sha((folder/path).read_bytes())==digest
drift=json.loads((R/'divergence.json').read_text())
assert drift['plan']==build['candidate'] and drift['seenModule']==rec['b1']['seenModule']
assert drift['before']==drift['after']==[25,479,1406]
assert len(drift['markers'])==5 and all(row[-2:]==[True,False] for row in drift['markers'])
outcomes={'intact':(268,0,5),'shift':(268,268,6),'noTriangles':(216,216,0),'disjoint':(216,216,0),'side':(220,220,0)}
assert set(outcomes)=={t['reason'] for t in drift['trials']}
for t in drift['trials']:
    x,y=t['old'],t['candidate']
    assert x['appearance']==y['appearance'] and x['recordHash']==y['recordHash'] and x['negative']==y['negative']
    assert (x['casts'],y['casts'],y['boards'])==outcomes[t['reason']]
    assert y['hit']==(t['reason']=='intact')==(x['recordHash']==drift['baseline'])
for k in ('fault','released-fault'):
    o=rec[k]
    assert len(o['reject'])==len(set(q[0] for q in o['reject']))==27
    assert all(q[1] for q in o['reject'])
    assert {v['kind'] for v in o['replayed']}=={'exact','geometry','identity','missing'}
    for trial in o['replayed']:
        x,y=trial['a'],trial['b']
        hit=trial['kind']=='exact'
        assert x['graphics']==y['graphics'] and x['calls']==268
        assert y['hit']==hit and y['calls']==(0 if hit else 268)
first=rec['a1']
assert [rec[k]['mode'] for k in routes+turn]==list('ABABAB')
for k in routes+turn+['rawA1']:
    o=rec[k];g=o['guideData'];b=o['mode']=='B';f=o['frames']
    assert o['moduleSha']==build['original'] and o['raw']==build['manifest'] and o['stock']==build['srcSha']
    if k!='rawA1':
        assert o['plan']==build['candidate' if b else 'original']
        assert o['deltaBytes']==(build['bytesAdded'] if b else 0)
    assert g['calls']==o['rayCount']==(0 if b else 268)
    assert bool(g.get('hit'))==b
    if b:assert 0<g['validation'][0]<g['creation'][0]
    assert o['loadedAtReady']==o['loadedAtEnd']==63 and o['probes']==(0 if k in turn else 1)
    for v in f:
        assert v['size']==[1280,720] and v['quality']==2 and v['resolution']==1
        assert v['bones']==65 and v['clips']==28 and v['vehicles']==5 and v['lifts']==2
        assert v['steps']==v['restored'] and v['buffers']==[True,True] and v['sealed']==7784 and v['active']>0
        assert v['receiver']==('safe' if v['steps'] else 'pre')
        assert sum(a[0] for a in v['passes'].values())==v['renderer']['calls']
        assert sum(a[1] for a in v['passes'].values())==v['renderer']['triangles']
    if k in turn:
        assert o['elapsed']>0 and len(f)==1 and not o['actions'] and f[0]['steps']==6
        assert f==rec['b2']['frames'],k
    else:
        assert len(f)==40 and f[-1]['steps']==235 and f[0]['steps']==0
        assert o['actions']==first['actions'] and f==first['frames'],k
f=first['frames']
def at(stage):return next(a for a in f if a['stage']==stage)
assert at('birth')['layer']=='L0' and not at('birth')['visible']
assert at('landing')['layer']=='L-1' and at('landing')['grounded']
assert all(s['world']==f[0]['world'] for s in f)
for s in f[2:]:
    assert s['layer']=='L-1'
    assert s['visible']==([0] if s['signs'] and s['d0']<19 else [])
    assert s['local']==(s['signs'] and s['d0']<10)
    assert (not s['route'] if s['local'] else s['route'].startswith('✧ '))
assert [s['stage'] for s in f if s['local'] and not s['passes']['main'][2]]==['east24','east25','east26','east27']
assert [at(k)['passes']['main'][2] for k in ['release','signsOff','signsOn']]==[2,0,2]
checkpoints=['birth','landing','east2','east3','east23','east24','east28','release','signsOff','signsOn']
columns=['stage','steps','layer','d0','signs','visible','local','route','grounded','colliders','active','queries']
path=[{**{c:at(k)[c] for c in columns},'boardMain':at(k)['passes']['main'][2]} for k in checkpoints]
rounded=lambda n:round(n,3)
def one(k):
    o=rec[k]
    t={e[0]:e[1:3] for e in o['labels']};g=o['guideData']
    p=[0]+[x[0] for x in o['pulse']]
    spans={'prepare':'guide','boot':'bootReturned','ready':'readyObserved'}
    m={'run':k,'mode':o['mode'],'steps':o['frames'][0]['steps'],'casts':g['calls']}
    for i,kind in enumerate(('Wall','Thread')):
        for name,end in spans.items():m[name+kind]=t[end][i]
        m['guide'+kind]=g['creation'][i]
        m['verify'+kind]=g.get('validation',[0,0])[i]
        m['probe'+kind]=rounded(t['guideProofEnd'][i]-t['guideEnd'][i])
        m['after'+kind]=rounded(t['readyObserved'][i]-t['guideEnd'][i])
        m['frame'+kind]=rounded(t['firstReturn'][i]-t['firstRAF'][i])
        if 'firstActive' in t:m['active'+kind]=rounded(t['firstActiveEnd'][i]-t['firstActive'][i])
    m['maxBeatGap']=rounded(max(b-a for a,b in zip(p,p[1:])))
    m['peakKiB']=o['maxRSSKiB'];m['clockGap']=o.get('elapsed')
    return m
series={k:one(k) for k in routes+turn}
def cross(names):
    result={}
    for key in ('prepareWall','guideWall','verifyWall','afterWall','readyWall','frameWall','guideThread','readyThread','frameThread','maxBeatGap'):
        a,b=[statistics.mean(series[k][key] for k in names if series[k]['mode']==mode)for mode in 'AB']
        result[key]={'A':rounded(a),'B':rounded(b),'AminusB':rounded(a-b),'savingPercent':rounded(100*(a-b)/a)if a else None}
    return result
summary={'decision':{'CPU list host':'PASS on these two short sets only','ship':'HOLD / OFF','GPU WebGL Windows Android':'NOT RUN'},
 'source':build['srcSha'],'web':build['manifest'],'contract':ref['contract'],'artifact':ref['seal'],'wallAndPanelBytes':ref['guideData']['stamp']['bytes'],
 'scope':'fresh processes, warm filesystem possible, main-module import to observed ready, milliseconds; AminusB positive means less work in B',
 'ABA_zeroStepThenRoute':cross(routes),'BAB_elapsedFirstFrameOnly':cross(turn),'path':path,
 'routeObservations':len(f),'routeSteps':f[-1]['steps'],'routeSimSeconds':rounded(f[-1]['steps']/60),
 'identicalFrames':sha(J(f).encode()),'inputSequence':first['actions'],
 'guardRejectCases':len(rec['released-fault']['reject']),'recordsHashed':invariant['records'],
 'receipts':receipts}
s=io.StringIO();writer=csv.DictWriter(s,fieldnames=list(series['a1']),lineterminator='\n')
writer.writeheader();writer.writerows(series.values())
for name,data in [('summary.json',dump(summary)),('timing.csv',s.getvalue())]:
    if write:(R/name).write_text(data)
    else:assert (R/name).read_bytes()==data.encode(),name
if not write:
    paths=(R/'SHA256SUMS').read_text().splitlines()
    for row in paths:
        seal,k=row.split('  ',1)
        assert Path(k).name==k and sha((R/k).read_bytes())==seal,k
    print('SHA-256 matched',len(paths),'files')
print('PASS in CPU-only DOM host: 3 generation traces, 2 rejection sets, 5 embedded cases, 1 pilot, 3 matched routes and 3 elapsed first frames')
print('HOLD for production, OFF by default. No device or WebGL timings.')
