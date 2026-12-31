"""Verify or reconstruct the Cloud Ring isolated candidate without a network request."""
import hashlib,json,os,platform,shutil,subprocess,sys,zipfile
from pathlib import Path,PurePosixPath
if not __debug__:raise RuntimeError('enable assertions')
os.umask(0o077)
root=Path(__file__).resolve().parent
index=json.loads((root/'index.json').read_bytes())
base='9f52f0d2337e5ae5964b4e8d75533c1f8a7f1e8c351f82379d77c3d1c1132d9a'
source='902e587e3fdfc8a4634d057416172047e6e58839bb5813b293103299413f971d'
manifest='42ace1563776108301d8b1f821a19fe1eaa7d1ea4f4b93cc0b59c94316b153ca'
def h(b):return hashlib.sha256(b).hexdigest()
def read(f):return json.loads(f.read_bytes())
def safe(k):
 p=PurePosixPath(k)
 assert not p.is_absolute()and not {'..','.'}.intersection(p.parts)and k==p.as_posix()and ':'not in k and '\\'not in k and k
 return p
def file(root,k):
 p=root/safe(k)
 assert p.is_file()and not p.is_symlink()and p.resolve().is_relative_to(root)
 return p
def run(*cmd,cwd):
 return subprocess.run(cmd,cwd=cwd,env={'PATH':os.environ['PATH'],'HOME':str(cwd),'LANG':'C.UTF-8'},
  check=True,text=True,stdout=subprocess.PIPE).stdout.strip()
def main(out):
 if out:
  assert not out.exists()and out.parent.is_dir()and not out.is_relative_to(root)and not root.is_relative_to(out)
  assert platform.system()=='Linux'and platform.machine()=='x86_64'
  assert shutil.disk_usage(out.parent).free>650*1024**2
  assert run('node','-v',cwd=root)=='v24.24.0'
 table=index['outer']
 assert len(table)==123 and len(index['shared'])==95
 for k,d in table.items():assert h(file(root,k).read_bytes())==d,k
 assert table['CloudRing-Private/play.mjs']=='745a080ddc221853a25d1808a6558e71a78ee1146b86d96c12e7c7403e67943c'
 assert run('node','play.mjs','--verify',cwd=root/'CloudRing-Private')=='OK 101 '+manifest
 with zipfile.ZipFile(root/'Offline-Inputs.zip')as z:
  inner=index['inner']
  assert set(z.namelist())==set(inner)and len(z.namelist())==len(inner)
  assert not (set(index['shared'])&set(inner))
  assert h(z.read('base/bundle.json'))==base
  b=json.loads(z.read('base/bundle.json'))
  assert len(b['files'])==5984 and sum(k.startswith('node_modules/')for k in b['files'])==3234
  assert set(k for k in [*inner,*index['shared']]if k.startswith('base/'))=={'base/'+k for k in b['files']}|{'base/bundle.json'}
  assert inner['inputs/Kestrel.zip']=='7b247da420d91a95b56dc74151ee140e444751ae67d6d6cc01bfc23c25ba3b18'
  assert inner['inputs/upstream.patch']=='eef23e3b8dab64aff7bb601c78894736bb4abad94f4821bf3c9da4af9073e072'
  assert inner['tools/seat-aerie.patch']=='505b4a169674a0f4aa70d26c4f6d2457d72a7a601c6adff40ebc0330153bf7b0'
  assert inner['candidate/flags.json']==b['files']['seat/flags.json']
  assert sum(k.startswith('candidate/coach/')for k in inner)==873
  digest=hashlib.sha256()
  if out:out.mkdir()
  for k in sorted([*inner,*index['shared']]):
   safe(k)
   if k in inner:
    blob=z.read(k)
    assert h(blob)==inner[k],k
   else:
    assert k.startswith('base/webA/runner/')and index['shared'][k]=='CloudRing-Private/'+k.removeprefix('base/webA/runner/')
    blob=file(root,index['shared'][k]).read_bytes()
   if k.startswith('base/')and k!='base/bundle.json':assert h(blob)==b['files'][k[5:]],k
   if k.startswith('candidate/coach/'):digest.update(k[16:].encode()+b'\0'+blob+b'\0')
   if out:
    target=out/k
    target.parent.mkdir(parents=True,exist_ok=True)
    with target.open('xb')as g:g.write(blob)
  assert digest.hexdigest()==source
 print('Verified',len(inner),len(index['shared']),len(b['files']),source,manifest,flush=True)
 if out is None:return
 jobs=out/'build'
 kit=out/'base'
 def py(*args):
  print(run(sys.executable,'-B',*args,cwd=out)[-225:],flush=True)
 py(out/'tools/prepare.py',kit,out/'inputs/Kestrel.zip',out/'inputs/upstream.patch',jobs)
 assert read(jobs/'integration.json')==read(out/'expected/integration.json')
 for k,v in inner.items():
  if k.startswith('candidate/'):assert h(file(jobs/'aerie',k[10:]).read_bytes())==v,k
 py(kit/'tools/build128.py',kit/'Four',jobs/'aerie',kit/'inputs',jobs/'public',kit/'ref',kit/'webA/runner',jobs/'aerie/web1')
 py(out/'tools/audit.py',kit,jobs)
 def rules(x):return {k:v for k,v in x.items()if k not in ('elapsedS','maxBuildChildKiB')}
 assert rules(read(out/'expected/production.json'))==rules(read(jobs/'production.json'))
 for k in ['manifest.json','observed.json']:
  assert (out/'expected'/k).read_bytes()==(jobs/'aerie/web1'/k).read_bytes()
 runner=jobs/'CloudRing-Private'
 rebuilt={'CloudRing-Private/'+p.relative_to(runner).as_posix():h(p.read_bytes())for p in runner.rglob('*')if p.is_file()}
 assert rebuilt=={k:v for k,v in table.items()if k.startswith('CloudRing-Private/')}
 print(run(sys.executable,'-B',kit/'rebuild.py','--verify',cwd=out))
 facts=dict(source=source,files=873,manifest=manifest,web=101,runnerFiles=len(rebuilt),runnerMatched=True,
  metadataAndFlagsMatched=True,seatMembers=5984,sharedOriginalMembers=len(index['shared']),activation='node play.mjs --verify',gameplayReplay=False)
 (out/'rebuild-result.json').write_text(json.dumps(facts,indent=1)+'\n')
 print('OK Cloud Ring',len(rebuilt),flush=True)
if len(sys.argv)!=2:raise SystemExit('python3 -B rebuild-aerie.py --verify | NEW_DIRECTORY')
main(None if sys.argv[1]=='--verify'else Path(sys.argv[1]).resolve())
