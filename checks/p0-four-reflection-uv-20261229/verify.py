"""Validate the sanitized result. Optionally cross-check the archived public census."""
from pathlib import Path
import hashlib
import json
import sys

assert __debug__
r = json.loads(Path(__file__).with_name('uv.json').read_bytes())
assert r['pin'] == '63de75b59f15aaf1cebbc80daa60313360e010ab'
assert r['archive'] == '00e3a2f9ed78a10f387011e0556c06cbc0a4ea07'
assert not r['candidate'] and r['hardware'] == r['pixels'] == 'NOT RUN'
assert r['simulationSec'] == r['browserLaunches'] == r['certifiedSavedCalls'] == 0
assert r['reflection'] == dict(W=768, H=480, nt=96, pad=3, top=480,
                               linear=True, mipmaps=False, clamp=True)
assert r['geometry']['baseTriangles'] == 10 and r['geometry']['channelTriangles'] == 3040
a = r['rows']
assert [x['x'] for x in a] == [0, -75, 115, 288]
assert [x['counts']['mirror'][0] for x in a] == [2250, 1967, 1631, 2679]
assert [x['geometric'] for x in a] == [144, 104, 1, 3]
assert [x['rigidScreen'] for x in a] == [79, 67, 0, 0]
assert [x['withoutWave'] for x in a] == [319, 311, 10, 3]
assert [x['kept'] for x in a] == [[7, 0], [5, 0], [10, 1794], [9, 3040]]
for x in a:
    assert x['frame'] == sum(v[0] for v in x['counts'].values()) + 1
    assert x['counts']['mainShadow'][0] == 178 and x['counts']['mirrorShadow'] == [0, 0]
    assert x['geometric'] == x['rigidScreen'] + x['instanced'] + x['other']
    assert 0 <= x['geometric'] <= x['withoutWave'] <= x['counts']['mirror'][0]
    v = x['lower']
    assert len(v) == 96 and all(isinstance(i,int) and 0 <= i < 480 for i in v)
    assert min(v) == x['minRow'] and max(v) == x['maxRow']
    assert x['coveredTexels'] == sum((480-y)*8 for y in v)
    assert min(x['minDen'],x['minInv']) > .1
    assert 0 < x['maxU'] < .003 and 0 < x['maxV'] < .034
for key, value in r['totals'].items():
    assert value == sum(x['counts']['mirror'][0] if key == 'mirror' else x[key] for x in a)
assert r['totals'] == dict(frame=18152, mirror=8527, geometric=252, rigidScreen=146,
                          instanced=24, other=82, withoutWave=643)
if len(sys.argv)>1:
    data = Path(sys.argv[1]).read_bytes()
    assert hashlib.sha256(data).hexdigest() == r['surveyHash']
    c = json.loads(data)
    assert c['environment']['web'] == r['web']
    assert c['environment']['size'] == [r['original']['width'], r['original']['height']]
    for k in ('steps','advanceSec','wallSec'):
        assert c['advance'][k] == r['original'][k]
    for x, ref in zip(a,c['records'],strict=True):
        assert ref['x'] == x['x'] and ref['draw'] == x['frame']
        for lane in ('main','mirror','mainShadow'):
            assert x['counts'][lane] == [ref['lanes'][lane]['total'][c['viewFields'].index(k)]
                                          for k in ('calls','tri')]
print('HOLD | 8527 mirror calls | geometric screen 252 | opaque box screen 146 | certified savings 0')
