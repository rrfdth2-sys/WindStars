"""Only re-check the pinned private RiseHint build IDs and retrieve redacted, off-device observations."""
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
assert h(prev/'SHA256SUMS')=='ef119606aa3be78204ed07738dd6666de38422d50a02f4e95a8aac0965ac99d8'
for row in (prev/'SHA256SUMS').read_text().splitlines():
 sig,name=row.split('  ',1)
 assert h(prev/name)==sig
basis=read(prev/'build.json')
assert h(prev.parent/'c03-drybank-shore-web-20261231'/'water-touch.mjs')=='177244d8b8a22065c58417caa24d9d2dfa0775e1fe20d0c4b9631a54f5dd10cd'
app=a/'CloudBrook-Private'
src=inventory(a/'coach')
assert len(src)==876
net=a/'coach/src/cartography/water/network.json'
assert h(net)=='dca81a69fa45d53a88fb84bbce6f513057aa1eafb0f8aecf7403854f577c8811'
lake=next(x for x in read(net)['bodies']if x['id']=='moon-lake')
assert lake['layer']=='L0'and lake['kind']=='lake'and {p[1]for p in lake['points']}=={0}
assert h(a/'coach/src/game.ts')=='1bc82bdbfecb980a264752cdf61193c5dca498317cc1cb0eb8e06956933f8fe5'
assert h(a/'coach/src/main.ts')==basis['after']=='b919021bd04bcb22ada3a72ddd716d40c4b0c2fecc86eedc991a07551d7bb844'
assert digest(src)==basis['source']=='b3086ab6c10fe5ea023a94eb9ebd0266036d624c38b033d17b0dcc24f81594dc'
assert h(app/'Play-High.cmd')=='b167ded1f322e20495853313f5f96ff5bcc02f341b4d65d6847e310fa33dcc62'
web=basis['webB']
assert web=='b57d76fc20b0855a1d49e38128984641fc9e43a24fd1d39bd770af45f0009a0c'
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()=='OK 101 '+web
assert h(app/'web/liora.glb')==basis['liora']
release=read(raw/'lease.json')
assert release['launcher']==h(app/'play.mjs')==basis['launcherB']
assert release['driver']==h(dst/'water-touch.mjs')
assert release['attempts']==1
put('lease.json',release)
html=(app/'web/index.html').read_text()
assert len(re.findall(r'<button\b[^>]*id="map"[^>]*>\s*<canvas\b[^>]*id="radar"[^>]*></canvas>(?:(?!</button>).)*</button>',html,re.S))==1
put('build.json',dict(main=basis['after'],waterMap=h(net),surfaceY=lake['points'][0][1],game=h(a/'coach/src/game.ts'),html=h(app/'web/index.html'),radarInsideMap=True,previous='75c7ebc5287ab21aa3183af4047254e2600cb9e3',sourceFiles=len(src),source=digest(src),files=101,web=web,high=h(app/'Play-High.cmd'),launcher=basis['launcherB'],avatar=basis['liora'],runtimeVerified=True,priorDriver=h(prev.parent/'c03-drybank-shore-web-20261231'/'water-touch.mjs'),actualDriver=release['driver'],node=subprocess.check_output(['node','-v'],text=True).strip()))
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
 assert len(data)>0
 for r in data:
  if r['kind']=='store':
   for k in ('slot','mirror','way'):
    assert r[k]is None or re.fullmatch('[0-9a-f]{64}',r[k])
   assert all(re.fullmatch('[0-9a-f]{16}',i)for a in r['progress'].values()for i in a)
  if r['kind']=='image':
   assert r['label']in ('shallow','depth','resurface')
   pic=(raw/(r['label']+'.png')).read_bytes()
   assert len(pic)==r['bytes']and sha(pic)==r['sha256'] and pic[:8]==b'\x89PNG\r\n\x1a\n' and pic[16:24]==b'\0\0\x03L\0\0\x01\x86'
 chunks=base64.b64encode(gzip.compress(b,mtime=0))
 names=[]
 for j in range(0,len(chunks),58000):
  name='web.jsonl.gz.b64.'+str(j//58000).zfill(2)
  (dst/name).write_bytes(chunks[j:j+58000]+b'\n')
  names.append(name)
 put('trace.json',dict(files=names,rawBytes=len(b),sha256=sha(b),rows=len(data)))
 print('events',len(data),'images',len([r for r in data if r['kind']=='image']))
