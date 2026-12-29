"""Rebuild against clean Four using the original entry, no release directories or browser profiles."""
from pathlib import Path
import hashlib,json,runpy,sys,os,subprocess,shutil
if not __debug__:raise RuntimeError("assertions required")
mode=sys.argv[1]
base,inputs,public,reference,boot,observer,builder,out=map(lambda x:Path(x).resolve(),sys.argv[2:])
here=Path(__file__).resolve().parent
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert sha(builder)=='6e7d609d5973b0c2f2be51ea4a70f2582a4aaf4d53795c57ae3696d3276de224'
assert sha(observer)=='1a320b76c2e28127291b2d54c781a04264b173f20fee19446d3a8c51f1907543'
tool=runpy.run_path(str(builder))
inv,digest,read,save,manifest=map(tool.get,('inventory','digest','read','save','manifest'))
original=base/'coach';source=out/'source';code=source/'coach';dest=out/'build'
tree=inv(original)
assert len(tree)==857 and digest(tree)==tool['FOUR'] and sha(boot/'play.mjs')==tool['LAUNCH']
assert sha(boot/'Play-High.cmd')=='b167ded1f322e20495853313f5f96ff5bcc02f341b4d65d6847e310fa33dcc62'
assert all(x!=out and x not in out.parents for x in [original,boot,public,here])
def change(path,name,reverse=False):
 delta=here/name
 for op in (['--check'],[]):
  subprocess.run(['git','apply',*op,*(['-R'] if reverse else []),str(delta)],check=True,cwd=path)
def duplicate(path,name):
 return subprocess.run(['git','apply','--check',str(here/name)],cwd=path,stderr=subprocess.PIPE).returncode!=0
changes=['src/core/files.ts','src/core/manage.ts']
keep=['src/core/save.ts','src/core/u01-v2-copy.ts','src/core/m02-save-scope.ts','src/main.ts','src/game.ts','src/style.css','tools/m04-69.mjs']
if mode=='source':
 assert not source.exists() and not dest.exists()
 code.mkdir(mode=0o700,parents=True)
 for n in tree:
  a,b=original/n,code/n
  b.parent.mkdir(exist_ok=True,parents=True)
  assert not a.is_symlink()
  if n in changes:shutil.copyfile(a,b)
  else:os.link(a,b)
 mods=code/'node_modules';mods.mkdir()
 for p in (original/'node_modules').iterdir():
  if not p.name.startswith('.'):(mods/p.name).symlink_to(p.resolve(),target_is_directory=p.is_dir())
 shutil.copyfile(base/'flags.json',source/'flags.json')
 change(code,'desktop-save.patch')
 assert duplicate(code,'desktop-save.patch')
 change(code,'desktop-save.patch',True)
 assert inv(code)==tree
 change(code,'desktop-save.patch')
 changed=inv(code)
 assert sorted(n for n in changed if changed[n]!=tree.get(n))==changes and len(changed)==len(tree)
 assert all(sha(code/n)==sha(original/n) for n in keep)
 tool['build'](base,source,inputs,public,reference,boot,dest)
 assert inv(code)==changed and inv(original)==tree
elif mode=='entry':
 proof=read(dest/'proof.json')
 assert proof['source']==digest(inv(code)) and proof['sourceDelta']==changes
 assert read(dest/'observed.json')==read(observer)
 assert proof['effective']==57 and proof['pins']==83 and proof['flagsAdded']==[]
 assert proof['storage']==30 and proof['rejected']==6 and proof['typecheck']
 assert proof['entries']==101 and proof['identicalAssets']==70
 folder=out/'entry-check'
 folder.mkdir()
 script=folder/'play.mjs'
 shutil.copyfile(boot/'play.mjs',script)
 change(folder,'desktop-launch.patch')
 assert duplicate(folder,'desktop-launch.patch')
 target=sha(script)
 change(folder,'desktop-launch.patch',True)
 assert sha(script)==tool['LAUNCH']
 change(folder,'desktop-launch.patch')
 assert sha(script)==target
 run=dest/'runner'
 assert sha(run/'play.mjs')==proof['launcher']
 # Write a new file, even if the source is linked by an older build utility.
 script.replace(run/'play.mjs')
 for root,stamp in [(run,proof['manifest']),(boot,tool['MANIFEST'])]:
  assert manifest(inv(root/'web'))==stamp
  assert subprocess.check_output(['node','play.mjs','--verify'],cwd=root,text=True).strip()=='OK 101 '+stamp
 assert sha(boot/'play.mjs')==tool['LAUNCH']
 assert inv(original)==tree and sha(source/'flags.json')==sha(base/'flags.json')
 for k in ['elapsedS','maxBuildChildKiB']:proof.pop(k)
 proof.update(beforeSource=tool['FOUR'],beforeWeb=tool['MANIFEST'],beforeLauncher=tool['LAUNCH'],launcher=target,
   unchanged={k:sha(original/k)for k in keep},builder=sha(builder),replay=sha(Path(__file__)),observer=sha(observer),
   patches={k:sha(here/k)for k in ['desktop-save.patch','desktop-launch.patch']},before={k:sha(original/k)for k in changes},
   after={k:sha(code/k)for k in changes},reversible=True,duplicateRejected=True,sourceFilesRestored=857,
   alternateProfile=True,oldLauncherUntouched=True,buildBase='63de75b59f15aaf1cebbc80daa60313360e010ab',
   crestChanges='neither',android='NOT RUN',windows='NOT RUN')
 save(out/'build-export.json',proof)
 print(proof['manifest'],target)
else:raise ValueError(mode)
