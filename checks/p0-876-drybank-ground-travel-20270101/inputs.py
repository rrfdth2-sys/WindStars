"""Verify retained inputs read-only and inventory the two cold entries. No asset export."""
import hashlib,io,json,sys,zipfile,subprocess
from pathlib import Path
if not __debug__:raise RuntimeError('assertions required')
here=Path(__file__).resolve().parent
cpu=here.parent/'p0-876-drybank-frame-cpu-20270101'
archive,root,helpers=map(Path,sys.argv[1:])
sha=lambda b:hashlib.sha256(b).hexdigest()
p=subprocess.check_output([sys.executable,'-B',str(cpu/'inputs.py'),str(archive),str(root),str(helpers)])
assert p==(cpu/'inputs.json').read_bytes()
old=json.loads(p)
with zipfile.ZipFile(archive)as z:
    inner=z.read('WindStars-K876-DryBank-Private-20261231/Recovery/DryBank-Inputs.zip')
source=zipfile.ZipFile(io.BytesIO(inner))
prefix='candidate/coach/'
keys=sorted(s[len(prefix):]for s in source.namelist() if s.startswith(prefix))
assert len(keys)==len(set(keys))==876
get=lambda s:source.read(prefix+s)
h=hashlib.sha256()
for k in keys:h.update(k.encode()+b'\0'+get(k)+b'\0')
assert h.hexdigest()=='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
files=['src/main.ts','src/nature.ts','src/scatter-trial.ts','src/world/world.ts','src/world/strata.ts',
       'src/world/cliff-tufts.ts','src/cartography/water/bank-roots.ts','src/cartography/m02-mirror-lake-entry.ts']
pins={k:sha(get(k)) for k in files}
plain=get('src/nature.ts').decode()
assert all(x in plain for x in ['1560','tile(a, b)','Math.floor(x / 10)','Math.floor(z / 10)','g.setDrawRange(','trial!.adjust(g)','m.geometry.dispose()'])
assert 'grass(camera.position.x, camera.position.z, quality, camera.position.y, camera.zoom)' in get('src/main.ts').decode()
assert 'import' in get('src/scatter-trial.ts').decode()
s=(root/'web/assets/index-xSwoJ4VJ.js').read_text()
needles={'factory':'function ff(n){','mask':'function Ys(n,l,t,e,u){','seed':'let a=s*51421+i*7331^431;',
 'heightPath':'M=xl(x,v),L=L0(x,v)','wall':'o?.(s,i,a,d,r);let h=Math.min(4,a+1),c=new Set;',
 'build':'t.has(m)||t.set(m,u(g,w))','update':'z(a.position.x,a.position.z,h,a.position.y,a.zoom)',
 'mirror':'M.reflect(i,a,h>0&&a.position.y>0&&f1(a.position.x,a.position.z)<163)'}
assert all(s.count(n)==1 for n in needles.values())
print(json.dumps(dict(archive=old['zipSha256'],verifiedInputs=old['checked'],source=h.hexdigest(),sourceFiles=len(keys),
 stock=sha(s.encode()),modules=pins,entryUtf8ByteOffsets={k:len(s[:s.index(v)].encode())for k,v in needles.items()},
 oldReceiptSHA=sha(p),helper=old['helpers']),indent=1))
