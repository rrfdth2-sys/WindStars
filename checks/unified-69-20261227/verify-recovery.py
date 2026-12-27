"""Compare the restored private archive and the exact original 69 inventory. No player data."""
import json,hashlib,zipfile,pathlib,subprocess,sys
from pathlib import Path
z,folder,base=map(Path,sys.argv[1:])
sha=lambda b:hashlib.sha256(b).hexdigest()
get=lambda p:json.loads(p.read_bytes())
assert z.stat().st_size==17845093 and sha(z.read_bytes())=='1c683e91ae54856b1be498bf55a78f8f81bdbdf0e41b8ae08d40abb94a042dfe'
with zipfile.ZipFile(z) as f:
    members=f.namelist()
    assert len(set(members))==len(members)==123 and f.testzip() is None
    expected={str(p.relative_to(folder.parent)) for p in folder.rglob('*') if p.is_file()}
    assert expected==set(members)
    for name in members:
        assert not (folder.parent/name).is_symlink()
        assert (folder.parent/name).read_bytes()==f.read(name)
lst=get(folder/'web.manifest.json')
ref=get(base/'web.manifest.json')
digest=lambda rows:sha(json.dumps(rows,separators=(',',':'),ensure_ascii=False).encode())
assert digest(lst)=='6306e2c92ceeb58afcafb48e907a004604f6ceb8d1e72b531671c0e893af7d56'
assert digest(ref)=='809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a'
assert len(lst)==101 and len(ref)==100
assert sha((base/'recipe.json').read_bytes())=='ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519'
assert len(get(base/'recipe.json')['flags'])==34
h=hashlib.sha256()
sources=get(base/'source.manifest.json')
for n in sorted(sources):
    b=(base/'coach'/n).read_bytes()
    assert sha(b)==sources[n]
    h.update(n.encode()+bytes([0])+b+bytes([0]))
assert len(sources)==849 and h.hexdigest()=='87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f'
for row in lst:
    b=(folder/'web'/row['name']).read_bytes()
    assert len(b)==row['bytes'] and sha(b)==row['sha256']
r=get(base/'resources.json')
for name,info in r.items():
    f=base/info['file'] if 'file' in info else folder/'web'/info['existingWeb']
    assert sha(f.read_bytes())==('cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826' if name.endswith('liora.glb') else info['sha256'])
cmd=subprocess.check_output(['node',str(folder/'play.mjs'),'--verify'],text=True).strip()
assert cmd=='OK 101 '+digest(lst)
print(json.dumps(dict(status='PASS',scope='Recovery of private archive and independent 69 reference',archive=sha(z.read_bytes()),bytes=z.stat().st_size,crc=True,members=len(members),allFilesIdentical=True,originalSource=h.hexdigest(),sourceFiles=len(sources),flags=34,originalWeb=digest(ref),resources=len(r),web=digest(lst),commonWebRows=sum(row in ref for row in lst),launcher=cmd),indent=2))
