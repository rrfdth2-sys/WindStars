"""One process per opening on an existing anonymous native run B2. Never select a personal storage path."""
from pathlib import Path
import hashlib,json,os,sys,shutil,subprocess
if not __debug__:raise SystemExit('assertions required')
os.umask(0o077)
here=Path(__file__).resolve().parent
ref=here.parent/'k-877-eco-journal-20270101'
base,out,session,work=map(lambda v:Path(v).resolve(),sys.argv[1:5])
label=sys.argv[5]
assert label in ['collect','restart','more']
prev={'collect':None,'restart':'collect','more':'restart'}[label]
def read(k):return json.loads(k.read_bytes())
def rows(k):return list(map(json.loads,k.read_bytes().splitlines()))
def h(k):return hashlib.sha256(k.read_bytes()).hexdigest()
app=out/'WindStars-Journal-20270101'
assert not work.exists() and not work.parent.is_relative_to(session)
if not ref.exists():ref=Path(sys.argv[6]).resolve()
assert h(ref/'native.mjs')=='eb3b66f0a05fa16ad754e649f5240972d22a5405bd8ac3ec66c99e8b8fe01ffc'
root=session/'B2'
b1,b2=[rows(session/k/'route.jsonl') for k in ['B1','B2']]
assert b1[0]['mode']=='B1'and b1[0]['storage']=={'keys':[]}
assert b2[0]['mode']=='B2'and b2[0]['storage']==b1[-1]['storage']
assert b1[-1]['event']==b2[-1]['event']=='exit'
assert all([a['text']for a in b if a['event']=='completion']==[c+' · 风写在松梢'] for b,c in [(b1,'已收录'),(b2,'再访')])
assert b2[-1]['storage']['visits']==['windstars.base.trail.summit','windstars.base.journal.windward']
pin=read(root/'pin.json')
assert pin==b2[0]['pin']and pin['driver']==h(ref/'native.mjs')
assert pin['source']==read(out/'build.json')['source']=='2c70af1782e3f8b29d75767b9ff8cb3a83ae0d2c189b2fd5dc6d90936ab0e38e'
assert pin['manifest']==read(ref/'launcher.json')['web']=='94f373cf6d12dc75ce3d63a56b2d94620ac70d517abde264e088aee502eb632b'
assert h(app/'play.mjs')==read(ref/'launcher.json')['launcher']
assert h(app/'web'/pin['index'])==pin['indexSHA']
assert h(out/'files.json')==read(ref/'wiring.json')['launcherTable']
assert h(session/'B2/route.jsonl')==read(ref/'cpu-checked.json')['runs']['B2']['log'] or '--fresh-replay'in sys.argv[7:]
db=session/'journal.sqlite'
assert db.is_file()and not db.is_symlink()
prior=b2[-1] if prev==None else rows(work.parent/prev/'route.jsonl')[-1]
assert prior['event']=='exit'
work.mkdir()
for name in ('dom.json','env.mjs','lists.mjs'):
 f=root/name
 assert f.is_file()and not f.is_symlink()and h(f)==pin[name.split('.')[0]]
 shutil.copyfile(f,work/name)
driver=here/'four.mjs'
assert not any(k in driver.read_text()for k in ['setItem(','removeItem(','.clear(','isTrusted:true','isTrusted: true','game.warp','setTranslation','setNextKinematic','setClock(','world.step(','setEnabled(','chart.pick','new SaveBook','eval('])
pin['driver']=h(driver)
(work/'pin.json').write_text(json.dumps(pin))
(work/'prior.json').write_text(json.dumps(prior['storage']))
libs=base/'node_modules'
env=dict(PATH=os.environ['PATH'],HOME=str(work),TMPDIR=str(work),LANG='C.UTF-8',NODE_PATH=str(libs),GOMAXPROCS='1',NODE_ENV='production',UV_THREADPOOL_SIZE='2',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1',RAYON_NUM_THREADS='1')
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,env=env,text=True).strip()=='OK 101 '+pin['manifest']
os.chdir(work)
os.execvpe('node',['node','--experimental-webstorage','--localstorage-file='+str(db),'--max-old-space-size=3100','--v8-pool-size=1',str(driver),str(work),str(libs/'three'),str(work),str(work/'route.jsonl'),str(app),label],env)
