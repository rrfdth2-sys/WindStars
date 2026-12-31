"""Verify the archived 873 source and extract that exact overlay, flags and manifests in an unused location."""
from pathlib import Path
import sys,zipfile,hashlib,json,io,os
if not __debug__:raise RuntimeError('assertions required')
os.umask(0o077)
cloud,kit,new,work=map(lambda s:Path(s).resolve(),sys.argv[1:5])
assert not new.exists()and not new.is_relative_to(kit)and not new.is_relative_to(work)
def h(b):return hashlib.sha256(b).hexdigest()
def pin(p):return h(p.read_bytes())
assert pin(cloud)=='ee4aea618742f42572804c9ecd9c81429d9f6739620e119b23b12661be49d5ad'
base=json.loads((kit/'bundle.json').read_bytes())
assert pin(kit/'bundle.json')=='9f52f0d2337e5ae5964b4e8d75533c1f8a7f1e8c351f82379d77c3d1c1132d9a'
new.mkdir()
with zipfile.ZipFile(cloud)as z:
 def outer(k):return z.read('WindStars-Mirror-K-CloudRing-Private-20261231/'+k)
 assert h(outer('index.json'))=='6e7b215f47cf22c98ad02fb36129421e8596f3deb028b36e0a7df17fb76f06c5'
 index=json.loads(outer('index.json'))
 assert len(index['outer'])==123 and len(index['inner'])==6785 and len(index['shared'])==95
 for k,d in index['outer'].items():
  assert h(outer(k))==d,k
  if k.startswith('CloudRing-Private/'):assert pin(work/k)==d
 with zipfile.ZipFile(io.BytesIO(outer('Offline-Inputs.zip')))as n:
  assert set(n.namelist())==set(index['inner'])
  for k,d in base['files'].items():
   v='base/'+k
   if v in index['shared']:assert index['outer'][index['shared'][v]]==d
   else:assert index['inner'][v]==d
  for k,d in index['inner'].items():
   b=n.read(k);assert h(b)==d,k
   if k.startswith('candidate/'):
    rel=k.removeprefix('candidate/')
    assert pin(work/'aerie'/rel)==d
   elif k in ['expected/manifest.json','expected/observed.json','expected/production.json','inputs/env.mjs','inputs/Kestrel.zip','inputs/upstream.patch','tools/seat-aerie.patch']:
    rel=k
   else:continue
   path=new/rel
   assert path.resolve().is_relative_to(new)
   path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(b)
assert len([f for f in (new/'coach').rglob('*')if f.is_file()])==873
p=json.loads((new/'expected/production.json').read_bytes())
assert p['manifest']=='42ace1563776108301d8b1f821a19fe1eaa7d1ea4f4b93cc0b59c94316b153ca'
print(json.dumps(dict(seal=pin(cloud),size=cloud.stat().st_size,code='f3810696345b089fae8b098219846636186fe2bd',files=873,
 originalMembers=len(base['files']),verifiedInner=len(index['inner']),verifiedOuter=len(index['outer']),shared=len(index['shared']),
 hostMatched=True,runnerEntries=120,source=p['source'],manifest=p['manifest'],extractedFromArchive=True),indent=1))
