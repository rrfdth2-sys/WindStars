#!/usr/bin/env python3
"""Prepare exact, author-pinned Castle candidates without editing the source GLBs.

Only dependency packaging is changed. Outputs are for the standard E10-B import
into a separately chosen review directory, not the production allowlist.
"""
import argparse
import importlib.util
import json
import struct
import zipfile
from hashlib import sha256
from pathlib import Path

PIN = '921f3f73927bb23106cae34bc21d5ab4b033a9fc120475e96f714a406e3169df'
ROLES = {
    'stairs-stone':'stairs', 'stairs-stone-square':'stairs',
    'wall-narrow-stairs':'stairs', 'bridge-straight':'deck',
    'bridge-straight-pillar':'deck+piers', 'bridge-draw':'mechanism-candidate',
    'wall-pillar':'pier/visual', 'wall-doorway':'arch',
    'tower-square-arch':'arch', 'rocks-large':'rock', 'rocks-small':'rock'
}
ROOT = 'Models/GLB format/'
COLOR = 'Textures/colormap.png'
HERE = Path(__file__).resolve().parent
hash_ = lambda b: sha256(b).hexdigest()
encode = lambda d: json.dumps(d,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()
def module(path):
    spec=importlib.util.spec_from_file_location(path.stem,path)
    mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
    return mod
norm=module(HERE/'e10b-normalize.py')
support=module(HERE.parent/'tests/e10b-support-audit.py')

def read_glb(raw):
    assert len(raw)>=28 and struct.unpack_from('<4sII',raw)==(b'glTF',2,len(raw))
    n,k=struct.unpack_from('<I4s',raw,12)
    assert k==b'JSON' and n%4==0
    doc=norm.read_json(raw[20:20+n])
    size,k=struct.unpack_from('<I4s',raw,20+n)
    assert k==b'BIN\0' and size%4==0 and 28+n+size==len(raw)
    expected=doc['buffers'][0]['byteLength']
    assert len(doc['buffers'])==1 and 'uri' not in doc['buffers'][0] and 0<=size-expected<=3
    assert [i.get('uri') for i in doc.get('images',[])]==[COLOR]
    data=raw[28+n:28+n+expected]
    return doc,data

def drop_documented_noop_extension(doc):
    # Kenney Castle 2.0 exporters add only a TEXCOORD_0 override with default
    # offset/rotation/scale. Refuse if any field/value differs or an extension
    # appears at an unexpected path. This does not alter UV data or texture bytes.
    assert doc.get('extensionsUsed')==['KHR_texture_transform'] and not doc.get('extensionsRequired')
    for material in doc.get('materials', []):
        tex=material['pbrMetallicRoughness']['baseColorTexture']
        assert tex.get('texCoord',0)==0 and tex.get('extensions')=={'KHR_texture_transform':{'texCoord':0}}
        del tex['extensions']
    del doc['extensionsUsed']
    def clean(v):
        if isinstance(v,dict):
            return all(not k.startswith('extensions') and clean(x) for k,x in v.items())
        if isinstance(v,list):
            return all(clean(x) for x in v)
        return True
    assert clean(doc)

def probe(role,shape,lo,hi,extent):
    origin=[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2]
    geom=[([(x-origin[0],y-origin[1],z-origin[2]) for x,y,z in p],ids,m) for p,ids,m in shape]
    treads,count=support.features(geom,extent)
    heightlines=[]
    def exact_center_levels(g,n):
        coords=sorted({round(p[1],4) for xyz,ids,_ in g for p in xyz})
        raw=[support.top_intersections(g,0,(i/n-.5)*extent[2]) for i in range(n+1)]
        return sorted({round(y,4) for y in raw if y is not None and any(abs(y-x)<.00005 for x in coords)})

    for axis in [0,2]:
        if axis==0:
            traverse=[([(z,y,x) for x,y,z in p],ids,m) for p,ids,m in geom]
            groups,_=support.features(traverse,[extent[2],extent[1],extent[0]])
        else:
            groups=treads
        heightlines.append({'axis':'x' if axis==0 else 'z','flatBands':groups,
                            'distinctTopHeights':sorted({round(q['height'],2) for q in groups})})
    return dict(centerExactLevelsAlongZ=exact_center_levels(geom,500),scope='source-space down rays across center and quarter lateral offsets; not Rapier, seam or collider proof',
                threeRayTopSamplesZ=count, heightlines=heightlines)

def work(zp,stock,out,destination,remaining=False):
    src=zp.read_bytes()
    assert hash_(src)==PIN and len(src)==2232589
    neutral=stock.read_bytes()
    rows=json.loads(neutral)['rows']
    old_raw={}; old_geo={}
    for r in rows:
        old_raw.setdefault(r['sourceSha256'],[]).append(r['id'])
        old_geo.setdefault(r['geometrySha256'],[]).append(r['id'])
    records=[]; assets=[]; internal={}; listing=[]; rapier_meshes=[]; exceptions=[]
    with zipfile.ZipFile(zp) as z, zipfile.ZipFile(out,'x',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as w:
        assert z.testzip() is None
        def add(name,data):
            f=zipfile.ZipInfo(name,date_time=(2000,1,1,0,0,0))
            w.writestr(f,data,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
        lic=z.read('License.txt')
        assert b'Castle Kit (2.0)' in lic and b'Kenney' in lic and b'creativecommons.org/publicdomain/zero/1.0/' in lic
        tex=z.read(ROOT+COLOR)
        kind,dims=norm.dimensions(tex)
        assert kind=='png'
        add('License.txt',lic);add('pack/'+COLOR,tex)
        listing=[n for n in z.namelist() if n.startswith(ROOT) and n.endswith('.glb')]
        selection={Path(n).stem:'technical-only' for n in listing if Path(n).stem not in ROLES} if remaining else ROLES
        for key,role in (sorted(selection.items()) if remaining else selection.items()):
            member=ROOT+key+'.glb'
            raw=z.read(member)
            try:
                doc,data=read_glb(raw)
                shape,lo,hi,extent,tris,degenerate,geo=norm.shape(doc,[data])
                drop_documented_noop_extension(doc)
            except (AssertionError,ValueError,IndexError,KeyError,struct.error) as err:
                exceptions.append(dict(member=member,sha256=hash_(raw),reason=str(err) or 'not exact guarded GLB/texture identity profile'))
                continue
            internal.setdefault(geo,[]).append(key)
            model='pack/'+key+'.gltf'
            bu=key+'.bin';doc['buffers'][0]['uri']=bu
            body=encode(doc)
            add(model,body);add('pack/'+bu,data)
            deps=[dict(uri=u,sha256=hash_(b),bytes=len(b)) for u,b in [(bu,data),(COLOR,tex)]]
            assets.append(dict(key=key,path=model,sha256=hash_(body),dependencies=deps))
            record=dict(id='kenney:castle-kit:'+key,role=role,member=member,originalGLBSha256=hash_(raw),
                        convertedDocumentSha256=hash_(body),unchangedOriginalBinSha256=hash_(data),normalizedGeometrySha256=geo,
                        inventoryRawMatches=old_raw.get(hash_(raw),[]),inventoryGeometryMatches=old_geo.get(geo,[]),
                        sourceTriangles=tris,repeatedVertexTriangles=degenerate,draws=len(shape),
                        sourceBounds=[list(map(lambda v:round(v,6),x))for x in [lo,hi,extent]],
                        droppedNoopExtension='KHR_texture_transform[texCoord=0, no offset/rotation/scale]',structuralApproval=False)
            if role not in ('rock','pier/visual','technical-only'):
                record['sourceProbe']=probe(role,shape,lo,hi,extent)
            records.append(record)
            if role in ('stairs','deck','deck+piers','arch'):
                pos=[]; ix=[]
                for xyz, ii, _ in shape:
                    offset=len(pos)//3
                    pos.extend(t for xyz0 in xyz for t in xyz0)
                    ix.extend(j+offset for j in ii)
                rapier_meshes.append(dict(id=record['id'],role=role,lo=lo,hi=hi,
                   vertices=pos,indices=ix,sourceSha256=record['originalGLBSha256']))
        listing=[n for n in z.namelist() if n.startswith(ROOT) and n.endswith('.glb')]
        add('e10b.manifest.json',encode(dict(schema='windstars.e10b.pack.1',source=dict(namespace='kenney',
            pack='castle-kit',author='Kenney',url='https://kenney.nl/assets/castle-kit',license='CC0-1.0',
            licensePath='License.txt',licenseSha256=hash_(lic)),assets=assets)))
    report=dict(schema='windstars.e10b.p2-castle-source.1',uploadedAssetSha256=PIN,uploadedAssetBytes=len(src),
                officialPage='https://kenney.nl/assets/castle-kit',licenseSha256=hash_(lic),packVersion='2.0',
                sourceTotalGLBs=len(listing),priorInventorySha256=hash_(neutral),priorInventoryCount=len(rows),
                reviewZipSha256=hash_(out.read_bytes()),sharedTexture=dict(source=ROOT+COLOR,dimensions=dims,sha256=hash_(tex)),
                rawSelectionCount=len(selection),adapterExceptions=exceptions,withinBatchGeometryMatches=[v for v in internal.values() if len(v)>1],runtimeApproved=0,rows=records)
    destination.write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
    out.with_suffix('.rapier.json').write_bytes(encode(rapier_meshes))
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for name in ('original','stock','review','source_evidence'):p.add_argument(name,type=Path)
    p.add_argument('--remaining',action='store_true')
    a=p.parse_args()
    work(a.original,a.stock,a.review,a.source_evidence,a.remaining)
