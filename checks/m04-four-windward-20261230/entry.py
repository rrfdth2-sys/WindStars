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
stems=[k for k in linked['sources'] if '/windward' in k]
folder='src/preview/m04-tour/'
assert sorted(stems)==sorted(folder+k for k in ['windward.ts','windward-art.ts','windward-forge.json'])
plan=read(tree/folder/'windward-forge.json')
assert plan['origin']==[130,78.312,-142] and plan['walk']==5.34 and plan['tile']==24
assert plan['pine']==[9.95,.65] and plan['crown']==[1.78,3.44]
assert [len(plan[k]) for k in ['ice','gold','scree']]==[10,6,8] and sum(x[3] for x in plan['gold'])==28
art=allfiles[folder+'windward-art.ts'].read_text()
entry=allfiles[folder+'windward.ts'].read_text()
for s in ['new T.Mesh(ink.geometry(),visual.material)','mesh.receiveShadow=false','visual.add(mesh,"wings",key,lod)','Math.atan2(-x,z)','visual.root.visible&&pair[0].mesh.visible','points:[crown,bloom(a,b,s),shifted(root(d,r),.21,.88)]']:assert s in art
for s in ['沿金环看偃松','已收录 · 风写在松梢','松梢向哪一簇花偏？','m04Windward="pine"','Math.abs(clip.x)<.94','Math.abs(clip.y)<.9','dist(p,watch)<.96','dist(p,home)<1.08','Math.cos(yaw-bearing)>.963','if(held>=.62)stage=2','choice("金色长穗","",()=>{retry=true;stage=1;pause()}','choice("冰蓝星花","",()=>{stage=3;held=0;pause()}']:assert s in entry
# Compare with afcb6c2's checked.json in memory, preserving all source files.
solo={'windward-art.ts':'43aec1af1764e47f3a69b26858a8e9fe0b735bdba140cef8ea103b65d46d3a17',
      'windward-forge.json':'d309ee242b3fbc5856b6177882deace17f86f6875f209a6e0a6f32901664f10d',
      'windward.ts':'1e27fc93bb5f53610617d88961e1c1179437c0b10eb82bb784693a8d81fd1b3a'}
for f,h in solo.items():
 raw=allfiles[folder+f].read_bytes()
 if f=='windward.ts':
  token=b'type Prior=ReturnType<typeof import("./bower").makeBower>'
  assert raw.count(token)==1
  raw=raw.replace(token,b'type Prior=ReturnType<typeof import("./lake").makeLake>')
 assert sha(raw)==h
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
 'windward':{k:pin(allfiles[k]) for k in stems},'native':pin(parent/'native.json'),'priorComparison':pin(parent/'regression.json'),
 'priorWindward':{'commit':'afcb6c253f4a732b90945cb4c970393e92ce93de','checkedBlob':'6a6cc3dbad558b16d40f183a3b2858a6beae74e5','outputs':solo,'difference':'Type-only Prior dependency, makeLake to makeBower'},
 'countsArt':{k:len(plan[k]) for k in ['ice','gold','scree']},
 'plan':{k:plan[k] for k in ['origin','walk','tile','pine','crown','slab']},
 'scope':'Existing four-site diagnostic Web tree, read only. No art, game, physics or package changes.'}
print(json.dumps(record,indent=1))
