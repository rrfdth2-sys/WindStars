"""Maintainer only. Assemble the private grass samples from the verified batches.
Never include a game checkout, other kits, registration files, logs or raw coordinates.
"""
from pathlib import Path
import hashlib
import json
import os
import re
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

if not __debug__:
    raise RuntimeError('Verification requires assertions')
os.umask(0o077)
root = Path(__file__).resolve(strict=True).parent.parent
assert root==Path.cwd()
def sha(b):
    return hashlib.sha256(b).hexdigest()
def get(p,limit=64000):
    assert p.is_file() and p.resolve(strict=True)==p and 0<p.stat().st_size<=limit
    return p.read_bytes()
def add(n,b):
    assert not Path(n).is_absolute() and '..' not in Path(n).parts and '\\' not in n and n not in payload
    payload[n] = b

files = ['CATALOG.md','GRASS.md','tools/catalog.py','tools/catalog.json','tools/test-catalog.py',
         'tools/grass-example.json','tools/grass-lod.py','tools/grass-reduce.py',
         'tools/grass-test.py','tools/grass-examples.py',
         'checks/catalog-audit.json','checks/catalog-native.json','checks/catalog-rejections.json',
         'checks/catalog-grass-default.json','checks/catalog-grass-varied.json',
         'checks/catalog-grass-back.json','checks/catalog-grass-guards.json']
payload = {}
for n in files:
    b = get(root/n)
    assert b.decode() and not re.search(rb'/(?:home|workspace|Users)/|[a-z]:[\\/]+Users[\\/]|gh[pousr]_|libfile[-_]',b,re.I)
    add(n,b)
for n in ('CATALOG.md','GRASS.md'):
    for href in re.findall(rb'\]\(([^)]+)\)',payload[n]):
        assert href.decode() in payload
config = json.loads(payload['tools/catalog.json'])
lock = sha(payload['tools/catalog.json'])
assert not config['approved'] and config['scope']=='review-only'
assert f"LOCK = '{lock}'".encode() in payload['tools/catalog.py']
grass, = [v for v in config['packages'] if v['id']=='grass']
assert all(sha(payload['tools/'+k])==v for k,v in grass['tools'].items())
legacy = json.loads(payload['checks/catalog-audit.json'])
assert len(legacy['audit'])==6 and all(x['verified'] and not x['release'] for x in legacy['audit'])
assert legacy['catalogSHA256']==json.loads(payload['checks/catalog-native.json'])['catalogSHA256']
assert {x['id']:x['archiveSHA256'] for x in legacy['audit']}=={x['id']:x['sha256'] for x in config['packages']}
assert json.loads(payload['checks/catalog-rejections.json'])['count']==17
guards = json.loads(payload['checks/catalog-grass-guards.json'])
assert guards['catalogSHA256']==lock and guards['archiveSHA256']==grass['sha256']
assert guards['count']==27 and guards['rollbackIdenticalGLBs']==guards['modifiedGLBs']==4
assert guards['independentlyRepeatedGLBs']==12 and guards['originalAndJobsUnchanged'] and not guards['partialJobs']

for label,job in zip(('default','varied','back'),('review-grass-a','review-grass-b','review-grass-c'),strict=True):
    base = root/'review-jobs'/job
    b = payload[f'checks/catalog-grass-{label}.json']
    assert b==get(base/'receipt.json')
    doc = json.loads(b)
    assert doc['catalogSHA256']==lock and doc['sourcesUnchanged'] and doc['batch']==job
    assert doc['studioImport']=='HOLD' and not doc['publish'] and not doc['approved']
    row, = doc['result']
    assert row['id']=='grass' and row['version']==config['grassBinding']['fingerprint']
    assert row['identicalGLBs']==4 and row['originalForgeCompiled']==(label!='back')
    if label=='back':
        continue
    if label=='default':
        license_text = get(base/'grass/study/original/License_Standard.txt')
        assert sha(license_text)=='120710e542c3ebaf83856c4eb55b4a1e680593b39302eba7fdc5d942dfe78c58'
        assert b'CC0 1.0 Universal' in license_text
        add('Source-CC0/License_Standard.txt',license_text)
    for group in row['groups']:
        seed = group['seed']
        assert seed in (4101,4307,4102,4119)
        src = base/'grass/Edit'
        dest = f'Examples/{seed}/'
        name = f'WindStars-Grass-{seed}.blend'
        data = get(src/name,300000)
        assert sha(data)==group['blendSHA256']
        add(dest+name,data)
        for lod in group['levels']:
            assert lod['lod'] in ('near','far')
            name = f"grass-{seed}-{lod['lod']}"
            glb = get(src/(name+'.glb'),90000)
            assert glb[:4]==b'glTF' and sha(glb)==lod['glbSHA256']
            add(dest+name+'.glb',glb)
            if seed==4101:
                image = get(src/(name+'.png'),500000)
                assert image.startswith(b'\x89PNG\r\n\x1a\n') and sha(image)==lod['previewSHA256']
                add('Preview/'+name+'.png',image)
assert len(payload)==len(files)+15 and sum(map(len,payload.values()))<2100000
add('SHA256SUMS',''.join(sha(payload[n])+'  '+n+'\n' for n in sorted(payload)).encode())
assert len({n.casefold() for n in payload})==len(payload)
kit = root/'delivery/WindStars-Forge-Grass-Catalog.zip'
dest = root/'private/unpacked'
assert not kit.exists() and not kit.is_symlink() and kit.parent.resolve(strict=True)==kit.parent
assert dest.parent.resolve(strict=True)==dest.parent and not dest.exists() and not dest.is_symlink()
with ZipFile(kit,'x') as z:
    for n,b in sorted(payload.items()):
        info = ZipInfo(n,(2026,12,30,0,0,0))
        info.external_attr = 0o100600 << 16
        z.writestr(info,b,compress_type=ZIP_DEFLATED,compresslevel=7)
dest.mkdir()
with ZipFile(kit) as z:
    assert z.namelist()==sorted(payload) and z.testzip() is None
    for n,expected in payload.items():
        data = z.read(n)
        assert data==expected
        p = dest/n
        p.parent.mkdir(parents=True,exist_ok=True)
        with p.open('xb') as f:
            f.write(data)
    for entry in (dest/'SHA256SUMS').read_text().splitlines():
        h,n = entry.split('  ',1)
        assert sha(get(dest/n,500000))==h
print(json.dumps(dict(archiveSHA256=sha(kit.read_bytes()),bytes=kit.stat().st_size,members=len(payload),
     memberHashesVerified=len(payload)-1, catalogSHA256=lock, editable=4, glb=8, cpuPreviews=2,
     existingSourceArchivesIncluded=False, held=True, approved=False),indent=2))
