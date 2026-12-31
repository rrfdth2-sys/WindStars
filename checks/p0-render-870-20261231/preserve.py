"""Retain real inputs without duplicating the historical dependency and asset archive."""
from pathlib import Path
import hashlib,zipfile,os,json,sys,subprocess
from analyze import sha,load,ROOT,WEB,OBS,enc,public,analyze,save
assert __debug__
os.umask(0o077)
H=Path(__file__).resolve().parent
KIT='49791cb44e4caf10076cda719913d0028e0a5cfb2ac4c8882a568aec813f823f'
META='9f52f0d2337e5ae5964b4e8d75533c1f8a7f1e8c351f82379d77c3d1c1132d9a'
def source(files):
 h=hashlib.sha256()
 for k,b in sorted(files.items()):h.update(k.encode()+b'\0'+b+b'\0')
 return h.hexdigest()
def manifest(mapping):
 return sha(enc([dict(name=k,bytes=len(b),sha256=sha(b))for k,b in sorted(mapping.items())]).encode())
def items(folder):
 return {p.relative_to(folder).as_posix():p.read_bytes()for p in folder.rglob('*')if p.is_file()}
def check(kit,zip):
 assert sha(zip.read_bytes())==KIT
 assert sha((kit/'bundle.json').read_bytes())==META
 pins=load(kit/'bundle.json')['files']
 assert len(pins)==5984 and sum(k.startswith('node_modules/')for k in pins)==3234
 for k,v in pins.items():assert sha((kit/k).read_bytes())==v,k
 assert source(items(kit/'seat/coach'))==ROOT
 return pins
def create(kit,zip,active,raw,web,out):
 pins=check(kit,zip)
 table={}
 def entry(k,b):
  assert k not in table and not k.startswith('/') and '..' not in Path(k).parts
  table[k]=b
 for k,b in items(kit/'seat/coach').items():entry('source/'+k,b)
 # Restore only exact matches from the sealed private companion by name AND bytes.
 files=items(active/'web')
 assert len(files)==101 and manifest(files)==OBS
 shared={}
 for k,b in files.items():
  base='webA/runner/web/'+k
  if pins.get(base)==sha(b):shared[k]=base
  else:entry('measurement/web/'+k,b)
 assert len(shared)==77
 entry('shared.json',(enc(shared)+'\n').encode())
 for k in ['trace-build.json','observed.json','dom.json','package.json']:entry('measurement/'+k,(active/k).read_bytes())
 for k in ['scan.mjs','initial.mjs','lists.mjs','bound.mjs','analyze.py','preserve.py','capture.json','summary.json','batches.json','web.csv','groups.csv','passes.csv','opportunity.csv']:
  entry('checks/render/'+k,(H/k).read_bytes())
 entry('checks/p0-mobile-present-20261230/env.mjs',(H.parent/'p0-mobile-present-20261230/env.mjs').read_bytes())
 for k in ['tap.mjs','prepare.py']:entry('checks/original/'+k,(H.parent/'p0-rail-870-20261231'/k).read_bytes())
 for k in ['raw1.json','raw2.json']:entry('raw/'+k,(raw/k).read_bytes())
 for p in ['','dew/']:
  for k in ['frames.jsonl.xz','receipt.json.xz']:entry('archived/'+p+k,(web/p/k).read_bytes())
 entry('README.txt',(
  'PRIVATE 454818c Seat measurement, HOLD. No production change or runtime filter. No FPS claim.\n'
  'Requires the original private WindStars-Mirror-K-454818c-Offline-Private-20261231.zip and the extracted directory, full SHA-256 '+KIT+'\n'
  'From here run python3 -B checks/render/preserve.py verify "$KIT" "$BASEZIP" "$NEW"\n'
  'NEW must not yet exist. Use Node 24.24.0 on Linux. No browser or network needed.\n'
  'See feature/p0-render-870-20261231 checks/p0-render-870-20261231/REPLAY.zh-CN.md.\n').encode())
 entry('SHA256SUMS',''.join(sha(v)+'  '+k+'\n'for k,v in sorted(table.items())).encode())
 with zipfile.ZipFile(out,'x') as z:
  for k,b in sorted(table.items()):
   zi=zipfile.ZipInfo(k,(2026,12,31,0,0,0));zi.external_attr=0o100600<<16
   z.writestr(zi,b,compress_type=zipfile.ZIP_DEFLATED)
 with zipfile.ZipFile(out)as z:
  assert sorted(z.namelist())==sorted(table)and z.testzip()is None
  assert all(z.read(k)==v for k,v in table.items())
 print(sha(out.read_bytes()),out.stat().st_size,len(table))
def verify(kit,zip,d):
 pins=check(kit,zip)
 root=H.parent.parent
 assert not d.exists()
 for line in (root/'SHA256SUMS').read_text().splitlines():
  h,k=line.split('  ',1)
  assert not Path(k).is_absolute()and '..'not in Path(k).parts and sha((root/k).read_bytes())==h,k
 tree=items(root/'source')
 assert len(tree)==870 and source(tree)==ROOT and tree==items(kit/'seat/coach')
 base=load(root/'shared.json')
 m=items(root/'measurement/web')
 assert len(m)==24 and len(base)==77
 for k,name in base.items():
  assert name=='webA/runner/web/'+k and k not in m and name in pins
  m[k]=(kit/name).read_bytes()
 assert len(m)==101 and manifest(m)==OBS
 assert sha((root/'measurement/observed.json').read_bytes())==pins['expected/seat/observed.json']
 assert load(root/'measurement/trace-build.json')==load(H/'capture.json')['native']
 assert sha((root/'checks/p0-mobile-present-20261230/env.mjs').read_bytes())=='c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086'
 for k,h in load(H/'capture.json')['vendor'].items():assert sha((kit/'node_modules/three/src/renderers'/k).read_bytes())==h
 d.mkdir(mode=0o700)
 for k,b in m.items():
  dest=d/'A/web'/k;dest.parent.mkdir(parents=True,exist_ok=True)
  with dest.open('xb')as s:s.write(b)
 for k in ['trace-build.json','observed.json','dom.json','package.json']:
  with (d/'A'/k).open('xb')as s:s.write((root/'measurement'/k).read_bytes())
 assert manifest(items(d/'A/web'))==OBS
 # Recover the evidence from the full submitted rows, not the derived tables.
 p=d/'reduced';p.mkdir()
 public(root/'raw',root/'archived',p)
 data,summary=analyze(p)
 save(p,'opportunity.csv',data);save(p,'summary.json',summary)
 for k,b in items(p).items():assert b==(H/k).read_bytes(),k
 assert len(items(p))==7
 proof=dict(companion=KIT,pins=len(pins),nodeFiles=3234,source=ROOT,sourceFiles=len(tree),originalWeb=WEB,measurement=OBS,
   measurementFiles=len(m),shared=len(base),restoredTables=len(items(p)),raw=load(H/'capture.json')['raw'],status=summary['status'])
 save(d,'verified.json',proof)
 print('verified',proof['sourceFiles'],proof['measurementFiles'],proof['restoredTables'])
if __name__=='__main__':
 assert sys.argv[1]in ('create','verify')
 (create if sys.argv[1]=='create'else verify)(*(Path(s).resolve()for s in sys.argv[2:]))
