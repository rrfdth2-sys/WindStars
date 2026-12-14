import hashlib, json, struct, sys
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
root=Path(sys.argv[1]).resolve()
files=[]
for p in sorted((root/'normalized').glob('*.glb')):
    b=p.read_bytes()
    assert struct.unpack_from('<4sII',b)==(b"glTF",2,len(b))
    n=struct.unpack_from('<I',b,12)[0]; d=json.loads(b[20:20+n])
    m=d['materials'][0]['pbrMetallicRoughness']
    assert 'baseColorTexture' in m and len(d['images'])==1 and len(d['meshes'])==1
    assert not (d.get('animations') or d.get('cameras') or d.get('extensionsRequired'))
    files.append((p.name,b))
assert len(files)==5
raw=(root/'Bridging.zip').read_bytes()
assert hashlib.sha256(raw).hexdigest()=="909d0d8c56cab3465e1a972e7ed5c75aea272e22536ff97a2151e307dec7f41a"
with ZipFile(root/'bridging-normalized.zip','w',ZIP_DEFLATED,compresslevel=9) as z:
    for name,b in [('LICENSE.txt',(root/'CC0-PROVENANCE.txt').read_bytes()),*files]:
        i=ZipInfo(name); i.compress_type=ZIP_DEFLATED; i.external_attr=0o100644<<16; z.writestr(i,b)
