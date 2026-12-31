"""Verify or reconstruct the Cloud Brook isolated candidate without a network request."""
import hashlib,json,os,platform,shutil,subprocess,sys,zipfile
from pathlib import Path,PurePosixPath
if not __debug__:raise RuntimeError('enable assertions')
os.umask(0o077)
root=Path(__file__).resolve().parent
index=json.loads((root/'index.json').read_bytes())
base='9f52f0d2337e5ae5964b4e8d75533c1f8a7f1e8c351f82379d77c3d1c1132d9a'
source='9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3'
manifest='df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e'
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
 assert table['CloudBrook-Private/play.mjs']=='9b253ca6be0a06f9103151fb4a3fd347fc44bd819c2a81d2ce52f1fc73577974'
 assert run('node','play.mjs','--verify',cwd=root/'CloudBrook-Private')=='OK 101 '+manifest
 with zipfile.ZipFile(root/'Offline-Inputs.zip')as z:
  inner=index['inner']
  assert set(z.namelist())==set(inner)and len(z.namelist())==len(inner)
  assert not (set(index['shared'])&set(inner))
  assert h(z.read('base/bundle.json'))==base
  b=json.loads(z.read('base/bundle.json'))
  assert len(b['files'])==5984 and sum(k.startswith('node_modules/')for k in b['files'])==3234
  assert set(k for k in [*inner,*index['shared']]if k.startswith('base/'))=={'base/'+k for k in b['files']}|{'base/bundle.json'}
  assert inner['parent/inputs/Kestrel.zip']=='7b247da420d91a95b56dc74151ee140e444751ae67d6d6cc01bfc23c25ba3b18'
  assert inner['parent/inputs/upstream.patch']=='eef23e3b8dab64aff7bb601c78894736bb4abad94f4821bf3c9da4af9073e072'
  assert inner['parent/tools/seat-aerie.patch']=='505b4a169674a0f4aa70d26c4f6d2457d72a7a601c6adff40ebc0330153bf7b0'
  assert inner['inputs/Stag.zip']=='e4e5063124ea2a2a92024b1cf61217c1dffc9f45230ee1a6cbebe64fbdac46fa'
  assert inner['inputs/Stag-Forge.zip']=='8b88b8b3e4eade292a8439c649e9a03b928aad966ebb1853b8d0610bd9a5b44e'
  assert inner['inputs/brook.patch']=='face1abb76ab09c75ac08551fb68a626868f015c8fb785ab2d3807fc02a579b0'
  assert inner['tools/cloud-brook.patch']=='ea3d594aa0a703c18b82f837446c29daa218433e950580884d2b8adb415b6c94'
  assert inner['candidate/flags.json']==b['files']['seat/flags.json']
  assert sum(k.startswith('candidate/coach/')for k in inner)==876
  digest=hashlib.sha256()
  if out:out.mkdir()
  for k in sorted([*inner,*index['shared']]):
   safe(k)
   if k in inner:
    blob=z.read(k)
    assert h(blob)==inner[k],k
   else:
    assert k.startswith('base/webA/runner/')and index['shared'][k]=='CloudBrook-Private/'+k.removeprefix('base/webA/runner/')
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
 parent=out/'parent'
 shutil.copytree(kit/'seat/coach',parent/'coach')
 shutil.copyfile(kit/'seat/flags.json',parent/'flags.json')
 for args in [('--check',),()]:
  run('git','apply','--whitespace=error','--no-index',*args,parent/'tools/seat-aerie.patch',cwd=parent/'coach')
 py(out/'tools/prepare.py',kit,parent,out/'inputs/Stag.zip',out/'inputs/Stag-Forge.zip',out/'inputs/brook.patch',jobs)
 assert read(jobs/'integration.json')==read(out/'expected/integration.json')
 for k,v in inner.items():
  if k.startswith('candidate/'):assert h(file(jobs/'brook',k[10:]).read_bytes())==v,k
 py(kit/'tools/build128.py',kit/'Four',jobs/'brook',kit/'inputs',jobs/'public',kit/'ref',kit/'webA/runner',jobs/'brook/web1')
 py(out/'tools/audit.py',kit,parent,jobs)
 def rules(x):return {k:v for k,v in x.items()if k not in ('elapsedS','maxBuildChildKiB')}
 assert rules(read(out/'expected/production.json'))==rules(read(jobs/'production.json'))
 for k in ['manifest.json','observed.json']:
  assert (out/'expected'/k).read_bytes()==(jobs/'brook/web1'/k).read_bytes()
 runner=jobs/'CloudBrook-Private'
 rebuilt={'CloudBrook-Private/'+p.relative_to(runner).as_posix():h(p.read_bytes())for p in runner.rglob('*')if p.is_file()}
 assert rebuilt=={k:v for k,v in table.items()if k.startswith('CloudBrook-Private/')}
 print(run(sys.executable,'-B',kit/'rebuild.py','--verify',cwd=out))
 facts=dict(source=source,files=876,manifest=manifest,web=101,runnerFiles=len(rebuilt),runnerMatched=True,
  metadataAndFlagsMatched=True,seatMembers=5984,sharedOriginalMembers=len(index['shared']),activation='node play.mjs --verify',gameplayReplay=False)
 (out/'rebuild-result.json').write_text(json.dumps(facts,indent=1)+'\n')
 print('OK Cloud Brook',len(rebuilt),flush=True)
if len(sys.argv)!=2:raise SystemExit('python3 -B rebuild-brook.py --verify | NEW_DIRECTORY')
main(None if sys.argv[1]=='--verify'else Path(sys.argv[1]).resolve())
