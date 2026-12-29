"""Offline validation of published totals. Python 3.10 or newer."""
from pathlib import Path
from hashlib import sha256
import json
assert __debug__
base=Path(__file__).resolve().parent
items=set()
for line in (base/'SHA256SUMS').read_text().splitlines():
    h,n=line.split('  ')
    assert Path(n).name==n and n not in items and h==sha256((base/n).read_bytes()).hexdigest()
    items.add(n)
assert items=={'audit.mjs','audit.json','README.zh-CN.md','verify.py','slot.py','slot.json'}
s=json.loads((base/'slot.json').read_text())
assert s['lock']=='busy' and s['launches']==0 and not s['queued']
d=json.loads((base/'audit.json').read_text())
b,g,p=d['basis'],d['geometry'],d['pool']
assert b['base']=='63de75b59f15aaf1cebbc80daa60313360e010ab' and b['three']=='180'
assert b['sourceFiles']==857 and b['originalMatches']==4*b['sourceLeaves']==25756
assert len(b['chosen'])==24 and b['capsHeld']==22
assert b['checked']==dict(whole=6439,target=4026,triangles=48328,vertices=32216)
assert d['s43']==dict(all=993,sharedObject=0,sharedGeometry=0,sharedMaterial=0)
assert sum(g['byMaterial'])==b['eligible']==g['heads']+g['other']==4026
assert len(g['byMaterial'])==g['materials']==48
assert g['other']==p['nonHeadsStored']==2758 and p['mixed']==g['unpooledNonHeads']==0
assert p['groups']==46 and p['stored']==4022 and p['unpooled']==p['looseHeads']==4
assert g['nonHeadMaterialCount']==27 and g['nonHeadColors']==4
assert g['all']['world']['repeated']==0 and g['eight']==4024 and g['twelve']==2
assert g['positionRoundTrip']==dict(goodSets=187,reversible=551,withGap=0)
assert g['nonHeads']['relative']['repeated']==364 and g['nonHeadRelativeColor']['repeated']==374
assert [(v['width'],v['members']-v['clusters'],v['objectDelta']) for v in g['nonHeadSpatial']]==[
    (4,140,140),(8,214,214),(16,316,316),(None,364,364)]
views=d['stock']
assert [q['input'] for q in views]==[0,-75,115,288]
assert [q['frameCalls'] for q in views]==[4852,4246,3521,5533]
assert all(q['mainShadow']==q['mirrorShadow']==0 for q in views)
assert all(q['main']==q['mirror']==0 for q in views[:3])
last=views[-1]
for k,visible,nonhead,tri in [('mirror',3292,2276,39520),('main',3238,2241,38872)]:
    z=last[k]
    assert (z['pieces'],z['nonHeads'],z['triangles'])==(visible,nonhead,tri)
    assert z['calls']==49 and z['pooledCalls']==45 and z['masked']==visible-4
    assert z['nonHeadCalls']==z['nonHeadFloor']==27 and z['colors']==4 and z['split8']==163
assert d['stockMatches']==dict(matches=98,indices=234888,views=12)
assert d['syntheticIndices']==4086672
for view,dist,baseline,split in zip(d['synthetic'],[8,200],[206,543],[1503,3635],strict=True):
    t=view['totals'];a=view['callsByRoot']
    assert view['metres']==dist and view['poses']==len(a)==24
    assert [sum(col) for col in zip(*a)]==[t['nonHeads'],baseline,split]
    assert t['nonHeadFloor']==t['nonHeadCalls']==baseline and t['split8']==split
    assert all(s>=b for _,b,s in a)
print('Indirect geometry counts validated. Same-material additional non-head draw savings: 0.')
print('HOLD. No game change. New Web A/B and hardware NOT RUN.')
