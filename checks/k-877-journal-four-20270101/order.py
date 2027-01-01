"""Fresh, separate CPU game to check the frame order of an immediate menu reopen."""
import os,sys,json,hashlib,subprocess,shutil
from pathlib import Path
if not __debug__:raise SystemExit('assertions required')
os.umask(0o077)
base,out,helpers,work=[Path(x).resolve()for x in sys.argv[1:]]
here=Path(__file__).resolve().parent
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
pin=json.loads((helpers/'pin.json').read_bytes())
assert pin['driver']==sha(here/'four.mjs')=='d58429379348858ad08a2fa248fee998dc6118dc1f96792eab072dc4f507575d'
assert pin['source']==json.loads((out/'build.json').read_bytes())['source']=='2c70af1782e3f8b29d75767b9ff8cb3a83ae0d2c189b2fd5dc6d90936ab0e38e'
assert pin['manifest']=='94f373cf6d12dc75ce3d63a56b2d94620ac70d517abde264e088aee502eb632b'
app=out/'WindStars-Journal-20270101'
assert sha(app/'web'/pin['index'])==pin['indexSHA']
work.mkdir()
for name in ('dom.json','env.mjs','lists.mjs'):
 f=helpers/name
 assert not f.is_symlink()and sha(f)==pin[name.split('.')[0]]
 shutil.copyfile(f,work/name)
text=(here/'four.mjs').read_text().split('async function play(){')[0]+(here/'marker-tail.mjs').read_text()
driver=work/'order.mjs'
assert not any(k in text for k in ['setItem(','removeItem(','.clear(','isTrusted:true','isTrusted: true','game.warp','setTranslation','setNextKinematic','setClock(','world.step(','setEnabled(','chart.pick','new SaveBook','eval('])
driver.write_text(text)
pin['driver']=sha(driver)
(work/'pin.json').write_text(json.dumps(pin))
libs=base/'node_modules'
env=dict(PATH=os.environ['PATH'],HOME=str(work),TMPDIR=str(work),LANG='C.UTF-8',NODE_PATH=str(libs),GOMAXPROCS='1',NODE_ENV='production',UV_THREADPOOL_SIZE='2',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1',RAYON_NUM_THREADS='1')
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,env=env,text=True).strip()=='OK 101 '+pin['manifest']
os.chdir(work)
db=work/'empty.sqlite'
assert not db.exists()
os.execvpe('node',['node','--experimental-webstorage','--localstorage-file='+str(db),'--max-old-space-size=3100','--v8-pool-size=1',str(driver),str(work),str(libs/'three'),str(work),str(work/'route.jsonl'),str(app),'more'],env)
