"""Pin the retained desktop QA and the existing route in the shipped game. Read only."""
import sys,io,json,hashlib,zipfile,subprocess,os
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
dry,zipQA,game,browser=map(lambda s:Path(s).resolve(),sys.argv[1:5])
qa=Path(sys.argv[5]).resolve() if len(sys.argv)>5 else here.parent/'k-876-drybank-p1-driving-qa-20270101'
def sha(b):return hashlib.sha256(b).hexdigest()
def digest(p):
 with p.open('rb')as f:return hashlib.file_digest(f,'sha256').hexdigest()
assert digest(qa/'SHA256SUMS')=='400beb01834eac0e6c053d2603be74391968f7aad1a96e2499f05599261e6b63'
for line in (qa/'SHA256SUMS').read_text().splitlines():
 expected,n=line.split()
 assert digest(qa/n)==expected
const=json.loads((qa/'build.json').read_bytes())
assert digest(zipQA)==json.loads((qa/'zip.json').read_bytes())['sha256']
assert digest(dry)==const['dryZip'] and digest(browser)==const['chromium']
with zipfile.ZipFile(zipQA)as z:
 for name,pin in const['added'].items():
  k='P1-Driving-QA/'+name
  assert digest(game/k)==pin['sha256']==sha(z.read(zipQA.stem+'/'+k))
for n,h in const['guarded'].items():assert digest(game/n)==h
with zipfile.ZipFile(dry)as z:
 with zipfile.ZipFile(io.BytesIO(z.read(next(n for n in z.namelist() if n.endswith('/Recovery/DryBank-Inputs.zip')))))as src:
  files={n[16:]:src.read(n)for n in src.namelist()if n.startswith('candidate/coach/')}
 assert len(files)==876
 h=hashlib.sha256()
 for k in sorted(files):h.update(k.encode()+b'\0'+files[k]+b'\0')
 assert h.hexdigest()=='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
source={}
def check(name,*entries):
 p='src/'+name+'.ts';b=files[p];source[p]=sha(b)
 text=''.join(b.decode().split())
 for s in entries:assert ''.join(s.split())in text,(p,s)
check('exploration/pilgrimage','["wind","渡风台",-72,40,-86,6,','"windstars.base.trail." + key','record(save.visits, s.id)')
check('exploration/exploration','sameSpace(player,site.at)&&distance(player.xyz,site.at.xyz)<=site.radius')
check('land','[-72, -86, 40, 9]')
check('physics','C.cylinder(0.31, r).setTranslation(x, y - 0.31, z)')
check('core/save','"windstars.base.star." + String(i + 1).padStart(3, "0")','this.store.setItem(SLOT, raw)','this.store.setItem(OLD, legacy)')
check('core/u01-v2-copy','"windstars.u01-g-m02-unified-copy-v2."')
check('map','if (layer==="L+1") return {ox:58,oz:-93,zoom:1.38}', 'chooseSpot?.(ox+a/zoom,oz+v/zoom)')
check('main','[-72, -86, 40],][i - 16]','hypot(p.x - m.position.x, p.z - m.position.z) < 1.8','Math.abs(m.position.y - p.y) < 3','group(scene, x, y + 1.16, z)','found.push(i);save();','record(book.data.stars, STAR_IDS[i])','const stop = route.visit(p);','game.wing = 1;save();','localRailCandidateStorage(localStorage,"windstars.mirror-perf.127k.")','"✧ 循星之旅　"')
check('perf-travel','!phys.canStand(a)||!phys.canStand(raised)','if(layer==="L0"||layer==="L+1")levels.push(terrain)')
check('world/world','p.y > 30 ? "L+1" : "L0"')
check('game','? 2.8 : 4.62')
launcher=game/'P1-Driving-QA'/'driving.mjs'
raw=subprocess.check_output(['node',str(launcher),'--verify'],text=True)
assert raw.strip()=='OK 101 '+const['web']
probe="""import{desktopAssets,expected}from './P1-Driving-QA/driving.mjs'
import{createHash}from 'node:crypto'
import assert from 'node:assert/strict'
const {files,patched}=desktopAssets()
const hash=b=>createHash('sha256').update(b).digest('hex')
const entry='assets/index-2uXUINsJ.js',raw=patched.get(entry),src=raw.toString()
assert.equal(files.length,101)
assert.equal(hash(JSON.stringify(files)),expected)
assert.equal(hash(raw),files.find(f=>f.name===entry).sha256)
for(const k of ['"wind","渡风台",-72,40,-86,6','[-72,-86,40,9]','[-72,-86,40]','windstars.base.trail.','windstars.base.star.','windstars.u01-g-m02-unified-copy-v2.', 'windstars.mirror-perf.127k.', 'windstars.save.2','循星之旅','星光  +1','龙翼已充能'])assert(src.includes(k),k)
const art=files.filter(f=>!f.name.startsWith('assets/')&&f.name!=='index.html')
console.log(JSON.stringify({entry,entryHash:hash(raw),web:expected,count:files.length,art:art.length,artSHA:hash(JSON.stringify(art))}))"""
gameMeta=json.loads(subprocess.check_output(['node','--input-type=module','-e',probe],cwd=game,text=True))
assert gameMeta['web']==const['web']and gameMeta['art']==70 and gameMeta['artSHA']==const['art']
print(json.dumps(dict(base='a9e4a211a48fcca73199523e6539434be4a6cc77',archive=digest(zipQA),launcher=digest(launcher),
 qaSource=const['sourceAfter'],drySource=h.hexdigest(),inspect=source,css=const['css'],profile=const['profile'],chromium=const['chromium'],**gameMeta),indent=1))
