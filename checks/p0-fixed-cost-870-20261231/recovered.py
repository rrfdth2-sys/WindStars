"""Verify the independently recovered private receipt and all three measured manifests."""
import zipfile
from stage import *
def check(kit,src,d):
 k='WindStars-454818c-870-ArmProbe-HOLD-Private-20261231.zip'
 root=d/'isolated'
 restored=load(d/'fresh/receipt.json')
 a,b=(src/k).read_bytes(),(d/k).read_bytes()
 assert a==b and len(a)==10010247 and sha(a)=='85124e883a4b5b34fa979987fb316b3bb93ad48c06ca2d2296263609ac3a6631'
 assert load(here/'trial-lock.json')['trial']==restored['trial']==digest(inv(d/'fresh/on'))
 assert restored['original']==digest(inv(d/'fresh/source'))
 assert restored['summary']==sha((here/'summary.json').read_bytes())
 assert restored['kitPins']==sha((kit/'bundle.json').read_bytes())
 with zipfile.ZipFile(src/k) as z:
  assert len(z.namelist())==1042 and all(z.read(k)==(root/k).read_bytes() for k in z.namelist())
 for q in (root/'checks'/here.name).iterdir():
  assert q.read_bytes()==(here/q.name).read_bytes()
 sizes={v:(kit/k).stat().st_size for k,v in load(kit/'bundle.json')['files'].items()}
 result={}
 for name in ('A','B','Web'):
  m=root/'measured'/name
  lock=load(m/'web-lock.json')
  local=inv(m/'web')
  assert len(local)==31 and len(lock)==101
  entries=[]
  for item,dig in sorted(lock.items()):
   if item in local:
    assert sha(local[item])==dig
    size=len(local[item])
   else:size=sizes[dig]
   entries.append(dict(name=item,bytes=size,sha256=dig))
  h=sha(json.dumps(entries,separators=(',',':'),ensure_ascii=False).encode())
  assert h==load(m/'trace-build.json')['observed']
  if name!='Web':assert h==load(here/('A1.json' if name=='A' else 'B.json'))['m']['observed']
  else:assert h==load(here/'lease.json')['lab']
  result[name]=h
 return dict(archiveName=k,bytes=len(a),members=1042,originalSha256=sha(a),recoveredSha256=sha(b),identical=a==b,
   receipt=restored,measuredManifests=result,embeddedPerManifest=31,companionPerManifest=70)
if __name__=='__main__':
 stamp=check(*(Path(v).resolve()for v in sys.argv[1:]))
 out=here/'restore.json'
 if out.exists():assert load(out)==stamp
 else:write(out,stamp)
 print('Rechecked all private source inputs and measured manifests')
