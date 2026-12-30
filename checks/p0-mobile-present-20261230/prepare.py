"""Private release, read-only. Verify the entire Web payload before writing a single file."""
from pathlib import Path,PurePosixPath
import os,sys,json,zipfile,hashlib,html.parser
assert __debug__
os.umask(0o077)
sha=lambda b:hashlib.sha256(b).hexdigest()
apk,out=map(lambda s:Path(s).resolve(),sys.argv[1:])
digest=sha(apk.read_bytes())
assert digest=='6a990be8405edff03d64217997953863407b9178d3220b8c54fb6941e0e1f723'
class HTML(html.parser.HTMLParser):
 def __init__(self):
  super().__init__()
  self.rows=[]
  self.stack=[]
 def handle_starttag(self,t,a):
  self.rows.append([t,dict(a),self.stack[-1][1]if self.stack else -1,''])
  if t not in 'meta input img link source hr br area base col embed param track wbr'.split():self.stack.append((t,len(self.rows)-1))
 def handle_endtag(self,t):
  if any(k==t for k,i in self.stack):
   while self.stack.pop()[0]!=t:pass
 def handle_data(self,data):
  if self.stack and data.strip():self.rows[self.stack[-1][1]][3]+=data.strip()
with zipfile.ZipFile(apk)as z:
 keys=sorted(n[7:]for n in z.namelist()if n.startswith('assets/')and not n.endswith('/'))
 assert len(keys)==len(set(keys))==101 and 'index.html'in keys
 assert all(not PurePosixPath(k).is_absolute()and '..'not in PurePosixPath(k).parts and '\\'not in k for k in keys)
 items={k:z.read('assets/'+k)for k in keys}
 manifest=[dict(name=k,bytes=len(b),sha256=sha(b))for k,b in items.items()]
 sig=sha(json.dumps(manifest,separators=(',',':'),ensure_ascii=False).encode())
 assert sig=='9c8b28240bb5d6fd607b879f7bce1aa63c57dcf2f8ad8165c42999d607e255ff'
 tree=HTML()
 tree.feed(items['index.html'].decode())
 assert any(a.get('id')=='world'for t,a,p,q in tree.rows)
 assert not out.exists()
 out.mkdir()
 for k,b in items.items():
  target=out/'web'/k
  target.parent.mkdir(parents=True,exist_ok=True)
  target.write_bytes(b)
 (out/'package.json').write_text('{"type":"module"}')
 (out/'dom.json').write_text(json.dumps(tree.rows))
 (out/'manifest.json').write_text(json.dumps(manifest,separators=(',',':'),ensure_ascii=False))
 print(json.dumps(dict(package=digest,manifest=sig,files=len(keys),bytes=sum(x['bytes']for x in manifest),
   js={x['name']:x['sha256']for x in manifest if any(x['name'].startswith('assets/'+n+'-')for n in ('index','three','m02-dual-entry','m02-unified-yard.local','rapier-wasm'))}),indent=1))
