"""Rebuild only the existing mine directions on the precise 878 tree. No package is created."""
from pathlib import Path
import os,sys,re,shutil,subprocess,hashlib,json
if not __debug__:raise SystemExit('enable assertions')
os.umask(0o077)
here=Path(__file__).resolve().parent
root,kit,out=[Path(a).resolve()for a in sys.argv[1:]]
assert not out.exists()and out.parent.is_dir()and not out.is_relative_to(root)and not out.is_relative_to(kit)
assert shutil.disk_usage(out.parent).free>180*1024*1024
out.mkdir()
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
 data=inventory(folder,True);assert len(data)==878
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


base='5cb5bdcd19431db0ccfe3d9c0e7ce5f7bf16382f828192f9c4afca26a22bb219'
p1web='781bdc8e9b83e1d8d3b1b0cc7d8eeadac86451729c1a91cbcfea27db0089ac62'
prior=root/'source/coach';priorLauncher=root/'local-preview'
launcher=j(root/'launcher.json');old=j(root/'build.json')
for p,v in {'source.json':'8858d87c43a5809940ddcf784d34d9f17ed612441308af9e91f05a885bf2f164','build.json':'ecc03de16b9224f793e69c9482395f5d501f286897fa79625af27aa181268ac2','launcher.json':'8edd1add7dcbe9adb7d87946b31bdc5ad394c21bbb024ab50ae3ea2b3bfef58f','files.json':'78086dd9d88a842eef246a715835821ae2eaf5af1429c847b31d16a8941e67fe'}.items():assert h(root/p)==v
assert tree(prior)==base==launcher['source'] and not mismatched(prior)and len(pins(prior))==105
def priorFiles():return catalog(priorLauncher)
assert priorFiles()==j(root/'files.json')
assert execute('node','play.mjs','--verify',cwd=priorLauncher).stdout.strip()=='OK 101 '+p1web== 'OK 101 '+launcher['web']
assert h(kit/'tools/build128.py')=='6e7d609d5973b0c2f2be51ea4a70f2582a4aaf4d53795c57ae3696d3276de224'
assert h(kit.parent/'SHA256SUMS')=='32da9a8a3c165830942ed0890b7beaca89894ec4060f6914d32a7b5ef55176f1'
libs=(prior/'node_modules').resolve()
dep={s.split('  ',1)[1][4:]:s.split('  ',1)[0]for s in (kit.parent/'SHA256SUMS').read_text().splitlines() if s.split('  ',1)[1].startswith('kit/')}
def verify_dependencies():
 for k,v in dep.items():
  if k.startswith('node_modules/'):assert h(libs/k[len('node_modules/'):])==v,k
  elif k.startswith(('tools/','inputs/','ref/')):assert h(kit/k)==v,k
 assert sum(k.startswith('node_modules/') for k in dep)==len(inventory(libs))==3234
verify_dependencies()
patch=here/'directions.patch'
assert h(patch)=='3bf8ff5472f91fc1ddde569c5b22dbe6578084768aef13952ec8b0880d290b08'
game=out/'source';src=game/'coach'
shutil.copytree(root/'source',game,ignore=shutil.ignore_patterns('node_modules'))
assert tree(src)==base and h(game/'flags.json')=='c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
def apply(*args,required=True):
 return execute('git','apply','--no-index','--whitespace=error','--unidiff-zero',*args,str(patch),cwd=src,required=required)
apply('--check');apply()
main='src/main.ts';tool='tools/m04-69.mjs'
assert mismatched(src)==[main]
a=h(prior/main);b=h(src/main);raw=(src/tool).read_bytes()
assert raw.count(a.encode())==1
(src/tool).write_bytes(raw.replace(a.encode(),b.encode()))
assert pins(prior)|{main:b}==pins(src) and not mismatched(src)
final=tree(src)
assert apply('--check',required=False).returncode!=0
apply('--reverse');(src/tool).write_bytes(raw);assert tree(src)==base
apply();(src/tool).write_bytes(raw.replace(a.encode(),b.encode()));assert tree(src)==final
changed={k:[h(prior/k),h(f)]for k,f in inventory(src,True).items()if h(f)!=h(prior/k)}
assert set(changed)=={main,tool}
write(out/'source.json',dict(oldSource=base,oldWeb=p1web,source=final,sourceFiles=878,changed=changed,otherIdentical=876,pins=105,reverted=base,patch=h(patch),flags=h(game/'flags.json'),dependencies=3234,lock=h(src/'package-lock.json')))
print('Building',final,flush=True)
(src/'node_modules').symlink_to(libs,target_is_directory=True)
# The pinned builder links the runner on the destination volume.
runner=kit/'webA/runner'
if runner.stat().st_dev!=out.stat().st_dev:
 staging=out/'webA'
 shutil.copytree(runner,staging)
 assert catalog(staging)==catalog(runner)
 runner=staging
public=libs.parent/'public'
assert len(inventory(public))==70 and all(h(priorLauncher/'web'/k)==h(p)for k,p in inventory(public).items())
built=out/'production'
execute(sys.executable,'-B',kit/'tools/build128.py',kit/'Four',game,kit/'inputs',public,kit/'ref',runner,built)
proof=j(built/'proof.json')
assert proof['source']==tree(src)==final and proof['manifest']!=p1web
assert proof['sourceFiles']==878 and proof['pins']==105
for k in ['effective','storage','rejected','entries','identicalAssets','typecheck','runtime','flagsAdded']:assert proof[k]==old[k],k
obs=j(built/'observed.json')
assert obs['chunks']==obs['reachable']==29 and len(obs['effective'])==57
web=proof['manifest'];assert web!=p1web
player=out/'local-preview'
player.mkdir()
for key in ('Play-High.cmd','desktop-save.mjs'):
 shutil.copyfile(priorLauncher/key,player/key)
assert h(player/'desktop-save.mjs')==launcher['port'] and h(player/'Play-High.cmd')==launcher['cmd']
for key in ('web','runtime'):
 shutil.copytree(built/'runner'/key,player/key,copy_function=os.link)
assert len(inventory(player/'runtime'))==17
profile='R8-63-127K-878-Silver-Return-HUD-20270101'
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
oldFiles=priorFiles();same=[k for k,v in catalog(player/'web').items()if oldFiles.get('web/'+k)==v]
assert len(same)>=84 and all(oldFiles['runtime/'+k]==v for k,v in catalog(player/'runtime').items())
assert (priorLauncher/'web/index.html').read_text().replace(old['index'],'assets/'+index)==(player/'web/index.html').read_text()
note={k:proof[k]for k in ['source','sourceFiles','pins','effective','storage','rejected','entries','identicalAssets','typecheck','runtime','flagsAdded','manifest']}
note.update(index='assets/'+index,indexSHA=h(assets[index]),css='assets/'+css,cssSHA=h(assets[css]),observer=h(built/'observed.json'),chunks=obs['chunks'],reachable=obs['reachable'],direct=True,unchangedWebFiles=len(same))
status={**launcher,'source':final,'web':web,'profile':profile,'launcher':h(player/'play.mjs'),'index':note['index'],'css':note['css']}
assert tree(src)==final and tree(prior)==base and not mismatched(src) and priorFiles()==j(root/'files.json')
assert len(inventory(public))==70 and all(h(player/'web'/k)==h(v) for k,v in inventory(public).items())
write(out/'build.json',note);write(out/'launcher.json',status)
write(out/'files.json',catalog(player))

verify_dependencies()
print('OK',web,final,flush=True)
