"""Preflight checks for the court adapter. Does not run Forge, a browser or Blender."""
import argparse
import copy
from hashlib import sha256
import json
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

if not __debug__:
    raise RuntimeError('Assertions required')
ap = argparse.ArgumentParser()
ap.add_argument('--source',type=Path,required=True)
ap.add_argument('--existing',required=True)
args = ap.parse_args()
root = Path(__file__).resolve(strict=True).parent.parent
jobs = root/'review-jobs'
existing = jobs/args.existing
assert existing.parent==jobs and existing.is_dir() and existing.resolve()==existing and (existing/'receipt.json').is_file()
def files():
    return {p:sha256(p.read_bytes()).hexdigest() for p in existing.rglob('*') if p.is_file()}
before = files()
dirs = set(jobs.iterdir())
names = []
cli = [sys.executable,'-I','-B',str(root/'tools/catalog.py'),'build','--source',str(args.source.absolute())]
env = dict(PATH=os.environ['PATH'],LANG='C.UTF-8')
def stop(code,*options,ids=('court',),batch='review-court-blocked'):
    cmd = cli+['--mode','blender','--batch',batch,*options,*ids]
    q = subprocess.run(cmd,env=env,cwd=root,stdin=subprocess.DEVNULL,capture_output=True,text=True,timeout=15)
    assert q.returncode==2 and not q.stdout and q.stderr.strip()=='HOLD '+code,(code,q.stderr[:150])
    assert dirs==set(jobs.iterdir())
    names.append(code)

stop('wrong-version','--base','0'*40)
stop('release-disabled','--scope','publish')
stop('index-only',ids=('court','preflight'))
stop('duplicate-id',ids=('court','court'))
stop('batch-exists',batch=args.existing)
stop('batch-id',batch='../public')
stop('court-requires-survey','--court-variants',str(root/'tools/court-example.json'))
base = json.loads((root/'tools/court-example.json').read_bytes())
with TemporaryDirectory(dir=root) as tmp:
    p = Path(tmp)/'input.json'
    for key,value,error in (('width',3.51,'width'),('density',False,'density'),('margin',.59,'margin'),
                            ('seed',base['variants'][1]['seed'],'duplicate-seed'),
                            ('name',base['variants'][1]['name'],'name'),
                            ('props',['unapproved'],'props'),('center',[],'fields')):
        case = copy.deepcopy(base)
        case['variants'][0][key]=value
        p.write_text(json.dumps(case),encoding='utf-8')
        stop('court-'+error,'--court-variants',str(p))
assert files()==before and set(jobs.iterdir())==dirs
print(json.dumps(dict(rejected=names,count=len(names),existingUnchanged=True,newBatchCreated=False,
                      nativeStarted=False,blenderStarted=False),indent=2))
