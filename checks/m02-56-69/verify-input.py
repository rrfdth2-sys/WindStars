"""Verify the existing, unpublished candidate in place. Do not build, change or copy it."""
from pathlib import Path
from hashlib import sha256
import sys, json, subprocess
if not __debug__: raise SystemExit("assertions required")
base,prior,release,exe=map(Path,sys.argv[1:])
def digest(f):return sha256(f.read_bytes()).hexdigest()
def obj(f):return json.loads(f.read_bytes())
def source(folder):
    h=sha256()
    files={str(f.relative_to(folder)):f for f in folder.rglob('*') if f.is_file() and 'node_modules' not in f.parts}
    for k in sorted(files,key=lambda s:s.encode()):h.update(k.encode()+b'\0'+files[k].read_bytes()+b'\0')
    return len(files),h.hexdigest()
pinned=release/'checks/m02-55-69/build.json'
assert subprocess.check_output(['git','hash-object',pinned]).decode().strip()=='cb8e32acac7a17c298793ac3244802d6956f8885'
on,off=release/'local/on2',release/'local/off'
result=obj(pinned)
assert result['on']==obj(on/'result.json') and result['off']==obj(off/'result.json')
assert result['on']['privateGround'] and result['on']['flags']==36 and result['off']['flags']==35 and not result['off']['privateGround']
record={'commit':'c1a00c286ccb5b17ad94a1e1732b1428e200009b','buildBlob':'cb8e32acac7a17c298793ac3244802d6956f8885','browser':digest(exe)}
assert record['browser']=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
for folder,key,amount,name in [(on,'on',850,'candidate55'),(prior,'off',849,'reference53'),(off,'off',849,'switchOff')]:
    info=result[key]
    n,h=source(folder/'coach')
    assert (n,h)==(amount,info['source'])
    assert digest(folder/'runner/play.mjs')==info['launcher']
    assert digest(folder/'manifest.json')==info['web']
    assert all(digest(folder/'coach'/f)==v for f,v in info['changedSource'].items())
    message=subprocess.check_output(['node',folder/'runner/play.mjs','--verify']).decode().strip()
    assert message=='OK 100 '+info['web']
    record[name]=dict(count=n,tree=h,web=info['web'],launcher=info['launcher'],flags=info['flags'],dryGround=info['privateGround'],verify=message)
assert digest(base/'release/off/manifest.json')==result['on']['off69']
record['original69']=subprocess.check_output(['node',base/'release/off/runner/play.mjs','--verify']).decode().strip()
assert record['original69']=='OK 100 '+result['on']['off69']
w=obj(base/'walk/walk.json')
assert w['slot']==digest(base/'walk/checkpoint.local.json')=='75f4e39cbb64866b81e22ff34154aeab76c15dbd0d30c55efa2662a8f6c3cbc8'
assert w['status']=='PASS' and w['station']=='m02.silver-foothills.foot' and w['steps']==w['solves']==4128 and w['canBoard'] and w['ground']
record['approach']={k:w[k] for k in ['trace','slot','station','steps','solves','canBoard','ground','origin']}
print(json.dumps(record,indent=2))
