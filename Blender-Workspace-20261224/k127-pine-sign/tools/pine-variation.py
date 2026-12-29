"""Perturb the delivered fixture without changing the recipe, anchor or originals.

Run after pine-replay.py with its WS_JOB and the pinned Four inputs.
This is a private single-choice probe of the packaged parameter interface.
"""
from pathlib import Path
import os
import json
import hashlib
import math
import subprocess
if not __debug__:
    raise RuntimeError('Assertions required')
os.umask(0o077)
root=Path(__file__).resolve(strict=True).parent.parent
job=Path(os.environ['WS_JOB'])
assert job.is_absolute() and job.resolve(strict=True)==job
kit=job/'kit'
assert kit.resolve(strict=True)==kit and (job/'pine-replay.json').is_file()
def read(p):
    return json.loads(p.read_bytes())
def stamp(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()
def checkkit():
    for line in (kit/'SHA256SUMS').read_text().splitlines():
        h,n=line.split('  ',1)
        p=kit/n
        assert p.resolve(strict=True)==p and kit in p.parents and stamp(p)==h
        if n.startswith('tools/'):
            assert p.read_bytes()==(root/n).read_bytes()
checkkit()
for var in ('WS_FOUR','WS_WEB','WS_STUDIO'):
    if var in os.environ:
        host=Path(os.environ[var]).resolve()
        assert job!=host and host not in job.parents
src=kit/'Forge'
job2=job/'variation'
job2.mkdir(mode=0o700)
recipe=read(kit/'tools/pine-recipe.json')
default=next(x for x in recipe['variants'] if x['key']=='single')
probe=dict(key='amber',lanterns=1,warm=True,scale=.82,sillM=1.1,eaveM=1.4)
recipe['variants']=[probe]
config=job2/'custom.json'
with config.open('x') as f:
    json.dump(recipe,f)
env=dict(os.environ,WS_JOB=str(job2))
env.pop('WS_PINE_INPUT',None)
def execute(name,cmd):
    with (job2/(name+'.log')).open('xb') as f:
        subprocess.run(cmd,cwd=kit,env=env,stdout=f,stderr=subprocess.STDOUT,timeout=120,check=True)
execute('native',['node','--v8-pool-size=1','--max-old-space-size=500','tools/pine-build.mjs',str(config)])
proof=read(job2/'pine-build.json')
baseline=read(src/'pine-build.json')
assert proof['source']==baseline['source'] and proof['referenceSHA256']==baseline['referenceSHA256']
assert proof['geometrySHA256']!=baseline['geometrySHA256'] and proof['nativeRegistryRolledBack']
assert proof['exportedNativeRecipes']==baseline['exportedNativeRecipes']
assert not proof['productionWrite'] and not proof['approved']
assert all((src/(n+'.json')).read_bytes()==(job2/(n+'.json')).read_bytes() for n in recipe['originalRecipes'])
model=read(job2/'pine-geometry.json')
original=read(src/'pine-geometry.json')
assert model['anchor']==original['anchor'] and len(model['studies'])==2
def extract(m,key,lod):
    entry=next(e for e in m['studies'] if e['key']==key and e['lod']==lod)
    rows={r['name']:r for r in entry['items']}
    xs=m['geometry'][rows['roof.ceramic']['geo']]['positions'][::3]
    lamp=rows['lamp.lens.0']
    return rows['sill.bearing']['matrix'][0],lamp['paint'],math.hypot(*lamp['matrix'][:3]),max(xs)-min(xs)
for lod in ('near','far'):
    sill,color,size,span=extract(model,'amber',lod)
    old,cold,s0,e0=extract(original,'single',lod)
    assert color==extract(original,'twin',lod)[1]!=cold
    assert sill==probe['sillM']!=old
    assert abs(size/s0-probe['scale']/default['scale'])<1e-6
    assert abs(span/e0-probe['eaveM']/default['eaveM'])<1e-6
    assert all(row['actualGroupedReadback'] for row in proof['studies'])
for step in ('build','reopen'):
    execute(step,['blender','--background','--factory-startup','--disable-autoexec','--threads','1',
            '--python-exit-code','1','--python','tools/pine-blender.py','--',step,'Sample'])
reopen=read(job2/'Sample/reopen.json')
assert reopen['geometrySHA256']==proof['geometrySHA256'] and len(reopen['choices'])==2
checkkit()
result={'customParameters':probe,'originalAnchorAndSourcesVerified':True,'originalRecipeBytesVerified':2,
    'geometryChanged':True,'geometrySHA256':proof['geometrySHA256'],'stockGeometrySHA256':baseline['geometrySHA256'],
    'observedNewSillWidth':True,'observedNewLampColorAndScale':True,'observedNewRoofWidthRatio':True,
    'nativeGroupsReopened':True,'reopenedInBlender':reopen['choices'],'kitUnchanged':True,
    'productionWrite':False,'reviewOnly':True}
with (job2/'pine-variation.json').open('x') as f:
    json.dump(result,f,indent=2)
    f.write('\n')
print('PARAMETERS PASS',proof['geometrySHA256'],[r['choice'] for r in reopen['choices']])
