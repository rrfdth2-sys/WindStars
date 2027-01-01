"""Offline native host for the 877 production module. No profiles or external files are loaded."""
from pathlib import Path
import sys,hashlib,json,subprocess,zipfile,os
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
base,delivery,fixtures,mods,work=[Path(s).resolve()for s in sys.argv[1:6]]
app=base/'WindStars-Journal-Straight-20270101'
source='c0fb5bfd4628709bbc3461ce0abe12157bc0927561c21bfab7c96801d4a0831d'
web='b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1'
def sha(x): return hashlib.sha256(x).hexdigest()
def h(p): assert p.is_file()and not p.is_symlink();return sha(p.read_bytes())
def save(name,obj):
 with (work/name).open('x')as f:f.write(json.dumps(obj,ensure_ascii=False,indent=1)+'\n')
def inspect():
 src=base/'source/coach'
 tree={}
 for root in src.iterdir():
  if root.name=='node_modules': continue
  assert not root.is_symlink()
  for f in [root]if root.is_file()else root.rglob('*'):
   assert not f.is_symlink()
   if f.is_file():tree[f.relative_to(src).as_posix()]=f.read_bytes()
 assert len(tree)==877 and sha(b''.join(k.encode()+b'\0'+v+b'\0' for k,v in sorted(tree.items())))==source
 assert h(delivery)=='2eb6289d00bb1febc16d104f11694591131e7daf482e3593213ccee9bff23c28'
 assert h(base/'files.json')=='c44f41c1b98a1c3ae019919be8336abe636a9e44d018be94526f7360d043c3be'
 table=json.loads((base/'files.json').read_bytes())
 actual={f.relative_to(app).as_posix():h(f) for f in app.rglob('*')if f.is_file()}
 assert len(table)==121 and table==actual
 with zipfile.ZipFile(delivery) as z:
  assert len(z.infolist())==123 and all(sha(z.read(app.name+'/'+k))==v for k,v in table.items())
 manifest=[dict(name=k[4:],bytes=(app/k).stat().st_size,sha256=v)for k,v in sorted(actual.items())if k.startswith('web/')]
 assert len(manifest)==101 and sha(json.dumps(manifest,separators=(',',':'),ensure_ascii=False).encode())==web
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()=='OK 101 '+web
 index=next(f['name']for f in manifest if f['name'].startswith('assets/index-')and f['name'].endswith('.js'))
 return dict(source=source,sourceCount=len(tree),delivery=h(delivery),runtime=len(actual),runtimeBytes=sum((app/k).stat().st_size for k in table),manifest=web,entries=len(manifest),index=index,indexSHA=h(app/'web'/index),launcher=h(app/'play.mjs'),cmd=h(app/'Play-High.cmd'),callbacks={p:sha(tree[p])for p in ('src/main.ts','src/cartography/m02-world-ride.ts','src/cartography/m02-lift-through.ts','src/cartography/m02-jade-mirror-entry.ts','src/cartography/m02-transfer-native-fixture.ts','src/preview/m04-tour/guide.ts')})
if sys.argv[6]=='check': print(json.dumps(inspect(),indent=1));sys.exit()
assert sys.argv[6]=='play'
assert not work.exists()
work.mkdir(mode=0o700)
pins={'env.mjs':'c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086','lists.mjs':'29f5ab38ec311f4edf8fab5fa978fd708e449c86d91b62ab7d849224379722bb','host.py':'0637817062ac7033c36ecce90ae61fb3669b8329d6aaeb8dae9d8a3b4c61a5ff'}
assert all(h(fixtures/k)==p for k,p in pins.items())
pin=inspect()
defs=(fixtures/'host.py').read_text().split('app,dst=map(Path')[0]
scope={}
exec(compile(defs,'host.py','exec'),scope)
parser=scope['HTML']()
parser.feed((app/'web/index.html').read_text())
parser.close()
save('dom.json',parser.rows)
s=(fixtures/'env.mjs').read_text()
for a,b in [('assets/index-7VF0IE2q.css','assets/index-DEWQLl1Z.css'),("const root=join(dir,'web'),","const root=resolve(process.argv[6],'web'),"),('localStorage:new Storage(),sessionStorage:new Storage(),Worker,CPUOnly,','Worker,CPUOnly,')]:
 assert s.count(a)==1
 s=s.replace(a,b)
(work/'env.mjs').write_text(s)
(work/'lists.mjs').write_bytes((fixtures/'lists.mjs').read_bytes())
pin.update(env=h(work/'env.mjs'),dom=h(work/'dom.json'),lists=h(work/'lists.mjs'),three=h(mods/'three/src/Three.Core.js'),node=subprocess.check_output(['node','--version'],text=True).strip())
assert pin['env']=='304ee553e39b6feb175edadd704b31c33a0444ad9e42dec308055158f496ee7e'
assert pin['dom']=='8b115854ee34282e9bc612eabb367330a741387d04e547d08ad6fa30e416046f'
assert pin['three']=='7058d79a1e5b06173401fbe79d331c4af4c73198c74add964771b5bd7f1afd1b'
driver=here/'trip.mjs'
pin['driver']=h(driver)
assert not any(k in driver.read_text()for k in ['setItem(','removeItem(','.clear(','isTrusted:true','isTrusted: true','game.warp','setTranslation','setNextKinematic','setClock(','world.step(','setEnabled(','chart.pick','new SaveBook','eval(','setVelocity(','setLinvel('])
save('pin.json',pin)
db=work/'native.sqlite'
assert not db.exists()
env=dict(PATH=os.environ['PATH'],HOME=str(work),TMPDIR=str(work),LANG='C.UTF-8',NODE_PATH=str(mods),GOMAXPROCS='1',NODE_ENV='production',UV_THREADPOOL_SIZE='2',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1',RAYON_NUM_THREADS='1')
os.chdir(work)
os.execvpe('node',['node','--experimental-webstorage','--localstorage-file='+str(db),'--max-old-space-size=3100','--v8-pool-size=1',str(driver),str(work),str(mods/'three'),str(work),str(work/'trip.jsonl'),str(app)],env)
