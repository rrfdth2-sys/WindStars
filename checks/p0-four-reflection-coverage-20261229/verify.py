"""Check summary consistency. Optional argument: published 00e3a2f9 census.json."""
from pathlib import Path
import json,hashlib,sys
assert __debug__
r=json.loads(Path(__file__).with_name('coverage.json').read_bytes())
assert r['pin']=='63de75b59f15aaf1cebbc80daa60313360e010ab'
assert r['archive']=='00e3a2f9ed78a10f387011e0556c06cbc0a4ea07'
assert r['geometry']['baseTriangles']==10 and r['geometry']['channelTriangles']==3040
assert r['geometry']['vertices']==1889 and r['terrainMeshes']==223
assert not r['candidate'] and r['certifiedSkips']==r['browserLaunches']==r['simulationSec']==0
assert r['hardware']==r['pixels']=='NOT RUN'
a=r['rows']
assert [x['x']for x in a]==[0,-75,115,288]
assert [x['counts']['mirror'][0]for x in a]==[2250,1967,1631,2679]
assert [x['counts']['main'][0]for x in a]==[2423,2100,1711,2675]
assert [x['probes']['clear']for x in a]==[159,186,173,10]
for x in a:
    q=x['probes'];c=x['counts'];t=x['cut']
    assert c['mainShadow']==[178,675594]and c['mirrorShadow']==[0,0]
    assert x['frame']==sum(v[0]for v in c.values())+1
    assert 0<q['clear']<=q['wet']<=q['tested']==1800
    assert 0<t['base']<=10 and 0<=t['tributary']<=3040
assert not a[-1]['origin']and a[-1]['probes']['outer']==10 and a[-1]['probes']['extent'][2]<48
assert r['totals']==dict(frame=sum(x['frame']for x in a),mirror=sum(x['counts']['mirror'][0]for x in a),
  probes=sum(x['probes']['tested']for x in a),clear=sum(x['probes']['clear']for x in a),terrain=sum(x['matchedTerrain']for x in a))
assert sum(x['probes']['wet']for x in a)==572
if len(sys.argv)>1:
    data=Path(sys.argv[1]).read_bytes()
    assert hashlib.sha256(data).hexdigest()==r['surveyHash']
    b=json.loads(data)
    assert b['environment']['web']==r['web']and len(b['advance']['intervals'])==14
    for k in ['steps','advanceSec','wallSec']:assert r['original'][k]==b['advance'][k]
    for x,y in zip(a,b['records'],strict=True):
        assert x['x']==y['x']and x['frame']==y['draw']
        for name in ('main','mirror','mainShadow'):
            w=dict(zip(b['viewFields'],y['lanes'][name]['total'],strict=True))
            assert [w['calls'],w['tri']]==x['counts'][name]
print('PASS / HOLD / 0 certified pass skips / no runtime edits')
