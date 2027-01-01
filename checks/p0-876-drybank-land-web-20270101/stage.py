"""Only the original launcher and its two verified runtime inputs. No recovery archives or saves."""
from pathlib import Path
import hashlib,zipfile,os,json,sys,subprocess
if not __debug__:raise RuntimeError('require assertions')
os.umask(0o077)
src,app=map(lambda x:Path(x).resolve(),sys.argv[1:])
sha=lambda b:hashlib.sha256(b).hexdigest()
with src.open('rb')as fp:digest=hashlib.file_digest(fp,'sha256').hexdigest()
assert digest=='45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef'
top='WindStars-K876-DryBank-Private-20261231/'
assert not app.exists()
app.mkdir()
catalog={'web':[],'runtime':[]}
with zipfile.ZipFile(src) as z:
    for n in sorted(z.namelist()):
        assert n.startswith(top)
        k=n[len(top):]
        if not (k=='play.mjs' or k.startswith(('web/','runtime/'))):continue
        p=app/k
        assert p.resolve().is_relative_to(app) and not p.exists()
        b=z.read(n)
        if k=='play.mjs':
            entry=sha(b)
            assert entry=='24ac29280b68077f01d4e621daecaa17e1d00527f40514b65349ecbab313cb50'
        else:
            group,name=k.split('/',1)
            catalog[group].append(dict(name=name,bytes=len(b),sha256=sha(b)))
        p.parent.mkdir(exist_ok=True,parents=True)
        with p.open('xb')as f:f.write(b)
        p.chmod(0o400)
def describe(xs):
    return dict(files=len(xs),bytes=sum(v['bytes']for v in xs),sha256=sha(json.dumps(xs,ensure_ascii=False,separators=(',',':')).encode()))
record=dict(stockZip=digest,play=entry,web=describe(catalog['web']),runtime=describe(catalog['runtime']))
record['verified']=subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()
assert record['verified']=='OK 101 '+record['web']['sha256']
print(json.dumps(record,indent=1))
