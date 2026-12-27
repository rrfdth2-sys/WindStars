"""Rehash the authorized private installation and the public 63 test inputs. No world launch."""
import hashlib, json, pathlib, sys, subprocess
Path = pathlib.Path
if not __debug__: raise RuntimeError("Use python3 without -O")
base, c, fixture, native, chrome = map(Path, sys.argv[1:])
def sha(b): return hashlib.sha256(b).hexdigest()
def git(b): return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def inventory(p):
    files = {}
    for top in p.iterdir():
        if top.name == 'node_modules': continue
        assert not top.is_symlink()
        for t in [top] if top.is_file() else top.rglob('*'):
            assert not t.is_symlink()
            if t.is_file(): files[t.relative_to(p).as_posix()] = t.read_bytes()
    return files
def tree(files):
    h = hashlib.sha256()
    for name,b in sorted(files.items()): h.update(name.encode()+b'\0'+b+b'\0')
    return h.hexdigest()
def webhash(files):
    rows = [dict(name=k,bytes=len(v),sha256=sha(v)) for k,v in sorted(files.items())]
    return sha(json.dumps(rows,ensure_ascii=False,separators=(',',':')).encode())
pins = {'build.json':'68159dd80fb1bb0427b123e2f5958b49f38ef109',
        'web63.mjs':'a9eb7ece73caf9fb036d11dbf57194843fef277c',
        'web-next.patch':'8b0d326c6fcccdacce9d33cbb0be0e094c96752e',
        'tide.patch':'e072a1b10db0c8baaae45a2e608739df21ba3154'}
assert all(git((base/k).read_bytes()) == h for k,h in pins.items())
build = json.loads((base/'build.json').read_bytes())
assert build == json.loads((c/'result.json').read_bytes())
s = inventory(c/'coach')
r = c/'runner'
w = inventory(r/'web')
t = inventory(r/'runtime')
a = {'web/'+k:v for k,v in w.items()} | {'runtime/'+k:v for k,v in t.items()} | {
    'play.mjs':(r/'play.mjs').read_bytes(), 'web.manifest.json':(c/'manifest.json').read_bytes()}
assert [len(g) for g in (s,w,t,a)] == [854,101,17,120]
assert tree(s) == build['source'] and tree(a) == build['current120']
assert webhash(w) == sha(a['web.manifest.json']) == build['web']
assert webhash(t) == 'a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99'
assert sha(a['play.mjs']) == 'e5610cbb69c84a71b6b82b2be56aaf1bbc11fb2df9240c75741f478800ce75ec'
assert b'const mounted=()=>phase==="ride"' in s['src/cartography/m02-world-ride.ts']
assert b'const busy=()=>phase!=="walk"' in s['src/cartography/m02-world-ride.ts']
assert sha(fixture.read_bytes()) == 'c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0'
assert sha((native/'input.json').read_bytes()) == '490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6'
ch = hashlib.sha256()
with chrome.open('rb') as f:
    while chunk:=f.read(1048576): ch.update(chunk)
assert ch.hexdigest() == '78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
old = (base/'web63.mjs').read_bytes()
patched = old.replace(b'a.stock[1]===1.8',b'Math.abs(a.stock[1]-1.8)<1e-9')
assert sha(patched) == '003cdc8cdc6b9ea1512db2ed2f1d98f01b29a9b9e612d5a13ee54c9ee5ce6878'
observer = Path(__file__).with_name('touch.mjs').read_bytes()
assert patched.splitlines()[111] in observer
print(json.dumps(dict(base='54946666744e73fb7a04f08e4ecc4f8946621537',upstream=pins,
    source=tree(s),web=webhash(w),runtime=tree(a),loader=sha(a['play.mjs']),chrome=ch.hexdigest(),
    counts=dict(source=len(s),web=len(w),components=len(t),runtime=len(a)),
    playerSource=sha(s['src/cartography/m02-world-ride.ts']),fixture=sha(fixture.read_bytes()),
    nativeSeed=sha((native/'input.json').read_bytes()),patched=sha(patched),observer=sha(observer)),indent=2))
