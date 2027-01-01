"""Apply the verified tile-height change to a sealed P1 input, reverse it, rebuild directly, and verify offline."""
from pathlib import Path
import os,sys,re,shutil,subprocess,hashlib,json,zipfile,stat
if not __debug__:raise SystemExit('assertions must be enabled')
os.umask(0o077)
here=Path(__file__).resolve().parent
source_in,out=[Path(p).resolve() for p in sys.argv[1:]]
assert not out.exists() and out.parent.is_dir() and not out.is_relative_to(source_in)
assert shutil.disk_usage(out.parent).free>=730*1024*1024
def sha(b):return hashlib.sha256(b).hexdigest()
def h(p):return sha(p.read_bytes())
def j(p):return json.loads(p.read_bytes())
def write(p,x):
 with p.open('x')as f:print(json.dumps(x,indent=1,ensure_ascii=False),file=f)
def inventory(folder,source=False):
 data={}
 for child in folder.iterdir():
  if source and child.name=='node_modules':continue
  for v in ([child] if child.is_file()else child.rglob('*')):
   if v.is_file():
    assert not v.is_symlink() and v.resolve().is_relative_to(folder)
    data[v.relative_to(folder).as_posix()]=v
 return {k:data[k]for k in sorted(data)}
def catalog(folder):return {k:h(v)for k,v in inventory(folder).items()}
def tree(folder):
 data=inventory(folder,True);assert len(data)==876
 g=hashlib.sha256()
 for k,v in data.items():g.update(k.encode()+b'\0'+v.read_bytes()+b'\0')
 return g.hexdigest()
def pins(src):return json.loads((src/'tools/m04-69.mjs').read_bytes().split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])['files']
def mismatched(src):return sorted(k for k,v in pins(src).items()if h(src/k)!=v)
def execute(*args,cwd=None,required=True):
 e=dict(PATH=os.environ['PATH'],LANG='C.UTF-8',HOME=str(out),TMPDIR=str(out),GIT_CONFIG_NOSYSTEM='1',PYTHONDONTWRITEBYTECODE='1')
 r=subprocess.run(args,cwd=cwd or out,env=e,text=True,capture_output=True,timeout=235)
 if required and r.returncode:
  print(r.stderr[-720:],file=sys.stderr);r.check_returncode()
 return r
p1='0d63fb280655f4cac9121263348ceba125bb8c8e6b4596a9f05242f5ed1a525a'
p1web='56ad4787075031ca8a31047f2cab6220ed1aef0fef4189e48b5647e9421d96b0'
before='f8a98615b28009610fc03a70e105aae80eb41cbf70577022dd59fc798ade3914'
after='8abb8cccb91074c66bf09399cc38e700b1670b127d7ec99fde084da9c8a90480'
archive='7392383b14f97f596851025e10989291d3e9bab9e5b5e704ae6e58f4f658f04b'
assert h(here/'terrain.patch')=='3f3b740afd9561caf2b0cf2cc936ef905a7c6d7c8bc945aa7804fae831afc5a3'
out.mkdir(mode=0o700)
assert execute('node','--version').stdout.strip()=='v24.24.0'
if source_in.is_file():
 assert h(source_in)==archive
 root=out/'private-input'
 with zipfile.ZipFile(source_in)as z:
  parts=z.namelist()
  assert len(set(parts))==len(parts)==5110
  prefix='WindStars-DryBank-Integrated-Offline-20270101/'
  for n in parts:
   assert n.startswith(prefix)and '..'not in n.split('/')and not stat.S_ISLNK(z.getinfo(n).external_attr>>16)
  z.extractall(root)
 dev=root/prefix.rstrip('/')
else:dev=source_in
seal='32da9a8a3c165830942ed0890b7beaca89894ec4060f6914d32a7b5ef55176f1'
def verify():
 assert h(dev/'SHA256SUMS')==seal
 data=catalog(dev)
 assert len(data)==5110
 assert (dev/'SHA256SUMS').read_text()==''.join(v+'  '+k+'\n' for k,v in data.items() if k!='SHA256SUMS')
verify()
kit=dev/'kit';prior=dev/'candidate/coach';meta=j(dev/'source.json');old=j(dev/'build.json');launcher=j(dev/'launcher.json')
assert tree(prior)==meta['source']==old['source']==p1 and old['manifest']==p1web
assert h(kit/'tools/build128.py')==meta['inputs']['builder']
game=out/'source';src=game/'coach';shutil.copytree(dev/'candidate',game)
assert tree(src)==p1 and h(game/'flags.json')==meta['originalFlags'] and len(pins(src))==102 and not mismatched(src)
assert h(src/'src/land.ts')==before and h(src/meta['coach'])==meta['coachHash']
for k,v in meta['changes'].items():assert h(src/k)==v['after']
def apply(name,reverse=False):
 key=here/name
 args=['git','apply','--no-index','--whitespace=error']
 if reverse:args+=['--reverse']
 execute(*args,'--check',key,cwd=src)
 execute(*args,key,cwd=src)
apply('terrain.patch')
assert h(src/'src/land.ts')==after and mismatched(src)==['src/land.ts']
pre=tree(src)
# Check the file hash and also the historical 876-tree hash on the earlier, unintegrated baseline.
# In this private copy, peel off the exact three P1 changes, leaving land.ts untouched.
for d in ('drive-pin.patch','p1-driving.patch','preview.patch'):
 patch=dev/'delta'/d
 assert h(patch)==meta['patches'][d]
 execute('git','apply','--reverse','--no-index','--whitespace=error',patch,cwd=src)
assert tree(src)=='f2f41d89187ee5deb932b5201c8d2a4b92fe84fc5e6fd942b3c5abb52f2cf34e'
for d in ('preview.patch','p1-driving.patch','drive-pin.patch'):
 execute('git','apply','--no-index','--whitespace=error',dev/'delta'/d,cwd=src)
assert tree(src)==pre and mismatched(src)==['src/land.ts']
apply('land-pin.patch')
assert not mismatched(src) and pins(src)==(pins(prior)|{'src/land.ts':after})
assert (src/'tools/m04-69.mjs').read_bytes()==(prior/'tools/m04-69.mjs').read_bytes().replace(before.encode(),after.encode(),1)
updates=[k for k in inventory(prior) if h(prior/k)!=h(src/k)]
assert updates==['src/land.ts','tools/m04-69.mjs']
final=tree(src)
dup=execute('git','apply','--check','--no-index',here/'terrain.patch',cwd=src,required=False)
assert dup.returncode!=0 and 'src/land.ts' in dup.stderr
apply('rollback.patch')
assert tree(src)==p1 and not mismatched(src)
apply('terrain.patch');apply('land-pin.patch')
assert tree(src)==final and not mismatched(src)
for k in ['src/core/manage.ts','src/style.css',meta['coach']]:assert h(src/k)==h(prior/k)
record=dict(archive=archive,p1=p1,p1web=p1web,source=final,files=876,changes={k:dict(before=h(prior/k),after=h(src/k)) for k in updates},onlyNewPin='src/land.ts',pins=102,prePin=pre,priorTerrainTreeVerified=True,prePinRejected=['src/land.ts'],identicalOthers=874,duplicateRefused=True,rollbackVerified=True,defaultOn=True,flags=h(game/'flags.json'),retained={k:h(src/k) for k in ['src/core/manage.ts','src/style.css',meta['coach']]},patches={k:h(here/k)for k in ['terrain.patch','land-pin.patch','rollback.patch']},builder=h(kit/'tools/build128.py'))
write(out/'source.json',record)
print('verified pinned source',final,flush=True)
# Candidate-local dependencies. No package manager, network installation or shared mutable workspace.
libs=out/'node_modules';shutil.copytree(kit/'node_modules',libs)
for n in j(dev/'executables.json'):
 path=libs/n;assert path.resolve().is_relative_to(libs)and path.is_file()
 path.chmod(0o700)
assert len(inventory(libs))==3234
(src/'node_modules').symlink_to(libs,target_is_directory=True)
public=out/'public'
for k,v in inventory(kit/'webA/runner/web').items():
 if k=='index.html'or k.startswith('assets/'):continue
 dst=public/k;dst.parent.mkdir(exist_ok=True,parents=True);shutil.copyfile(v,dst)
assert len(inventory(public))==70
built=out/'production'
execute(sys.executable,'-B',kit/'tools/build128.py',kit/'Four',game,kit/'inputs',public,kit/'ref',kit/'webA/runner',built)
proof=j(built/'proof.json')
assert proof['source']==tree(src)==final and proof['manifest']!=p1web
for k in ['sourceFiles','pins','effective','storage','rejected','entries','identicalAssets','typecheck','runtime','flagsAdded']:assert proof[k]==old[k],k
assert proof['verified']==['OK 101 c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06','OK 101 '+proof['manifest']]
obs=j(built/'observed.json')
assert obs['chunks']==obs['reachable']==29 and len(obs['effective'])==57
web=proof['manifest'];player=out/'WindStars-DryBank-Complete-Terrain-20270101'
player.mkdir()
priorLauncher=dev/'launcher'
assert h(priorLauncher/'play.mjs')==launcher['launcher']=='ea452c32bf9a7537a71e533ce5468baae42e41fd9c31bc4ce3b31dbc465e212b'
for key in ('Play-High.cmd','desktop-save.mjs'):
 shutil.copyfile(priorLauncher/key,player/key)
assert h(player/'desktop-save.mjs')==launcher['port'] and h(player/'Play-High.cmd')==launcher['cmd']
for key in ('web','runtime'):
 shutil.copytree(built/'runner'/key,player/key)
assert len(inventory(player/'runtime'))==17
profile='R8-63-127K-DryBank-Integrated-Terrain-20270101'
raw=(priorLauncher/'play.mjs').read_text()
fp=re.search(r"const fingerprint='([0-9a-f]{64})';",raw)[1]
assert raw.count(p1web)==raw.count(launcher['profile'])==raw.count(fp)==1 and sha(raw.replace(fp,'0'*64).encode())==fp
launch=raw.replace(p1web,web).replace(launcher['profile'],profile).replace(fp,'0'*64)
assert launch.count('0'*64)==1 and 'patched.get'not in launch and 'desktopAssets'not in launch
newfp=sha(launch.encode())
launch=launch.replace('0'*64,newfp)
assert launch.replace(newfp,fp).replace(profile,launcher['profile']).replace(web,p1web)==raw
(player/'play.mjs').write_bytes(launch.encode())
assert execute('node','play.mjs','--verify',cwd=player).stdout.strip()=='OK 101 '+web
assert len(inventory(player))==121
for f in j(built/'manifest.json'):
 p=player/'web'/f['name'];assert h(p)==f['sha256']and p.stat().st_size==f['bytes']
assets=inventory(player/'web/assets')
index,=[k for k in assets if k.startswith('index-') and k.endswith('.js')]
css,=[k for k in assets if k.startswith('index-') and k.endswith('.css')]
assert 'assets/'+css==old['css'] and h(assets[css])==old['cssSHA']
assert h(assets[index])!=old['indexSHA']
note={k:proof[k]for k in ['source','sourceFiles','pins','effective','storage','rejected','entries','identicalAssets','typecheck','runtime','flagsAdded','manifest']}
note.update(index='assets/'+index,indexSHA=h(assets[index]),css='assets/'+css,cssSHA=h(assets[css]),observer=h(built/'observed.json'),chunks=obs['chunks'],reachable=obs['reachable'],direct=True)
status={**launcher,'source':final,'web':web,'profile':profile,'launcher':h(player/'play.mjs'),'index':note['index'],'css':note['css']}
status.pop('qaArchive')
verify()
assert tree(src)==final and not mismatched(src) and h(game/'flags.json')==meta['originalFlags']
write(out/'build.json',note);write(out/'launcher.json',status)
write(out/'files.json',catalog(player))
print('OK integrated',web,final)
