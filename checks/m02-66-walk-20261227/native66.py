"""Assemble the separate on-foot observer from the pinned, unmodified 63 native driver."""
import hashlib,json,sys
from pathlib import Path
assert __debug__
def sha(b):return hashlib.sha256(b).hexdigest()
def inventory(d):
 return {f.relative_to(d).as_posix():f.read_bytes() for f in d.rglob('*') if f.is_file() and 'node_modules' not in f.relative_to(d).parts}
def tree(d):
 h=hashlib.sha256()
 for k,b in sorted(d.items()):h.update(k.encode()+b'\0'+b+b'\0')
 return h.hexdigest()
def pinned(p,h):
 b=p.read_bytes()
 assert sha(b)==h,p.name
 return b
def load(p):return json.loads(p.read_bytes())
def verify(src,c,d):
 a=inventory(c/'coach'); v=inventory(c/'runner/web')
 r={'web/'+k:b for k,b in v.items()}|{'runtime/'+k:b for k,b in inventory(c/'runner/runtime').items()}|{'play.mjs':(c/'runner/play.mjs').read_bytes(),'web.manifest.json':(c/'manifest.json').read_bytes()}
 b=load(c/'result.json')
 assert len(a)==854 and len(r)==120 and len(v)==101
 assert tree(a)==b['source']=='c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513'
 assert tree(r)==b['current120']=='056657a817c8d2ccd6a0942f0b09e3c93abc599b943dadbb40014b19e499a91c'
 assert sha(r['web.manifest.json'])==b['web']=='84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb'
 assert b['observed']['flags']==load(c/'flags.json') and len(b['observed']['effective'])==55
 assert len(b['observed']['flags'])==38 and len(b['sourceDiff'])==9
 assert all(sha(a[k])==q[1]for k,q in b['sourceDiff'].items())
 deps={k:load(c/'coach/node_modules'/k/'package.json')['version'] for k in ['@dimforge/rapier3d-compat','three','vite','typescript','esbuild','@napi-rs/canvas']}
 assert deps['@dimforge/rapier3d-compat']=='0.17.3'
 sums={k:tree({n:t for n,t in a.items() if n.startswith(k)})for k in ['src/preview/m04-d/','src/preview/m04-tour/','src/world/','studio/examples/m02/','src/cartography/','src/core/']}
 return dict(source63='54946666744e73fb7a04f08e4ecc4f8946621537',parent65='2412ce5cc15a064be2ea2cd1ca270ff5950f2c5b',
         files=len(a),source=tree(a),runtimeFiles=len(r),runtime=tree(r),webFiles=len(v),web=b['web'],digests=sums,flags=38,effectiveFlags=55,
         uiCSS=b['uiCSS'],deps=deps,observer={k:sha((d/k).read_bytes()) for k in ('host.ts','input.json','yard.mjs')})
if __name__=='__main__':
 src,c,d=map(lambda x: Path(x).resolve(),sys.argv[1:4])
 kind=sys.argv[4];assert kind in ['high','safe']; probe=len(sys.argv)>5 and sys.argv[5]=='cast'
 s=pinned(src/'yard.mjs','bc733b5d4f5f1815a9eabd6b978c3d9902614ae26536f6acf599dece77e22706').decode()
 files={'host.ts':pinned(src/'host.ts','ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef'),
        'input.json':pinned(src/'input.json','490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6')}
 if kind=='safe':
  s=s[:s.index('  const originStation="high";')]+'''  const originStation="safe";
  const destination=[-62.161033630371094,31.243931427001954,-202.97425842285156];
  const datum=[0,(await mod("land")).ground(0,115),115];
  seedData.position={region:"windstars.base.site.meadow",layer:"L+1",xyz:destination.map((x,i)=>x-datum[i]),yaw:-1.20399170960756};
'''+s[s.index('  report.seedPosition='):]
 s=s.replace('M02-63 native game and Rapier, high platform seed','M02-66 native on-foot only, '+kind+' synthetic restore')
 s=s[:s.index('  function inspect(){')]+Path(__file__).with_name('walk66.js').read_text()+s[s.index('  checkpoint();reads.rawHash=ledger.digest'):]
 if probe:
  marker='    if(record.n%120===0)console.log("POS"'
  assert s.count(marker)==1
  s=s.replace(marker,Path(__file__).with_name('cast66.js').read_text()+marker)
 files['yard.mjs']=s.encode()
 if d.exists():
  for k,b in files.items():assert (d/k).read_bytes()==b,k
 else:
  d.mkdir(mode=0o700)
  for k,b in files.items():(d/k).write_bytes(b)
 pins=verify(src,c,d)
 if (d/'pins.json').exists():assert load(d/'pins.json')==pins
 else:(d/'pins.json').write_text(json.dumps(pins,indent=2)+'\n')
 print('Checked source, runtime and driver',kind,pins['observer']['yard.mjs'],flush=True)
