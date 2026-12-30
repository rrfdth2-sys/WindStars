"""Check actual catalog jobs, including parameter rollback and early CLI rejections."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

if not __debug__:
    raise RuntimeError('Assertions required')
os.umask(0o077)
root=Path(__file__).resolve(strict=True).parent.parent
jobs=root/'review-jobs'
assert jobs.resolve(strict=True)==jobs
cli=[sys.executable,'-I','-B',str(root/'tools/catalog.py')]
ap=argparse.ArgumentParser(allow_abbrev=False)
ap.add_argument('--source',required=True)
ap.add_argument('--original',default='review-wall-a')
ap.add_argument('--changed',default='review-wall-b')
ap.add_argument('--rollback',default='review-wall-c')
ap.add_argument('--replay-only',action='store_true',help='只检查无宿主恢复和参数拦截')
a=ap.parse_args()
source=Path(a.source).absolute()
names=[a.rollback] if a.replay_only else [a.original,a.changed,a.rollback]
assert len(set(names))==len(names)
for name in names:
    assert re.fullmatch('review-[a-z0-9][a-z0-9-]{0,29}',name)
    assert (jobs/name).resolve(strict=True)==jobs/name
def sha(b):
    return hashlib.sha256(b).hexdigest()
def read(p):
    assert p.resolve(strict=True)==p and p.is_file()
    return p.read_bytes()
def parse(p):
    return json.loads(read(p))
def snapshot():
    return {str(f.relative_to(jobs)):sha(read(f)) for n in names for f in (jobs/n).rglob('*') if f.is_file()}

config=root/'tools/catalog.json'
lock=sha(read(config))
catalog=parse(config)
entry,=[r for r in catalog['packages'] if r['id']=='copper']
archive=source/entry['archive']
assert sha(read(archive))==entry['sha256']
with ZipFile(archive) as z:
    original={n:z.read(n) for n in z.namelist() if n.startswith(('Forge/','Assembly/'))}
presets=json.loads(original[entry['recipe']])
edits=parse(root/'tools/copper-example.json')
before=snapshot()
listed=set(jobs.iterdir())
result=[]
files=[]
checks=[]
for name in names:
    job=jobs/name/'copper'
    report=parse(job.parent/'receipt.json')
    assert report['batch']==name and report['scope']=='review-only' and report['catalogSHA256']==lock
    assert report['base']==catalog['base'] and report['sourcesUnchanged'] and not report['publish'] and not report['approved']
    assert report['gamePlacement']=='NOT RUN' and report['studioImport']=='HOLD'
    row,=[r for r in report['result'] if r['id']=='copper']
    assert row['custom']==(name==a.changed)
    assert row['originalForgeCompiled']==(name!=a.rollback)
    assert row['hostFilesVerified']==(0 if name==a.rollback else 1075)
    assert row['nativeCommands']==([] if name==a.rollback else ['compileRelief','forgeRelief','validate','generate','scene-plan'])
    assert row['collisionDelta']==row['realTimeLightDelta']==row['newTrackM']==0
    assert row['sharedMaterials']==1 and row['reopened'] and row['verifiedAnchor']
    assert not row['gameWrites'] and not row['productionApproval'] and row['studioBrowser']=='NOT RUN'
    assert row['blendSHA256']==sha(read(job/'WindStars-Copper-Wall.blend'))
    assert row['assemblySHA256']==sha(read(job/'assembly.json'))
    assert row['paramsSHA256']==sha(read(job/'Recipes/seeds.json'))
    plans=parse(job/'Recipes/seeds.json')
    if row['custom']:
        assert plans==edits
    else:
        assert plans==presets and read(job/'assembly.json')==original['Assembly/assembly.json']
        for n,b in original.items():
            if n.startswith('Forge/'):
                assert read(job/'Recipes'/Path(n).name)==b
    glbs=[]
    for spec,group in zip(plans['variants'],row['groups'],strict=True):
        key=group['name']
        assert all(group[k]==spec[k] for k in spec) and group['gate']=='NEEDS_GAME'
        assert group['unusedHeldModels']==2
        assert sha(read(job/f'Recipes/{key}.recipe.json'))==group['recipeSHA256']
        assert sha(read(job/f'Recipes/{key}.project.json'))==group['projectSHA256']
        for level,s,q in zip(('near','far'),group['levels'],group['exports'],strict=True):
            assert q['level']==s['name']==level and q['nodes']==s['meshes'] and q['triangles']==s['triangles']
            assert s['wallKeyedPosts']==2 and s['floating']==0 and s['connected']==s['solidComponents']
            assert s['walkwayMarginM']>0 and s['lanterns']==1 and s['inlayMaxErrorM']<.000001
            assert q['independentImport'] and q['cornerDataPreserved'] and q['originalRampRecorded']
            assert q['externalFiles']==q['referenceFaces']==0 and q['geometryBuffers']<q['nodes']
            assert q['maxWorldErrorM']<.00006 and q['maxLinearEmissionError']<.00012
            assert q['maxLinearPaintError']<.000002 and q['maxAttributeError']<.000002
            file=job/f'GLB/{key}-{level}.glb'
            assert sha(read(file))==q['sha256']
            glbs.append(file)
            checks.append(q)
    assert len(glbs)==row['identicalGLBs']==4
    files.append(glbs)
    result.append(row)
same=changed=0
if not a.replay_only:
    x,y,z=result
    for k in ('assemblySHA256','paramsSHA256'):
        assert x[k]==z[k]!=y[k]
    for p,q,r in zip(x['groups'],y['groups'],z['groups'],strict=True):
        for k in ('seed','density','projectSHA256','recipeSHA256','geometrySHA256','districtSHA256'):
            assert p[k]==r[k]!=q[k]
        assert p['levels']==r['levels'] and p['exports']==r['exports']
    for p,q,r in zip(*files,strict=True):
        assert read(p)==read(r)!=read(q)
        same+=1
        changed+=1
    assert same==changed==4

cases=[]
src=['--source',str(source)]
batch=['build',*src,'--batch','review-wall-check']
offline=batch+['--mode','blender','copper']
native=batch+['--mode','native','copper']
assert not (jobs/'review-wall-check').exists()
def reject(name,reason,args,**extra):
    p=subprocess.run(cli+args,cwd=root,env=dict(os.environ,**extra),timeout=25,
                     stdin=subprocess.DEVNULL,capture_output=True,text=True)
    assert p.returncode==2 and not p.stdout and reason in p.stderr,(name,p.returncode,p.stderr[:120])
    assert name not in cases and set(jobs.iterdir())==listed
    cases.append(name)

reject('duplicate-id','duplicate-id',offline+['copper'])
reject('duplicate-source','ambiguous',['verify',*src,*src,'copper'])
reject('used-batch','batch-exists',['build',*src,'--batch',names[0],'--mode','blender','copper'])
reject('outside-batch','batch-id',['build',*src,'--batch','../out','--mode','blender','copper'])
reject('wrong-base','wrong-version',offline+['--base','0'*40])
reject('release','release-disabled',offline+['--scope','release'])
for flag in ('publish','out','overwrite'):
    reject(flag,'--'+flag,offline+['--'+flag])
reject('formal-host','host-root',offline,WS_STUDIO=str(root))
reject('unbound','copper-options',['list','--copper-variants','fake','copper'])
reject('missing-host','require-WS_FOUR',native,WS_FOUR='')
if all(os.environ.get(k) for k in ('WS_FOUR','WS_STUDIO','WS_WEB','WS_FIELD','WS_MINE_TEMPLATE')):
    reject('wrong-terrain','wrong-input-WS_FIELD',native,WS_FIELD=str(config))
    reject('wrong-template','wrong-input-WS_MINE_TEMPLATE',native,WS_MINE_TEMPLATE=str(config))
with TemporaryDirectory(prefix='cu-negative-',dir=jobs) as d:
    tmp=Path(d)
    listed.add(tmp)
    def invalid(label,reason,value,argv=native):
        path=tmp/(label+'.json')
        with path.open('x') as f:
            f.write(value if isinstance(value,str) else json.dumps(dict(schema=edits['schema'],variants=value)))
        reject(label,reason,argv+['--copper-variants',str(path)])
    u,v=edits['variants']
    invalid('schema','copper-schema','{"schema":"release","variants":[]}')
    invalid('duplicate-key','duplicate-key','{"variants":1,"variants":2}')
    invalid('empty','copper-count',[])
    invalid('unbounded','copper-count',[u]*5)
    invalid('duplicate-name','copper-duplicate-name',[u,dict(v,name=u['name'])])
    invalid('duplicate-seed','copper-duplicate-seed',[u,dict(v,seed=u['seed'])])
    invalid('invalid-id','copper-name',[dict(u,name='../out')])
    invalid('reserved-id','copper-name',[dict(u,name='recipes')])
    invalid('collider','copper-fields',[dict(u,collider=True)])
    invalid('moved-anchor','copper-fields',[dict(u,center=[0,0,0])])
    invalid('bool','copper-seed',[dict(u,seed=True)])
    invalid('zero','copper-seed',[dict(u,seed=0)])
    invalid('overflow','copper-seed',[dict(u,seed=2147483648)])
    invalid('low','copper-density',[dict(u,density=.579)])
    invalid('high','copper-density',[dict(u,density=1.101)])
    invalid('nan','copper-density',[dict(u,density=float('nan'))])
    invalid('needs-survey','copper-survey-required',[u,v],offline)
    with (tmp/entry['archive']).open('xb') as f:
        f.truncate(entry['bytes'])
    reject('bad-archive','archive-hash',['verify','--source',str(tmp),'copper'])
    (tmp/'workshop.py').write_bytes(b'# wrong version\n')
    reject('wrong-source-tool','copper-tool-version',offline,WS_COPPER_TOOLS=d)
    listed.remove(tmp)
assert set(jobs.iterdir())==listed and before==snapshot() and sha(read(archive))==entry['sha256']
print(json.dumps(dict(catalogSHA256=lock,archiveSHA256=entry['sha256'],batches=len(names),
    repeatExports=len(checks),actualGLBImports=len(checks),rollbackIdentical=same,modifiedOutputs=changed,
    maxWorldErrorM=max(t['maxWorldErrorM'] for t in checks),
    maxLinearEmissionError=max(t['maxLinearEmissionError'] for t in checks),
    maxAttributeError=max(t['maxAttributeError'] for t in checks),
    rejected=cases,count=len(cases),originalAndBatchesUnchanged=True,partialBatches=0,
    studioBrowser='NOT RUN',productionImport='HOLD',game='NOT RUN'),indent=2))
