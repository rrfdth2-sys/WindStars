"""Offline player, exact source and rollback verification. No player directory is opened.
python3 -B rebuild.py --verify   or   python3 -B rebuild.py NEW_DIRECTORY
"""
import sys,os,json,hashlib,re,shutil,platform,subprocess,zipfile
from pathlib import Path,PurePosixPath
if not __debug__:raise RuntimeError('verification requires assertions')
os.umask(0o077)
root=Path(__file__).resolve().parent
title='WindStars-K876-DryBank-Private-20261231'
prior='k-876-regions-20261231'
current='k-876-drybank-20261231'
source='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
web='574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
base='9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3'
oldweb='df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e'
originalZip='f7d3949eae1bb9028b2b41117a4ec4445441afe2aacf1a4b9f28a4b57454fae3'
oldIndex='9c1c1486ecbf0802ba12e0f36e3de40541827ab60b17887ed9d2edf00c42fe8d'
oldInputs='a0923db88d89c28c5dc1b1d0458233f334758b6fee9f496457517bea61c4d09e'
patch='41b5ed3fdbdfb728cf74521b93c86d1e8396696051616298a7e10aef006de873'
change='src/perf-travel.ts'
sha=lambda x:hashlib.sha256(x).hexdigest()
read=lambda p:json.loads(p.read_bytes())
def h(p):
 d=hashlib.sha256()
 with p.open('rb')as f:
  for b in iter(lambda:f.read(1024**2),b''):d.update(b)
 return d.hexdigest()
def enc(d):return (json.dumps(d,sort_keys=True,ensure_ascii=False,indent=1)+'\n').encode()
def safe(k):
 p=PurePosixPath(k)
 assert k and k==p.as_posix() and not p.is_absolute() and ':'not in k and '\\'not in k and '\x00'not in k
 assert not {'..','.','.git','Profile','Default','userdata','saves','.cache','.npmrc','.vite-temp','.ssh','__pycache__'}.intersection(p.parts)
 assert not any(n.startswith('.env')for n in p.parts)
 assert not re.search(r'(?i)\.(apk|keystore|jks|pfx|pem|priv|key|p12|pyc)$',k),k
 return p
def local(base,k):
 p=base/safe(k)
 assert p.is_file() and not p.is_symlink() and p.resolve().is_relative_to(base),k
 return p
def put(dst,k,body):
 p=dst/safe(k);p.parent.mkdir(parents=True,exist_ok=True)
 with p.open('xb') as f:f.write(body)
def tree(t):
 return {p.relative_to(t).as_posix():p for k in t.iterdir() if k.name!='node_modules' for p in ([k]if k.is_file()else k.rglob('*')) if p.is_file()}
def checkzip(z,table):
 names=z.namelist()
 assert len(names)==len(set(names))==len(table) and set(names)==set(table)
 for m in z.infolist():
  safe(m.filename)
  assert (m.external_attr>>16)&0o170000 in (0,0o100000)
def hashrows(pairs):
 d=hashlib.sha256()
 for k,v in pairs:d.update(k.encode()+b'\0'+v+b'\0')
 return d.hexdigest()
def digest(t):
 files=tree(t)
 assert len(files)==876
 return hashrows((k,local(t,k).read_bytes())for k in sorted(files))
def run(*cmd,cwd):
 env=dict(PATH=os.environ['PATH'],HOME=str(cwd),LANG='C.UTF-8',PYTHONDONTWRITEBYTECODE='1',GIT_CONFIG_NOSYSTEM='1')
 return subprocess.run(cmd,cwd=cwd,check=True,env=env,text=True,stdout=subprocess.PIPE).stdout.strip()
def restore(out=None):
 if out:
  assert not out.exists()and not out.is_relative_to(root)and not root.is_relative_to(out)and out.parent.is_dir()
  assert platform.system()=='Linux'and platform.machine()=='x86_64'
  assert run('node','-v',cwd=root)=='v24.24.0' and shutil.disk_usage(out.parent).free>1024**3
 # Check everything in the release, including input archives and the original exact launcher.
 idx=read(local(root,'Recovery/inventory.json'))
 assert idx['title']==title and idx['source']==source and idx['manifest']==web and idx['original']==originalZip
 live=idx['player'];extra=idx['additional'];mapping=idx['originalReuse'];inner=idx['kit']
 assert len(live)==120 and len(mapping)==104 and len(inner)>876 and not live.keys()&extra.keys()
 assert live['play.mjs']=='24ac29280b68077f01d4e621daecaa17e1d00527f40514b65349ecbab313cb50'
 assert live['Play-High.cmd']=='b167ded1f322e20495853313f5f96ff5bcc02f341b4d65d6847e310fa33dcc62'
 assert extra['Recovery/dive.patch']==patch and extra['Recovery/Offline-Inputs.zip']==oldInputs
 sums=live|extra|{'Recovery/inventory.json':h(root/'Recovery/inventory.json')}
 assert (root/'SHA256SUMS').read_bytes()==''.join(v+'  '+k+'\n'for k,v in sorted(sums.items())).encode()
 for k,expected in sums.items():assert h(local(root,k))==expected,k
 assert run('node','play.mjs','--verify',cwd=root)=='OK 101 '+web
 with zipfile.ZipFile(root/'Recovery/DryBank-Inputs.zip')as z,zipfile.ZipFile(root/'Recovery/Offline-Inputs.zip')as orig:
  checkzip(z,inner)
  assert inner['original/index.json']==oldIndex and sha(z.read('original/index.json'))==oldIndex
  oi=json.loads(z.read('original/index.json'))
  assert len(oi['inner'])==6796 and len(oi['outer'])==123 and len(oi['shared'])==95
  checkzip(orig,oi['inner'])
  for k,v in oi['inner'].items():assert sha(orig.read(k))==v,k
  for k,v in oi['shared'].items():
   assert v in mapping and k.startswith('base/webA/runner/') and oi['outer'][v]==live[mapping[v]]
  for k,v in oi['outer'].items():
   if k in mapping:assert v==live[mapping[k]] and mapping[k]==k.removeprefix('CloudBrook-Private/')
   elif k=='Offline-Inputs.zip':assert v==oldInputs
   else:assert inner['original/'+k]==v
  assert inner['original/rebuild-brook.py']=='234a4ea3118099ddd6360c6e682dbffce4db0fc304702bbdf7a1cabc47849914'
  assert inner['checks/'+prior+'/SHA256SUMS']=='de1be8005e01cfc6ff1ffb8ef5333328ff7067e80d363db0ff10ac0a5333441e'
  assert inner['checks/'+current+'/CASESUMS']=='8e4530c18d5fe123f818ee6a0dbe2cf3214b64e662038748e06a4c8e3ddf3c6a'
  assert inner['checks/'+prior+'/dive.patch']==patch
  assert inner['expected/production.json']=='26fd0ac6be91aa255eb58e511815191b195980a53ad12b24f80cd4c571be1db7'
  assert inner['expected/manifest.json']=='813f92eff7c6caa6a6f0a7171d686eb8b864e9a1911f882dd75c83a00c26df9e'
  assert inner['expected/observed.json']=='93ffd64a18bb4acece1d0fad05c87780ea06636131bd0db242c9667d2330bcb2'
  assert inner['template/host.mjs']=='35334c61974df66b70268cd32ac22f077dd8cda2bb16c82ff4ce9ecc48fe1059'
  assert inner['template/bindings.ts']=='6947439fd1b1f4ea1d7ec42f60653956204ce943ef9751c9a719b1dffe0cc469'
  for parent,name in [(prior,'SHA256SUMS'),(current,'CASESUMS')]:
   prefix='checks/'+parent+'/'
   for line in z.read(prefix+name).decode().splitlines():
    hv,key=line.split('  ',1);assert inner[prefix+key]==hv,key
  a=sorted(k for k in oi['inner']if k.startswith('candidate/coach/'))
  b=sorted(k for k in inner if k.startswith('candidate/coach/'))
  assert a==b and len(b)==876
  assert [k for k in b if inner[k]!=oi['inner'][k]]==['candidate/coach/'+change]
  assert inner['candidate/flags.json']==oi['inner']['candidate/flags.json']=='c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
  assert hashrows((k[16:],orig.read(k))for k in a)==base
  assert hashrows((k[16:],z.read(k))for k in b)==source
  manifest=json.loads(z.read('expected/manifest.json'))
  assert len(manifest)==101 and all(live['web/'+v['name']]==v['sha256']for v in manifest)
  assert sha(json.dumps(manifest,separators=(',',':'),ensure_ascii=False).encode())==web
  if out:out.mkdir(mode=0o700)
  for k,v in sorted(inner.items()):
   blob=z.read(k)
   assert sha(blob)==v,k
   if out:put(out,k,blob)
 print('Verified exact launcher, both source trees, 101 Web files and locked inputs',source,web,flush=True)
 if not out:return
 # No links to the input player. All later hardlinks are internal to this new output tree.
 old=out/'original'
 for k,v in mapping.items():put(old,k,local(root,v).read_bytes())
 shutil.copyfile(root/'Recovery/Offline-Inputs.zip',old/'Offline-Inputs.zip')
 assert run('node','play.mjs','--verify',cwd=old/'CloudBrook-Private')=='OK 101 '+oldweb
 def py(*args):return run(sys.executable,'-B',*args,cwd=out)
 priorQA=out/'checks'/prior
 currentQA=out/'checks'/current
 print('Verifying both native ledgers and browser receipt without replay',flush=True)
 py(currentQA/'verify39.py')
 py(priorQA/'compare.py')
 py(priorQA/'dive_audit.py')
 # Rebuild 876 from its original sources and local dependencies; never fetch from a registry.
 rebuilt=out/'baseline'
 print('Building the unchanged rollback version',flush=True)
 print(py(old/'rebuild-brook.py',rebuilt).splitlines()[-1],flush=True)
 original=rebuilt/'build/brook/coach'
 assert digest(original)==base
 currentDir=out/'candidate/coach'
 assert digest(currentDir)==source
 # Prove the delta independently on a separate tree. Preserve both complete source snapshots.
 job=out/'patched'
 dest=job/'coach'
 shutil.copytree(original,dest,ignore=shutil.ignore_patterns('node_modules'))
 def apply(reverse=False):
  args=['git','apply','--no-index','--whitespace=error']+(['--reverse']if reverse else [])
  run(*args,'--check',priorQA/'dive.patch',cwd=dest)
  run(*args,priorQA/'dive.patch',cwd=dest)
 apply();assert digest(dest)==source
 apply(True);assert digest(dest)==base
 apply();assert digest(dest)==source
 assert tree(currentDir).keys()==tree(dest).keys()
 assert all(h(t)==h(dest/k)for k,t in tree(currentDir).items())
 (dest/'node_modules').symlink_to((original/'node_modules').resolve(strict=True),target_is_directory=True)
 print('Building the corrected complete Web player',flush=True)
 print(py(priorQA/'build-dive.py',rebuilt/'base',rebuilt/'build',job).splitlines()[-1],flush=True)
 meta=read(job/'production.json')
 expected=read(out/'expected/production.json')
 assert meta.keys()==expected.keys()
 diff=sorted(k for k in meta if meta[k]!=expected[k])
 assert set(diff)<={'elapsedS'}
 assert meta['source']==source and meta['manifest']==web and meta['pins']==102 and meta['effective']==57
 assert meta['identicalAssets']==70 and meta['storage']==30 and meta['rejected']==6 and meta['typecheck']
 for name in ('manifest.json','observed.json'):assert (job/'web1'/name).read_bytes()==(out/'expected'/name).read_bytes()
 for k,v in expected.items():
  if k!='elapsedS':assert meta[k]==v
 assert h(job/'flags.json')==h(out/'candidate/flags.json')
 now=job/'CloudBrook-Private'
 assert {k:h(t)for k,t in tree(now).items()}==live
 assert run('node','play.mjs','--verify',cwd=now)=='OK 101 '+web
 py(priorQA/'scope.py',rebuilt/'build',job)
 assert digest(original)==base and digest(currentDir)==digest(dest)==source
 assert all(h(local(root,k))==v for k,v in sums.items())
 result=dict(source=source,web=web,original=base,originalWeb=oldweb,changed=[change],typecheck=True,webFiles=101,publicUnchanged=70,runtimeUnchanged=17,
  effective=57,pins=102,archivePlayerFiles=120,samePlayerFiles=120,sameLauncher=True,verifiedInNewDirectory=True,elapsedOnly=diff,
  innerBaseline=6796,baseShared=95,rollbackReused=104,rollbackReconstructed=120,bundledSource=876,offlineDependencies=3234,
  exactReverseAndReapply=True,storageChecks=30,rejectedBeforeRead=6,ledgersChecked=True,newGameplay=False,playerInputUnmodified=True)
 (out/'rebuild-result.json').write_bytes(enc(result))
 print('OK DryBank. 120/120 launcher files match. Rollback verified.',flush=True)
if __name__=='__main__':
 if len(sys.argv)!=2:raise SystemExit('python3 -B rebuild.py --verify | NEW_DIRECTORY')
 restore(None if sys.argv[1]=='--verify'else Path(sys.argv[1]).resolve())
