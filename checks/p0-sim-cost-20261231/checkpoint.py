"""Create or verify a PRIVATE R8-69 test checkpoint. Write only to a new directory.
Needs the original, SHA-locked Web companion and lock-matched dependencies.
No release output, no environment exports, no current user state.
"""
from pathlib import Path
import sys,zipfile
home=Path(__file__).resolve().parent
tools=home.parent/'p0-meadow-source-20261231'
sys.path.insert(0,str(tools if tools.is_dir() else home))
from baseline import *
SOURCE_ARCHIVE='WindStars-R8-69-Source849-Private.zip'
WEB_ARCHIVE='WindStars-R8-69-Web.zip'
def create(src,web,on,target):
 lock=load(home/'trial-lock.json')
 assert sha(src.read_bytes())==SZIP and sha(web.read_bytes())==WZIP
 member=(on/lock['path']).read_bytes()
 assert sha(member)==lock['member'] and sha((home/'nested.patch').read_bytes())==lock['patch']
 entries={SOURCE_ARCHIVE:src.read_bytes(),'on/'+lock['path']:member}
 for name in ('trial-lock.json','nested.patch','checkpoint.py'):entries[name]=(home/name).read_bytes()
 for name in ('baseline.py','build.py'):entries[name]=(tools/name).read_bytes()
 entries['README.txt']=(
  'PRIVATE. R8-69 only. HOLD. No installation or release.\n'
  'The unmodified 849-file original and the complete replacement file are here.\n'
  f'Keep the original {WEB_ARCHIVE} separately. Its required SHA256 is {WZIP}.\n'
  'From a fresh private extraction, use Node 24.24.0 and an existing, lock-matched node_modules.\n'
  'python3 -B checkpoint.py restore "$WEB" "$DEPS" "$NEW"\n'
  'The independent original and on source trees are under NEW. Do not use real save data.\n'
  'Full replay, result limitations and the matching evidence are in feature/p0-sim-cost-20261231,\n'
  'checks/p0-sim-cost-20261231/REPLAY.zh-CN.md.\n').encode()
 entries['SHA256SUMS']=''.join(sha(b)+'  '+n+'\n'for n,b in sorted(entries.items())).encode()
 with zipfile.ZipFile(target,'x')as out:
  for n,b in sorted(entries.items()):
   info=zipfile.ZipInfo(n,(2026,12,31,0,0,0))
   info.external_attr=0o100600<<16
   out.writestr(info,b,compress_type=zipfile.ZIP_STORED if n==SOURCE_ARCHIVE else zipfile.ZIP_DEFLATED)
 with zipfile.ZipFile(target)as z:
  assert z.testzip()==None and {n:z.read(n) for n in z.namelist()}==entries
 print(sha(target.read_bytes()),target.stat().st_size)
def restore(web,deps,new):
 assert not new.exists()
 for line in (home/'SHA256SUMS').read_text().splitlines():
  h,n=line.split('  ')
  assert '..' not in Path(n).parts and not Path(n).is_absolute() and sha((home/n).read_bytes())==h
 lock=load(home/'trial-lock.json')
 assert lock['source']==SOURCE and lock['path']=='src/world/solver-regions.ts'
 assert sha((home/'nested.patch').read_bytes())==lock['patch']
 unpack(home/SOURCE_ARCHIVE,web,deps,new/'original')
 before=inventory(new/'original/coach')
 assert sha(before[lock['path']])==lock['original']
 on=new/'on'
 for k,b in before.items():put(on/k,b)
 def apply(reverse):
  subprocess.run(['git','apply','--whitespace=error',*(['--reverse']if reverse else []),str(home/'nested.patch')],cwd=on,check=True)
  a=inventory(on)
  assert digest(a)==(SOURCE if reverse else lock['variant']) and len(a)==849
  if reverse:assert a==before
  else:
   assert [k for k,b in a.items()if before.get(k)!=b]==[lock['path']]
   assert a[lock['path']]==(home/'on'/lock['path']).read_bytes() and sha(a[lock['path']])==lock['member']
 for reverse in (False,True,False):apply(reverse)
 (on/'node_modules').symlink_to(deps,target_is_directory=True)
 assert digest(inventory(new/'original/coach'))==SOURCE
 report=dict(source=SOURCE,sourceZip=SZIP,variant=lock['variant'],webZip=WZIP,web=WEB,files=849,deltaFiles=1,
  patch=lock['patch'],lock=LOCK,forwardReverseForward=True,companionVerify=load(new/'original/recovery.json')['verify'])
 write(new/'restored.json',report)
 print('restored',report['files'],report['variant'])
if __name__=='__main__':
 assert sys.argv[1] in ('create','restore')
 (create if sys.argv[1]=='create' else restore)(*(Path(v).resolve() for v in sys.argv[2:]))
