"""Verify every original R20 source and input byte. No download, install or build."""
from pathlib import Path, PurePosixPath
import hashlib, json, sys, zipfile
from collections import Counter

archive = Path(sys.argv[1])
out = Path(sys.argv[2])
def sha(data):
    return hashlib.sha256(data).hexdigest()
def file_hash(path):
    h = hashlib.sha256()
    with path.open('rb') as src:
        for block in iter(lambda:src.read(1 << 20),b''):
            h.update(block)
    return h.hexdigest()

pin = file_hash(archive)
assert pin == '26b33bf6d49e63a65ec6a7366d24fec174cf86bd56b508af6a9cec0656665811'
install = sys.argv[3:] == ['--prepare']
assert install or not sys.argv[3:]
if install:
    for path in ('source','reference','inputs'):
        assert not Path(path).exists(), path
    for path in ('source','reference','inputs'):
        Path(path).mkdir(mode=0o700)
manifest,seen,count=[],set(),Counter()
with zipfile.ZipFile(archive) as z:
    for info in z.infolist():
        path=PurePosixPath(info.filename)
        if path.parts[0] not in ('source','inputs') or info.is_dir():
            continue
        assert not path.is_absolute() and '..' not in path.parts and '\\' not in info.filename
        assert path not in seen
        seen.add(path)
        data=z.read(info)
        key=path.parts[0]
        count[key]+=1
        targets=[Path(path)] if key=='inputs' else [Path('reference',*path.parts[1:])]
        if install and key=='source':
            targets.append(Path(path))
        for target in targets:
            if install:
                target.parent.mkdir(mode=0o700,parents=True,exist_ok=True)
                with target.open('xb') as dst:
                    dst.write(data)
            assert target.read_bytes()==data,str(target)
        manifest.append([str(path),len(data),sha(data)])
assert count=={'source':797,'inputs':83}
files={p:h for p,_,h in manifest}
report={'scope':'Original R20 reference and inputs, archive pin plus decompressed path, size and SHA-256. No preview reuse.',
    'archive':pin,'counts':dict(count),'bytes':sum(n for _,n,_ in manifest),
    'manifest':sha(json.dumps(sorted(manifest),separators=(',',':')).encode()),
    'pins':{p:files[p] for p in ['source/package-lock.json','source/src/main.ts','source/tools/m02-unified-web.mjs',
      'inputs/liora.glb','inputs/field-habitat-v1/web/scenery.glb','inputs/field-habitat-v1/districts.json',
      'inputs/return.json','inputs/shaft.json','inputs/flora.json']}}
with out.open('x') as f:
    print(json.dumps(report,indent=2),file=f)
print('verified',dict(count),report['manifest'])
