"""Recompute the published numbers using only this directory and three pinned prior records."""
from pathlib import Path
import base64,gzip,hashlib,json,statistics,sys
if not __debug__:raise RuntimeError('Verification requires assertions.')
here=Path(__file__).resolve().parent
prior=Path(sys.argv[1]) if len(sys.argv)>1 else here.parent/'p0-876-drybank-frame-cpu-20270101'
def load(name):
    return json.loads((here/name).read_bytes())
e=load('evidence.json')
c=e['contract']
r=load('routes.json')
cli=load('cli.json')
assert e['stock']['variant']=='D876-W01-S1' and e['stock']['members']==155 and e['unchanged']==156
assert e['stock']['stockWeb']==r['matched']==101 and r['byteIdentical']==99
assert [x['key'] for x in r['changed']]==['entry','three'] and len(set(r['denied']))==9
assert r['offlinePreserved'] and r['isolatedProfileExpression'] and r['isolatedExportExpression']
assert len(set(c['checks']))==len(c['checks'])==40 and c['receipts']==[True,True,False,False]
for key in ('stockOnStock','s1Rows','s1Summary'):assert cli[key]==0
for key in ('plainRejected','missingId','wrongWeb','brokenJson','changedAnalyzer'):assert cli[key]==1
assert cli['frameMismatch']==2 and cli['reported']==[[82,'frame-index']]
s=c['synthetic']
assert s['first']==s['baseFieldsAfterRemovingExtension']!=s['extended'] and s['frames']==198
assert cli['ordinaryGroups']==[['L0',True,78],['L-1',False,117]]
assert s['absent']==[[5,'frame-index']] and s['interrupted']==['partial-window']
def us(x):return round(1000*x)
for a in [s['firstSixSteps'],s['subsurface']]:
    assert len(a['fixedStepMs'])==a['fixed']
    assert sum(map(us,a['fixedStepMs']))+us(a['loopOtherMs'])==us(a['fixedWindowMs'])<=us(a['simMs'])+2
    assert (us(a['mirrorHookMs'])+us(a['views']['world']['hostMs'])+us(a['betweenMs'])+us(a['gradeHookMs'])
            ==us(a['renderWindowMs'])<=us(a['renderMs'])+2)
    for v in a['views'].values():
        if v is None:continue
        assert sum(us(v[k])for k in ['matrixMs','projectMs','finishSortMs','shadowCallMs','otherMs'])==us(v['hostMs'])
        assert 0<=v['shadowDraws']<=v['draws'] and 0<=v['shadowTriangles']<=v['triangles']
    assert a['gpuMs'] is a['longtaskOverlapMs'] is a['gcOverlapMs'] is None
z=c['sizes']
assert z['normalBytes']-z['baseBytes']==z['addBytes'] and z['stressBytes']<z['maxBytes']==8388608
priorHashes={
 'initial':'3249ec57e7d0d474d1abfdc9ebb0a76ecddb99e4624adfd730c1190fc278b08a',
 'A1':'230ebc646e034e074da2e4c4b012e631c53ecb50353dec4ed79e6300c3cc8baa',
 'A3':'febd5676422eced40be164cda78e2af819d8aadbbf6c2fd996c52e3869a7bcd8'}
arrival=[]
for key,digest in priorHashes.items():
    data=gzip.decompress(base64.b64decode((prior/(key+'.gz.b64')).read_bytes()))
    assert hashlib.sha256(data).hexdigest()==digest
    d=json.loads(data)
    assert d['manifest']=='574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
    assert d['mode']==('profile' if key=='initial' else 'A')
    if key!='initial':assert d['install']['enabled'] is False
    assert [i for i,x in enumerate(d['frames']) if x['label']=='travel']==[27]
    row=d['frames'][27]
    assert row['steps']==88 and row['layer']=='L-1' and row['quality']==2 and row['resolution']==1
    [(cpu,wall)]=[(cpu,wall) for label,cpu,wall in row['profile'] if label=='grass']
    arrival.append(dict(archive=key,index=27,cumulativeSteps=row['steps'],layer=row['layer'],groundThreadMs=cpu,
                        groundWallMs=wall,callbackWallMs=row['ms'],sharePercent=round(wall*100/row['ms'],2)))
    if key!='A1':continue
    hist=c['historical']
    assert hist['sha']==digest and hist['perStepEdges'] is None and hist['errors']==hist['maxComponentErrorUs']==0
    groups={}
    residual=[]
    for t in d['frames'][1:]:
        g=groups.setdefault(t['layer'],dict(frames=0,views=0,fixedWindowUs=0,groundUs=0,
                                             matrixUs=0,projectUs=0,finishSortUs=0,shadowUs=0))
        g['frames']+=1
        w={name:us(wall)for name,_,wall in t['profile']}
        assert len(w)==len(t['profile'])
        residual.append(abs(sum(w.values())-us(t['ms'])))
        g['fixedWindowUs']+=w['fixed']
        g['groundUs']+=w['grass']
        for name in ['main','mirror','grade']:
            if name+'-enter' not in w:continue
            g['views']+=1
            for tag,out in [('matrix','matrixUs'),('project','projectUs'),('sort','finishSortUs'),('shadow','shadowUs')]:
                g[out]+=w[name+'-'+tag]
    assert groups==hist['perLayer'] and max(residual)==hist['maxWallClosureUs']==4
    for k in ('frames','views'):assert sum(g[k]for g in groups.values())==hist[k]
bench=[]
assert len(c['bench'])==4
for group,reads,name in zip(c['bench'],[0,36,29,42],['standby','mirror3','noMirror3','mirror6']):
    assert group['n']==2048 and ''.join(x['arm']for x in group['blocks'])=='ABBABAABBAABABBA'
    assert (0 if not group['active'] else 9+(6 if group['delta']==50 else 12)+7*(2+int(group['above'])))==reads
    def blocks(arm):
        values=[]
        for b in group['blocks']:
            if b['arm']!=arm:continue
            assert b['clocksPerCall']==(0 if arm=='A' else reads) and b['ns']>0
            values.append(b['ns']/1000/group['n'])
        assert len(values)==8
        return values
    a,b=blocks('A'),blocks('B')
    x,y=map(statistics.median,(a,b))
    bench.append(dict(fixture=name,extraReads=reads,stockUs=round(x,3),probeUs=round(y,3),
                      deltaUs=round(y-x,3),maxStockBlockUs=round(max(a),3),maxProbeBlockUs=round(max(b),3)))
print(json.dumps(dict(scope='Offline only. Prior CPU fixture, synthetic clock contract and per-call block means only.',
                      changedResponseBytes=sum(x['bytesAfter']-x['bytesBefore'] for x in r['changed']),
                      syntheticExtraBytesPerFrame=round(z['addBytes']/s['frames'],2),benchMedians=bench,
                      historicalFirstTravel=arrival,checkedActive=hist['frames'],checkedViews=hist['views'],
                      maxPriorWallClosureUs=hist['maxWallClosureUs']),indent=1))
