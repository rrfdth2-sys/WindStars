"""Validate the two anonymous summaries. Optional argument: archived stock census.json."""
import hashlib,json,sys
from pathlib import Path
assert __debug__
d=Path(__file__).resolve().parent
a,s=[json.loads((d/(n+'.json')).read_bytes())for n in ('audit','source')]
assert s['pin']=='63de75b59f15aaf1cebbc80daa60313360e010ab'
assert a['web']==s['web']=='c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06'
assert [a[k]for k in ('members','stable','ordinary','moved','changedInAllLaterShadows')]==[1037,707,541,312,103]
assert a['originalTime']==dict(wallSec=123.6285,steps=84,advanceSec=1.4)
assert [r['x']for r in a['rows']]==[0,-75,115,288]
assert [r['calls']for r in a['rows']]==[[669,563,113],[525,450,113],[464,366,113],[273,264,113]]
assert [r['allStrict']for r in a['rows']]==[174,158,72,70]
assert [r['stableStrict']for r in a['rows']]==[92,86,6,34]
assert [r['largestConnected']for r in a['rows']]==[251,210,152,105]
for key in ('withoutStarsAndMarkers','withoutKnownMotion','stableConnected','ordinaryConnected'):
    assert [r[key]for r in a['rows']]==[182,182,146,105]
assert [r['maxSameShapeOutsideCave']for r in a['rows']]==[186,143,165,133]
assert a['ordinaryOctahedra']['evenIfShadowFree']==[272,229,115,5]
assert a['ordinaryOctahedraOutsideCave']['strict']==[0]*4
assert [a[n]['members']for n in ('rotatingStars','animatedMarkers','residualMixed')]==[60,7,87]
assert a['largestMixed']['moved']==67 and a['residualMixed']['moved']==0
for name in ('neon','amberArch'):
    src=s['subsets'][name]
    assert src['count']==sum(src['shapes'].values())==a[name]['members']
    assert src['geometries']==a[name]['geometries'] and a[name]['materials']==1
    assert a[name]['moved']==0
assert s['external']==dict(box=46,disc=16,glow=31)
assert sum(r['tested']for r in s['rows'])==1080
assert sum(v['streams']for v in s['subsets'].values())==6
assert sum(v['triangles']for v in s['subsets'].values())==7680
for j,(r,match)in enumerate(zip(a['rows'],s['rows'],strict=True)):
    assert r['x']==match['x'] and r['shadowWithObservedMotion']==103
    assert match['tested']==3*s['retained']==270
    assert match['calls']==a['cavernLamps']['calls'][j]==([90,90,0]if j<2 else[0,0,0])
    assert match['triangles']==([7680,7680,0]if j<2 else[0,0,0])
    for lane,count in enumerate(r['calls']):
        assert count-r['distinct'][lane]==(7 if j==3 and lane<2 else 0)
        def total(*names):return sum(a[n]['calls'][j][lane]for n in names)
        assert total('rotatingStars','animatedMarkers','residualMixed')==total('largestMixed')
        assert total('neon','amberArch')==match['calls'][lane]
    assert a['cavern']['byMaterial'][j]==(182 if j<2 else 0)
    for n in ('neon','amberArch','cavernLamps'):
        g=a[n]
        assert g['byMaterial'][j]==(2*(g['members']-g['materials'])if j<2 else 0)
        assert g['strict'][j]==(2*(g['members']-g['geometries'])if j<2 else 0)
if len(sys.argv)>1:
    data=Path(sys.argv[1]).read_bytes()
    assert hashlib.sha256(data).hexdigest()==a['record']
    b=json.loads(data)
    assert b['environment']['web']==s['web']
    assert len(b['advance']['intervals'])==14
    for k,v in a['originalTime'].items():assert b['advance'][k]==v
    for r,t in zip(a['rows'],b['records'],strict=True):
        assert r['x']==t['x']
        for j,k in enumerate(('main','mirror','mainShadow')):
            src=dict(zip(b['viewFields'],t['lanes'][k]['groups']['otherMesh'],strict=True))
            assert (r['calls'][j],r['triangles'][j])==(src['calls'],src['tri'])
print('PASS. Original submissions reconciled. No candidate or performance result.')
