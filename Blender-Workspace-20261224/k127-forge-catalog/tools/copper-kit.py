"""Internal packaging, using only reviewed tools and two newly generated samples.
Run from the isolated catalog checkout with the exact checked batches present.
"""
import hashlib
import json
import os
from pathlib import Path
import re
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

if not __debug__:
    raise RuntimeError('Assertions required')
os.umask(0o077)
root=Path(__file__).resolve(strict=True).parent.parent
assert root==Path.cwd()
jobs=root/'review-jobs'
assert jobs.resolve(strict=True)==jobs
def sha(b):
    return hashlib.sha256(b).hexdigest()

def get(p,limit=64000):
    assert p.resolve(strict=True)==p and p.is_file() and 0<p.stat().st_size<=limit
    return p.read_bytes()

def add(n,b):
    assert not Path(n).is_absolute() and '..' not in Path(n).parts and '\\' not in n
    assert n.casefold() not in {k.casefold() for k in payload}
    payload[n]=b

def text(n):
    b=get(root/n)
    assert b.decode() and not re.search(rb'/(?:home|workspace|Users)/|[a-z]:[\\/]+Users[\\/]|gh[pousr]_|libfile[-_]',b,re.I)
    add(n,b)

payload={}
for n in ('COPPER.md','tools/catalog.py','tools/catalog.json','tools/copper.py','tools/copper-edit.py',
          'tools/copper-glb.py','tools/copper-test.py','tools/copper-example.json','tools/copper-views.py',
          'tools/copper-examples.py','checks/catalog-copper-default.json','checks/catalog-copper-changed.json',
          'checks/catalog-copper-back.json','checks/catalog-copper-guards.json','checks/catalog-copper-views.json'):
    text(n)
for link in re.findall(rb'\]\(([^)]+)\)',payload['COPPER.md']):
    assert link.decode() in payload
lock=sha(payload['tools/catalog.json'])
assert f"LOCK = '{lock}'".encode() in payload['tools/catalog.py']
catalog=json.loads(payload['tools/catalog.json'])
assert not catalog['approved'] and catalog['scope']=='review-only'
copper,=[r for r in catalog['packages'] if r['id']=='copper']
assert all(sha(payload['tools/'+name])==h for name,h in copper['drivers'].items())
assert len(copper['upstream'])==6
for name,h in copper['upstream'].items():
    text('upstream/'+name)
    assert sha(payload['upstream/'+name])==h
guards=json.loads(payload['checks/catalog-copper-guards.json'])
assert guards['catalogSHA256']==lock and guards['archiveSHA256']==copper['sha256']
assert guards['count']==33 and guards['rollbackIdentical']==guards['modifiedOutputs']==4
assert guards['actualGLBImports']==guards['repeatExports']==12
assert guards['originalAndBatchesUnchanged'] and not guards['partialBatches']
for key,label in [('default','a'),('changed','b'),('back','c')]:
    batch='review-wall-'+label
    b=payload[f'checks/catalog-copper-{key}.json']
    assert get(jobs/batch/'receipt.json')==b
    d=json.loads(b)
    assert d['batch']==batch and d['sourcesUnchanged'] and d['catalogSHA256']==lock
    row,=d['result']
    assert row['id']=='copper' and row['identicalGLBs']==4 and row['reopened']
    assert not d['publish'] and not d['approved'] and not row['productionApproval']
    assert row['originalForgeCompiled']==(label!='c') and row['custom']==(label=='b')
    if label=='b':
        chosen=row
source=jobs/'review-wall-b/copper'
dest=jobs/'review-wall-color'
views=json.loads(payload['checks/catalog-copper-views.json'])
assert len(views['levels'])==4 and views==json.loads(get(dest/'report.json'))
assert all(r['alphaIoU']>.995 and r['meanLinearRGBDifference']<.015 for r in views['levels'])
study='WindStars-Copper-Wall.blend'
blob=get(source/study,700000)
assert sha(blob)==chosen['blendSHA256']
add('Examples/'+study,blob)
spec=get(source/'Recipes/seeds.json')
assert sha(spec)==chosen['paramsSHA256'] and json.loads(spec)==json.loads(payload['tools/copper-example.json'])
add('Examples/Recipes/seeds.json',spec)
for group in chosen['groups']:
    name=group['name']
    assert name in ('copper-sun','copper-moss')
    assert group['unusedHeldModels']==2 and group['gate']=='NEEDS_GAME'
    for key in ('project','recipe','g04'):
        n=f'Recipes/{name}.{key}.json'
        b=get(source/n)
        if key=='g04':
            assert [json.loads(b)]==json.loads(payload[f'Examples/Recipes/{name}.recipe.json'])['sites']
        else:
            assert sha(b)==group[key+'SHA256']
        add('Examples/'+n,b)
    for v in group['exports']:
        assert v['level'] in ('near','far')
        n=f"GLB/{name}-{v['level']}.glb"
        b=get(source/n,450000)
        assert b.startswith(b'glTF') and sha(b)==v['sha256']
        assert not v['referenceFaces'] and not v['externalFiles'] and v['independentImport']
        add('Examples/'+n,b)
    path=name+'.png'
    img=get(dest/path,420000)
    assert img[:8]==b'\x89PNG\r\n\x1a\n' and sha(img)==views['reviewImages'][path]
    add('Preview/'+path,img)

assert len(payload)==35 and sum(map(len,payload.values()))<1800000
add('SHA256SUMS',''.join(sha(payload[n])+'  '+n+'\n' for n in sorted(payload)).encode())
out=root/'delivery/WindStars-Forge-Copper-Catalog.zip'
unpacked=root/'private/unpacked-copper'
for target in (out,unpacked):
    assert target.parent.resolve(strict=True)==target.parent and not target.exists() and not target.is_symlink()
with ZipFile(out,'x') as z:
    for n,b in sorted(payload.items()):
        info=ZipInfo(n,(2026,12,30,0,0,0))
        info.external_attr=0o100600<<16
        z.writestr(info,b,compress_type=ZIP_DEFLATED,compresslevel=8)
unpacked.mkdir()
with ZipFile(out) as z:
    assert z.testzip() is None and z.namelist()==sorted(payload)
    for n,original in payload.items():
        b=z.read(n)
        assert original==b
        p=unpacked/n
        p.parent.mkdir(parents=True,exist_ok=True)
        with p.open('xb') as f:
            f.write(b)
    for line in (unpacked/'SHA256SUMS').read_text().splitlines():
        expected,n=line.split('  ',1)
        assert sha(get(unpacked/n,700000))==expected
print(json.dumps(dict(archiveSHA256=sha(out.read_bytes()),bytes=out.stat().st_size,catalogSHA256=lock,
    members=len(payload),memberHashesVerified=len(payload)-1,scenes=2,editableFiles=1,glbs=4,
    recipeFiles=7,cpuPreviews=2,upstreamTools=6,privateOriginalArchiveIncluded=False,
    approval=False,studio='HOLD',game='NOT RUN'),indent=2))
