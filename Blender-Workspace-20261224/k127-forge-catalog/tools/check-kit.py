"""Deliver only the thin candidate launcher, catalog, guide and sanitized evidence."""
import hashlib
import json
import os
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import re

if not __debug__:
    raise RuntimeError('Assertions required')
os.umask(0o077)
root = Path(__file__).resolve(strict=True).parent.parent
assert root == Path.cwd()
files = ['CATALOG.md','tools/catalog.json','tools/catalog.py','tools/test-catalog.py',
         'checks/catalog-audit.json','checks/catalog-native.json','checks/catalog-rejections.json']
def sha(b):
    return hashlib.sha256(b).hexdigest()

payload = {}
for n in files:
    f = root/n
    assert f.resolve(strict=True)==f and f.is_file() and f.stat().st_size < 45000
    b = f.read_bytes()
    assert b.decode() and not re.search(rb'/(?:home|workspace|Users)/|[a-z]:[\\/]+Users[\\/]|gh[pousr]_|libfile[-_]',b,re.I)
    payload[n] = b
audit = json.loads(payload['checks/catalog-audit.json'])
native = json.loads(payload['checks/catalog-native.json'])
assert audit['catalogSHA256'] == native['catalogSHA256'] == sha(payload['tools/catalog.json'])
assert len(audit['audit'])==6 and all(x['verified'] and not x['release'] for x in audit['audit'])
assert [x['id'] for x in native['result']]==['pine','east'] and native['sourcesUnchanged']
assert all(x['originalForgeCompiled'] and x['reopened'] for x in native['result'])
assert json.loads(payload['checks/catalog-rejections.json'])['count']==17
for href in re.findall(rb'\]\(([^)]+)\)',payload['CATALOG.md']):
    assert href.decode() in payload
payload['SHA256SUMS'] = ''.join(sha(payload[n])+'  '+n+'\n' for n in sorted(payload)).encode()
assert sum(map(len,payload.values())) < 80000
kit = root/'delivery'/'WindStars-Forge-Candidate-Catalog.zip'
assert kit.parent.resolve(strict=True) == kit.parent
dest = root/'private'/'unpacked'
assert dest.parent.resolve(strict=True) == dest.parent
with ZipFile(kit,'x') as z:
    for n,b in sorted(payload.items()):
        info = ZipInfo(n,(2026,12,29,0,0,0))
        info.external_attr = 0o100600 << 16
        z.writestr(info,b,compress_type=ZIP_DEFLATED,compresslevel=7)
dest.mkdir()
with ZipFile(kit) as z:
    assert z.namelist()==sorted(payload) and z.testzip() is None
    for n,b in payload.items():
        assert z.read(n)==b
        p=dest/n
        p.parent.mkdir(exist_ok=True)
        with p.open('xb') as f:
            f.write(z.read(n))
    for row in (dest/'SHA256SUMS').read_text().splitlines():
        digest,n=row.split('  ',1)
        assert sha((dest/n).read_bytes())==digest
proof={'archiveSHA256':sha(kit.read_bytes()),'bytes':kit.stat().st_size,'members':len(payload),
       'memberHashesVerified':len(payload)-1,'privateAssetFiles':0,'sourceArchivesIncluded':False}
with (root/'private/catalog-package.json').open('x') as f:
    json.dump(proof,f,indent=2)
    f.write('\n')
print(json.dumps(proof))
