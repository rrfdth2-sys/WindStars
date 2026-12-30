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
stems=[k for k in linked['sources'] if '/bower' in k]
assert len(stems)==3
folder='src/preview/m04-tour/'
plan=read(tree/folder/'bower-forge.json')
assert plan['home']==[0,18.298,115] and plan['watch']==[0,14.12,107]
assert plan['anchors']==[[-2.58,105.6,1.72],[1.8,106.3,2.88]] and plan['span']==1.85
art=allfiles[folder+'bower-art.ts'].read_text()
entry=allfiles[folder+'bower.ts'].read_text()
for s in ['const settle=new V(.046,-.05,-.032)','blue.position.addScaledVector(settle,q)','blue.position.y+=.54']:assert s in art
for s in ['蓝蝶起飞','蓝蝶落在金盏','已收录 · 花粉渡风','m04Bower="swallowtail"','Math.abs(clip.x)<.94','Math.abs(clip.y)<.9','Math.cos(yaw)>.86','display.pose(time/span)']:assert s in entry
web=site/'runner/web'
assets={'index-hryKSARD.js':linked['resultAsset'],'ridge-tak5GF9T.js':linked['ridge']}
assert all(pin(web/'assets'/k)==h for k,h in assets.items())
assert pin(site/'runner/play.mjs')==a['launcher']=='6e37f99ccb55579bf28f40bfc63dfb698845b72e15617425995f0591de34747f'
check=subprocess.check_output(['node','play.mjs','--verify'],cwd=site/'runner',text=True).strip()
assert check=='OK 101 '+a['manifest']=='OK 101 5f0af37a578a319171bc7a455ab38154b28ad043f61f6c61ea5f0ef3ad197011'
record={'base':'e37e8827227d66160aa8c371456c0f81b2f62a51','source':digest.hexdigest(),'counts':[len(allfiles),len(proof['files']),len(linked['sources'])],
 'parentAudit':pin(parent/'audit.json'),'parentCheck':pin(parent/'checked.json'),'manifest':a['manifest'],'launcher':a['launcher'],'bundles':assets,'verify':check,
 'meadow':{k:pin(allfiles[k]) for k in stems},'home':plan['home'],'watch':plan['watch'],'span':plan['span'],'anchors':plan['anchors'],
 'scope':'Original joined diagnostic Web and sources, read only. No build. No game patch.'}
print(json.dumps(record,indent=1))
