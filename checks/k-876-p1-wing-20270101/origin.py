"""Read only the sealed 4367ee0 test location and pin the original flight and counter code."""
from pathlib import Path
import sys,hashlib,zipfile,io,json,lzma,subprocess,math
if not __debug__:raise SystemExit('enable assertions')
seed,previous,last,dry=map(Path,sys.argv[1:])
assert seed.absolute()==seed.resolve()==Path('/tmp/drybank-p1-wind-island-20270101/game')
sha=lambda b:hashlib.sha256(b).hexdigest()
manifest=(previous/'SHA256SUMS').read_bytes()
assert sha(manifest)=='c995621166ec0b0928b511c36632c6a6b5935e3bf356c7cb73e35bbd0c29fc64'
for row in manifest.decode().splitlines():
 digest,name=row.split('  ')
 assert Path(name).name==name and sha((previous/name).read_bytes())==digest
probe=(previous/'after.json').read_bytes()
assert subprocess.check_output([sys.executable,'-B',previous/'after.py',seed,previous,last])==probe
log=(last/'cold.jsonl').read_bytes()
assert log==lzma.decompress((previous/'cold.jsonl.xz').read_bytes())
prior=list(map(json.loads,log.splitlines()))
assert prior[-1]['closed']and prior[-1]['disconnected']
report=json.loads((previous/'summary.json').read_bytes())
assert report['raw']==sha(log) and report['priorStrict']['strictEveryGrounded']=='FAIL'
lastV2=[q['main']for q in prior if q['tag']=='saved'][-1]
assert lastV2['sha256']==report['afterExit']['v2Append'][-1]
assert lastV2['layer']=='L+1'and math.dist(lastV2['xz'],[-72,-86])<1.6 and lastV2['yaw']==0
info=json.loads((previous/'origin.json').read_bytes())['info']
assert info['web']==report['web'] and info['qaSource']==report['source']
with zipfile.ZipFile(dry)as z:
 with zipfile.ZipFile(io.BytesIO(z.read(next(n for n in z.namelist() if n.endswith('/Recovery/DryBank-Inputs.zip')))))as src:
  files={n[16:]:src.read(n)for n in src.namelist()if n.startswith('candidate/coach/')}
assert len(files)==876
tree=hashlib.sha256()
for k in sorted(files):tree.update(k.encode()+b'\0'+files[k]+b'\0')
assert tree.hexdigest()==info['drySource']
sources={}
def check(name,*entries):
 p='src/'+name+'.ts';b=files[p];sources[p]=sha(b)
 if p in info['inspect']:assert sources[p]==info['inspect'][p]
 body=''.join(b.decode().split())
 for text in entries:assert ''.join(text.split())in body,(p,text)
check('land','[-72,-86,40,9]')
check('physics','C.cylinder(0.31,r).setTranslation(x,y-0.31,z)','if(traversalDelta){k.disableSnapToGround();k.disableAutostep();')
check('main','"c03ReadOnly"','["E","Q","R","F","dodge","attack"]','b.setPointerCapture(e.pointerId)','if(!lens)game.press("jump")','"收翼"','game.energy*100+"%"','game.wing*100+"%"')
check('game','this.v.y=6.82','this.play("jump",0.31)','this.v.y=8;','this.fly=false;this.cd.R=4;this.glide=this.air','this.wing-h*0.054','this.wing+h*0.048','this.glide?-0.05','this.fly?"flight"','this.glide?"glide"')
check('traversal/flight','i.ascend','c.brakeTau')
check('traversal/config','brakeTau:0.55','windInfluence:0.35')
check('traversal/glide','stepGlide','glideAirVelocity')
check('traversal/traversal','if(this.mode===\'glide\'&&grounded)this.enter(\'ground\')')
check('cartography/water/field','sin(time*0.7+z*0.07)*1.75')
check('world/sealed-cells','if(!state.fallback)state.fallback=reason;','for(const cell of cells)activate(cell,reason)','state.fullIndexes++','"__p0SealedRead"')
check('world/p0-owner53','stats.fallbacks++','"__p0Guard53"')
check('world/solver-regions','stats.bypass++','stats.restored++','"__p0SolverRead"')
check('world/local-index','stats.demand++;qp.update(w.colliders)','"__p0LocalRead"')
check('world/p0-query56','"__p0Query56"','refused:0')
check('cartography/m02-full-world-perf.local','active sealed-cell colliders / registered world colliders')
deps=json.loads(files['package-lock.json'])['packages']
versions={k:deps['node_modules/'+k]['version']for k in ['@dimforge/rapier3d-compat','three','vite','typescript']}
print(json.dumps(dict(previous='4367ee01bc31bfe2602e09d470be22d75ccee8f4',manifest=sha(manifest),
 info=info,versions=versions,sources=sources,priorTrace=sha(log),singleLogSHA=report['afterExit']['afterDigest'],
 lastV2=lastV2['sha256'],savedXZ=lastV2['xz'],yaw=lastV2['yaw'],closed=True,previousOrigin=prior[0]['oldTrace'],
 previousStrict=report['priorStrict'],oldVersion=report['browser'],island=[-72,40,-86],radius=9,
 maxApproachRadius=1.8,expectedMode='walk',target='standing jump, touchdown, R launch, R fold, passive glide, touchdown, short stick walk'),indent=1))
