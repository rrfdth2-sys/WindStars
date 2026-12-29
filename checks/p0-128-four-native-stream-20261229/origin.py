"""Read-only verification of the private Four source and web bundle, no filenames exported."""
from pathlib import Path
import hashlib,json,sys
assert __debug__
a,b=map(Path,sys.argv[1:])
def files(root):
 return sorted((f.relative_to(root).as_posix(),f)for k in root.iterdir()if k.name!='node_modules'
               for f in ([k]if k.is_file()else k.rglob('*')) if f.is_file())
code,web=files(a),files(b)
h=hashlib.sha256()
for name,f in code:
 h.update(name.encode()+b'\0')
 h.update(f.read_bytes())
 h.update(b'\0')
catalog=[dict(name=name,bytes=f.stat().st_size,sha256=hashlib.sha256(f.read_bytes()).hexdigest())for name,f in web]
stamp=hashlib.sha256(json.dumps(catalog,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
assert len(code)==857 and h.hexdigest()=='701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae'
assert len(web)==101 and stamp=='c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06'
print(json.dumps(dict(four='63de75b59f15aaf1cebbc80daa60313360e010ab',sourceCount=len(code),source=h.hexdigest(),webCount=len(web),web=stamp),indent=2))
