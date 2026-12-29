"""Verify this private kit, then reopen the supplied file and rebuild offline.

Use a fresh, absolute WS_JOB outside game trees. Invoke with the trusted
archive SHA-256 from the delivery receipt. The local Blender entry point
must match the supplied copy. Never enable embedded scripts.
"""
import hashlib
import json
import os
import re
import subprocess
import sys
import zipfile
from pathlib import Path

if not __debug__:
    raise RuntimeError('Assertions required')
os.umask(0o077)
root=Path(__file__).resolve(strict=True).parent.parent
kit=Path(os.environ.get('WS_PINE_OUT',root/'delivery'))/'WindStars-Pine-South-Editable.zip'
assert kit.resolve(strict=True)==kit and 0<kit.stat().st_size<3000000
def sha(b):
    return hashlib.sha256(b).hexdigest()
expected=sys.argv[1]
assert re.fullmatch('[a-f0-9]{64}',expected) and sha(kit.read_bytes())==expected
job=Path(os.environ['WS_JOB'])
assert job.is_absolute() and job.resolve()==job and not job.exists()
assert job.parent.resolve(strict=True)==job.parent
env=os.environ.copy()
for k in ('WS_FOUR','WS_STUDIO','WS_WEB','WS_R4','WS_FIELD','WS_CJK','WS_PINE_INPUT','WS_PINE_OUT'):
    if k in env:
        host=Path(env.pop(k)).resolve()
        assert host!=job and host not in job.parents
job.mkdir(mode=0o700)
src=job/'kit'
src.mkdir(mode=0o700)
with zipfile.ZipFile(kit) as z:
    names=z.namelist()
    assert len(names)==len(set(names))==32 and sum(p.file_size for p in z.infolist())<5000000
    assert z.testzip() is None
    hashes=dict()
    for line in z.read('SHA256SUMS').decode().splitlines():
        digest,n=line.split('  ',1)
        assert n not in hashes and re.fullmatch('[a-f0-9]{64}',digest)
        hashes[n]=digest
    assert set(hashes)==set(names)-{'SHA256SUMS'}
    for n in names:
        assert re.fullmatch(r'(?:[A-Za-z]+/)?[A-Za-z0-9_.-]+',n)
        assert not any(x.startswith('.') for x in n.split('/'))
        b=z.read(n)
        if n!='SHA256SUMS':
            assert sha(b)==hashes[n]
        if n.startswith('tools/'):
            assert b==(root/n).read_bytes()
        target=src/n
        if target.parent!=src:target.parent.mkdir(exist_ok=True)
        with target.open('xb') as f:
            f.write(b)
env['WS_PINE_INPUT']=str(src/'Forge')
env['WS_JOB']=str(job)
shipped=job/'Shipped'
shipped.mkdir()
blend='WindStars-Pine-South.blend'
with (shipped/blend).open('xb') as f:
    f.write((src/blend).read_bytes())
def run(mode,tag):
    cmd=['blender','--background','--factory-startup','--disable-autoexec','--threads','1',
        '--python-exit-code','1','--python','tools/pine-blender.py','--',mode,tag]
    with (job/(tag+'-'+mode+'.log')).open('xb') as log:
        subprocess.run(cmd,cwd=src,env=env,stdout=log,stderr=subprocess.STDOUT,check=True,timeout=120)
    print('OFFLINE',tag,mode,'PASS',flush=True)
run('reopen','Shipped')
for stage in ('build','reopen','glb'):
    run(stage,'Pine')
def data(p):
    return json.loads(p.read_bytes())
r=data(src/'checks/pine-reopen.json')
assert r==data(shipped/'reopen.json')
check=data(job/'Pine/reopen.json')
summary=lambda q:{k:v for k,v in q.items() if k not in ('sha256','bytes')}
assert summary(r)==summary(check)
assert sha((job/'Pine'/blend).read_bytes())==check['sha256']
export=data(job/'Pine/export.json')
assert export['blendSHA256']==check['sha256'] and len(export['glb'])==4
stable=0
for row in export['glb']:
    glb=row['choice']+'.glb'
    b=(job/'Pine'/glb).read_bytes()
    assert sha(b)==row['sha256']
    stable+=b==(src/'GLB'/glb).read_bytes()
assert all(sha((src/p).read_bytes())==h for p,h in hashes.items())
proof={'archiveSHA256':expected,'blender':r['blender'],'filesVerified':len(names),
  'suppliedBlendSHA256':r['sha256'],'rebuiltBlendSHA256':check['sha256'],
  'verifiedEmbeddedLabel':r['packedTextVerified'],'reopenedShipped':True,'reopenedRebuild':True,
  'geometrySHA256':r['geometrySHA256'],'dimensionsMaterialsAndContactChecksMatch':True,
  'reexportedGLB':len(export['glb']),'byteIdenticalGLB':stable,'kitUnchanged':True,
  'gameSourcesRequiredForBlenderReplay':False,'blenderAutoExec':False,'maxThreads':1}
with (job/'pine-replay.json').open('x') as f:
    json.dump(proof,f,indent=2)
    f.write('\n')
print(json.dumps(proof))
