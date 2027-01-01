"""Create a small private source delta with the exact original evidence. No game assets, profiles or APK."""
from pathlib import Path
import os,sys,json,hashlib,zipfile
if not __debug__:raise SystemExit('assertions required')
os.umask(0o077)
root=Path(__file__).resolve().parent
private,land=map(lambda p:Path(p).resolve(),sys.argv[1:])
sha=lambda b:hashlib.sha256(b).hexdigest()
report=json.loads((root/'session.json').read_bytes())
payload={}
def add(k,p):
    assert k not in payload and '..'not in k.split('/')and not k.startswith('/')
    assert p.is_file()and not p.is_symlink()
    payload[k]=p.read_bytes()
def selected(r,names):
    for name in names.split():add('checks/'+r.name+'/'+name,r/name)
selected(root.parent/'p0-876-android-guide-20270101','target.py')
selected(root.parent/'p0-876-unified-source-20270101','reader.mjs fixture.mjs sha256.mjs')
assert land.name=='k-876-unified-terrain-20270101'
selected(land,'build-land.py terrain.patch land-pin.patch rollback.patch')
for name in ['guide.patch','guide-seed.patch','mounts.table','files.json']:
    add('inputs/'+name,private/'inputs'/name)
assert sha(payload['inputs/files.json'])==json.loads((root/'provenance.json').read_bytes())['newFiles']
for s in report['captures']:
    assert s['name']in ('center','read','away','back','off','on')
    name=s['name']+'.png'
    add('images/'+name,private/'live'/name)
    assert sha(payload['images/'+name])==s['sha256']
for line in (root/'SHA256SUMS').read_text().splitlines():
    val,name=line.split('  ',1)
    assert '/' not in name and name.endswith(('.json','.md','.mjs','.py','.b64'))
    assert sha((root/name).read_bytes())==val
    selected(root,name)
selected(root,'SHA256SUMS')
msg=Path(root/'README.zh-CN.md').read_bytes()
payload['README.zh-CN.md']=msg+b'\n\n'+('复建说明见 checks/'+root.name+'/REPLAY.zh-CN.md。原地形交付目录保持独立。\n').encode()
assert sum(map(len,payload.values()))<18*1024*1024
for name,v in payload.items():
    if name.endswith('.png'):continue
    assert not any(ch in v for ch in (b'/work'+b'space/',b'/home/'+b'agent',b'lib'+b'file_',b'PRIVATE'+b' KEY',b'github'+b'_pat_')),name
payload['SHA256SUMS']=''.join(sha(v)+'  '+k+'\n'for k,v in sorted(payload.items())).encode()
title='WindStars-DryBank-Desktop-Guide-Source-QA-20270101'
result=private/(title+'.zip')
with zipfile.ZipFile(result,'x',compression=zipfile.ZIP_DEFLATED,compresslevel=8)as z:
    for k,b in sorted(payload.items()):
        f=zipfile.ZipInfo(title+'/'+k,(2027,1,1,0,0,0))
        f.external_attr=0o100600<<16
        z.writestr(f,b,compress_type=zipfile.ZIP_STORED if k.endswith('.png')else zipfile.ZIP_DEFLATED,compresslevel=8)
with zipfile.ZipFile(result)as z:
    assert z.testzip()is None and len(z.namelist())==len(payload)
    for k,v in payload.items():assert z.read(title+'/'+k)==v
print(json.dumps(dict(name=result.name,files=len(payload),images=len(report['captures']),size=result.stat().st_size,sha256=sha(result.read_bytes()))))
