"""Verify 63 production input, independent harness and protected pins. No build or browser."""
from build import *
import build,integrate
src,c,old,s=map(lambda p:Path(p).resolve(),sys.argv[1:5])
refs={"native63.py":"a08fc7073bb398d144175d5dce75ec86dbbc8357","pins.json":"6e715497838dd4cc6eea17dabdb7d7d194f752d6","build.json":"68159dd80fb1bb0427b123e2f5958b49f38ef109","high.js":"dcc6b49dce2e13dd7de76ac09e69645e5f696155","tide.patch":"e072a1b10db0c8baaae45a2e608739df21ba3154"}
for name,digest in refs.items():
    raw=(old/name).read_bytes()
    assert sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==digest
b=j(old/'build.json'); p=j(old/'pins.json')
assert j(c/'result.json')==b and h(c/'result.json')==h(old/'build.json')
assert h(Path(build.__file__))==p['deps']['build.py'] and h(Path(integrate.__file__))==p['deps']['integrate.py']
a=inventory(c/'coach');r=runtime(c);v=inventory(c/'runner/web')
assert len(a)==854 and tree(a)==b['source'] and len(r)==120 and tree(r)==b['current120']
assert len(v)==101 and webhash(v)==b['web']
assert all(sha(a[k])==q for k,q in p['selected'].items()) and len(p['selected'])==36
assert len(b['sourceDiff'])==9 and all(sha(a[k])==q[1]for k,q in b['sourceDiff'].items())
assert tree({k:v for k,v in a.items()if k not in b['sourceDiff']})==p['fixedTreeDigest']
assert h(c/'runner/play.mjs')==p['loader']
assert not any(k.startswith('studio/')for k in b['sourceDiff'])
assert h(src/'yard.mjs')=='bc733b5d4f5f1815a9eabd6b978c3d9902614ae26536f6acf599dece77e22706'
assert h(s/'yard.mjs')=='acc725e4f750a23f42652c158a565dacb682e312b54c88f397ba7e2f6b673544'
assert h(s/'host.ts')==h(src/'host.ts') and h(s/'input.json')==h(src/'input.json')
assert h(s/'down65.mjs')==h(Path(__file__).with_name('down65.mjs'))
assert h(s/'input.json')=='490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6'
assert h(s/'host.ts')=='ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef'
assert b['uiCSS']==p['css'] and len(b['observed']['flags'])==38 and len(b['observed']['effective'])==55
assert j(c/'flags.json')==b['observed']['flags']
deps={k:j(c/'coach/node_modules'/k/'package.json')['version'] for k in
    ['@dimforge/rapier3d-compat','three','vite','typescript','esbuild','@napi-rs/canvas']}
assert deps['@dimforge/rapier3d-compat']=='0.17.3'
sig={k:tree({z:t for z,t in a.items() if z.startswith(k)})for k in
    ['src/preview/m04-d/','src/preview/m04-tour/','src/world/','studio/examples/m02/','src/cartography/','src/core/']}
print(json.dumps(dict(source63='54946666744e73fb7a04f08e4ecc4f8946621537',parent64='b25f2767f50e8663a9e01b09d70d26a47baa1f9c',
    blobs63=refs,files=len(a),source=tree(a),webFiles=len(v),web=webhash(v),runtimeFiles=len(r),runtime=tree(r),loader=p['loader'],
    keys63=len(p['selected']),unchangedSource63=len(a),fixedFrom113=p['fixedTreeDigest'],digests=sig,uiCSS=p['css'],
    effectiveFlags=len(b['observed']['effective']),flags=len(j(c/'flags.json')),host=h(s/'host.ts'),input=h(s/'input.json'),
    yard63=h(src/'yard.mjs'),yard65=h(s/'yard.mjs'),down=h(s/'down65.mjs'),test=sha((s/'yard.mjs').read_bytes()+(s/'host.ts').read_bytes()),
    node=subprocess.check_output(['node','--version'],text=True).strip(),deps=deps),indent=2))
