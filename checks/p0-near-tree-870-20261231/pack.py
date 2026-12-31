"""Private paired snapshot. The small archive includes sources, raw dispatches and exact Web deltas."""
from pathlib import Path
import os,hashlib,zipfile,subprocess,json,sys,stat,shutil
assert __debug__
os.umask(0o077)
H=Path(__file__).resolve().parent
STAGE='p0-near-tree-870-20261231'
OLD='p0-render-870-20261231'
KIT='49791cb44e4caf10076cda719913d0028e0a5cfb2ac4c8882a568aec813f823f'
PRE='9cdf6c2013a1c24589562517ed23c900f594a23936b10ad55d714d6747a76199'
PUBLIC='gate.mjs drive.mjs guards.mjs probe.mjs raster.mjs once.py reduce.py verify.py pack.py decisions.csv events.csv guards.json views.json rail.json summary.json lease.json'.split()
CODE={'src/cartography/rail-lift-view.ts':'5ed031e188f07499fe62cb00804bdf2022168a84efc059db36bf1ef15dae839c',
 'src/cartography/m02-transfer-native-fixture.ts':'fa9186f745bdc121ac7e6f6687ed24ed09834488048a002944e47c8906d89a90',
 'studio/forge/m02-transfer-civils.ts':'a5dcf1fa6bcc5d11a4a05729c98a4e768eafe30b7c07094281bf398e7254a733'}
def sha(b):return hashlib.sha256(b).hexdigest()
def hashfile(p):return sha(p.read_bytes())
def read(p):return json.loads(p.read_bytes())
def put(p,b):
 p.parent.mkdir(parents=True,exist_ok=True)
 with p.open('xb')as f:f.write(b)
def safe(k):return not Path(k).is_absolute()and '..'not in Path(k).parts and '\\'not in k and Path(k).as_posix()==k
def create(prev,kit,app,seat,local,dest):
 assert hashfile(prev)==PRE and hashfile(kit/'bundle.json')=='9f52f0d2337e5ae5964b4e8d75533c1f8a7f1e8c351f82379d77c3d1c1132d9a'
 pins=read(kit/'bundle.json')['files']
 assert len(pins)==5984 and all(hashfile(seat/'coach'/k)==v for k,v in CODE.items())
 t={'prior.zip':prev.read_bytes(),'raw/B.json':(local/'B.json').read_bytes(),'seat/build.json':(seat/'build.json').read_bytes()}
 assert sha(t['raw/B.json'])==read(H/'views.json')['rawB']
 assert sha(t['seat/build.json'])=='d0ab39631d9b99d4ed58c5e52cf51bd35c2af950e73fda8c85091cbeabe8e573'
 assert hashfile(H/'lease.json')==hashfile(local/'web/lease.json')
 for k in PUBLIC:t['checks/'+STAGE+'/'+k]=(H/k).read_bytes()
 for k in ('bound.mjs','lists.mjs','batches.json','passes.csv'):t['checks/'+OLD+'/'+k]=(H.parent/OLD/k).read_bytes()
 t['checks/p0-mobile-present-20261230/env.mjs']=(H.parent/'p0-mobile-present-20261230/env.mjs').read_bytes()
 # Keep only the verified offline launcher and its resources. No profile, user file or local browser.
 paths={}
 for p in sorted(app.rglob('*')):
  assert not p.is_symlink()
  if not p.is_file():continue
  k=p.relative_to(app).as_posix()
  assert safe(k)and(k in {'play.mjs','PLAY.zh-CN.txt','Play-High.cmd','web.manifest.json'}or k.startswith(('runtime/','web/')))
  v=p.read_bytes();paths[k]=sha(v)
  if pins.get('webA/runner/'+k)!=sha(v):t['delta/'+k]=v
 assert len(paths)==122 and paths['play.mjs']==read(H/'lease.json')['launcher']
 t['app.json']=(json.dumps(paths,separators=(',',':'))+'\n').encode()
 t['README.txt']=('PRIVATE / 454818c near-tree evidence, OFF. No product or APK.\n'
  'Use the 94851558-byte WindStars-Mirror-K-454818c-Offline-Private-20261231.zip and its extracted folder.\n'
  'Original SHA256 '+KIT+'\n'
  'From this extracted archive, with a NEW output path, run\n'
  'python3 -B checks/'+STAGE+'/pack.py verify "$KIT" "$BASEZIP" "$NEW"\n'
  'Linux, Node 24.24.0. This validates the original, rebuilds the two inputs, and reruns the table/geometry checks.\n'
  'WebGL and frame timing NOT RUN, lock unavailable. No browser is needed for recovery.\n').encode()
 t['SHA256SUMS']=''.join(sha(v)+'  '+k+'\n'for k,v in sorted(t.items())).encode()
 with zipfile.ZipFile(dest,'x')as z:
  for k,v in sorted(t.items()):
   assert safe(k)
   i=zipfile.ZipInfo(k,(2026,12,31,0,0,0));i.external_attr=0o100600<<16
   z.writestr(i,v,compress_type=zipfile.ZIP_STORED if k=='prior.zip' else zipfile.ZIP_DEFLATED)
 with zipfile.ZipFile(dest)as z:
  assert sorted(z.namelist())==sorted(t)and z.testzip()is None and all(z.read(k)==v for k,v in t.items())
 print(dest.name,hashfile(dest),dest.stat().st_size,len(t))
def extract(archive,dest):
 dest.mkdir(mode=0o700)
 with zipfile.ZipFile(archive)as z:
  for i in z.infolist():
   assert safe(i.filename)and stat.S_ISREG(i.external_attr>>16)
   put(dest/i.filename,z.read(i))
def run(*a):subprocess.run(a,check=True)
def verify(kit,base,dest):
 top=H.parent.parent
 assert not dest.exists() and hashfile(base)==KIT
 for line in (top/'SHA256SUMS').read_text().splitlines():
  v,k=line.split('  ',1);assert safe(k)and hashfile(top/k)==v
 assert hashfile(top/'prior.zip')==PRE
 dest.mkdir(mode=0o700)
 prior=dest/'prior';extract(top/'prior.zip',prior)
 run(sys.executable,'-B',prior/'checks/render/preserve.py','verify',kit,base,dest/'original')
 for k,v in CODE.items():assert hashfile(prior/'source'/k)==v
 for k in ('bound.mjs','lists.mjs','batches.json','passes.csv'):assert hashfile(H.parent/OLD/k)==hashfile(prior/'checks/render'/k)
 assert hashfile(H.parent/'p0-mobile-present-20261230/env.mjs')=='c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086'
 pins=read(kit/'bundle.json')['files']
 app=dest/'app';paths=read(top/'app.json');shared=0
 for k,h in paths.items():
  assert safe(k)
  p=top/'delta'/k
  if not p.exists():
   key='webA/runner/'+k;assert pins[key]==h
   p=kit/key;shared+=1
  assert not p.is_symlink()and hashfile(p)==h
  put(app/k,p.read_bytes());assert hashfile(app/k)==h
 inp=read(top/'seat/build.json')
 assert len(paths)==122 and hashfile(top/'seat/build.json')=='d0ab39631d9b99d4ed58c5e52cf51bd35c2af950e73fda8c85091cbeabe8e573'
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()==inp['verify']
 for name in ['gate','drive','guards','raster','probe']:run('node','--check',H/(name+'.mjs'))
 run('node',H/'guards.mjs',app/'web/scenery.glb',kit/'node_modules/three',dest/'guards.json')
 assert hashfile(dest/'guards.json')==hashfile(H/'guards.json')
 rows=dest/'rows';rows.mkdir()
 run(sys.executable,'-B',H/'reduce.py',prior/'raw/raw2.json',top/'raw/B.json',rows)
 names=['events.csv','decisions.csv','rail.json','views.json']
 for k in names:assert hashfile(rows/k)==hashfile(H/k)
 run(sys.executable,'-B',H/'verify.py')
 rec=dict(inputs=read(dest/'original/verified.json'),prior=PRE,sourceChecks=CODE,productionLauncher=paths['play.mjs'],
   appFiles=len(paths),appShared=shared,privateDelta=len(paths)-shared,originalVerification=inp['verify'],gate=hashfile(H/'gate.mjs'),
   rawB=hashfile(top/'raw/B.json'),drive=hashfile(H/'drive.mjs'),reduced={k:hashfile(rows/k)for k in names},
   guards=hashfile(H/'guards.json'),status='HOLD / OFF, Web NOT RUN / lock busy')
 rec['inputs'].pop('status')
 put(dest/'verified.json',(json.dumps(rec,indent=1)+'\n').encode())
 print('Readback complete',len(paths),shared,len(names),rec['status'])
if __name__=='__main__':
 assert sys.argv[1]in ('create','verify')
 (create if sys.argv[1]=='create'else verify)(*(Path(v).resolve()for v in sys.argv[2:]))
