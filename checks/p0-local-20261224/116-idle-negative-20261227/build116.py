"""Build one opt-in remote idle dispatch delta on the exact authorized 96 tree, or undo it."""
import sys,hashlib,difflib
from pathlib import Path
if not __debug__:raise SystemExit('Enable assertions')
A=Path(sys.argv[1]).resolve()
assert hashlib.sha256((A/'prepare.py').read_bytes()).hexdigest()=='065de75d636dfc0be793040043fe6ae3df9d57a919022687d6f0b611edbf19bb'
sys.path.insert(0,str(A))
from prepare import *
H=Path(__file__).resolve().parent
base,ref,inputs,local=[Path(p).resolve() for p in sys.argv[2:6]]
mode=sys.argv[6]
assert mode in ('on','off','rollback')
flag='VITE_WS_PRIVATE_P0_NEGATIVE_116'
adapter='tools/m04-69.mjs'
stock=(local/'stock').resolve()
observer=ref/'observe.mjs'
files=source(base)
assert file(observer)=='ec261255cd8d724178e87f848675fe942e2f41f8bc2385918b13e09862ec041a'
assert file(ref/'build.json')==BUILD and file(base/'flags.json')=='510056db55b2a61ba9bdb04a3908f4b027457fc1ae08a5d7e1825912c125fec1'
assert file(stock/'play.mjs')=='09930fff680975cba6780c086d761d1e64b0193fe6a87fdc250abeb40d4f237d'
verify(stock,WEB)
out=local/mode
out.mkdir()
root=out/'coach'
for name,data in files.items():put(root/name,data)
dep=root/'node_modules';dep.mkdir()
for x in (base/'coach/node_modules').iterdir():
 if not x.name.startswith('.'):(dep/x.name).symlink_to(x.resolve(),target_is_directory=True)
env={'PATH':os.environ['PATH'],'HOME':str(out),'LANG':'C.UTF-8','GOMAXPROCS':'2','OPENBLAS_NUM_THREADS':'1','OMP_NUM_THREADS':'1'}
def run(args,**kw):subprocess.run(['nice','-n','18',*args],cwd=root,env=env,check=True,**kw)
def apply(*args):run(['git','apply','--whitespace=error-all',*args,str(H/'candidate.patch')])
apply('--check');apply()
changed=inventory(root)
assert set(k for k in changed if files.get(k)!=changed[k])=={
 'src/world/negative116.ts','src/world/sealed-cells.ts','src/world/solver-regions.ts','src/physics.ts',
 'src/cartography/m02-transfer-desk.ts','src/cartography/m02-unified-yard.local.ts',
 'src/cartography/m02-world-ride.ts','src/cartography/m02-loaded-lift-device.ts',adapter} and len(changed)==854
apply('-R');assert inventory(root)==files
if mode!='rollback':apply()
if mode=='off':
 p=root/adapter;v=p.read_text();key=',\n    "'+flag+'": "1"';assert v.count(key)==1;p.write_text(v.replace(key,''))
fs=inventory(root)
flags=json.loads((base/'flags.json').read_bytes())
expected=json.loads((ref/'build.json').read_bytes())['observed']['effective']
if mode=='on':flags[flag]='1';expected[flag]='1'
save(out/'flags.json',flags)
run(['node','node_modules/typescript/bin/tsc','--noEmit','--pretty','false'])
print('tsc passed',mode,flush=True)
fixed=inventory(inputs.parent/'fixed')
assert len(fixed)==70 and {k for k,b in fixed.items() if (stock/'web'/k).read_bytes()!=b}=={'liora.glb'}
fixed['liora.glb']=(stock/'web/liora.glb').read_bytes()
assert sha(fixed['liora.glb'])==json.loads((ref/'build.json').read_bytes())['model']
pub=out/'public'
for k,v in fixed.items():put(pub/k,v)
district=inputs/'field-habitat-v1/districts.json';flora=inputs/'flora.json'
env.update({**flags,'WS_M04_69':'1','NODE_ENV':'production','WS_M02_DISTRICTS':str(district),
 'WS_M02_DISTRICT_SHA256':file(district),'WS_M02_PUBLIC':str(pub),'WS_PRIVATE_C03_MODEL':str(pub/'liora.glb'),
 'WS_U01_FLORA_INSTANCES':str(flora),'WS_U01_FLORA_SHA256':file(flora),
 'WS_U01_RETURN_COLD':file(pub/'v01f/return-closed.json'),'WS_M02_SHAFT_PIN':file(pub/'v01f/ridge-tide-site.json'),
 'WS_U01_RETURN_MOUTH_PILOT':'lap'})
for k in 'M02_UNIFIED M02_DUAL M02_THROUGH U01_JOINT U01_G U01_REGIONAL U01_NORTH U01_SIGHT U01_V2_COPY U01_G_MANUAL_LIFT U01_G_S43'.split():env['WS_'+k]='1'
run(['node',str(observer),str(out),str(out/'flags.json'),'B'])
obs=json.loads((out/'observed.json').read_bytes())
assert obs['flags']==flags and obs['effective']==expected and obs['storageTests']==30 and obs['rejectedBeforeRead']==6
assert obs['mainVisits']==1 and obs['reachable']==29 and obs['m04Plugins']==1
for k,v in fixed.items():put(out/'web'/k,v)
shutil.copytree(stock/'runtime',out/'runtime')
web=manifest(out/'web')
put(out/'play.mjs',(stock/'play.mjs').read_text().replace(WEB,web).encode())
verify(out,web)
assert inventory(root)==fs and source(base)==files and inventory(pub)==fixed
assert any(b'__negative116' in data for key,data in inventory(out/'web').items() if key.endswith('.js'))==(mode=='on')
identical=inventory(stock/'web')==inventory(out/'web')
if mode=='rollback':assert identical and fs==files and file(out/'play.mjs')==file(stock/'play.mjs')
report=dict(mode=mode,base=SOURCE,files=len(fs),source=identity(fs),web=web,webCount=len(inventory(out/'web')),launcher=file(out/'play.mjs'),
 fixed96=len(fixed),reverse=True,patch=file(H/'candidate.patch'),runtime=manifest(out/'runtime'),tsc=True,flags=len(flags),effective=len(expected),reachable=obs['reachable'],
 storage=30,rejected=6,changed={k:sha(v) for k,v in fs.items() if files.get(k)!=v},identicalWeb=identical)
save(out/'identity.json',dict(source=identity(fs),changes=report['changed'],patch=report['patch']));save(out/'candidate.json',report);print(json.dumps(report))
