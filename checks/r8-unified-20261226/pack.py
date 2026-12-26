"""Build the private playable ZIP without staging a second production tree."""
from pathlib import Path
import hashlib, json, sys, zipfile, re
here=Path(__file__).resolve().parent
work=Path(sys.argv[1]).resolve()
target=Path(sys.argv[2]).resolve()
web=work/'web-coach'
core=(work/'coach'/'node_modules'/'playwright-core').resolve()
wanted=["LICENSE","NOTICE","README.md","ThirdPartyNotices.txt","browsers.json","index.js","lib/bootstrap.js","lib/coreBundle.js","lib/package.js","lib/server/chromium/appIcon.png","lib/serverRegistry.js","lib/serverRegistry.js.LICENSE","lib/utilsBundle.js","lib/utilsBundle.js.LICENSE","lib/webp_codec.LICENSE","lib/webp_codec.wasm","package.json"]
def digest(data):
    return hashlib.sha256(data).hexdigest()
def rows(root,names):
    result=[]
    for k in names:
        path=root/k
        assert not path.is_symlink() and path.is_file()
        b=path.read_bytes()
        result.append(dict(name=k,bytes=len(b),sha256=digest(b)))
    return result
def inventory(items):
    return digest(json.dumps(items,separators=(',',':'),ensure_ascii=False).encode())
game=rows(web,sorted(f.relative_to(web).as_posix() for f in web.rglob('*') if f.is_file()))
runtime=rows(core,wanted)
proof=json.loads((here/'web-coach.json').read_text())
assert len(game)==97 and inventory(game)==proof['manifest']['sha256']
assert proof['source']=='83ab8ce0e2baeba8e9354da1c91fc58e047a38ee39cafa93eb9aee9488ba7061'
assert proof['id']=='WindStars-R8-57.1' and proof['status']=='PASS_BUILD'
assert (work/'web-coach.json').read_bytes()==(here/'web-coach.json').read_bytes()
manifest=json.dumps(game,separators=(',',':'),ensure_ascii=False).encode()
receipt=work/'web-coach.receipt.json'
assert digest(receipt.read_bytes())==proof['receipt']
assert json.loads(receipt.read_bytes())['result']==proof['manifest']
assert inventory(runtime)=='a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99'
assert json.loads((core/'package.json').read_text())['version']=='1.66.0'
assert 'playwright-core'==json.loads((core/'package.json').read_text())['name']
paths={k:here/k for k in ['play.mjs','Start-WindStars.cmd','START-HERE.txt']}
paths['web.receipt.json']=receipt
paths['web.json']=here/'web-coach.json'
paths.update({'web/'+f['name']:web/f['name'] for f in game})
paths.update({'runtime/'+k:core/k for k in wanted})
for k,p in paths.items():
    assert p.is_file() and not p.is_symlink()
    assert not re.search(r'(^|/)(?:\.git|node_modules|profile|(?:input|approach|receipt|save|seed)\.json)(?:/|$)',k,re.I)
prefix='WindStars-R8-57.1/'
with zipfile.ZipFile(target,'x',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
    for name in sorted([*paths,"web.manifest.json"]):
        info=zipfile.ZipInfo(prefix+name,(2026,12,26,0,0,0))
        info.external_attr=0o100644<<16
        z.writestr(info,manifest if name=='web.manifest.json' else paths[name].read_bytes(),compress_type=zipfile.ZIP_DEFLATED,compresslevel=6)
with zipfile.ZipFile(target) as z:
    assert not z.testzip() and len(z.namelist())==len(paths)+1
    assert z.read(prefix+'web.manifest.json')==manifest
    for name,path in paths.items():
        assert z.read(prefix+name)==path.read_bytes()
print(json.dumps(dict(build=inventory(game),files=len(paths)+1,web=len(game),webReceipt=proof['receipt'],runtime=len(runtime),
    runtimeSHA=inventory(runtime),bytes=target.stat().st_size,sha256=digest(target.read_bytes())),indent=2))
