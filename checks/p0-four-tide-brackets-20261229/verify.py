"""Recompute the published checks without the private world. Python 3.10+."""
import json,statistics,hashlib,math
from pathlib import Path
assert __debug__
root=Path(__file__).resolve().parent
def sha(file):return hashlib.sha256((root/file).read_bytes()).hexdigest()
def get(s):return json.loads((root/(s+'.json')).read_text())
files=set()
for line in (root/'SHA256SUMS').read_text().splitlines():
    h,name=line.split('  ')
    assert Path(name).name==name and name not in files and sha(name)==h,name
    files.add(name)
assert files==set('README.zh-CN.md SOURCE.zh-CN.md fixture.mjs fixture.json build.py identity.py candidate.patch on.json off.json reverse.json native.json native.mjs precision.mjs precision.json slot.json verify.py'.split())
on,off,rev,fixture,native,extra,slot=map(get,['on','off','reverse','fixture','native','precision','slot'])
delta=sha('candidate.patch')
paths=['src/cartography/p0-tide-forms.ts','src/cartography/rail-lift-view.ts','tools/m04-69.mjs']
patch=(root/'candidate.patch').read_text()
assert sorted(l[6:] for l in patch.splitlines() if l.startswith('+++ b/'))==paths
assert 'VITE_WS_PRIVATE_P0_TIDE_FORMS' in patch
assert fixture['base']==native['base']=='63de75b59f15aaf1cebbc80daa60313360e010ab'
for i,k in enumerate([on,off,rev]):
    assert k['mode']==['on','off','reverse'][i] and k['base']==fixture['base']
    assert k['edits']==paths and k['patch']==delta==native['patch']
    assert k['storage']==30 and k['reject']==6 and k['assets']==70 and k['types']
    assert k['webFiles']==101 and k['reachable']==29 and k['verify']=='OK 101 '+k['web']
    assert k['identicalWeb']==(i!=0) and k['observed']==on['observed'] and k['runtime']==on['runtime']
    assert k['pins']==[85,85,83][i] and k['flags']==[41,40,40][i]
assert off['web']==rev['web']==fixture['web']==on['oldWeb'] and off['launcher']==rev['launcher']
assert on['source']==off['source']==native['source']==extra['source'] and rev['source']==fixture['tree']
assert fixture['members']==172 and fixture['bracketAndTab']==144 and fixture['sleeve']==28
assert fixture['entries']==native['colliderInputs']==325 and fixture['movingAtMid']==8
assert native['states']==5 and native['contacts']==356 and native['callbacks']==213
assert native['geometry']['vertices']==4128 and native['geometry']['faceIndices']==6192
assert native['geometry']['maxWorldM']<.000002 and native['geometry']['bytes']==144480
assert native['released']==2 and len(native['changes'])==14
assert len(extra['views'])==4 and max(q['maxXYpx'] for q in extra['views'])<.0000032
assert all(q['points']==4128 and q['maxNormal']<1e-12 for q in extra['views'])
assert [q['touch'] for q in extra['relations']]==[72,0] and not any(q['alignedFacePairs'] for q in extra['relations'])
assert len(extra['yard'])==len(native['stock'])==8
for i,r in enumerate(fixture['poses']):
    assert r['input']==[0,-75,115,288][i] and r['mainShadow']==r['mirrorShadow']==0
    assert r['total']==[4852,4246,3521,5533][i]
    for j,k in enumerate(['mirror','main']):
        z=r[k];a=native['stock'][i*2+j];y=extra['yard'][i*2+j]
        assert a['x']==y['x']==r['input'] and a['eye']==y['eye']==k
        assert a['count']==z['eligible'] and a['calls']==z['projected'] and a['merged']==z['full']
        assert a['count']-a['calls']==z['delta']==(170 if i<2 else 0)
        assert y['checked']==208 and z['sills']+z['pierBases']==y['draw']
        if i<2:assert (z['tide'],z['transfer'])==(407,401)
assert [sum(v[key] for v in native['probes']) for key in ['n','full','partial','out','packedViews']]==[144,48,60,36,48]
assert all(v['total']-v['calls']==170*v['packedViews'] for v in native['probes'])
assert slot['lock']=='busy' and not slot['queued'] and slot['launches']==0
for probe in native['native']['blocks']:
    rows,block=probe['rows'],probe['block']
    assert [r[0] for r in rows]==[0,1,1,0]*4 and block==80
    assert probe['items']==([688,348] if probe['x']==0 else [12,12])
    for what,k,scale in [('thread',1,1e3),('wall',2,1e6)]:
        a,b=([r[c]/block/scale for r in rows] for c in [k,k+2])
        med=statistics.median
        def p95(xs):return sorted(xs)[math.ceil(len(xs)*.95)-1]
        wins=sum(u>v for u,v in zip(a,b))
        print(f"x={probe['x']} {what} ms / two local views    median {med(a):.4f} -> {med(b):.4f}"
              f"    block P95 {p95(a):.4f} -> {p95(b):.4f}    faster {wins}/16")
print("Verified. HOLD/OFF. New browser A/B and hardware NOT RUN.")
