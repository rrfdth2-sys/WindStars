"""Compare the two offline batches, independent Blender reopens and masked inputs."""
import hashlib, json, os, sys
from pathlib import Path

if not __debug__:
    raise RuntimeError('Assertions required')

def load(home,name):
    p=home/name
    assert p.is_file() and p.resolve()==p
    return json.loads(p.read_bytes())

def batch(home,tag):
    assert home.is_absolute() and home.resolve(strict=True)==home and tag.isascii() and tag.isalnum()
    cfg,g,h,r=[load(home,p) for p in ['east-parameters.json','east-geometry.json','east-build.json',tag+'/reopen.json']]
    for p,key in [('east-geometry.json','geometrySHA256'),('east-site.json','surveySHA256'),('east-labels.png','atlasSHA256')]:
        assert hashlib.sha256((home/p).read_bytes()).hexdigest()==h[key]
    assert r['geometrySHA256']==h['geometrySHA256'] and r['surveySHA256']==h['surveySHA256']
    assert hashlib.sha256((home/tag/'WindStars-East-Walk.blend').read_bytes()).hexdigest()==r['sha256']
    assert r['linkedAcrossSites'] and r['sharedAtlasPacked']
    assert all(v['disconnected']==0 and v['tipAligned'] for v in r['checks'])
    assert len(r['checks'])==4 and sum(v['groundRays'] for v in r['checks'])==72
    assert not h['addedColliders'] and not h['lights'] and not h['appliedToOfficialMap']
    for key,name in zip(h['originalRecipeBytesSHA256'],cfg['originalRecipes'],strict=True):
        assert hashlib.sha256((home/(name+'.json')).read_bytes()).hexdigest()==key
    index={(q['site'],q['lod'],q['id']):q for q in g['items']}
    assert len(index)==len(g['items'])
    return (cfg,g,h,r,index)

root=Path(os.environ['WS_JOB'])
a,b,c=sys.argv[1:]
p0,g0,h0,r0,i0=batch(root,a)
p1,g1,h1,r1,i1=batch(Path(b),c)
assert g0['anchors']==g1['anchors'] and g0['geometry']==g1['geometry'] and g0['materials']==g1['materials']
assert h0['originalRecipeBytesSHA256']==h1['originalRecipeBytesSHA256']
assert h0['surveySHA256']==h1['surveySHA256'] and h0['atlasSHA256']!=h1['atlasSHA256']
assert i0.keys()==i1.keys()
fixed=[k for k in i0 if k[2].startswith(('foot.','rest.','socket'))]
assert fixed and all(i0[k]==i1[k] for k in fixed)
changes=[]
for old,new in zip(p0['sites'],p1['sites'],strict=True):
    site=old['key']
    assert old==dict(new,postM=old['postM'],paint=old['paint'])
    delta=new['postM']-old['postM']
    assert abs(delta)>.01 and old['paint']!=new['paint']
    for lod in ['near','far']:
        k=(site,lod,'arrow')
        orig=i0[k]['local'].copy()
        orig[13]+=delta
        assert max(abs(x-y) for x,y in zip(orig,i1[k]['local'],strict=True))<1e-8
        assert i1[(site,lod,'panel')]['paint']==new['paint']
    changes.append(dict(site=site,postBeforeM=old['postM'],postAfterM=new['postM'],
      paintBefore=old['paint'],paintAfter=new['paint'],verifiedShiftM=round(delta,6)))
report=dict(baselineConfigSHA256=h0['configSHA256'],variantConfigSHA256=h1['configSHA256'],
   variantGeometrySHA256=h1['geometrySHA256'],variantBlendSHA256=r1['sha256'],changes=changes,
   nativeRecipesUnchanged=True,anchorsUnchanged=True,sharedGeometryUnchanged=True,atlasRebuilt=True,
   independentReopens=2,matchedIDs=len(i0),fixedSupportAndSeatParts=len(fixed),lodsPerSite=2,
   appliedToOfficialMap=False,productionApproval=False,device='NOT RUN')
print(json.dumps(report,indent=2))
