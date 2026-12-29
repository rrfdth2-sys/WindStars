"""Package a single isolated review workspace offline, with no game tree or author profile.

Run at the root of this tool directory with WS_JOB pointing at an isolated
completed job, then python3 -B tools/east-package.py Study. Use a fresh
directory for delivery or set WS_EAST_OUT. Add --verify-existing for a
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
dest=Path(os.environ.get('WS_EAST_OUT',root/'delivery'))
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

checks={'survey':job/'east-survey.json','build':job/'east-build.json','reopen':run/'reopen.json',
        'export':run/'export.json','readback':job/'east-readback.json','views':run/'views.json',
        'variation':root/'checks/east-variation.json'}
survey,proof,reopen,export,glbs,views,variation=[read(p) for p in checks.values()]
assert proof['scope']=='isolated-review-only' and not proof['appliedToOfficialMap']
assert not proof['newRailsM'] and not proof['lights'] and not proof['addedColliders']
assert not proof['studioRegistration'] and not survey['productionWrite']
assert proof['geometrySHA256']==reopen['geometrySHA256']==glbs['geometrySHA256']
assert proof['surveySHA256']==reopen['surveySHA256']==survey['privateSurveySHA256']
assert reopen['sha256']==export['blendSHA256']==glbs['blenderSHA256']==views['blendSHA256']
assert not reopen['gameLights'] and reopen['sharedAtlasPacked'] and reopen['linkedAcrossSites']
assert reopen['recordedPaths']==3 and not reopen['newCollision'] and not export['referencesIncluded']
assert len(reopen['checks'])==4 and all(c['disconnected']==0 and c['tipAligned'] for c in reopen['checks'])
assert variation['baselineConfigSHA256']==proof['configSHA256'] and variation['anchorsUnchanged']
assert variation['nativeRecipesUnchanged'] and variation['atlasRebuilt']
bname='WindStars-East-Walk.blend'
add(bname,data(run/bname),reopen['sha256'])
for key,p in checks.items():
    n='east-'+key+'.json'
    assert read(p)==read(root/'checks'/n)
    add(('Forge/' if key in {'build','survey'} else 'checks/')+n,data(p))

params=read(job/'east-parameters.json')
assert params==read(root/'tools/east-recipe.json'),'Use the approved input hashes for this review kit'
assert not params['approved'] and not params['collision'] and not params['lights']
assert sha(json.dumps(params,separators=(',',':'),ensure_ascii=False).encode())==proof['configSHA256']
for p,h in [('east-geometry.json',proof['geometrySHA256']),('east-site.json',proof['surveySHA256']),
            ('east-labels.png',proof['atlasSHA256']),('east-parameters.json',None)]:
    add('Forge/'+p,data(job/p),h)
pins=read(root/'tools/east-pins.json')
assert proof['base']==pins['four'] and proof['r4']==pins['r4'] and proof['m03Art']==pins['m03Art']
assert len(params['originalRecipes'])==len(proof['originalRecipeBytesSHA256'])==2
for stem,digest in zip(params['originalRecipes'],proof['originalRecipeBytesSHA256']):
    p=stem+'.json'
    assert digest==pins['pinned']['studio/examples/m02/'+p]
    add('Forge/'+p,data(job/p),digest)

def indexed(rows,keys,field='lod'):
    q={r[field]:r for r in rows}
    assert len(q)==len(rows)==len(keys) and set(q)==keys
    return q
keys={'near','far'}
ee,gg,bb=[indexed(seq,keys) for seq in (export['outputs'],glbs['outputs'],proof['batches'])]
for k in sorted(keys):
    assert ee[k]['sha256']==gg[k]['sha256']
    assert bb[k]['triangles']==gg[k]['triangles']==sum(r['triangles'] for r in reopen['checks'] if r['lod']==k)
    assert bb[k]['objects']==gg[k]['objects']==ee[k]['parts']
    assert bb[k]['instancedDraws']==gg[k]['glbMeshDefinitions'] and gg[k]['oneAtlas']
    assert gg[k]['externalReferences']==0 and not gg[k]['sourceEnvironmentIncluded']
    assert gg[k]['firstHits']==12 and gg[k]['correctWinding'] and gg[k]['tipDirectionErrorDeg']<.001
    f='waymarks-'+k+'.glb'
    add('GLB/'+f,data(run/f),ee[k]['sha256'])
for k,meta in indexed(views['images'],{'join','bend','trace'},'key').items():
    png='review-'+k+'.png'
    add('Preview/'+png,data(run/png),meta['sha256'])
for src in ['east-'+s+'.mjs' for s in ('context','native','survey','attach','build','readback')]+[
        'east-blender.py','east-variation.py','east-pins.json','east-recipe.json']:
    add('tools/'+src,data(root/'tools'/src))
doc=data(root/'EAST.md')
for stem in [b'build',b'survey']:
    doc=doc.replace(b'checks/east-'+stem+b'.json',b'Forge/east-'+stem+b'.json')
add('README.zh-CN.md',doc)
for link in re.findall(rb'\]\(([^)]+)\)',doc):
    assert link.decode() in files,link
assert len(files)==30
assert sum(len(b) for b in files.values())<5000000
add('SHA256SUMS',''.join(sha(files[n])+'  '+n+'\n' for n in sorted(files)).encode())
assert sys.argv[2:] in ([],['--verify-existing'])
verify_existing=bool(sys.argv[2:])
package=dest/'WindStars-East-Walk-Editable.zip'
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
    'cpuPreviewsChecked':3,'checksumsChecked':len(files)-1,'privateOnly':True,'productionWrite':False}
if verify_existing:
    assert read(job/'east-archive.json')==summary
else:
    with (job/'east-archive.json').open('x') as f:
        json.dump(summary,f,indent=2)
        f.write('\n')
print(json.dumps(summary))
