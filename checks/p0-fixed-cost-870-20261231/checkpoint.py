"""Private overlay, input locks, raw records. Requires the retained exact 454818c offline companion."""
from stage import *
import zipfile
BASEZIP='WindStars-Mirror-K-454818c-Offline-Private-20261231.zip'
BASESHA='49791cb44e4caf10076cda719913d0028e0a5cfb2ac4c8882a568aec813f823f'
METASHA='9f52f0d2337e5ae5964b4e8d75533c1f8a7f1e8c351f82379d77c3d1c1132d9a'
def reference(kit,original):
 assert sha(original.read_bytes())==BASESHA
 meta=kit/'bundle.json'
 assert sha(meta.read_bytes())==METASHA
 pins=load(meta)['files']
 assert len(pins)==5984 and all(sha((kit/k).read_bytes())==v for k,v in pins.items())
 assert sum(k.startswith('node_modules/')for k in pins)==3234
 return pins
def create(kit,original,d,ref,target):
 pins=reference(kit,original)
 lock=load(here/'trial-lock.json')
 tree=inv(d/'on')
 assert len(tree)==870 and digest(tree)==lock['trial']
 assert sorted(k for k,b in tree.items() if sha(b)!=pins['seat/coach/'+k])==sorted(files)
 code='checks/'+here.name+'/'
 e={'on/'+k:v for k,v in tree.items()}
 for k in files:e['original/'+k]=(kit/'seat/coach'/k).read_bytes()
 for k in ['bundle.json','seat/flags.json','expected/seat/observed.json','expected/seat/manifest.json']:
  e['locked/'+k]=(kit/k).read_bytes()
 for k in pins:
  if k.startswith(('inputs/','ref/')):e['locked/'+k]=(kit/k).read_bytes()
 for k in ['prepare.py','lineage.json','tap.mjs','station.mjs','route.mjs','station-A.json']:
  e['checks/'+prior.name+'/'+k]=(prior/k).read_bytes()
 for k in ['env.mjs','thread.c']:e['checks/p0-mobile-present-20261230/'+k]=(here.parent/'p0-mobile-present-20261230'/k).read_bytes()
 for item in here.iterdir():
  if item.name not in ['SHA256SUMS','restore.json','README.zh-CN.md','REPLAY.zh-CN.md'] and item.is_file():
   assert item.suffix in ('.py','.mjs','.patch','.json','.csv')
   e[code+item.name]=item.read_bytes()
 for name in ['original.json','original.json.v8','census.json','countB.json','A1.json','B.json','A2.json','fault-fixture1.mjs']:
  e['raw/'+name]=(d/name).read_bytes()
 for label,source in [('A',ref),('B',d/'B'),('Web',d/'Web')]:
  for k in ['dom.json','observed.json','package.json','trace-build.json']:
   e['measured/'+label+'/'+k]=(source/k).read_bytes()
  listing=inv(source/'web')
  assert len(listing)==101
  hashes={k:sha(b) for k,b in listing.items()}
  e['measured/'+label+'/web-lock.json']=(json.dumps(hashes,sort_keys=True,indent=1)+'\n').encode()
  for k,b in listing.items():
   if k.endswith(('.html','.css','.js')) and not k.startswith('basis/'):e['measured/'+label+'/web/'+k]=b
 e["measured/Web/lab-only.mjs"]=(d/"Web/lab-only.mjs").read_bytes()
 # All large resources, project dependencies and original locked build inputs
 # can be recovered from the companion without duplicating a second 95 MB kit.
 e['README.txt']=(
  'Private engineering evidence. HOLD. Do not launch or distribute as a game build.\n'
  'Companion archive '+BASEZIP+' SHA256 '+BASESHA+'\n'
  'The on tree preserves the source overlay only. Its original pins are intentionally unchanged.\n'
  'Use the pre-transform and untouched original source for measurements. Never re-sign the map.\n'
  'Use a new private directory. No user save or external download is required.\n'
  'python3 -B '+code+'checkpoint.py restore "$KIT" "$BASEZIP" "$NEW"\n'
  'See REPLAY.zh-CN.md on feature/p0-fixed-cost-870-20261231 for the optional native measurements.\n').encode()
 e['SHA256SUMS']=''.join(sha(v)+'  '+k+'\n'for k,v in sorted(e.items())).encode()
 with zipfile.ZipFile(target,'x')as z:
  for k,v in sorted(e.items()):
   assert not k.startswith('/') and '..'not in Path(k).parts and 'node_modules'not in Path(k).parts
   assert not k.endswith(('.pem','.jks','.key','.apk','.keystore','.glb','.node')) and not Path(k).name.startswith('.env')
   info=zipfile.ZipInfo(k,(2026,12,31,0,0,0));info.external_attr=0o100600<<16
   z.writestr(info,v,compress_type=zipfile.ZIP_DEFLATED)
 with zipfile.ZipFile(target)as z:
  assert z.testzip() is None and sorted(z.namelist())==sorted(e)
  assert all(z.read(k)==v for k,v in e.items())
 print(sha(target.read_bytes()),target.stat().st_size,len(e))
def restore(kit,original,d):
 assert not d.exists()
 pins=reference(kit,original)
 root=here.parent.parent
 for s in (root/'SHA256SUMS').read_text().splitlines():
  h,k=s.split('  ')
  assert not k.startswith('/')and '..'not in Path(k).parts and sha((root/k).read_bytes())==h
 for k,v in inv(root/'locked').items():assert sha(v)==(METASHA if k=='bundle.json'else pins[k])
 source=kit/'seat/coach'
 tree=inv(source)
 lock=load(here/'trial-lock.json')
 assert len(tree)==870 and digest(tree)==lock['original']
 for k in files:assert tree[k]==(root/'original'/k).read_bytes()
 for k,v in tree.items():put(d/'source'/k,v)
 stage(d/'source',d)
 assert inv(d/'on')==inv(root/'on')
 for name in ['A1','B','A2']:
  assert sha((root/'raw'/(name+'.json')).read_bytes())==load(here/'raw-sha256.json')[name]
 subprocess.run([sys.executable,'-B',here/'samples.py',root/'raw/original.json.v8'],check=True)
 subprocess.run([sys.executable,'-B',here/'analyze.py'],check=True)
 subprocess.run([sys.executable,'-B',here/'safety.py'],check=True)
 for label in ['A','B','Web']:
  p=root/'measured'/label
  assert load(p/'observed.json')==load(kit/'expected/seat/observed.json')
  inside=inv(p/'web')
  web=load(p/'web-lock.json')
  assert all(sha(v)==web[k] for k,v in inside.items())
  assert len(web)==101 and sum(k.endswith('.js')for k in inside)==29
  assert set(web.values())-set(map(sha,inside.values()))<=set(pins.values())
 result=dict(verified=True,base=BASESHA,kitPins=METASHA,pins=len(pins),dependencies=3234,original=lock['original'],trial=lock['trial'],
   sourceFilesEach=870,changes=3,reverseForward=True,rawAndDiagnosticsVerified=True,summary=sha((here/'summary.json').read_bytes()),
   originalAnchorsUntouched=True,pinnedOverlays=lock['pinnedOverlays'],productBuild='NOT RUN')
 write(d/'receipt.json',result)
 print('verified',digest(inv(d/'on')))
if __name__=='__main__':
 assert sys.argv[1]in ('create','restore')
 (create if sys.argv[1]=='create'else restore)(*(Path(v).resolve()for v in sys.argv[2:]))
