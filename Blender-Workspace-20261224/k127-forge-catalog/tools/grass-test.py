"""Verify grass batches and exercise the isolated CLI. No renderer or live Studio."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
from zipfile import ZipFile

if not __debug__:
    raise RuntimeError('Verification requires assertions')
os.umask(0o077)
root = Path(__file__).resolve(strict=True).parent.parent
jobs = root/'review-jobs'
assert jobs.resolve(strict=True)==jobs
cli = [sys.executable,'-I','-B',str(root/'tools/catalog.py')]
ap = argparse.ArgumentParser(allow_abbrev=False)
ap.add_argument('--source', required=True)
ap.add_argument('--original', default='review-grass-a')
ap.add_argument('--custom', default='review-grass-b')
ap.add_argument('--rollback', default='review-grass-c')
ap.add_argument('--guard-only', action='store_true', help='只检查一份完整批次和拦截行为')
args = ap.parse_args()

def digest(p):
    assert p.resolve(strict=True)==p and p.is_file()
    with p.open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()

def read(p):
    assert p.resolve(strict=True)==p and p.is_file()
    return json.loads(p.read_bytes())

def snapshot():
    return {str(p.relative_to(jobs)):digest(p) for n in names for p in (jobs/n).rglob('*')
            if p.is_file() and not p.is_symlink()}

catalog = read(root/'tools/catalog.json')
lock = digest(root/'tools/catalog.json')
item, = [v for v in catalog['packages'] if v['id']=='grass']
source = Path(args.source).absolute()
archive = source/item['archive']
assert digest(archive)==item['sha256']
with ZipFile(archive) as z:
    defaults = json.loads(z.read(item['recipe']))
modified = read(root/'tools/grass-example.json')
names = [args.original] if args.guard_only else [args.original,args.custom,args.rollback]
assert len(names)==len(set(names))
assert all(re.fullmatch('review-[a-z0-9][a-z0-9-]{0,29}',n)
           and (jobs/n).resolve(strict=True)==jobs/n and (jobs/n).is_dir() for n in names)
before = snapshot()
listed = set(jobs.iterdir())
proofs = []
exports = []
for j, name in enumerate(names):
    batch = jobs/name
    doc = read(batch/'receipt.json')
    assert doc['batch']==name and doc['base']==catalog['base'] and doc['catalogSHA256']==lock
    assert doc['scope']=='review-only' and doc['sourcesUnchanged'] and not doc['approved'] and not doc['publish']
    assert doc['gamePlacement']=='NOT RUN' and doc['studioImport']=='HOLD'
    row, = [v for v in doc['result'] if v['id']=='grass']
    assert row['version']==catalog['grassBinding']['fingerprint'] and row['identicalGLBs']==4
    assert row['collisionDelta']==row['realTimeLightDelta']==row['newTrackM']==0
    assert row['studio']==row['art']=='HOLD' and not any(row[k] for k in ('gameWrites','registeredForRuntime','farRegistered'))
    if not args.guard_only:
        assert doc['mode']==('blender' if j==2 else 'native') and row['originalForgeCompiled']==(j!=2)
        assert row['custom']==(j==1) and row['hostFilesVerified']==(0 if j==2 else 25)
    spec = batch/'grass/input/variants.json'
    plans = read(spec)
    assert digest(spec)==row['paramsSHA256']
    if not args.guard_only:
        assert plans==(modified if j==1 else defaults)
    saved = []
    folder = batch/'grass/Edit'
    for plan, group in zip(plans,row['groups'],strict=True):
        assert all(group[k]==plan[k] for k in ('name','seed','count','scale'))
        seed, label, n = plan['seed'], plan['name'], plan['count']
        assert digest(folder/f'WindStars-Grass-{seed}.blend')==group['blendSHA256']
        assert digest(batch/'grass/study'/label/'review-only.json')==group['placementSHA256']
        assert all(group['openingView'][k] for k in ('focused','ortho','textureView','visibilityControls'))
        assert group['roots']==9*n and group['instances']==n and group['reopened'] and not group['floating']
        for level, mesh, audit in zip(('near','far'),group['levels'],group['roundtrip'],strict=True):
            glb = folder/f'grass-{seed}-{level}.glb'
            assert mesh['lod']==audit['lod']==level and digest(glb)==mesh['glbSHA256']
            assert mesh['trianglesSubmitted']==n*item['limits'][level]==audit['triangles']
            assert mesh['rootHits']==9*n and audit['oneTexture'] and audit['oneGeometry']
            assert audit['independentImport'] and audit['maxWorldErrorM']<.000035
            assert glb.read_bytes()==(batch/'grass/study'/label/'export-check'/glb.name).read_bytes()
            saved.append(glb)
    proofs.append(row)
    exports.append(saved)
restored = 0
if not args.guard_only:
    a,b,c = proofs
    assert a['paramsSHA256']==c['paramsSHA256']!=b['paramsSHA256']
    assert a['budget']==b['budget']==c['budget']
    for left, changed, right in zip(a['groups'],b['groups'],c['groups'],strict=True):
        for k in ('seed','count','scale','placementSHA256','districtSHA256'):
            assert left[k]==right[k]!=changed[k]
    for left, changed, right in zip(*exports,strict=True):
        assert left.read_bytes()==right.read_bytes()!=changed.read_bytes()
        restored += 1
    assert restored==4

cases = []
src = ['--source',str(source)]
run = ['build',*src,'--batch','review-denied']
offline = run+['--mode','blender','grass']
native = run+['--mode','native','grass']
assert not (jobs/'review-denied').exists()

def refuse(tag, why, command, **settings):
    p = subprocess.run(cli+command, env=dict(os.environ,**settings), cwd=root, timeout=20,
                       stdin=subprocess.DEVNULL, capture_output=True, text=True)
    assert p.returncode==2 and not p.stdout and why in p.stderr,(tag,p.returncode,p.stderr[:96])
    assert set(jobs.iterdir())==listed and tag not in cases
    cases.append(tag)

refuse('duplicate-id','duplicate-id',offline+['grass'])
refuse('duplicate-source','ambiguous',['verify',*src,*src,'grass'])
refuse('used-batch','batch-exists',['build',*src,'--mode','blender','--batch',names[0],'grass'])
refuse('outside-batch','batch-id',['build',*src,'--mode','blender','--batch','../out','grass'])
refuse('wrong-base','wrong-version',offline+['--base','0'*40])
refuse('no-release','release-disabled',offline+['--scope','production'])
refuse('no-publish','--publish',offline+['--publish'])
refuse('no-arbitrary-output','--out',offline+['--out','release'])
refuse('no-overwrite-flag','--overwrite',offline+['--overwrite'])
refuse('host-exclusion','host-root',offline,WS_FOUR=str(root))
refuse('missing-host','require-WS_FOUR',native,WS_FOUR='')
refuse('misplaced-flag','grass-options',['list','--grass-preview','grass'])
if os.environ.get('WS_FOUR') and os.environ.get('WS_E10'):
    refuse('wrong-source-nature','wrong-input-WS_NATURE',native,WS_NATURE=str(root/'tools/catalog.json'))
with tempfile.TemporaryDirectory(prefix='grass-test-', dir=jobs) as scratch:
    tmp = Path(scratch)
    listed.add(tmp)
    def invalid(tag,reason,spec,command=native):
        file = tmp/(tag+'.json')
        with file.open('x') as f:
            f.write(spec if isinstance(spec,str) else json.dumps(spec))
        refuse(tag,reason,command+['--grass-variants',str(file)])
    x,y = modified
    invalid('duplicate-name','grass-names',[x,dict(y,name=x['name'])])
    invalid('duplicate-seed','grass-duplicate-seed',[x,dict(y,seed=x['seed'])])
    invalid('duplicate-key','duplicate-key','[{"seed":1,"seed":2}]')
    invalid('unsupported-key','grass-fields',[x,dict(y,approved=True)])
    invalid('single-entry','grass-count',[x])
    invalid('overflow-count','grass-count',[x,dict(y,count=8)])
    invalid('fractional-count','grass-count',[x,dict(y,count=2.25)])
    invalid('low-scale','grass-scale',[x,dict(y,scale=.449)])
    invalid('high-scale','grass-scale',[x,dict(y,scale=.771)])
    invalid('nonfinite-scale','grass-scale',[x,dict(y,scale=float('nan'))])
    invalid('boolean-seed','grass-seed',[x,dict(y,seed=True)])
    invalid('invalid-seed','grass-seed',[x,dict(y,seed=0)])
    invalid('unmeasured-replay','grass-requires-new-survey',modified,offline)
    with (tmp/item['archive']).open('xb') as f:
        f.truncate(item['bytes'])
    refuse('wrong-package-digest','archive-hash',['verify','--source',scratch,'grass'])
    listed.remove(tmp)

assert set(jobs.iterdir())==listed and snapshot()==before and digest(archive)==item['sha256']
print(json.dumps(dict(catalogSHA256=lock, archiveSHA256=item['sha256'], jobs=len(names),
    independentlyRepeatedGLBs=sum(map(len,exports)), rollbackIdenticalGLBs=restored,
    modifiedGLBs=restored, originalAndJobsUnchanged=True, blocked=cases, count=len(cases),
    focusedFiles=2*len(names), partialJobs=0, studioImport='HOLD', approved=False, gamePlacement='NOT RUN'),indent=2))
