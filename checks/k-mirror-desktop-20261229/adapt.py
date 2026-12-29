"""Apply the active-slot refresh and 0c50f86 to the exact private Mirror K work tree and local launcher.
No in-place source changes, profile reads, release or archive creation."""
import hashlib,json,os,subprocess,sys,shutil,runpy,difflib
from pathlib import Path
if not __debug__:raise RuntimeError("assertions required")
here=Path(__file__).resolve().parent
base,boot,inputs,public,ref,builder,mirror,meta,up,out=map(lambda x:Path(x).resolve(),sys.argv[1:])
def H(b):return hashlib.sha256(b).hexdigest()
def pin(p):return H(p.read_bytes())
assert pin(builder)=='6e7d609d5973b0c2f2be51ea4a70f2582a4aaf4d53795c57ae3696d3276de224'
assert pin(meta/'stage.json')==pin(mirror/'stage.json')=='098119b408f32af8f1305b95976e925e4c5174400c2a82980816fbe58f94af7b'
assert pin(mirror/'build/observed.json')=='1a320b76c2e28127291b2d54c781a04264b173f20fee19446d3a8c51f1907543'
assert pin(here/'desktop-save.patch')==pin(up/'desktop-save.patch')=='91766883d38b7a61736ccb71c1623180252aac2880fe4210cc77516a9d8bd5f1'
assert pin(up/'desktop-launch.patch')=='028f8b39f6cbaefac8e8315a599b2ed947948ce0be8f1fdb39df5a0c38185ebd'
assert pin(here/'menu_unit.mjs')==pin(up/'menu_unit.mjs')=='d375e0fd66649fea928181c5e20fcf696a0c667ada97120152d9b2eae2b2deb3'
t=runpy.run_path(str(builder))
inv,digest,manifest,read,save=map(t.get,['inventory','digest','manifest','read','save'])
m=read(meta/'stage.json')
original=mirror/'source/coach';entry=mirror/'build/runner'
src=inv(original);web=inv(entry/'web')
assert len(src)==860 and digest(src)==m['source']=='5673107994cd51982fa64cfd7daeb3dafd47df4c0b1cbb60e0d9be22f5451ae7'
assert len(web)==101 and manifest(web)==m['manifest']=='a2026983a823e9bb30962fb1ce716eff692b690c5c15e23a44146146e3d5ac73'
assert pin(entry/'play.mjs')==m['launcher']=='ca808aab0af01e99fecd82333497bcea4ef9025077ee1ff2b8d4459d93c3f2a4'
assert pin(mirror/'source/flags.json')==pin(base/'flags.json')==m['rawFlags']
assert (entry/'Play-High.cmd').read_bytes()==(boot/'Play-High.cmd').read_bytes()
assert not out.exists()and not any(out.is_relative_to(p) for p in [base,boot,inputs,public,ref,mirror,meta,up])
changes=['src/core/files.ts','src/core/manage.ts']
source=out/'source';code=source/'coach';dest=out/'build'
code.mkdir(parents=True,mode=0o700)
for k in src:
 a,b=original/k,code/k
 assert not a.is_symlink()
 b.parent.mkdir(exist_ok=True,parents=True)
 if k in changes:b.write_bytes(src[k])
 else:os.link(a,b)
mods=code/'node_modules';mods.mkdir()
for p in (original/'node_modules').iterdir():
 if not p.name.startswith('.'):(mods/p.name).symlink_to(p.resolve(),target_is_directory=p.is_dir())
shutil.copyfile(mirror/'source/flags.json',source/'flags.json')
def apply(where,diff,reverse=False,expect=True):
 cmd=['git','apply','--no-index','--whitespace=error']+(['-R']if reverse else[])
 a=subprocess.run(cmd+['--check',diff],cwd=where,capture_output=True)
 assert (a.returncode==0)==expect,a.stderr
 if expect:subprocess.run(cmd+[diff],cwd=where,check=True)
patch=here/'desktop-save.patch'
apply(code,patch);apply(code,patch,expect=False)
paired=inv(code)
assert digest(paired)=='6884540e92e98c5f799c6729b0d4dc9000d73dbc9c820ba9a3cf064fc8082a5d'
refresh=here/'backup-menu.patch'
apply(code,refresh);apply(code,refresh,expect=False)
changed=inv(code)
assert [k for k in paired if paired[k]!=changed[k]]==['src/core/manage.ts']
apply(code,refresh,True);assert inv(code)==paired
assert src.keys()==changed.keys() and sorted(k for k in src if src[k]!=changed[k])==changes
apply(code,patch,True);assert inv(code)==src
apply(code,patch);apply(code,refresh);assert inv(code)==changed
t['build'](base,source,inputs,public,ref,boot,dest)
proof=read(dest/'proof.json');actual=read(dest/'observed.json')
assert proof['sourceDelta']==sorted(changes+m['sourceDelta'])and proof['source']==digest(changed)
assert actual==read(mirror/'build/observed.json') and actual['storageTests']==30 and actual['rejectedBeforeRead']==6 and actual['reachable']==29
assert proof['pins']==87 and proof['flagsAdded']==[] and proof['effective']==57
runner=dest/'runner'
newweb=inv(runner/'web')
assert manifest(newweb)==proof['manifest']and len(newweb)==101
assert inv(public).items()<=newweb.items() and len(inv(public))==70
assert {k:H(v) for k,v in newweb.items()if k.endswith('.css')}==m['css']
assert inv(entry/'runtime')==inv(runner/'runtime') and len(inv(runner/'runtime'))==17
assert pin(runner/'Play-High.cmd')==m['cmd']
assert pin(runner/'play.mjs')==proof['launcher']
# Original Four launcher patch cannot apply to Mirror K. Regenerate the metadata only.
prior=out/'old-pair';prior.mkdir()
shutil.copyfile(boot/'play.mjs',prior/'play.mjs')
apply(prior,up/'desktop-launch.patch')
assert pin(prior/'play.mjs')=='8b334bd5a09ab33da5433b54ad540efe3b42529d5e2839b908e721efe93015cb'
stage=out/'entry';stage.mkdir()
shutil.copyfile(entry/'play.mjs',stage/'play.mjs')
apply(stage,up/'desktop-launch.patch',expect=False)
def replace(s,a,b,n=1):
 assert s.count(a)==n,(a,n)
 return s.replace(a,b)
profile='R8-63-127K-Four-Mirror-K-Desktop-Test'
title='R8-63 127K Four Mirror K Desktop Test'
before=(stage/'play.mjs').read_text()
target=replace((prior/'play.mjs').read_text(),'5d1e3b814d05ebee782bb6971aaa27b447230bf8f9f05d1ddfe09a4361f44581',proof['manifest'])
target=replace(target,'R8-63-127K-Four-Export-Private',profile)
target=replace(target,'R8-63 127K Four World Private',title,3)
patch2=out/'desktop-launch.patch'
patch2.write_text(''.join(difflib.unified_diff(before.splitlines(True),target.splitlines(True),'a/play.mjs','b/play.mjs',n=2)))
if (here/patch2.name).exists():assert pin(here/patch2.name)==pin(patch2)
apply(stage,patch2);apply(stage,patch2,expect=False)
assert (stage/'play.mjs').read_text()==target
apply(stage,patch2,True);assert pin(stage/'play.mjs')==m['launcher']
apply(stage,patch2);assert (stage/'play.mjs').read_text()==target
(stage/'play.mjs').replace(runner/'play.mjs')
checks=[]
for folder,expected in [(entry,m['manifest']),(runner,proof['manifest'])]:
 v=subprocess.check_output(['node','play.mjs','--verify'],cwd=folder,text=True).strip()
 assert v=='OK 101 '+expected
 checks.append(v)
assert inv(original)==src and inv(code)==changed and inv(entry/'web')==web and pin(entry/'play.mjs')==m['launcher']
keep=['src/core/save.ts','src/core/m02-save-scope.ts','src/core/u01-v2-copy.ts','src/main.ts','src/game.ts','src/style.css','tools/m04-69.mjs','src/cartography/m02-unified-yard.local.ts','src/cartography/m02-coach-service.local.ts']
assert all(src[k]==changed[k]for k in keep)
info=dict(base='e21d77a0cf5d27b505a34e89dc82e006e68f7d94',input='0c50f864054fcfc4b23830b74525ce38b7697905',
 beforeSource=m['source'],beforeWeb=m['manifest'],beforeLauncher=m['launcher'],profile=profile,
 changes={k:[H(src[k]),H(changed[k])] for k in changes},unchanged={k:H(src[k])for k in keep},
 sameSource=858,sameWeb=sum(web.get(k)==v for k,v in newweb.items()),launcher=pin(runner/'play.mjs'),cmd=m['cmd'],checks=checks,
 pairedSource=digest(paired),reversedMenu=True,patches={p.name:pin(p) for p in [patch,refresh,patch2]},priorLauncherPatch=pin(up/'desktop-launch.patch'),
 priorRefused=True,revertedSourceFiles=860,revertedLauncher=True,reapplyIdentical=True,duplicateRejected=True,
 observer=pin(dest/'observed.json'),builder=pin(builder),replay=pin(Path(__file__)),sameFlagsAndObservations=True,
 runtimeFiles=17,reachable=actual['reachable'],types=proof['typecheck'],**{k:proof[k]for k in ['source','manifest','runtime','effective','pins','entries','sourceFiles','identicalAssets','storage','rejected']})
save(out/'build.json',info)
with (out/'node.json').open('w')as f:
 subprocess.run(['node',here/'menu_unit.mjs',original,code,runner,out],check=True,stdout=f)
u=read(out/'node.json')
assert not u['nativeBridgeInjected'] and len(u['cases'])==31 and u['oldKeys']==6 and u['backupShaUnchanged']
print('Mirror K + paired export',info['manifest'],info['launcher'],len(u['cases']))
