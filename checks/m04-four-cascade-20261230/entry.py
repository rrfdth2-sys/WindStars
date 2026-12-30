"""Read-only check of the existing four-site tree. Does not build or launch the game."""
from pathlib import Path
import hashlib,json,subprocess,sys
if not __debug__: raise RuntimeError('assertions required')
tree,site,parent=map(lambda arg:Path(arg).resolve(),sys.argv[1:])
read=lambda path:json.loads(path.read_bytes())
sha=lambda data:hashlib.sha256(data).hexdigest()
pin=lambda path:sha(path.read_bytes())
a=read(parent/'audit.json');c=read(parent/'checked.json')
assert pin(parent/'audit.json')==pin(site/'audit.json')=='7ff8c6c4f3ffe63c048957c29a2e8681b07a9907ac6256d009666a189758ee4d'
assert pin(parent/'checked.json')=='2f745877ca82f1eaa081e81fb0d3adf844ef5a0074872c78f9447c8d23987f95'
assert pin(parent/'fourth.patch')==a['patch']==c['patch']
allfiles={f.relative_to(tree).as_posix():f for f in tree.rglob('*') if 'node_modules' not in f.relative_to(tree).parts and f.is_file()}
digest=hashlib.sha256()
for k,v in sorted(allfiles.items()):digest.update(k.encode()+b'\0'+v.read_bytes()+b'\0')
assert len(allfiles)==873 and digest.hexdigest()==c['candidate']['tree']==a['overlay']=='ec905e4bd494b73227e3715ccc31a2b69407de22d7adc099795fbf03ed393bd8'
proof=json.loads(allfiles['tools/m04-69.mjs'].read_bytes().split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])
assert len(proof['files'])==c['candidate']['pins']==99 and all(pin(allfiles[k])==v for k,v in proof['files'].items())
linked=a['linked']
assert len(linked['sources'])==12 and all(pin(allfiles[k])==c['outputs'][k] for k in linked['sources'])
assert all(pin(allfiles[k])==pin(site/'coach'/k) for k in c['outputs'])
stems=[k for k in linked['sources'] if '/cascade' in k]
assert len(stems)==3 and sorted(stems)==sorted(c['added'])
folder='src/preview/m04-tour/'
plan=read(tree/folder/'cascade-forge.json')
assert plan['fork']==[-106,-26,-160] and plan['young']==[-100.2,-26,-160] and plan['watch']==[-96.8,-26,-160]
assert plan['focusSeconds']==[.65,1.42] and plan['layer']=='L-2' and plan['cell']=='river-balcony'
assert plan['lod']==[10.4,17.75,9.1,14]
art=allfiles[folder+'cascade-art.ts'].read_text()
entry=allfiles[folder+'cascade.ts'].read_text()
for s in ['new T.Mesh(g,material)','mesh.castShadow=mesh.receiveShadow=false','bead.position.lerpVectors(from,to,u)','cluster.visible&&near.visible','far.visible=!near.visible']:assert s in art
for s in ['沿北壁寻露','已收录 · 一滴过双檐','看水珠落到下一层菌盖','m04Cascade="dew"','Math.abs(clip.x)<.84','Math.abs(clip.y)<.78','gap(p,at)<.84','gap(p,fork)<1.18','showing.pose(held)','k===2&&!framed(points[2],camera)']:assert s in entry
assert pin(parent/'native.json')=='6fcc2359169ba1224ab675bbb76e3c0c01d4b02b6124b05b8311d3ae398dfe04'
assert pin(parent/'regression.json')=='8dc8613e8cf8903a8ab93e590e4f1370683001060e7ee1980853f1cbe702ddbb'
native=read(parent/'native.json')
assert native['treeDigest']==a['overlay'] and native['pins']==len(proof['files'])
web=site/'runner/web'
assets={'index-hryKSARD.js':linked['resultAsset'],'ridge-tak5GF9T.js':linked['ridge']}
assert all(pin(web/'assets'/k)==h for k,h in assets.items())
assert pin(site/'runner/play.mjs')==a['launcher']=='6e37f99ccb55579bf28f40bfc63dfb698845b72e15617425995f0591de34747f'
check=subprocess.check_output(['node','play.mjs','--verify'],cwd=site/'runner',text=True).strip()
assert check=='OK 101 '+a['manifest']=='OK 101 5f0af37a578a319171bc7a455ab38154b28ad043f61f6c61ea5f0ef3ad197011'
record={'base':'e37e8827227d66160aa8c371456c0f81b2f62a51','source':digest.hexdigest(),'counts':[len(allfiles),len(proof['files']),len(linked['sources'])],
 'parentAudit':pin(parent/'audit.json'),'parentCheck':pin(parent/'checked.json'),'manifest':a['manifest'],'launcher':a['launcher'],'bundles':assets,'verify':check,
 'cascade':{k:pin(allfiles[k]) for k in stems},'native':pin(parent/'native.json'),'priorComparison':pin(parent/'regression.json'),
 'countsArt':{k:len(plan[k]) for k in ['fans','mats','bed','reeds','ferns']},
 'plan':{k:plan[k] for k in ['cell','layer','fork','young','watch','points','focusSeconds','lod']},
 'scope':'Existing four-site diagnostic Web tree, read only. No art, game, physics or package changes.'}
print(json.dumps(record,indent=1))
