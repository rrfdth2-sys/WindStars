"""Only the historical, stock observation is accepted. No engine writes or rendering."""
import subprocess,hashlib,collections,json,math,csv,sys,re
from pathlib import Path
from zipfile import ZipFile
assert __debug__
source,app,capture,wd,zipfile,overlay,out=[Path(t).resolve()for t in sys.argv[1:]]
la=Path(__file__).resolve().parent.parent/'p0-876-drybank-lake-submit-20261231'
sha=lambda b:hashlib.sha256(b).hexdigest()
sig=lambda p:sha(p.read_bytes())
read=lambda p:json.loads(p.read_bytes())
out.mkdir(exist_ok=True)
provenance=read(la/'provenance.json')
tags=provenance['input']
b=capture.read_bytes()
assert sha(b)==provenance['rawSha256']['stock']=='aee4e3c13e21c9451f33a7fea05d9a4bf94270f30636c012ae05e94642627086'
a=json.loads(b)
assert a['stock']==tags and a['m']['observed']==tags['qa']
files=sorted((p.relative_to(source).as_posix(),p) for top in source.iterdir() if top.name!='node_modules' for p in ([top] if top.is_file()else top.rglob('*'))if p.is_file())
tree=hashlib.sha256()
for n,p in files:tree.update(n.encode()+b'\0'+p.read_bytes()+b'\0')
assert len(files)==876 and tree.hexdigest()==tags['source']=='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
assert sig(app/'play.mjs')==provenance['launcher']
launch=subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()
assert launch=='OK 101 '+tags['manifest']
CS=source/'src/cartography'
pins={str(p.relative_to(source)):sig(p)for p in [CS/n for n in ('rail-lift-view.ts','m02-transfer-native-fixture.ts','m02-loaded-lift-mechanics.ts','m02-shaft-entry.ts','m02-full-world-perf.local.ts')]+[source/'studio/forge/m02-transfer-civils.ts',source/'src/main.ts',source/'src/sky.ts']}
roots=('m02.ridge-tide','m02.ridge-tide.exchange.physical-lab')
O=a['objects']
def obj(r):return O[str(r['id'])]
def owner(r):return (obj(r)['chain']or [''])[0]
D=[[r for r in f['draws'] if r['p']==p and owner(r)in roots]for f in a['frames']for p in ('main','mirror')]
def prefix(r):return obj(r)['chain'][1:] or ['']
def parent(r):return obj(r)['parent']
def sole(rows):
 result=set(rows);assert len(result)==1
 return next(iter(result))
tower=sole(parent(r)for r in D[0]if owner(r)==roots[0]and obj(r)['rootColor']==0x789092 and obj(r)['levels']==3)
def box(r):
 o=obj(r)
 assert o['kind']=='Mesh' and not o['inst'] and not o['skinned'] and o['type']=='BoxGeometry' and o['mt']=='MeshLambertMaterial' and o['alpha']==1 and o['alphaTest']==0
 assert not r['sourceTransparent'] and r['opacity']==1 and r['depthWrite'] and r['colorWrite'] and not r['side'] and r['start']==0 and r['count']==36 and r['n']==1
 assert o['attrs']==['position','normal','uv'] and o['hook']=='ed65d68b56b6'and o['geomBounds']==6
def classify(r):
 o=obj(r);c=o['rootColor'];n=prefix(r)[0];p=o['parent'];base=p==o['root']
 assert r['visible']and r['frustum']and o['layer']==1 and not o['cast'] and not o['receiver']
 if owner(r)==roots[0]:
  if o['inst']:
   assert base and '.steel.' in n
   return 'shaft-instanced'
  if n.startswith('m02.shaft.toe-sleeper.'):
   box(r);assert base and c==0x684632
   return 'toe-sleeper'
  if n==roots[0]+'.shaft.foundation':
   box(r);assert base
   return 'foundation'
  if p==tower and o['type']=='BoxGeometry':
   box(r);assert not n and o['levels']==3
   return {0x789092:'bracket-tab',0x58686a:'tower-steel',0x688087:'guide-axle',0x48565c:'jacket',0x4a514b:'plinth'}[c]
  if n=='M02 loaded lift landing fixtures':
   assert prefix(r)[1]in ('landing-guide','landing-lock-body','landing-lock-pin','landing-bar','wheel-chock')
   return 'landing-interlock'
  assert not n
  if p==tower:
   assert o['type']in ('CylinderGeometry','TubeGeometry')
   return 'sheave-rope'
  return 'lift-moving-owner'
 assert owner(r)==roots[1]
 if o['inst']:
  assert base and n.startswith('m02.ridge-tide.exchange.fixed-track.region.')
  return 'transfer-instanced'
 if n=='m02.vehicle.surface-passenger.01':return 'passenger'
 assert base and n.startswith('m02.ridge-tide.exchange.')
 if '.car.mine.'in n:return 'mine'
 if '.receiver-closed-'in n:return 'closed-receiver'
 if '.bumper-post.'in n or n.endswith('.buffer'):
  assert c==0xb56c44
  return 'bumper'
 box(r)
 if '.foot.' in n:
  assert c==0x747c79
  return 'pier'
 if '.sill.' in n:
  assert c==0x654a36
  return 'stringer'
 if n.endswith('.board'):
  assert c==0x826049
  return 'deck'
 if '.exit.'in n:
  assert c==0x9c8d63
  return 'walk'
 assert re.search(r'\.(platform|mine-store|passenger-store|surface)\.e\d+',n)
 return 'existing-track-tail'
Y=('pier','stringer','deck','walk')
T=('bracket-tab','tower-steel','guide-axle','jacket','plinth')
def fields(r):
 cat=classify(r);o=obj(r)
 tile=''
 if cat in T:tile=str(math.floor(o['loc'][1]/12))
 if cat in Y or cat=='existing-track-tail':
  n=12 if cat in Y else 16
  tile='/'.join(str(math.floor(v/n)) for v in o['loc'])
 return r['id'],cat,parent(r),tile
rows=sorted(map(fields,D[0]))
for q in D:
 assert sorted(map(fields,q))==rows
 for r in q:
  assert r['mat']==obj(r)['material']and r['geo']==obj(r)['geo']
assert len(rows)==len(set(x[0]for x in rows))==800
with (out/'classification.csv').open('w',newline='')as f:
 w=csv.writer(f,lineterminator='\n');w.writerow(['stockID','family','parentID','localCell']);w.writerows(rows)
# Check the isolated desktop trace as a ZIP stream. Never start a desktop or unzip the product.
v=read(wd/'verified.json');meta=read(wd/'build.json')
assert sig(zipfile)==v['package']['sha256']=='ab3f017068bf1bbd0a067d23b1dd5db04d3dbf1d9d7694d9959d13dc2bc88b51'
assert zipfile.stat().st_size==v['package']['bytes']
with ZipFile(zipfile)as z:
 prefix0=zipfile.stem+'/'
 def get(n):return z.read(prefix0+n)
 assert z.testzip()is None
 manifest=get('SHA256SUMS')
 assert sha(manifest)==v['package']['manifest']
 lines=manifest.decode().splitlines()
 for l in lines:
  digest,n=l.split('  ',1)
  assert sha(get(n))==digest
 assert len(lines)==v['filesVerified']
 for name,digest in meta['launch'].items():assert sha(get(name))==digest
 assert b'node trace.mjs --high' in get('Play-Trace.cmd')
 js='assets/index-Dwu4ngRO.js'
 code=get('app/trace/'+js)
 assert sha(code)==meta['changed'][js]['after']
 counts={k:code.count(k.encode())for k in ('D876-W01','EXT_disjoint_timer_query_webgl2','beginQuery(','endQuery(','gpuBegin(','gpuEnd(','cpuThreadMs','gpuRequested')}
 assert all(n==1 for n in counts.values())
 assert tags['source'].encode()in code and b'DryBank-876'in code
 assert b'cpuThreadMs:"unsupported"' in code
 assert b'pending-at-stop'in code and b'GPU_DISJOINT_EXT'in code and b'QUERY_RESULT_AVAILABLE'in code
 assert not any(n.endswith('check-report.mjs')for n in z.namelist())
 assert v['cleanWeb']==tags['manifest']
trace={p.name:sig(p)for p in (overlay/'frame-core.mjs',overlay/'overlay.mjs')}
origin=dict(stockInput=tags['source'],files=len(files),launch=launch,observer=tags['qa'],stockObservation=sha(b),sources=pins,traceSource=trace,
 desktop=dict(zip=sig(zipfile),bytes=zipfile.stat().st_size,verifiedItems=len(lines),manifest=sha(manifest),entrySHA256=sha(code),markers=counts,
 launcher=meta['launch']['Play-Trace.cmd'],gpuTimerPairsPerRender=1,cpuThreadMs='unsupported',perPassTimings=False,hardware='NOT RUN'),
 sourceScope='Source hashes, original stock observer rows and desktop ZIP inventory only. No new gameplay or device measurement.')
(out/'inputs.json').write_text(json.dumps(origin,indent=2,ensure_ascii=False)+'\n')
print('OK',len(rows),len(lines))
