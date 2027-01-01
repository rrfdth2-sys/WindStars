"""Sanitize already captured stock 877 lists. No test launcher or product rebuild."""
from pathlib import Path
import os,sys,base64,hashlib,gzip,json,math,lzma,csv,subprocess,re
if not __debug__:raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
root=here.parent
src=root/'p0-877-journal-straight-20270101'
tree=root/'p0-877-ranges-play-20270101'
H,A,ART,OUT=[Path(x).resolve()for x in sys.argv[1:]]
assert OUT.is_dir()and not any(OUT.is_relative_to(x)for x in (H,A,ART,src,tree))
packed={}
os.umask(0o077)
def sha(b):return hashlib.sha256(b).hexdigest()
def load(p):return json.loads(p.read_bytes())
def append(b,k):
 target=OUT/k
 if target.exists():assert target.read_bytes()==b,k
 else:
  with target.open('xb')as f:f.write(b)
def pack(data,k):
 assert not re.search(rb'(/workspace/|/home/agent/|/mnt/data/|libfile_|BEGIN (RSA |OPENSSH )?PRIVATE|github_pat_)',data)
 stream=base64.b64encode(lzma.compress(data,preset=3))
 parts=[]
 for n in range(0,len(stream),34000):
  part=k+'.xz.b64.'+str(len(parts))
  parts.append(part)
  append(stream[n:n+34000]+b'\n',part)
 packed[k]={'bytes':len(data),'SHA256':sha(data),'parts':parts}
def inventory(x):
 r={}
 for p in sorted(x.rglob('*')):
  assert not p.is_symlink()
  if p.is_file():r[p.relative_to(x).as_posix()]=sha(p.read_bytes())
 return r
def hashSource(root):
 h=hashlib.sha256();files={}
 for x in root.iterdir():
  if x.name=='node_modules':continue
  for p in [x]if x.is_file()else x.rglob('*'):
   assert not p.is_symlink()
   if p.is_file():files[p.relative_to(root).as_posix()]=p
 for k,p in sorted(files.items()):h.update(k.encode()+b'\0'+p.read_bytes()+b'\0')
 assert len(files)==877
 return h.hexdigest()

def record(k,x):append((json.dumps(x,indent=1,ensure_ascii=False)+'\n').encode(),k)
def digest(f):return sha(f.read_bytes())
def checkp(p):return p.is_file()and not p.is_symlink()

expected='c0fb5bfd4628709bbc3461ce0abe12157bc0927561c21bfab7c96801d4a0831d'
web='b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1'
assert digest(tree/'integration.json')=='1b167ed0371aed157d448eb8e7d8268b4e967158fde2a5e17003c9cda25ea30b'
pin=load(tree/'integration.json')['A']
app=A/'WindStars-Journal-Straight-20270101'
source=A/'source/coach'
assert hashSource(source)==pin['source']==expected
assert digest(source/'package-lock.json')==pin['lock']
assert digest(A/'files.json')==pin['fileList']
actual=inventory(app)
assert actual==load(A/'files.json')and len(actual)==121
assert digest(A/'production/manifest.json')==pin['manifestFile']
manifest=load(A/'production/manifest.json')
assert len(manifest)==101==sum(p.startswith('web/')for p in actual)
assert len(set(m['name']for m in manifest))==101
for m in manifest:
 assert actual['web/'+m['name']]==m['sha256']and (app/'web'/m['name']).stat().st_size==m['bytes']
art=inventory(ART)
assert len(art)==70 and all(actual['web/'+k]==v for k,v in art.items())
build=load(A/'build.json')
assert build['source']==expected and build['manifest']==pin['web']==web and build['indexSHA']==pin['index']
assert actual['desktop-save.mjs']==pin['saveBridge'] and actual['play.mjs']==pin['launcher']
assert build['direct'] and build['typecheck'] and build['flagsAdded']==[]
verify=subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True,env={'HOME':str(H),'TMPDIR':str(H),'LANG':'C.UTF-8','PATH':os.environ['PATH']}).strip()
assert verify==pin['verify']=='OK 101 '+web and actual==inventory(app)
assert digest(H/'dom.json')==load(tree/'integration.json')['dom']
assert digest(src/'dom.py')=='6175cb362bcc8304ceb9a7d5b6256b636794a8ca539c72cf4c26fa99cb5e80f9'
def encode(k,v):pack((json.dumps(v,ensure_ascii=False,separators=(',',':'))+'\n').encode(),k)
s=load(H/'original/raw.json')
t=load(H/'trial/raw.json')
for data in [s,t]:
 assert data['pin']['observed']==web and data['plan']==pin['index']and not data.get('unexpected')
 assert data['webAfter']==build['index'] and data['pin']['dom']==digest(H/'dom.json')
 assert data['quality']==2 and not data['adaptive']and data['viewport']==[844,390,1]
assert s['actions']==t['actions'] and len(s['frames'])==len(t['frames'])==21
# Positions and names of world objects are not needed in a public submission ledger.
# Retain pseudonymous IDs, 16 m cell equivalence classes, structural and flag data.
cells={}
for obj in s['meta'].values():
 name=obj.pop('name')
 obj.pop('path');obj.pop('tags')
 pos=obj.pop('pos')
 if name.startswith(('m02.','p0-59/')):
  obj['family']='rail-ridge' if name=='m02.ridge-tide' else 'rail-lab' if name=='m02.ridge-tide.exchange.physical-lab' else 'rail-other'
 cell=tuple(math.floor(q/16)for q in pos)
 obj['cell']=cells.setdefault(cell,len(cells)+1)
 if obj['owner']=='caverns'and obj['root']==obj['parent']and obj['type']in ('TorusGeometry','OctahedronGeometry','CylinderGeometry'):
  obj['band']=math.floor(-pos[2]/16)
for m in s['mats'].values():m[16]=''
# All draw commands in original order, including repeated ones. No vertices, assets or saved data.
encode('lists.json',s)
pack((H/'trial/raw.json').read_bytes(),'trial.json')
for tag in ('original','trial'):
 content=(H/tag/'trace.log').read_bytes()
 assert all(x.startswith(('WARNING: Multiple instances of Three.js','using deprecated parameters','stock-877 ','offline-877-fixtures ','end '))for x in content.decode().splitlines())
 append(content,tag+'.log')
stockTrace=src/'dock.jsonl.gz.b64'
assert digest(stockTrace)=='32524c334eb72748ebc3a981ffa4d6f0c8c7ac808e96b4c995dd42a39fa13674'
log=[json.loads(l) for l in gzip.decompress(base64.b64decode(stockTrace.read_bytes())).splitlines()]
assert log[0]['source']==expected and log[0]['web']==web and log[0]['empty']
anchor=[]
for x in log:
 if x['tag']=='frame'and not x['open']and x['n']in (48,54):
  assert x['webgl']and x['quality']==2 and x['viewport']==[844,390,844,390,1]and not x['adaptive']
  anchor.append({k:x[k] for k in ['n','p','drawn','colliders','active','ground','anim','buffers','guard','actor','solver']})
assert len(anchor)==2
# Separate sibling data for context only. Never substitute the tree edition for a stock cave measurement.
assert digest(tree/'browser.csv')=='c479b92a152d473564d7920fc5f5d00351f222f74a0727498fcd848f0a831db6'
sibling=load(tree/'integration.json')['B']
reference=[[int(k[u])for u in ('step','draws','triangles')]for k in csv.DictReader((tree/'browser.csv').open())if k['mapOpen']=='0']
record('inputs.json',dict(source=expected,web=web,entry=pin['index'],lock=pin['lock'],verify=verify,launcher=pin['launcher'],
 runtimeManifest=pin['fileList'],saveBridge=pin['saveBridge'],dom=digest(H/'dom.json'),sourceFiles=877,webFiles=101,runtimeFiles=121,art=70,
 sourceHashes={p:digest(source/p) for p in ['src/main.ts','src/batch.ts','src/world/world.ts','src/world/caverns.ts','src/cartography/traffic.ts','src/cartography/cable-cabin.ts','src/world/scenery.ts']},
 existingStock={'dockB64SHA':digest(stockTrace),'samples':anchor},
 existingSibling={'source':sibling['source'],'web':sibling['web'],'browserCsvSHA':digest(tree/'browser.csv'),'samples':reference},
 localRaw={k:dict(SHA256=digest(H/k/'raw.json'),bytes=(H/k/'raw.json').stat().st_size)for k in ['original','trial']},packed=packed))
print('source, web, runtime and art verified',verify,'parts',packed)
