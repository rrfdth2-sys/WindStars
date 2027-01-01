"""Verify the immutable production base. Inspect selected source fingerprints in RAM."""
from pathlib import Path
import sys,io,zipfile,hashlib,json
if not __debug__:raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
dry,delta,app=[Path(x).resolve()for x in sys.argv[1:]]
def h(b):return hashlib.sha256(b).hexdigest()
id=json.loads((here/'identity.json').read_text())
assert h((here/'identity.json').read_bytes())=='7403ad156a19094808ae580b6be4873b33cfd878275cc71f3c423366711a7eb9'
assert id['p1Changes']==['src/core/manage.ts']and id['stockChanges']==['src/perf-travel.ts']
assert h(dry.read_bytes())==id['app']['archive'] and h(delta.read_bytes())==id['p1']
with zipfile.ZipFile(dry)as z,zipfile.ZipFile(delta)as w:
 root,={p.split('/')[0]for p in z.namelist()}
 stock=[k[len(root)+1:]for k in z.namelist()if k.startswith((root+'/web/',root+'/runtime/'))or k in (root+'/play.mjs',root+'/Play-High.cmd')]
 assert len(stock)==120 and all((app/n).read_bytes()==z.read(root+'/'+n)for n in stock)
 for n,digest in id['app']['add'].items():
  a=(app/n).read_bytes()
  assert w.read('WindStars-DryBank-Desktop-P1-Delta-20270101/Add/'+n)==a and h(a)==digest
 with zipfile.ZipFile(io.BytesIO(z.read(root+'/Recovery/DryBank-Inputs.zip')))as s:
  data={n[16:]:s.read(n)for n in s.namelist()if n.startswith('candidate/coach/')}
 assert len(data)==876
 m=hashlib.sha256()
 for k in sorted(data):m.update(k.encode()+b'\0'+data[k]+b'\0')
 assert id['stock']==m.hexdigest()
 assert all(h(data['src/'+k])==v for k,v in id['sameModules'].items())
 keys='m02-lift-through m02-loaded-lift-device m02-loaded-lift-mechanics rail-lift rail-cart m02-shaft-entry m02-shaft-turnout m02-shaft-host m02-s43-scoped-route m02-world-ride m02-dual-entry'.split()
 mods={n:h(data['src/cartography/'+n+'.ts'])for n in keys}
print(json.dumps(dict(source=id['stock'],candidate=id['desktop'],items=len(data),web=id['app']['web'],sameShipmentFiles=len(stock)+len(id['app']['add']),cartography=mods),indent=1))
