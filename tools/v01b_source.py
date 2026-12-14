"""Read-only audit of the two approved-for-test B24 lots. Does not import delivery code."""
import hashlib
import json
from pathlib import Path
import struct
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[1]
PIN = '63432d37b06271fdc75ab0b853c33f352e9b4617a61e0e901729f32f82161a4e'
LICENSE = 'c6580e4addb183271a80a5db91f5a1cb522ca38cb4ea6e44fbe9100ca72f4016'


def sha(data):
    return hashlib.sha256(data).hexdigest()


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def inspect(raw):
    magic, version, size, length, tag = struct.unpack_from('<4s4I',raw)
    require((magic, version, size, tag)==(b'glTF',2,len(raw),0x4e4f534a),'bad GLB')
    j = json.loads(raw[20:20+length])
    n, tag = struct.unpack_from('<II',raw,20+length)
    binary = raw[28+length:]
    require(n==len(binary) and tag==0x004e4942,'bad binary')
    require('CC0-1.0' in j['asset']['copyright'],'missing embedded license')
    require(all('uri' not in rec for rec in j['buffers']+j.get('images',[])),'external data')
    digests=[]
    for image in j.get('images',[]):
        view=j['bufferViews'][image['bufferView']]
        start=view.get('byteOffset',0)
        png=binary[start:start+view['byteLength']]
        require(image['mimeType']=='image/png' and png.startswith(b'\x89PNG\r\n\x1a\n'),'PNG')
        digests.append(sha(png))
    return j['asset'], sorted(digests)


def audit(archive,folder):
    manifest = json.loads((ROOT/'studio/forge/rustic-probe.json').read_bytes())
    require(sha(archive.read_bytes())==manifest['zipSha256']==PIN,'unexpected original')
    dirname='windstars_v01b/'
    license_path=dirname+'LICENSE_AND_PROVENANCE.md'
    files=[]
    sources={}
    with zipfile.ZipFile(archive) as z:
        require(len(z.namelist())==151 and z.testzip() is None,'CRC')
        license_text=z.read(license_path)
        require(sha(license_text)==LICENSE,'license drift')
        for row in manifest['rows']:
            require(row['approved'] is False and row['template'] in {'cottage_single','cottage_loft'},'scope')
            preset=dirname+'presets/'+row['template']+'_default.json'
            sources[preset]=sha(z.read(preset))
            for part in ['lod0','col']:
                filename=row['id']+'_'+part+'.glb'
                source=dirname+'dist/buildings/'+filename
                original=z.read(source)
                data=(folder/filename).read_bytes()
                require(sha(data)==row[part+'Sha'],'unrecognized adapted asset: '+filename)
                if part=='lod0':
                    require(sha(original)==row['sourceSha'],'unrecognized source')
                claim,images=inspect(data)
                old_claim,old_images=inspect(original)
                # B's moving leaf supplies its own handle; no baked mat_dark_iron.
                removed=['abe64d4aa33cce7fc9dbdc28d7c97bca662e6765946b5a480fee43e32a6aba35'] if part=='lod0' else []
                require(old_claim==claim and old_images==sorted(images+removed),
                        'unexpected attribution or texture drift')
                files.append(dict(source=source,originalSha256=sha(original),candidate=filename,
                                  candidateSha256=sha(data),bytes=len(data),pngSha256=images,omittedBakedIronPngSha256=removed))
        for name in sorted(z.namelist()):
            if name.startswith(dirname+'windstars_village/') and name.endswith('.py'):
                sources[name]=sha(z.read(name))
    require(len(files)==4 and len({f['candidate'] for f in files})==4,'pair')
    require(sum(len(f['pngSha256']) for f in files)==11,'PNG count')
    return dict(schema='windstars.rustic.private-source/1',archive='WindStars_V01B_RusticVillage.zip',
                archiveSha256=PIN,licensePath=license_path,licenseSha256=LICENSE,
                declaration='CC0-1.0; WindStars project and Creekwind DLC; own procedural meshes and textures, no external models/textures per original author.',
                embedded=claim,sourceModuleAndPresetSha256=sources,
                adapterSha256={p:sha((ROOT/p).read_bytes()) for p in ['tools/v01b_prepare.py','tools/v01b_intake.py']},
                derived='Same seed 101, jambs retained, moving leaf supplied by original host adapter, COL anchors deduplicated. Beam finish trim happens at runtime only.',
                files=files,sourceAndContent='PASS scoped only',admission='HOLD')


if __name__=='__main__':
    print(json.dumps(audit(Path(sys.argv[1]),Path(sys.argv[2])),indent=2,ensure_ascii=False))
