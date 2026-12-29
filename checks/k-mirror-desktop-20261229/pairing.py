"""Offline cross-check the private preview against its build and both mismatch directions.
Use an empty same-filesystem directory. No browser, extraction, profile or in-place edit.
"""
from pathlib import Path
import hashlib,json,os,subprocess,sys,zipfile
if not __debug__:raise RuntimeError('assertions required')
old,new,archive,assets,temp=map(lambda x:Path(x).resolve(),sys.argv[1:])
here=Path(__file__).resolve().parent
def h(b):return hashlib.sha256(b).hexdigest()
def pin(p):return h(p.read_bytes())
def paths(folder):return {p.relative_to(folder).as_posix():p for p in folder.rglob('*')if p.is_file()}
proof=json.loads((here/'build.json').read_bytes())
assert not temp.exists()and not any(temp.is_relative_to(x)for x in (old,new,assets,here))
base,test=[f/'build/runner'for f in (old,new)]
a,b=[f/'source/coach/src/core'for f in (old,new)]
assert pin(archive)=='39697d2d3624c8f0bbdd238d9260e4890ea58979e1729708b1086bc9bafdd65f'
assert pin(base/'play.mjs')==proof['beforeLauncher']and pin(test/'play.mjs')==proof['launcher']
assert pin(base/'Play-High.cmd')==pin(test/'Play-High.cmd')==proof['cmd']
assert pin(a/'save.ts')==pin(b/'save.ts')==proof['unchanged']['src/core/save.ts']
files={k:p for k,p in paths(base).items()if k.startswith(('web/','runtime/'))or k in ['Play-High.cmd','play.mjs']}
with zipfile.ZipFile(archive)as z:
 assert len(z.infolist())==127 and len(files)==120
 assert all(z.read('WindStars-R8-63-127K-Four-Mirror-K-Preview/'+n)==p.read_bytes()for n,p in files.items())
public=paths(assets)
assert len(public)==70
assert all(pin(p)==pin(base/'web'/k)==pin(test/'web'/k)for k,p in public.items())
before,after=[(x/'files.ts').read_text()for x in (a,b)]
start=before.split('export async function output(')[0]
assert after.startswith(start)
def extract(s):
 return s[s.index('    if (!exportChannel) throw'):s.index('  const url = URL.createObjectURL(file);')]
native=extract(before)
assert native==extract(after)
assert 'if (android && !exportChannel && file.type === "application/json")'in after
assert 'const offer = await desktopReceipt(name);\n    if (!exportChannel)'in after
assert 'if (android && !desktop)'in after
def importing(p):
 s=(p/'manage.ts').read_text()
 return s[s.index('  saves.onchange = guard('):]
assert importing(a)==importing(b)
temp.mkdir(mode=0o700)
results=[]
for i,app in enumerate([base,test]):
 for j,world in enumerate([base,test]):
  folder=temp/(str(i)+str(j));folder.mkdir()
  for k,p in [('play.mjs',app/'play.mjs'),('Play-High.cmd',app/'Play-High.cmd')]+[(k+'/'+n,p)for k in ('web','runtime')for n,p in paths(world/k).items()]:
   dest=folder/k
   assert not p.is_symlink()
   dest.parent.mkdir(parents=True,exist_ok=True);os.link(p,dest)
  proc=subprocess.run(['node','play.mjs','--verify'],cwd=folder,env={'HOME':str(temp),'PATH':os.environ['PATH'],'LANG':'C.UTF-8'},capture_output=True,text=True)
  if i==j:
   assert proc.returncode==0 and proc.stdout.strip()==proof['checks'][i] and not proc.stderr
  else:
   assert proc.returncode==1 and '游戏文件不完整或来自不同版本'in proc.stderr and not proc.stdout
  results.append(dict(launcher=['base','fixed'][i],web=['base','fixed'][j],exit=proc.returncode,matched=i==j))
assert pin(archive)=='39697d2d3624c8f0bbdd238d9260e4890ea58979e1729708b1086bc9bafdd65f'
print(json.dumps(dict(scope='offline verification and source comparison only',script=pin(Path(__file__)),
 archive=pin(archive),entryFilesCompared=len(files),identicalAssets=len(public),cmd=proof['cmd'],
 nativeListenerAndHaptics=h(start.encode()),nativeSend=h(native.encode()),importHandler=h(importing(a).encode()),
 bridgeInjected=False,nativeRun=False,matrix=results),indent=2))
