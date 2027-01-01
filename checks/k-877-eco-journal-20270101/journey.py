"""One isolated old/new journey per process. The Node Web Storage file is created and written only by normal game callbacks."""
from pathlib import Path
import sys,os,json,subprocess,hashlib,shutil
if not __debug__:raise SystemExit('no optimization')
os.umask(0o077)
here=Path(__file__).resolve().parent
fix,base,out,root=map(lambda p:Path(p).resolve(),sys.argv[1:5])
modes=sys.argv[5:]
assert modes in [['A2','B1','B2','B3'],['A2'],['B2'],['A1','A2'],['B1','B2'],['B3'],['A1','A2','B1','B2','B3']]
assert str(root)!=str(root.parent)and root.parent.exists()
if 'A1' in modes:root.mkdir(exist_ok=False)
def sha(b):return hashlib.sha256(b).hexdigest()
def h(p):return sha(p.read_bytes())
def j(p):return json.loads(p.read_bytes())
def sub(s,a,b):
 assert s.count(a)==1
 return s.replace(a,b)
pins={'env.mjs':'c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086','lists.mjs':'29f5ab38ec311f4edf8fab5fa978fd708e449c86d91b62ab7d849224379722bb','host.py':'0637817062ac7033c36ecce90ae61fb3669b8329d6aaeb8dae9d8a3b4c61a5ff'}
assert all(h(fix/f)==p for f,p in pins.items())
assert j(out/'launcher.json')==j(here/'launcher.json') and j(base/'build.json')['manifest']=='0422212c037701cba183826049e1f759498144af41b561bfd7d8882b89f4dd56'
definitions=(fix/'host.py').read_text().split('app,dst=map(Path')[0]
gl={}
exec(compile(definitions,'host.py','exec'),gl)
ad=(fix/'env.mjs').read_text()
ad=sub(ad,'assets/index-7VF0IE2q.css','assets/index-DEWQLl1Z.css')
ad=sub(ad,"const root=join(dir,'web'),","const root=resolve(process.argv[6],'web'),")
# Use Node's persistent Web Storage for the life of the entire process, not the old empty in-memory mock.
ad=sub(ad,'localStorage:new Storage(),sessionStorage:new Storage(),Worker,CPUOnly,','Worker,CPUOnly,')
driver=here/'native.mjs'
assert not any(x in driver.read_text()for x in ['setItem(','.clear(','.removeItem(','isTrusted:true','setTranslation','game.warp','setNextKinematic','setClock','world.step(','setEnabled('])
for mode in modes:
 old=mode.startswith('A');src=base if old else out
 app=src/('WindStars-DryBank-Complete-Terrain-20270101'if old else 'WindStars-Journal-20270101')
 libs=base/'node_modules';info=j(src/'build.json')
 work=root/mode;work.mkdir()
 db=root/('terrain.sqlite'if old or mode=='B3' else 'journal.sqlite')
 assert db.exists()==(mode in ['A2','B2','B3'])and not db.is_symlink()
 assert h(app/'play.mjs')==j(src/'launcher.json')['launcher']
 assert h(app/'web'/info['index'])==info['indexSHA']
 env=dict(PATH=os.environ['PATH'],HOME=str(work),TMPDIR=str(work),LANG='C.UTF-8',NODE_PATH=str(libs),GOMAXPROCS='1',NODE_ENV='production',UV_THREADPOOL_SIZE='2',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1',RAYON_NUM_THREADS='1')
 def verify():assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,env=env,text=True).strip()=='OK 101 '+info['manifest']
 verify()
 parser=gl['HTML']();parser.feed((app/'web/index.html').read_text());parser.close()
 assert len(parser.rows)==177
 (work/'dom.json').write_text(json.dumps(parser.rows,ensure_ascii=False,indent=1)+'\n')
 (work/'env.mjs').write_text(ad)
 shutil.copyfile(fix/'lists.mjs',work/'lists.mjs')
 pin={k:info[k]for k in ['source','manifest','index','indexSHA']}
 pin.update(dom=h(work/'dom.json'),env=h(work/'env.mjs'),lists=h(work/'lists.mjs'),driver=h(driver))
 (work/'pin.json').write_text(json.dumps(pin)+'\n')
 path=work/'route.jsonl'
 print('start',mode,flush=True)
 subprocess.run(['node','--experimental-webstorage','--localstorage-file='+str(db),'--max-old-space-size=3100','--v8-pool-size=1',driver,work,libs/'three',work,path,app,mode],check=True,env=env,cwd=work,timeout=185)
 verify()
 assert db.exists()and db.stat().st_size and json.loads(path.read_text().splitlines()[-1])['event']=='exit'
