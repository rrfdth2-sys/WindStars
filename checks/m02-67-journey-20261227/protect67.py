"""Recompute the candidate trees, all 36 public pins, and the UI, world, rail and map boundaries."""
from pathlib import Path
import hashlib,sys,json,runpy
from export67 import read,sha
assert __debug__
def blob(p):
 b=p.read_bytes();return hashlib.sha1(b'blob '+str(len(b)).encode()+bytes([0])+b).hexdigest()
def audit(c,src,a,b,f66):
 assert blob(a)=='6e715497838dd4cc6eea17dabdb7d7d194f752d6' and blob(b)=='89b3dbb13da101aadabeff0ce4438de725f48878'
 assert sha((f66/'native66.py').read_bytes())=='67d6371a80ee8bdb254c55f9cad85cdcc7a14cf02c108f91afeb10c00ff945b2'
 x=runpy.run_path(str(f66/'native66.py'));p=x['verify'](None,c,src)
 files=x['inventory'](c/'coach')
 assert all(read(src/'pins.json')[k]==v for k,v in p.items())
 ref=read(a);prev=read(b)
 for k in ('source','runtime','digests','web','flags','effectiveFlags','uiCSS','deps'):
  assert p[k]==prev[k]==read(f66/'one/pins.json')[k]
 assert len(ref['selected'])==36 and all(sha(files[k])==v for k,v in ref['selected'].items())and p['uiCSS']==ref['css']
 more=['src/world/p0-motion83.ts','src/world/p0-coach67.ts','src/preview/m04-d/ridge.ts','src/preview/m04-tour/guide.ts',
 'src/cartography/m02-world-ride.ts','src/cartography/m02-coach-service.local.ts','src/cartography/m02-dual-entry.ts',
 'src/cartography/m02-unified-yard.local.ts','src/cartography/water/network.json','src/physics.ts','src/core/save.ts','src/style.css']
 return dict(original63=blob(a),original65=blob(b),selected=len(ref['selected']),source=p['source'],runtime=p['runtime'],web=p['web'],css105=p['uiCSS'],digests=p['digests'],files={k:sha(files[k]) for k in more})
if __name__=='__main__':
 result=audit(*map(Path,sys.argv[1:6]));out=Path(sys.argv[6])
 if out.exists():assert read(out)==result
 else:out.write_text(json.dumps(result,indent=2)+'\n')
 print('Verified 63 source, runtime, metadata,',result['selected'],'critical file pins',result['source'])
