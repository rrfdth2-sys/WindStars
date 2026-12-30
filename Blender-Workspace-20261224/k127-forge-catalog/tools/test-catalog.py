"""Exercise the public CLI against existing review packages, without starting a renderer."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

if not __debug__:
    raise RuntimeError('Assertions required')
os.umask(0o077)
root = Path(__file__).resolve(strict=True).parent.parent
ap = argparse.ArgumentParser()
ap.add_argument('--source', action='append', required=True)
ap.add_argument('--existing', default='review-core')
a = ap.parse_args()
sources = [x for path in a.source for x in ('--source',str(Path(path).absolute()))]
cli = [sys.executable, '-I','-B', str(root/'tools/catalog.py')]
calls = []
parent = root/'review-jobs'
used = parent/a.existing
assert used.parent == parent and used.is_dir() and not used.is_symlink()
before = set(parent.iterdir())
def manifest(d):
    return {str(p.relative_to(d)):hashlib.sha256(p.read_bytes()).hexdigest() for p in d.rglob('*') if p.is_file()}
ref = manifest(used)
assert 'receipt.json' in ref
def reject(label, reason, args, **extra):
    env = dict(os.environ, **extra)
    q = subprocess.run(cli+args,cwd=root,env=env,timeout=15,stdin=subprocess.DEVNULL,
                       stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
    assert q.returncode == 2 and not q.stdout and reason in q.stderr, (label,q.returncode,q.stderr[:150])
    assert set(parent.iterdir()) == before, label
    calls.append(label)

b = ['build','--mode','blender','--batch','review-rejected',*sources]
reject('base','wrong-version',b+['--base','0'*40,'east'])
reject('duplicate-id','duplicate-id',b+['pine','pine'])
reject('unknown-id','unknown-id',['verify',*sources,'no-such-entry'])
reject('formal-scope','release-disabled',b+['--scope','production','east'])
reject('publish-flag','--publish',b+['--publish','pine'])
reject('no-export-destination','--out',b+['--out','release','pine'])
reject('unselected','index-only',b)
reject('aux-never-build','index-only',b+['preflight'])
reject('no-partial-batch','index-only',b+['court','preflight'])
reject('path-id','batch-id',['build','--mode','blender','--batch','../release',*sources,'pine'])
reject('claimed-output','batch-exists',['build','--mode','blender','--batch',a.existing,*sources,'pine'])
reject('duplicate-source','ambiguous',['verify',*sources,*sources,'pine'])
reject('host-root','host-root',b+['pine'],WS_FOUR=str(root))
reject('missing-input','require-WS_FOUR',['build','--mode','native','--batch','review-rejected',*sources,'pine'],WS_FOUR='')
if os.environ.get('WS_FOUR') and os.environ.get('WS_R4'):
    reject('stale-field','wrong-input-WS_FIELD',['build','--mode','native','--batch','review-rejected',
           *sources,'pine'],WS_FIELD=str(root/'tools/catalog.json'))
with tempfile.TemporaryDirectory(prefix='check-',dir=parent) as d:
    tmp = Path(d)
    before.add(tmp)
    item = next(p for p in json.loads((root/'tools/catalog.json').read_bytes())['packages'] if p['id']=='pine')
    reject('missing-archive','/missing',['verify','--source',d,'pine'])
    file = tmp/item['archive']
    with file.open('xb') as f:
        f.truncate(item['bytes'])
    reject('same-size-bad-digest','archive-hash',['build','--source',d,'--mode','blender',
           '--batch','review-rejected','pine'])
    before.remove(tmp)
assert before == set(parent.iterdir()) and manifest(used) == ref
print(json.dumps(dict(rejected=calls, count=len(calls), originalJobUnchanged=True,
                      partialJobCreated=False, studioStarted=False, release=False), indent=2))
