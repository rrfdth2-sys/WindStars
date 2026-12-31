"""Private source and recovery capsule. The exact historical offline archive supplies the locked assets and dependencies."""
from stage import *
import zipfile
BASEZIP='WindStars-Mirror-K-454818c-Offline-Private-20261231.zip'
BASESHA='49791cb44e4caf10076cda719913d0028e0a5cfb2ac4c8882a568aec813f823f'
METASHA='9f52f0d2337e5ae5964b4e8d75533c1f8a7f1e8c351f82379d77c3d1c1132d9a'
def reference(kit,original):
 assert sha(original.read_bytes())==BASESHA
 pins=kit/'bundle.json'
 assert sha(pins.read_bytes())==METASHA
 rows=load(pins)['files']
 assert len(rows)==5984 and all(sha((kit/k).read_bytes())==v for k,v in rows.items())
 assert sum(k.startswith('node_modules/')for k in rows)==3234
 return rows
def create(kit,original,d,target):
 pins=reference(kit,original)
 stamp=load(here/'trial-lock.json')
 tree=inventory(d/'on')
 assert len(tree)==870 and digest(tree)==stamp['trial']
 assert [k for k,b in tree.items()if sha(b)!=pins['seat/coach/'+k]]==[member]
 entries={'coach/'+k:v for k,v in tree.items()}
 entries['original/'+member]=(kit/'seat/coach'/member).read_bytes()
 for k in ['checkpoint.py','stage.py','trial-lock.json','deck.patch','fault.mjs','prepare.py','candidate.mjs','tap.mjs','runner.mjs','route.mjs','audit.py','station.mjs']:
  entries[k]=(here/k).read_bytes()
 for k in ['bundle.json','seat/flags.json','expected/seat/observed.json','expected/seat/manifest.json']:
  entries['locked/'+k]=(kit/k).read_bytes()
 for k in pins:
  if k.startswith(('inputs/','ref/')):entries['locked/'+k]=(kit/k).read_bytes()
 entries['README.txt']=(
  'PRIVATE SOURCE ONLY. SAFETY HOLD. Do not use for gameplay or delivery.\n'
  '870 files from the isolated experiment. Keep the unchanged offline companion for all locked dependencies.\n'
  f'{BASEZIP}\nSHA256 {BASESHA}\n'
  'Use an empty private destination. See checks/p0-rail-870-20261231/REPLAY.zh-CN.md on feature/p0-rail-870-20261231.\n'
  'python3 -B checkpoint.py restore "$KIT" "$BASEZIP" "$NEW"\n'
  'The isolated fault test must continue to record the raw-foreign failure.\n').encode()
 entries['SHA256SUMS']=''.join(sha(v)+'  '+k+'\n'for k,v in sorted(entries.items())).encode()
 with zipfile.ZipFile(target,'x')as z:
  for k,v in sorted(entries.items()):
   assert not k.startswith('/') and '..'not in Path(k).parts and 'node_modules'not in Path(k).parts
   info=zipfile.ZipInfo(k,(2026,12,31,0,0,0));info.external_attr=0o100600<<16
   z.writestr(info,v,compress_type=zipfile.ZIP_DEFLATED)
 with zipfile.ZipFile(target)as z:
  assert z.testzip()==None and sorted(z.namelist())==sorted(entries)
  assert all(z.read(k)==v for k,v in entries.items())
 print(sha(target.read_bytes()),target.stat().st_size,len(entries))
def restore(kit,original,d):
 assert not d.exists()
 pins=reference(kit,original)
 for s in (here/'SHA256SUMS').read_text().splitlines():
  h,k=s.split('  ')
  assert not k.startswith('/')and '..'not in Path(k).parts and sha((here/k).read_bytes())==h
 for k,v in inventory(here/'locked').items():
  assert sha(v)==(METASHA if k=='bundle.json'else pins[k])
 base=inventory(kit/'seat/coach')
 assert len(base)==870 and digest(base)==ROOT and (here/'original'/member).read_bytes()==base[member]
 for k,v in base.items():put(d/'source'/k,v)
 (d/'source/node_modules').symlink_to(kit/'node_modules',target_is_directory=True)
 stage(d)
 candidate=inventory(d/'on')
 assert candidate==inventory(here/'coach')
 put(d/'A/observed.json',(kit/'expected/seat/observed.json').read_bytes())
 subprocess.run(['node',here/'fault.mjs',d],check=True)
 assert load(d/'fault.json')['mismatch']==['raw-foreign']
 receipt=dict(baseArchive=BASEZIP,kitHash=BASESHA,kitPins=METASHA,pins=len(pins),dependencies=3234,source=ROOT,
   candidate=digest(candidate),candidateFiles=len(candidate),changes=1,reverseForward=True,faultSha=sha((d/'fault.json').read_bytes()))
 write(d/'restore.json',receipt)
 print('recovered both source trees and the rejection test')
if __name__=='__main__':
 assert sys.argv[1]in ('create','restore')
 (create if sys.argv[1]=='create'else restore)(*(Path(v).resolve()for v in sys.argv[2:]))
