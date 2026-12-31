"""Only re-check immutable DryBank build IDs and retrieve redacted, off-device observations."""
from pathlib import Path
import os,sys,hashlib,json,subprocess,base64,gzip,re
assert __debug__
os.umask(0o077)
P=Path
a,prev,raw,dst=[P(k).resolve() for k in sys.argv[1:]]
assert not any(dst.is_relative_to(x) for x in (a,prev,raw))
def read(p):return json.loads(p.read_bytes())
def sha(b):return hashlib.sha256(b).hexdigest()
def h(p):return sha(p.read_bytes())
def scan(data):
 for w in (b'/home/',b'/work'+b'space/',b'file://',b'/mnt/' + b'data/',b'lib'+b'file_',b'PRIVATE KEY',b'git' +b'hub_pat_',b'data:image',b'data:text',b'localStorage.setItem'):
  assert w not in data,w
def put(name,v):
 b=(json.dumps(v,ensure_ascii=False,indent=1)+'\n').encode()
 scan(b)
 (dst/name).write_bytes(b)
def inventory(p):
 return sorted((z.relative_to(p).as_posix(),z)for q in p.iterdir()if q.name!='node_modules'for z in ([q]if q.is_file()else q.rglob('*'))if z.is_file())
def digest(items):
 m=hashlib.sha256()
 for n,f in items:m.update(n.encode()+b'\0'+f.read_bytes()+b'\0')
 return m.hexdigest()
assert h(prev/'SHA256SUMS')=='0c363c2449ba0bbe38f4adf3025864d9c6bf6f758a08c79a922cebc05d8c2da7'
for row in (prev/'SHA256SUMS').read_text().splitlines():
 sig,name=row.split('  ',1)
 assert h(prev/name)==sig
basis=read(prev/'basis.json')
app=a/'CloudBrook-Private'
src=inventory(a/'coach')
assert len(src)==876
assert digest(src)==basis['cpu']['source']=='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
assert h(app/'Play-High.cmd')=='b167ded1f322e20495853313f5f96ff5bcc02f341b4d65d6847e310fa33dcc62'
web=basis['cpu']['raw']
assert web=='574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()=='OK 101 '+web
assert h(app/'web/liora.glb')==basis['avatar']
release=read(raw/'lease.json')
assert release['launcher']==h(app/'play.mjs')==basis['launcher']
assert release['driver']==h(dst/'water-touch.mjs')
assert release['attempts']==1
put('lease.json',release)
html=(app/'web/index.html').read_text()
assert len(re.findall(r'<button\b[^>]*id="map"[^>]*>\s*<canvas\b[^>]*id="radar"[^>]*></canvas>(?:(?!</button>).)*</button>',html,re.S))==1
put('build.json',dict(html=h(app/'web/index.html'),radarInsideMap=True,previous='eb32e3b5beea57182e6972207f1be81ff3b766b8',sourceFiles=len(src),source=digest(src),files=101,web=web,high=h(app/'Play-High.cmd'),launcher=basis['launcher'],avatar=basis['avatar'],runtimeVerified=True,priorDriver=h(prev/'water-touch.mjs'),actualDriver=release['driver'],node=subprocess.check_output(['node','-v'],text=True).strip()))
meta=read(raw/'meta.json')
assert release['ran'] and release['exclusive']and release['released']
assert meta['expected']==web
put('meta.json',meta)
if (raw/'web.jsonl').is_file():
 b=(raw/'web.jsonl').read_bytes()
 scan(b)
 types={'ready','failure','input','frame','store','tap','map','phase','arrival','send','pace','request-image','image','image-skip','image-error','release-check','release-attempt'}
 data=list(map(json.loads,b.splitlines()))
 assert all(x['kind']in types for x in data)
 if 'hash'in meta:assert sha(b)==meta['hash']
 for r in data:
  if r['kind']=='store':
   for k in ('slot','mirror','way'):
    assert r[k]is None or re.fullmatch('[0-9a-f]{64}',r[k])
   assert all(re.fullmatch('[0-9a-f]{16}',i)for a in r['progress'].values()for i in a)
  if r['kind']=='image':
   assert r['label']in ('ashore','depth')
   pic=(raw/(r['label']+'.jpg')).read_bytes()
   assert len(pic)==r['bytes']and sha(pic)==r['sha256'] and pic[:2]==b'\xff\xd8'
 chunks=base64.b64encode(gzip.compress(b,mtime=0))
 names=[]
 for j in range(0,len(chunks),58000):
  name='web.jsonl.gz.b64.'+str(j//58000).zfill(2)
  (dst/name).write_bytes(chunks[j:j+58000]+b'\n')
  names.append(name)
 put('trace.json',dict(files=names,rawBytes=len(b),sha256=sha(b),rows=len(data)))
 print('events',len(data),'images',len([r for r in data if r['kind']=='image']))
