#!/usr/bin/env python3
"""Audit Kenney's pinned Train Kit in quarantine; never emits runtime assets."""
import hashlib
import importlib.util
import json
import struct
import sys
import zipfile
from pathlib import Path

sha = lambda raw: hashlib.sha256(raw).hexdigest()
PIN = 'cf50d77e8cbacbf38dd50826d4bce5392db8e4f67373d3c4e583b0ed0e474475'
NAMES = ('railroad-rail-straight', 'railroad-rail-corner-small', 'railroad-straight',
         'railroad-corner-small', 'railroad-curve', 'train-carriage-dirt', 'train-carriage-coal')
spec = importlib.util.spec_from_file_location('norm', Path(__file__).with_name('e10b-normalize.py'))
norm = importlib.util.module_from_spec(spec)
spec.loader.exec_module(norm)

def inspect(raw, archive):
    magic, ver, size = struct.unpack_from('<4sII', raw)
    assert magic == b'glTF' and ver == 2 and size == len(raw)
    json_size, json_typ = struct.unpack_from('<I4s', raw, 12)
    assert json_typ == b'JSON'
    b_start = 20 + json_size
    b_size, b_typ = struct.unpack_from('<I4s', raw, b_start)
    assert b_typ == b'BIN\0' and b_start + b_size + 8 == size
    model = norm.read_json(raw[20:b_start])
    buf = raw[b_start+8:]
    assert len(model['buffers']) == 1 and not model['buffers'][0].get('uri')
    draws, lo, hi, extent, faces, broken, geo = norm.shape(model, [buf])
    textures = []
    for source in model.get('images', []):
        if source.get('uri') == 'Textures/colormap.png':
            img = archive.read('Models/GLB format/Textures/colormap.png')
            kind, dim = norm.dimensions(img)
            textures.append(dict(kind=kind, dimensions=dim, sha256=sha(img), dependency=source['uri']))
            continue
        assert 'uri' not in source
        view = model['bufferViews'][source['bufferView']]
        assert view['buffer'] == 0
        start = view.get('byteOffset',0)
        img = buf[start:start+view['byteLength']]
        kind, dim = norm.dimensions(img)
        textures.append(dict(kind=kind, dimensions=dim, sha256=sha(img)))
    return dict(triangles=faces, duplicateVertexTriangles=broken, drawPrimitives=len(draws),
                bounds=[[round(n,6) for n in v] for v in (lo,hi,extent)],
                normalizedGeometrySha256=geo, materialTextures=textures)

def main():
    archive, neutral = map(Path,sys.argv[1:3])
    assert sha(archive.read_bytes()) == PIN
    rows = json.loads(neutral.read_bytes())['rows']
    raw_index = {r['sourceSha256']:r['id'] for r in rows}
    geometry_index = {r['geometrySha256']:r['id'] for r in rows}
    results=[]
    with zipfile.ZipFile(archive) as zip:
        assert zip.testzip() is None
        lic = zip.read('License.txt')
        assert b'Kenney' in lic and b'creativecommons.org/publicdomain/zero/1.0/' in lic
        for name in NAMES:
            member = 'Models/GLB format/'+name+'.glb'
            raw=zip.read(member)
            record=inspect(raw, zip)
            results.append(dict(member=member, sha256=sha(raw), bytes=len(raw),
                                inventoryExactRawDuplicate=raw_index.get(sha(raw)),
                                inventoryNormalizedGeometryDuplicate=geometry_index.get(record['normalizedGeometrySha256']),
                                roleBudget=950, exceedsRoleBudget=record['triangles']>950, **record))
    print(json.dumps(dict(schema='windstars.e10b.p2-rail-source-probe.1', sourceSha256=PIN,
               sourceBytes=archive.stat().st_size, origin='https://opengameart.org/content/train-kit',
               creator='Kenney', creatorPage='https://kenney.nl/assets/train-kit', archiveVersion='1.1',
               license='CC0-1.0', licenseSha256=sha(lic), normalizedInventorySha256=sha(neutral.read_bytes()),
               testedFormalRuntime=False, candidateOnly=True, rows=results),indent=2))

if __name__ == '__main__':
    main()
