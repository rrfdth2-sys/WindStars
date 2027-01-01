"""Apply exactly the reviewed running-face diff to South Coach 877, reverse, reapply and verify the unchanged high preset."""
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
 data=inventory(folder,True);assert len(data)in (877,878)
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


base='94a55e144e25a955e7b8ee03349955dfe90514923c164a205b6e9fb9b6b83735'
new='60324d9f6141d3f3eec49150504e12092735899e57c7536342d22e2b51e68041'
expected_web='4599d12e3a3eeb3afeca38e49fab5e29e6da3d33bab5d6d58dc8f2110919608f'
p1web='aa1a9a9b84ff0e7544be667bb69db53a90ce922565bc8abbad2a937077ad07da'
prior=root/'source/coach'
priorLauncher=root/'WindStars-South-Coach-20270101'
launcher=j(root/'launcher.json');old=j(root/'build.json')
assert tree(prior)==base==old['source']and not mismatched(prior)and len(pins(prior))==103
assert old['manifest']==launcher['web']==p1web and h(root/'files.json')=='d1558e38fa5d4cbf63fdfea21e92c8d1743d63ab68d027fa731b62d2a2afa458'
assert h(root/'launcher.json')=='2231427c85a724ea5ba06448f9acc9b010932980a21369a66df0562ef0f2bfdf'
def priorFiles():
 t=catalog(priorLauncher)
 if len(t)==123:
  assert execute('sha256sum','--check','--strict','--quiet','SHA256SUMS',cwd=priorLauncher).returncode==0
  assert t.pop('SHA256SUMS')=='e5b5ddf24fb970ca2a46c770800c24aa3a2624bdc3f9468ba995364f15e2fa7e'
  assert t.pop('README.zh-CN.txt')
 return t
assert priorFiles()==j(root/'files.json')
assert h(root/'source.json')=='b3da7b3fc9567804d908663f2ad82ad6592990716089d8ca5fac304183fdb07d'
assert h(root/'build.json')=='a6eb1643c154ebbda1162fa7d70297f3f20790d0778d98ab2656943a8f12e6e4'
assert execute('node','play.mjs','--verify',cwd=priorLauncher).stdout.strip()=='OK 101 '+p1web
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
patch=here/'dock.patch'
assert h(patch)=='10116cb538a20012d0530961a5e332644dcd4c45935ffbf154fcfc4d19636f40'
game=out/'source';src=game/'coach'
shutil.copytree(root/'source',game,ignore=shutil.ignore_patterns('node_modules'))
assert tree(src)==base and h(game/'flags.json')=='c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
def apply(*args,required=True):
 return execute('git','apply','--no-index','--whitespace=error',*args,str(patch),cwd=src,required=required)
apply('--check');apply()
final=tree(src)
files=inventory(src,True);before=inventory(prior,True)
assert final==new and len(files)==878 and set(files)-set(before)=={'src/world/rail-footing.ts'} and not set(before)-set(files)
changed={k:[h(before[k]) if k in before else None,h(f)]for k,f in files.items() if k not in before or h(f)!=h(before[k])}
assert changed==json.loads("{\"src/cartography/m02-jade-mirror-entry.ts\":[\"cd9e86aa78e4c16ca84610ea5b716011cfd3ca7f455bbba8f98a2d6cf911bab3\",\"dab7faa3ffac9e0f317edb3a78327d8f25c9cee1f95f1758297f28ff6400c78d\"],\"src/cartography/m02-loaded-field-preview.ts\":[\"9e4056d279e37dda1fde4e44c101654281a22a0dd0964ec8cb135db60d2c0a8c\",\"4979ee1af6808ea3335a1469267fc56456941b38db197aeb5d8c568af1ef4cd2\"],\"src/cartography/m02-s43-carrier.ts\":[\"23d912c4cd3abc6b563585d5fc4e4203567601c39c3bab3940a6d161693ac656\",\"bb5368182e13c3f9cd6fb3d58a828296647643095d787d401b722fc8819bcbd9\"],\"src/cartography/m02-s43-install.ts\":[\"c29b6ecab45c1ef4c06d098fd62975441d8aee936dead12cb5c5c1fb2c812a40\",\"ba6282b455eed41bf7812c97e98c52d3fd215f7ff7b058dae2bc910b0ed0464a\"],\"src/cartography/m02-world-ride.ts\":[\"cd88bfde96f255744019171462991b3a99f5e406fbd6786595fac4e801f709f3\",\"a6e5b0e02005a2715e3810396b64e3aa266cf3d1d9934ddf3d1e6ce1cf4519d7\"],\"src/game.ts\":[\"1bc82bdbfecb980a264752cdf61193c5dca498317cc1cb0eb8e06956933f8fe5\",\"b99ea8f21aa912c8abda1f8fd6c7e3fc9dfe56281d0983490d960bb36c8a0a6d\"],\"src/physics.ts\":[\"7beee52c5558f34252a57da25db0ddc16fcb5590850c75c1696ec313ec8fb89c\",\"357d030288b8bd534c88726ded98878828ada8afdc6521d8947678a8fde139b7\"],\"src/world/rail-footing.ts\":[null,\"7338b3cd0ae2a290540ddc631dbeac64024064d1fe2e1578fb0b17f4fded0edf\"],\"tools/m04-69.mjs\":[\"a033ba0e8fd698839b4a6ffe0f3d9374685f4b0dfbecd1f928d50d9fc2c01405\",\"b0046636f6e81806821a8e1ebbb43d18045dc6cd2e213bab2f4ce3f385728a08\"]}") and not mismatched(src)
guide='src/preview/m04-tour/guide.ts'
assert h(src/guide)==h(prior/guide)=='e1c219cc4a6a180c7b00ec0d2046325b088803dabc1b6ed50c9014ffc34aa495'
a,b=pins(prior),pins(src)
assert len(b)==105 and a.keys()<=b.keys()and b.keys()-a.keys()=={'src/cartography/m02-s43-install.ts','src/world/rail-footing.ts'}
assert {k for k in a if b[k]!=a[k]}=={'src/cartography/m02-s43-carrier.ts','src/physics.ts','src/game.ts','src/cartography/m02-world-ride.ts'}
assert all(b[k]==a[k]for k in a if k not in changed)
assert len(files)-len(changed)==869
assert apply('--check',required=False).returncode!=0
apply('--check','--reverse');apply('--reverse');assert tree(src)==base
apply();assert tree(src)==final
write(out/'source.json',dict(oldSource=base,oldWeb=p1web,source=final,sourceFiles=878,changed=changed,otherIdentical=869,guide=h(src/guide),
 pins=105,duplicateRefused=True,reverted=base,patch=h(patch),flags=h(game/'flags.json'),dependencies=3234,lock=h(src/'package-lock.json')))
print('source',final,flush=True)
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
assert proof['sourceFiles']==878 and proof['pins']==105 and proof['manifest']==expected_web
for k in ['effective','storage','rejected','entries','identicalAssets','typecheck','runtime','flagsAdded']:assert proof[k]==old[k],k
obs=j(built/'observed.json')
assert obs['chunks']==obs['reachable']==29 and len(obs['effective'])==57
web=proof['manifest'];assert web!=p1web
player=out/'WindStars-South-Foothill-20270101'
player.mkdir()
for key in ('Play-High.cmd','desktop-save.mjs'):
 shutil.copyfile(priorLauncher/key,player/key)
assert h(player/'desktop-save.mjs')==launcher['port'] and h(player/'Play-High.cmd')==launcher['cmd']
for key in ('web','runtime'):
 shutil.copytree(built/'runner'/key,player/key,copy_function=os.link)
assert len(inventory(player/'runtime'))==17
profile='R8-63-127K-South-Foothill-20270101'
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
assert h(assets[index])!=old['indexSHA'] and h(assets[index])=='f0f692e4d82942f4a2c054827f15302ae0951a0a4b330f12e80ba9ad61f02413'
assert 'assets/'+index=='assets/index-BW1nn5aU.js'
oldFiles=priorFiles();same=[k for k,v in catalog(player/'web').items()if oldFiles.get('web/'+k)==v]
assert len(same)==85 and all(oldFiles['runtime/'+k]==v for k,v in catalog(player/'runtime').items())
assert (priorLauncher/'web/index.html').read_text().replace(old['index'],'assets/'+index)==(player/'web/index.html').read_text()
note={k:proof[k]for k in ['source','sourceFiles','pins','effective','storage','rejected','entries','identicalAssets','typecheck','runtime','flagsAdded','manifest']}
note.update(index='assets/'+index,indexSHA=h(assets[index]),css='assets/'+css,cssSHA=h(assets[css]),observer=h(built/'observed.json'),chunks=obs['chunks'],reachable=obs['reachable'],direct=True)
status={**launcher,'source':final,'web':web,'profile':profile,'launcher':h(player/'play.mjs'),'index':note['index'],'css':note['css']}
assert tree(src)==final and tree(prior)==base and not mismatched(src) and priorFiles()==j(root/'files.json')
assert len(inventory(public))==70 and all(h(player/'web'/k)==h(v) for k,v in inventory(public).items())
write(out/'build.json',note);write(out/'launcher.json',status)
write(out/'files.json',catalog(player))

verify_dependencies()
print('OK',web,final,flush=True)
