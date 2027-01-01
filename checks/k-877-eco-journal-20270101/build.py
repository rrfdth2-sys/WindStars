"""Build the journal candidate from an exact unpacked terrain restoration. No browser profile or archive changes."""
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
 data=inventory(folder,True);assert len(data)in (876,877)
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

base='e1974c08bdba785d4a2599d4f8e4ab5016b7f95a7024aced96cec6887e9bc947'
p1web='0422212c037701cba183826049e1f759498144af41b561bfd7d8882b89f4dd56'
prior=root/'source/coach'
priorLauncher=root/'WindStars-DryBank-Complete-Terrain-20270101'
launcher=j(root/'launcher.json');old=j(root/'build.json')
assert tree(prior)==base==old['source'] and not mismatched(prior) and len(pins(prior))==102
assert old['manifest']==launcher['web']==p1web and h(root/'files.json')=='5bd72a5832ad18b521ff1334e0a6ac3292bc6c7e3422991fd8e85965010eda79'
assert catalog(priorLauncher)==j(root/'files.json')and launcher['profile']=='R8-63-127K-DryBank-Integrated-Terrain-20270101'
assert h(priorLauncher/'play.mjs')==launcher['launcher']=='96ccd57ac4784c54045969ac2b8503e8dd713d4ca7ad55cbb7752fc98de3ffe5'
assert h(kit/'tools/build128.py')=='6e7d609d5973b0c2f2be51ea4a70f2582a4aaf4d53795c57ae3696d3276de224'
assert h(here/'journal.patch')=='bb553a1b8b72df2b56738a35c25fa83c9e6315090a3a40aec79c0ebc87073184'
game=out/'source';src=game/'coach'
shutil.copytree(root/'source',game,ignore=shutil.ignore_patterns('node_modules'))
assert tree(src)==base and h(game/'flags.json')=='c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
def apply(reverse=False):
 a=['git','apply','--no-index','--whitespace=error']
 if reverse:a+=['--reverse']
 p=here/'journal.patch'
 execute(*a,'--check',p,cwd=src)
 execute(*a,p,cwd=src)
apply()
final=tree(src)
dup=execute('git','apply','--no-index','--check',here/'journal.patch',cwd=src,required=False)
assert dup.returncode!=0
apply(True)
assert tree(src)==base and not mismatched(src)
apply()
assert tree(src)==final and not mismatched(src)
target=['src/preview/m04-tour/'+k+'.ts' for k in ('windward','roost','cascade','aerie','brook','tea','notes')]
before=inventory(prior,True);after=inventory(src,True)
changed={k:dict(old=h(before[k])if k in before else None,new=h(f))for k,f in after.items()if k not in before or h(f)!=h(before[k])}
assert set(changed)==set(target+['tools/m04-69.mjs'])and set(before).issubset(after)
assert len(after)==877 and pins(src)==(pins(prior)|{k:changed[k]['new']for k in target})
retained=['src/core/save.ts','src/core/manage.ts','src/core/files.ts','src/core/u01-v2-copy.ts','src/core/m02-save-scope.ts','src/exploration/pilgrimage.ts','src/main.ts','src/map.ts','src/character.ts','src/land.ts','src/physics.ts','src/style.css','src/perf-travel.ts','src/game.ts']
record=dict(oldSource=base,source=final,oldWeb=p1web,changed=changed,retained={k:h(src/k)for k in retained},unchanged=869,patchSHA=h(here/'journal.patch'),flags=h(game/'flags.json'),duplicateRefused=True,reverseVerified=base,kit=h(kit/'tools/build128.py'))
write(out/'source.json',record)
print('source',final,flush=True)
libs=root/'node_modules'
assert len(inventory(libs))==3234
(src/'node_modules').symlink_to(libs,target_is_directory=True)
public=root/'public'
built=out/'production'
execute(sys.executable,'-B',kit/'tools/build128.py',kit/'Four',game,kit/'inputs',public,kit/'ref',kit/'webA/runner',built)
proof=j(built/'proof.json')
assert proof['source']==tree(src)==final and proof['manifest']!=p1web
assert proof['sourceFiles']==877 and proof['pins']==103
for k in ['effective','storage','rejected','entries','identicalAssets','typecheck','runtime','flagsAdded']:assert proof[k]==old[k],k
obs=j(built/'observed.json')
assert obs['chunks']==obs['reachable']==29 and len(obs['effective'])==57
web=proof['manifest'];player=out/'WindStars-Journal-20270101'
player.mkdir()
for key in ('Play-High.cmd','desktop-save.mjs'):
 shutil.copyfile(priorLauncher/key,player/key)
assert h(player/'desktop-save.mjs')==launcher['port'] and h(player/'Play-High.cmd')==launcher['cmd']
for key in ('web','runtime'):
 shutil.copytree(built/'runner'/key,player/key)
assert len(inventory(player/'runtime'))==17
profile='R8-63-127K-Eco-Journal-20270101'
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
assert tree(src)==final and tree(prior)==base and not mismatched(src) and catalog(priorLauncher)==j(root/'files.json')
assert len(inventory(public))==70 and all(h(player/'web'/k)==h(v) for k,v in inventory(public).items())
write(out/'build.json',note);write(out/'launcher.json',status)
write(out/'files.json',catalog(player))
print('OK integrated',web,final)
