"""Read only the verified original DryBank ZIP. Stage just two source files and the original local modules and sites for the geology fixture."""
import hashlib,sys,os,zipfile,json,io
from pathlib import Path
if not __debug__: raise RuntimeError('assertions required')
archive,stage=map(lambda p:Path(p).resolve(),sys.argv[1:3])
os.umask(0o077)
sha=lambda b:hashlib.sha256(b).hexdigest()
def byte(p):
    with p.open('rb')as f:return hashlib.file_digest(f,'sha256').hexdigest()
root='WindStars-K876-DryBank-Private-20261231/'
ref='45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef'
assert byte(archive)==ref and archive.stat().st_size==104604866
sources={}
def files(z,prefix):return {f.filename[len(prefix):]:f for f in z.infolist()if f.filename.startswith(prefix)and not f.is_dir()}
js='assets/index-xSwoJ4VJ.js'
with zipfile.ZipFile(archive)as z:
    u=zipfile.ZipFile(io.BytesIO(z.read(root+'Recovery/DryBank-Inputs.zip')))
    stock=files(u,'candidate/coach/'); web=files(z,root+'web/')
    assert len(stock)==876 and len(web)==101
    seed=hashlib.sha256()
    for key,item in sorted(stock.items()):
        b=u.read(item)
        seed.update(key.encode()+b'\0'+b+b'\0')
        if key in ['src/main.ts','src/exploration/wayfinding.ts']:sources[key]=b
    assert seed.hexdigest()=='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
    listing=[]
    for k,f in sorted(web.items()):
        b=z.read(f)
        listing.append(dict(name=k,bytes=len(b),sha256=sha(b)))
        if (k.startswith('assets/') and k.endswith(('.js','.css'))) or k in ('v01f/ridge-tide-site.json','v01f/return-closed.json'):sources[k]=b
    digest=sha(json.dumps(listing,ensure_ascii=False,separators=(',',':')).encode())
    assert digest=='574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
    assert len(sources)==34 and sha(sources[js])=='0bfea5e22adc5f3ae0429e7d987c87ab01e35a744fb36b76ba938ec8852dc639'
    assert b'__ws876Mounts' not in sources[js]
    model=dict(stockZip=ref,source=seed.hexdigest(),sourceCount=876,web=digest,webCount=101,
        staged={k:[len(b),sha(b)]for k,b in sources.items()})
    stage.mkdir(exist_ok=True)
    for k,b in sources.items():
        dest=stage/k
        dest.parent.mkdir(parents=True,exist_ok=True)
        if not dest.exists():
            with dest.open('xb') as h:h.write(b)
        assert sha(dest.read_bytes())==sha(b)
print(json.dumps(model,indent=1))
