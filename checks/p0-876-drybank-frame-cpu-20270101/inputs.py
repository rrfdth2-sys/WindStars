"""Verify the retained private stock offline, without extracting an asset or executing any game code."""
import hashlib,json,sys,zipfile
from pathlib import Path
assert __debug__
sha=lambda b:hashlib.sha256(b).hexdigest()
db,stock,helper=map(Path,sys.argv[1:4])
h=hashlib.sha256()
with db.open('rb')as f:
    for blk in iter(lambda:f.read(1<<20),b''):h.update(blk)
assert h.hexdigest()=='45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef'
files={}
with zipfile.ZipFile(db)as z:
    prefix='WindStars-K876-DryBank-Private-20261231/'
    assert len(z.namelist())==len(set(z.namelist()))
    for e in z.infolist():
        p=e.filename.removeprefix(prefix)
        if not e.is_dir()and(p.startswith(('web/','runtime/'))or p=='play.mjs'):
            assert '..'not in Path(p).parts and not Path(p).is_absolute()
            assert not (stock/p).is_symlink()and z.read(e)==(stock/p).read_bytes()
            files[p]=sha((stock/p).read_bytes())
assert set(files)=={p.relative_to(stock).as_posix()for p in stock.rglob('*')if p.is_file()and(p.relative_to(stock).parts[0]in ('web','runtime','play.mjs'))}
checks={p:sha((helper/p).read_bytes())for p in ['host.py','env.mjs','lists.mjs','qa-trace.json']}
print(json.dumps(dict(zipSha256=h.hexdigest(),bytes=db.stat().st_size,checked=len(files),
    web=sum(k.startswith('web/')for k in files),runtime=sum(k.startswith('runtime/')for k in files),
    tableSHA256=sha(json.dumps(files,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()),
    pinned={k:files[k]for k in ['play.mjs','web/index.html','web/assets/index-xSwoJ4VJ.js','web/assets/three-Bm3G5O4Q.js']},
    helpers=checks),indent=1))
