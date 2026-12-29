"""Package a single isolated review workspace offline, with no game tree or author profile.

Run at the root of this tool directory with WS_JOB pointing at an isolated
completed job, then python3 -B tools/pine-package.py Pine. Use a fresh
directory for delivery or set WS_PINE_OUT. Add --verify-existing for a
read-only comparison to the previous receipt. Never publish the private ZIP.
"""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import json
import os
import sys
import re

if not __debug__:
    raise RuntimeError('Assertions required')
os.umask(0o077)
root=Path(__file__).resolve(strict=True).parent.parent
job=Path(os.environ['WS_JOB'])
assert job.resolve(strict=True)==job and job.is_absolute()
tag=sys.argv[1]
assert re.fullmatch('[A-Za-z0-9]{1,24}',tag)
run=job/tag
assert run.resolve(strict=True)==run
dest=Path(os.environ.get('WS_PINE_OUT',root/'delivery'))
assert dest.is_absolute() and dest.resolve()==dest
for k in ('WS_FOUR','WS_STUDIO','WS_WEB'):
    if k in os.environ:
        host=Path(os.environ[k]).resolve(strict=True)
        for d in (dest,job):
            assert host!=d and host not in d.parents
def data(p):
    assert p.is_file() and p.resolve(strict=True)==p and 0<p.stat().st_size<3000000,p.name
    return p.read_bytes()
def read(p):
    return json.loads(data(p))
def sha(b):
    return sha256(b).hexdigest()

files={}
def add(n,b,expected=None):
    assert n not in files and re.fullmatch(r'(?:[A-Za-z]+/)?[A-Za-z0-9_.-]+',n)
    assert not any(part.startswith('.') for part in n.split('/'))
    if expected is not None:
        assert sha(b)==expected,n
    if n.endswith(('.json','.md','.mjs','.py')):
        b.decode()
        forbidden=rb'/(?:home|workspace|Users)/|[A-Z]:[\\/]+Users[\\/]|(?:github|gh)_(?:pat|p|o|u|s|r)_|gh[pousr]_|libfile[-_]'
        assert not re.search(forbidden,b,re.I),n
    files[n]=b

checks={'build':job/'pine-build.json','reopen':run/'reopen.json','export':run/'export.json',
        'roundtrip':job/'pine-roundtrip.json','topology':job/'pine-topology.json','views':run/'views.json'}
proof,reopen,export,glbs,topo,views=[read(p) for p in checks.values()]
assert proof['nativeRegistryRolledBack'] and not proof['approved'] and not proof['productionWrite']
assert proof['geometrySHA256']==reopen['geometrySHA256'] and glbs['nativeRegistryRolledBack']
assert not proof['newRailsM'] and not proof['addedPointLights'] and not proof['extraColliders']
assert proof['source']['poseSHA256']==glbs['recompiledStationSHA256']
assert reopen['sha256']==export['blendSHA256']==glbs['blenderSHA256']==topo['blenderSHA256']==views['sha256']
assert not reopen['lamps'] and reopen['packedTextVerified'] and reopen['linkedMeshData']
assert all(c['detachedPieces']==0 for c in reopen['choices'])
bname='WindStars-Pine-South.blend'
add(bname,data(run/bname),reopen['sha256'])
for key,p in checks.items():
    add('Forge/pine-build.json' if key=='build' else 'checks/pine-'+key+'.json',data(p))
native=dict(proof['source'],nativeRegistryRolledBack=True)
add('checks/pine-native.json',(json.dumps(native,indent=2,ensure_ascii=False)+'\n').encode())

params=read(job/'pine-parameters.json')
assert params==read(root/'tools/pine-recipe.json'),'Expected the stock two-choice review recipe'
ref=read(job/'pine-native-reference.json')
assert ref['textureSHA256']==native['originalSignInkSHA256']
add('Forge/station-label.png',data(job/'station-label.png'),ref['textureSHA256'])
for key in ('geometry','native-reference','parameters'):
    p='pine-'+key+'.json'
    add('Forge/'+p,data(job/p),{'geometry':proof['geometrySHA256'],'native-reference':proof['referenceSHA256']}.get(key))
pins=read(root/'tools/pine-pins.json')
assert proof['base']==pins['four'] and proof['artR4']==pins['r4']
assert len(params['originalRecipes'])==len(proof['exportedNativeRecipes'])==2
for stem,digest in zip(params['originalRecipes'],proof['exportedNativeRecipes']):
    p=stem+'.json'
    assert digest==pins['pinned']['studio/examples/m02/'+p]
    add('Forge/'+p,data(job/p),digest)

def indexed(rows,keys):
    q={r['choice']:r for r in rows}
    assert len(q)==len(rows)==len(keys) and set(q)==keys
    return q
keys={'twin-near','twin-far','single-near','single-far'}
ee,gg,tt,rr=[indexed(seq,keys) for seq in (export['glb'],glbs['outputs'],topo['topology'],reopen['choices'])]
for k in sorted(keys):
    assert ee[k]['sha256']==gg[k]['sha256']==tt[k]['sha256']
    assert tt[k]['woundTriangles']==gg[k]['triangles']==rr[k]['triangleCount']
    assert tt[k]['maxNormalAngleDeg']<.1 and gg[k]['externalFiles']==0
    assert not gg[k]['stockContextIncluded'] and not gg[k]['gameLights']
    add('GLB/'+k+'.glb',data(run/(k+'.glb')),ee[k]['sha256'])
for k,meta in indexed(views['images'],{'twin-near','single-near'}).items():
    png='view-'+k.removesuffix('-near')+'.png'
    add('Preview/'+png,data(run/png),meta['sha256'])
for src in ['pine-'+s+'.mjs' for s in ('attach','build','context','kit','native','roundtrip','safety')]+[
        'pine-blender.py','pine-pins.json','pine-recipe.json']:
    add('tools/'+src,data(root/'tools'/src))
doc=data(root/'PINE.md').replace(b'checks/pine-build.json',b'Forge/pine-build.json')
add('README.zh-CN.md',doc)
for link in re.findall(rb'\]\(([^)]+)\)',doc):
    assert link.decode() in files,link
assert sum(len(b) for b in files.values())<5000000
add('SHA256SUMS',''.join(sha(files[n])+'  '+n+'\n' for n in sorted(files)).encode())
assert sys.argv[2:] in ([],['--verify-existing'])
verify_existing=bool(sys.argv[2:])
package=dest/'WindStars-Pine-South-Editable.zip'
if not verify_existing:
    dest.mkdir(exist_ok=True,mode=0o700)
    assert dest.resolve(strict=True)==dest
    with ZipFile(package,'x') as z:
        for n,b in sorted(files.items()):
            info=ZipInfo(n,(2026,12,29,0,0,0))
            info.external_attr=0o100600<<16
            z.writestr(info,b,compress_type=ZIP_DEFLATED,compresslevel=6)
assert package.resolve(strict=True)==package
with ZipFile(package) as z:
    assert z.namelist()==sorted(files) and z.testzip() is None
    assert all(z.read(n)==b for n,b in files.items())
    for line in z.read('SHA256SUMS').decode().splitlines():
        digest,n=line.split('  ',1)
        assert sha(z.read(n))==digest
summary={'archiveSHA256':sha(data(package)),'bytes':package.stat().st_size,'filesVerified':len(files),
    'blenderSHA256':reopen['sha256'],'nativeRecipesChecked':2,'overlayGLBChecked':len(keys),
    'cpuPreviewsChecked':2,'checksumsChecked':len(files)-1,'privateOnly':True,'productionWrite':False}
if verify_existing:
    assert read(job/'pine-archive.json')==summary
else:
    with (job/'pine-archive.json').open('x') as f:
        json.dump(summary,f,indent=2)
        f.write('\n')
print(json.dumps(summary))
