"""Check existing M02-63 against the immutable build, original 113 and delivered 103. No build, launch or extraction."""
import hashlib,json,pathlib,re,subprocess,sys,zipfile
from pathlib import Path
if not __debug__: raise SystemExit("do not use -O")
t,d,o,z,proof,css=map(Path,sys.argv[1:])
def sha(b):return hashlib.sha256(b).hexdigest()
def manifest(x):return [dict(name=k,bytes=len(v),sha256=sha(v)) for k,v in sorted(x.items())]
def compact(x):return json.dumps(x,ensure_ascii=False,separators=(',',':')).encode()
def tree(x):
 h=hashlib.sha256()
 for k,v in sorted(x.items()):h.update(k.encode()+b'\0'+v+b'\0')
 return h.hexdigest()
def read(x):return json.loads(x.read_bytes())
def inv(p):
 assert p.is_dir() and not p.is_symlink()
 files={}
 for top in p.iterdir():
  if top.name=='node_modules':continue
  for f in [top] if top.is_file() else [top,*top.rglob('*')]:
   assert not f.is_symlink()
   if f.is_file():files[f.relative_to(p).as_posix()]=f.read_bytes()
 return files
def parts(c):
 w=inv(c/'runner/web');r=inv(c/'runner/runtime');s=inv(c/'coach')
 l=(c/'runner/play.mjs').read_bytes();m=(c/'manifest.json').read_bytes()
 a={'web/'+k:v for k,v in w.items()}|{'runtime/'+k:v for k,v in r.items()}|{'play.mjs':l,'web.manifest.json':m}
 assert [len(s),len(w),len(r),len(a)]==[854,101,17,120]
 assert compact(manifest(w))==m
 return s,w,r,l,m,a
def changed(a,b):
 assert set(a)==set(b)
 return {k:[sha(a[k]),sha(b[k])] for k in sorted(a) if a[k]!=b[k]}
def normalized(w):
 # Replace only references to actual Vite chunk names present in this inventory.
 remap={key:re.sub(r'-[A-Za-z0-9_-]{8}(\.(js|css))$',r'\1',key) for key in w if key.startswith('assets/')}
 def process(b):
  for k,v in remap.items():b=b.replace(Path(k).name.encode(),Path(v).name.encode())
  return b
 out={remap.get(k,k):process(v) if k=='index.html' or k in remap else v for k,v in w.items()}
 assert len(out)==101
 return out
meta=read(proof/'build.json');pins=read(proof/'pins.json')
assert sha((proof/'build.json').read_bytes())=='ba0183a7080a7a410d5b46d7f49e8bf03d2db86d18197ec1deb6c2daa6162942'
assert sha((proof/'pins.json').read_bytes())=='031ec8989de7761750892fe0c300a2e9bd69bbca213e92d95dcde38abb29c049'
assert meta==read(t/'result.json')
s,w,r,l,m,a=parts(t);ds,dw,dr,dl,dm,da=parts(d)
assert tree(s)==meta['source'] and tree(ds)==meta['baseSource']
assert tree(a)==meta['current120'] and tree(da)==meta['baseline120']
assert sha(m)==meta['web'] and sha(dm)=='a82849a4eb75cba38844d927b3016443fd21ef51ba24597cb2a134079646041b'
assert dr==r and sha(compact(manifest(r)))=='a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99'
assert sha(l)==pins['loader']
assert changed(ds,s)==meta['sourceDiff'] and len(meta['sourceDiff'])==9
assert all(sha(s[k])==h for k,h in pins['selected'].items())
assert all(read(t/'coach/node_modules'/k/'package.json')['version']==v for k,v in meta['versions'].items())
locks=json.JSONDecoder().raw_decode(s['tools/m04-69.mjs'].decode().split('const proof=')[1])[0]
obs=meta['observed'];eff=obs['effective']
assert len(locks['files'])==73 and all(sha(s[k])==h for k,h in locks['files'].items())
assert locks['flags']==obs['flags'] and len(obs['flags'])==38 and len(eff)==55
assert 'VITE_WS_ANDROID_RAIL_PREVIEW' not in eff
for k in ['M02_WORLD','M02_UNIFIED','M02_DUAL','M02_THROUGH','U01_JOINT','U01_REGIONAL','U01_V2_COPY','PRIVATE_P0_MOTION_83','PRIVATE_P0_CABIN_85','M02_UNIFIED_RIDER_SPEED','M02_YARD_SAFE_RELOAD']:
 assert eff['VITE_WS_'+k]=='1'
assert obs['owners']['preview/m04-d/ridge']==obs['owners']['preview/m04-tour/guide']==obs['mainVisits']==1
for loc in (o,d,t):
 assert read(loc/'runner/observed.json')==obs and read(loc/'flags.json')==obs['flags']
assert sha(z.read_bytes())=='8a7ea2d12f26b22020f24a2f8d650f67bee22293908389b6e2626aea0f47409d'
with zipfile.ZipFile(z) as original:
 assert original.testzip() is None and len(set(original.namelist()))==len(original.namelist())==123
 root=original.namelist()[0].split('/')[0]+'/'
 assert all(k.startswith(root) for k in original.namelist())
 prev={k[len(root):]:original.read(k) for k in original.namelist()}
old=json.loads(prev['web.receipt.json']);oldsrc=inv(o/'coach')
assert tree(oldsrc)==old['source']=='ad821900819bd171a302fe0b07a2212e85cb8e04ee19531894bfab0506e6a42f'
assert sha((o/'result.json').read_bytes())==old['build']
ow={k[4:]:v for k,v in prev.items() if k.startswith('web/')}
assert len(ow)==101 and compact(manifest(ow))==prev['web.manifest.json']
oldweb=sha(prev['web.manifest.json'])
assert oldweb=='dac745ba60d767271ebebbd9d26a68058debb3abbd2ac9853e1e74a474dcdebc'
assert r=={k[8:]:v for k,v in prev.items() if k.startswith('runtime/')}
assert prev['play.mjs'].replace(oldweb.encode(),sha(m).encode())==l and b'R8-101-Stop55-Isolated' in l
fixed=lambda files:{k:v for k,v in files.items() if k!='index.html' and not k.startswith('assets/')}
assert len(fixed(w))==70 and fixed(w)==fixed(ow)==fixed(dw)
style=css.read_bytes()
assert sha(style)==meta['uiCSS']==old['uiStyle'] and len(style)==435 and all(v['index.html'].count(style)==1 for v in [ow,w,dw])
changes=changed(oldsrc,s);assert len(changes)==11
assert not any(not k.startswith('src/cartography/') and k not in ['src/physics.ts','tools/m04-69.mjs'] for k in changes)
webdiff=changed(normalized(ow),normalized(w))
assert set(webdiff)==set(meta['webDiff']) and len(webdiff)==6
assert all(w[k]==ow[k] for k in w if k.endswith('.css'))
assert b'0.63' in s['src/main.ts'] and s['src/main.ts']==oldsrc['src/main.ts']
groups={}
for k in ['src/preview/m04-d/','src/preview/m04-tour/','src/world/','src/animation/','src/exploration/','src/core/','studio/examples/m02/']:
 group={f:v for f,v in s.items() if f.startswith(k)}
 assert group and group=={f:v for f,v in oldsrc.items() if f.startswith(k)}
 groups[k]={'n':len(group),'sha256':tree(group)}
verified=subprocess.check_output(['node',t/'runner/play.mjs','--verify'],text=True).strip()
assert verified==meta['verified']
print(json.dumps(dict(commit='54946666744e73fb7a04f08e4ecc4f8946621537',buildBlob='68159dd80fb1bb0427b123e2f5958b49f38ef109',source=tree(s),
 sourceFiles=len(s),sourceLocks=len(locks['files']),proofs=len(pins['selected']),unchangedGroups=groups,web=sha(m),webFiles=len(w),webBytes=sum(map(len,w.values())),
 loader=sha(l),components=sha(compact(manifest(r))),componentCount=len(r),runtime=tree(a),runtimeCount=len(a),runtimeBytes=sum(map(len,a.values())),
 fixed=tree(fixed(w)),fixedCount=len(fixed(w)),fixedBytes=sum(map(len,fixed(w).values())),glbCount=sum(k.endswith('.glb')for k in w),
 css=sha(style),cssBytes=len(style),flags=len(locks['flags']),effective=len(eff),observed=sha((t/'runner/observed.json').read_bytes()),
 versions=meta['versions'],verify=verified,profileSharedWith103=True,previewScope=False,
 issuance='HOLD: no new package',android='NOT RUN',physicalGPU='NOT RUN',
 compare113={'runtime':tree(da),'web':sha(dm),'source':tree(ds),'changedSourceFiles':len(meta['sourceDiff'])},
 compare103=dict(zip=sha(z.read_bytes()),web=oldweb,source=tree(oldsrc),unchangedWebFiles=sum(ow.get(k)==v for k,v in w.items()),
   normalizedWebChanges=webdiff,sourceChanges=changes),inventory=manifest(a)),indent=2,ensure_ascii=False))
