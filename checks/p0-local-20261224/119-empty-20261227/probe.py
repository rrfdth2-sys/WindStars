"""Make a private measurement copy. Insert one reference capture, never replace a renderer or game function here."""
import json,sys,hashlib,re,shutil
from pathlib import Path
assert __debug__
p,local=[Path(x).resolve() for x in sys.argv[1:]]
assert hashlib.sha256((p/'prepare.py').read_bytes()).hexdigest()=='065de75d636dfc0be793040043fe6ae3df9d57a919022687d6f0b611edbf19bb'
sys.path.insert(0,str(p))
from prepare import inventory,verify,manifest,save,put,file,sha
base=local/'on'
sig=json.loads((base/'candidate.json').read_text())
verify(base,sig['web'])
b=local/'probe'
b.mkdir()
for name in ['runtime','web']:shutil.copytree(base/name,b/name)
script,=(b/'web/assets').glob('index-*.js')
src=script.read_text()
m,=re.finditer(r'([$\w]+)\.seal119\(([$\w]+),([$\w]+),([$\w]+)\.scene\)',src)
sky,r,c,grade=m.groups()
t,=re.finditer(r'\.installTerrain59\(([$\w]+),([$\w]+),([$\w]+)\)',src)
r0,s,c0=t.groups()
assert r==r0 and c==c0
i=m.end()
ins=',globalThis.__ws119={r:'+r+',s:'+s+',c:'+c+',sky:'+sky+',grade:'+grade+'}'
script.write_text(src[:i]+ins+src[i:])
out=script.read_text()
assert out.count(ins)==1 and out.replace(ins,'')==src
assert [k for k,v in inventory(base/'web').items() if (b/'web'/k).read_bytes()!=v]==[script.relative_to(b/'web').as_posix()]
digest=manifest(b/'web')
put(b/'play.mjs',(base/'play.mjs').read_text().replace(sig['web'],digest).encode())
verify(b,digest)
meta=dict(parent=sig['web'],chunk=script.name,prior=sha(src.encode()),after=file(script),offset=i,insertion=ins,reversed=True,web=digest,launcher=file(b/'play.mjs'),runtime=manifest(b/'runtime'))
save(b/'candidate.json',meta)
print(json.dumps(meta,indent=2))
