"""Build only the isolated candidate. Use the original 101-file runner as the reference."""
from pathlib import Path
import os,sys,subprocess,json,hashlib
assert __debug__
L,U,P,Z=map(lambda x:Path(x).resolve(),sys.argv[1:])
sys.path.insert(0,str(L))
from build import inventory,sha,digest,manifest,read,save,build,FOUR,MANIFEST
orig=P/'Four'; candidate=Z/'trial';code=candidate/'coach'
baseline=inventory(orig/'coach');flags=read(orig/'flags.json')
assert digest(baseline)==FOUR and manifest(inventory(P/'webA/runner/web'))==MANIFEST
delta=read(U/'reversal.json')
assert len(delta)==3
flag='VITE_WS_PRIVATE_P0_STATIC_128'
gate='tools/m04-69.mjs'
assert flag not in flags
flags[flag]='1'
def once(t,a,b):
 assert t.count(a)==1
 return t.replace(a,b)
if not candidate.exists():
 code.mkdir(parents=True)
 for k,b in baseline.items():
  f=code/k;f.parent.mkdir(exist_ok=True,parents=True)
  if k in delta or k==gate:f.write_bytes(b)
  else:os.link(orig/'coach'/k,f)
 (code/'node_modules').mkdir()
 for f in (orig/'coach/node_modules').iterdir():
  if f.name.startswith('.'):continue
  (code/'node_modules'/f.name).symlink_to(f.resolve())
 subprocess.run(['git','apply','--no-index','--whitespace=error',U/'candidate.patch'],cwd=code,check=True)
 source=(code/gate).read_text()
 old=json.loads(source.split('const proof=')[1].split('\nfunction attachRidge')[0])
 assert all(sha(baseline[k])==v for k,v in old['files'].items())
 new=json.loads(json.dumps(old))
 for k,t in delta.items():
  assert sha(baseline[k])==t['original']and sha((code/k).read_bytes())==t['applied']
  new['files'][k]=t['applied']
 marker='  for(const [key,v] of Object.entries(active))'
 source=once(source,marker,f'  if(env.{flag}==="1")active.{flag}="1"\n'+marker)
 source=once(source,json.dumps(old,indent=2,ensure_ascii=False),json.dumps(new,indent=2,ensure_ascii=False))
 (code/gate).write_text(source)
 save(candidate/'flags.json',flags)
 assert digest(inventory(orig/'coach'))==FOUR
assert read(candidate/'flags.json')==flags
cur=inventory(code)
assert cur.keys()==baseline.keys() and {k for k in baseline if cur[k]!=baseline[k]}==set(delta)|{gate}
assert all(sha(cur[k])==t['applied']for k,t in delta.items())
dest=Z/'webB'
if not (dest/'proof.json').exists():build(orig,candidate,P/'inputs',P/'public',P/'ref',P/'webA/runner',dest)
proof=read(dest/'proof.json')
assert proof['flagsAdded']==[flag]and proof['source']==digest(cur)and proof['sourceDelta']==sorted(set(delta)|{gate})
assert proof['typecheck']and proof['entries']==101 and proof['storage']==30 and proof['identicalAssets']==70
assert read(dest/'observed.json')['effective']==read(P/'webA/observed.json')['effective']|{flag:'1'}
assert manifest(inventory(dest/'runner/web'))==proof['manifest']and digest(inventory(orig/'coach'))==FOUR
assert manifest(inventory(P/'webA/runner/web'))==MANIFEST
print('verified high builds',proof['manifest'],proof['pins'],proof['sameWeb'])
